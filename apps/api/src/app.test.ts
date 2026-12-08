import { test } from "node:test";
import assert from "node:assert/strict";
import { app } from "./app.js";

test("GET /healthz", async () => {
  const res = await app.request("/healthz");
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
});

test("GET /v1/categories 는 15개 표준 카테고리", async () => {
  const res = await app.request("/v1/categories");
  const body = (await res.json()) as { items: unknown[] };
  assert.equal(body.items.length, 15);
});

test("CORS: 허용된 출처(웹·앱)만 응답 헤더를 받는다", async () => {
  for (const origin of ["https://app.bookok.kr", "capacitor://localhost", "https://localhost"]) {
    const res = await app.request("/healthz", { headers: { Origin: origin } });
    assert.equal(res.headers.get("access-control-allow-origin"), origin);
  }
  const other = await app.request("/healthz", { headers: { Origin: "https://evil.example" } });
  assert.notEqual(other.headers.get("access-control-allow-origin"), "https://evil.example");
});

test("토큰 없이 /v1/me 는 401", async () => {
  const res = await app.request("/v1/me");
  assert.equal(res.status, 401);
});

test("토큰 없이 사용자 데이터 라우트는 모두 401 (경로 루트 포함)", async () => {
  for (const [method, path] of [
    ["GET", "/v1/records"],
    ["POST", "/v1/records"],
    ["GET", "/v1/records/00000000-0000-0000-0000-000000000000"],
    ["GET", "/v1/stats"],
    ["GET", "/v1/stats?period=year&year=2026"],
    ["DELETE", "/v1/me"],
    ["POST", "/v1/recommend"],
    ["POST", "/v1/recommend/feedback"],
    ["POST", "/v1/recommend/clicks"],
  ] as const) {
    const res = await app.request(path, { method });
    assert.equal(res.status, 401, `${method} ${path}`);
  }
});
