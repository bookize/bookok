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

test("토큰 없이 /v1/me 는 401", async () => {
  const res = await app.request("/v1/me");
  assert.equal(res.status, 401);
});
