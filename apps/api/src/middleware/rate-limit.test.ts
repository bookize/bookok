import { afterEach, mock, test } from "node:test";
import assert from "node:assert/strict";
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import type { AuthVars } from "./auth.js";
import { rateLimit, rateLimitByUser } from "./rate-limit.js";

afterEach(() => mock.timers.reset());

/** x-test-uid 를 Firebase uid 로 쓰는 가짜 인증 뒤에 사용자 기준 제한을 둔다. */
function userApp(limit: number, windowMs: number, authenticate = true) {
  const app = new Hono<{ Variables: AuthVars }>();
  if (authenticate) {
    app.use("*", async (c, next) => {
      const uid = c.req.header("x-test-uid");
      if (uid) c.set("firebaseUid", uid);
      await next();
    });
  }
  app.use("*", rateLimitByUser(limit, windowMs));
  app.get("/x", (c) => c.json({ ok: true }));
  app.onError((err, c) => (err instanceof HTTPException ? c.json({ error: err.message }, err.status) : c.json({ error: "x" }, 500)));
  return app;
}

const get = (app: ReturnType<typeof userApp>, uid: string, ip = "203.0.113.1") =>
  app.request("/x", { headers: { "x-test-uid": uid, "x-forwarded-for": ip } });

test("사용자 기준: 한도를 넘긴 사용자만 429, 다른 사용자는 영향 없다", async () => {
  const app = userApp(2, 60_000);

  assert.equal((await get(app, "alice")).status, 200);
  assert.equal((await get(app, "alice")).status, 200);
  const limited = await get(app, "alice");
  assert.equal(limited.status, 429);
  assert.match(((await limited.json()) as { error: string }).error, /너무 많습니다/);

  assert.equal((await get(app, "bob")).status, 200);
});

test("같은 IP의 서로 다른 사용자는 한도를 나눠 쓰지 않는다", async () => {
  const app = userApp(1, 60_000);
  const sharedIp = "198.51.100.7";

  assert.equal((await get(app, "alice", sharedIp)).status, 200);
  assert.equal((await get(app, "bob", sharedIp)).status, 200);
  assert.equal((await get(app, "carol", sharedIp)).status, 200);
});

test("IP 헤더를 바꿔도 같은 사용자의 한도는 피할 수 없다", async () => {
  const app = userApp(2, 60_000);

  assert.equal((await get(app, "alice", "198.51.100.1")).status, 200);
  assert.equal((await get(app, "alice", "198.51.100.2")).status, 200);
  assert.equal((await get(app, "alice", "198.51.100.3")).status, 429);
});

test("윈도우가 지나면 다시 받는다", async () => {
  mock.timers.enable({ apis: ["Date"], now: 1_000_000 });
  const app = userApp(1, 60_000);

  assert.equal((await get(app, "alice")).status, 200);
  assert.equal((await get(app, "alice")).status, 429);
  mock.timers.tick(60_001);
  assert.equal((await get(app, "alice")).status, 200);
});

test("사용자를 알 수 없으면(인증 전에 걸림) 제한을 건너뛰지 않고 401로 막는다", async () => {
  const app = userApp(1, 60_000, false);

  assert.equal((await get(app, "alice")).status, 401);
});

test("기존 IP 기준 제한은 그대로: 같은 IP는 429, 다른 IP는 통과", async () => {
  const app = new Hono();
  app.use("*", rateLimit(1, 60_000));
  app.get("/x", (c) => c.json({ ok: true }));
  app.onError((err, c) => (err instanceof HTTPException ? c.json({ error: err.message }, err.status) : c.json({ error: "x" }, 500)));
  const call = (ip: string) => app.request("/x", { headers: { "x-forwarded-for": ip } });

  assert.equal((await call("203.0.113.1")).status, 200);
  assert.equal((await call("203.0.113.1")).status, 429);
  assert.equal((await call("203.0.113.2")).status, 200);
});
