import pg from "pg";
import { env } from "./env.js";

let pool: pg.Pool | null = null;

export function getPool(): pg.Pool {
  if (!env.databaseUrl) throw new Error("DATABASE_URL is not set");
  // Cloud Run 인스턴스당 연결 수를 작게 유지 (Cloud SQL 최소 인스턴스의 max_connections 보호)
  pool ??= new pg.Pool({ connectionString: env.databaseUrl, max: 5, idleTimeoutMillis: 30_000 });
  return pool;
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
