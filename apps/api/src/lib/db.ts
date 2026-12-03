import pg from "pg";
import { env } from "./env.js";

let pool: pg.Pool | null = null;

export function getPool(): pg.Pool {
  if (!env.databaseUrl) throw new Error("DATABASE_URL is not set");
  // Cloud Run 인스턴스당 연결 수를 작게 유지 (Cloud SQL 최소 인스턴스의 max_connections 보호)
  pool ??= new pg.Pool({ connectionString: env.databaseUrl, max: 5, idleTimeoutMillis: 30_000 });
  return pool;
}

/** 라우트가 쓰는 최소 쿼리 인터페이스. 테스트에서는 PGlite로 바꿔 끼운다. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Row = Record<string, any>;
export interface Queryable {
  query<R extends Row = Row>(text: string, params?: unknown[]): Promise<{ rows: R[] }>;
}

export interface Db {
  /** 사용자 범위가 아닌 쿼리(users 테이블 등). 사용자 데이터에는 쓰지 않는다. */
  query: Queryable["query"];
  /** 사용자 범위 트랜잭션 (app.user_id 설정 → RLS) */
  withUser<T>(userId: string, fn: (c: Queryable) => Promise<T>): Promise<T>;
}

/**
 * 사용자 범위 트랜잭션. RLS 정책이 읽는 app.user_id 를 트랜잭션 로컬로 설정한다.
 * 모든 사용자 데이터 쿼리는 반드시 이 함수를 통해 실행한다.
 */
export async function withUser<T>(userId: string, fn: (c: pg.PoolClient) => Promise<T>): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT set_config('app.user_id', $1, true)", [userId]);
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

function asQueryable(c: pg.Pool | pg.PoolClient): Queryable {
  return {
    query: async <R extends Row>(text: string, params?: unknown[]) => {
      const res = await c.query(text, params as unknown[]);
      return { rows: res.rows as R[] };
    },
  };
}

/** 운영용 Db (Cloud SQL). 첫 쿼리 때 풀을 만든다. */
export const pgDb: Db = {
  query: (text, params) => asQueryable(getPool()).query(text, params),
  withUser: (userId, fn) => withUser(userId, (client) => fn(asQueryable(client))),
};

/** Postgres 오류 코드 (unique_violation 등) */
export function pgErrorCode(err: unknown): string | undefined {
  return typeof err === "object" && err !== null && "code" in err ? String((err as { code: unknown }).code) : undefined;
}
