import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createRecommendClient,
  mapUpstreamError,
  RecommendUpstreamError,
  SECRET_HEADER,
  upstreamErrorCode,
} from "./recommend-client.js";

const SECRET = "s3cret-value";
const BASE = "https://recommend.internal.example";

interface Seen {
  url: string;
  init: RequestInit;
}

function fakeFetch(handler: (seen: Seen) => Response | Promise<Response>) {
  const calls: Seen[] = [];
  const fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
    const seen = { url: String(input), init: init ?? {} };
    calls.push(seen);
    return handler(seen);
  }) as typeof fetch;
  return { calls, client: createRecommendClient({ baseUrl: BASE, secret: SECRET, fetchImpl }) };
}

test("주소·헤더·본문: 공유 시크릿을 헤더로 보내고 리다이렉트는 따라가지 않는다", async () => {
  const { calls, client } = fakeFetch(() => new Response(JSON.stringify({ ok: 1 }), { status: 200 }));

  const reply = await client.post("/api/recommendations", { concern: "고민" }, 1000);

  assert.deepEqual(reply, { status: 200, body: { ok: 1 } });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, `${BASE}/api/recommendations`);
  assert.equal(calls[0].init.method, "POST");
  const headers = calls[0].init.headers as Record<string, string>;
  assert.equal(headers[SECRET_HEADER], SECRET);
  assert.equal(headers["content-type"], "application/json");
  assert.equal(calls[0].init.body, JSON.stringify({ concern: "고민" }));
  assert.equal(calls[0].init.redirect, "error"); // 시크릿 헤더가 다른 주소로 새지 않게
  assert.ok(calls[0].init.signal instanceof AbortSignal);
});

test("사용자 식별 헤더(Authorization·Cookie·전달 IP)는 보내지 않는다", async () => {
  const { calls, client } = fakeFetch(() => new Response(null, { status: 204 }));

  await client.post("/api/feedback", {}, 1000);

  const names = Object.keys(calls[0].init.headers as Record<string, string>).map((n) => n.toLowerCase());
  assert.deepEqual(names.sort(), ["content-type", SECRET_HEADER]);
});

test("204는 본문 없음, JSON이 아닌 본문도 본문 없음으로 취급", async () => {
  const empty = fakeFetch(() => new Response(null, { status: 204 }));
  assert.deepEqual(await empty.client.post("/api/clicks", {}, 1000), { status: 204, body: undefined });

  const html = fakeFetch(() => new Response("<html>502</html>", { status: 502 }));
  assert.deepEqual(await html.client.post("/api/clicks", {}, 1000), { status: 502, body: undefined });
});

test("오류 상태도 던지지 않고 그대로 돌려준다(매핑은 라우트가 한다)", async () => {
  const { client } = fakeFetch(() => new Response(JSON.stringify({ error: "not_found" }), { status: 404 }));

  const reply = await client.post("/api/feedback", {}, 1000);

  assert.equal(reply.status, 404);
  assert.equal(upstreamErrorCode(reply.body), "not_found");
});

test("네트워크 오류는 원인 종류만 담은 오류로, 주소·시크릿·본문이 메시지에 없다", async () => {
  const { client } = fakeFetch(() => {
    throw new TypeError(`fetch failed ${BASE}/api/recommendations ${SECRET} 고민원문`);
  });

  await assert.rejects(client.post("/api/recommendations", { concern: "고민원문" }, 1000), (err) => {
    assert.ok(err instanceof RecommendUpstreamError);
    assert.equal(err.message, "network");
    for (const leaked of [BASE, SECRET, "고민원문"]) assert.ok(!String(err.stack).includes(leaked), leaked);
    return true;
  });
});

test("타임아웃: 제한 시간이 지나면 요청을 끊고 timeout 오류", async () => {
  const { client } = fakeFetch(
    ({ init }) =>
      new Promise<Response>((_resolve, reject) => {
        // AbortSignal.timeout 의 타이머는 이벤트 루프를 붙잡지 않는다(Node 22). 실제 fetch 는 소켓이
        // 루프를 붙잡지만 가짜 fetch 에는 그런 것이 없어, 기다리는 동안 루프가 끝나지 않게 붙잡아 둔다.
        const keepAlive = setInterval(() => {}, 1000);
        init.signal!.addEventListener("abort", () => {
          clearInterval(keepAlive);
          reject(init.signal!.reason);
        });
      }),
  );

  const started = Date.now();
  await assert.rejects(client.post("/api/recommendations", {}, 30), (err) => {
    assert.ok(err instanceof RecommendUpstreamError);
    assert.equal(err.message, "timeout");
    return true;
  });
  assert.ok(Date.now() - started < 1000);
});

test("오류 본문에서 코드 꺼내기", () => {
  assert.equal(upstreamErrorCode({ error: "rate_limited" }), "rate_limited");
  assert.equal(upstreamErrorCode({ error: 5 }), undefined);
  assert.equal(upstreamErrorCode(undefined), undefined);
  assert.equal(upstreamErrorCode("x"), undefined);
});

test("업스트림 상태 → 사용자용 상태·한글 문장", () => {
  const cases: Array<[number, number]> = [
    [400, 400],
    [404, 404],
    [409, 409],
    [429, 429],
    [401, 502], // 공유 시크릿 불일치는 우리 설정 문제 → 사용자에게는 외부 장애
    [500, 502],
    [503, 502],
    [418, 502],
  ];
  for (const [upstream, expected] of cases) {
    const err = mapUpstreamError(upstream);
    assert.equal(err.status, expected, `upstream ${upstream}`);
    assert.match(err.message, /[가-힣]/, `한글 문장 ${upstream}`);
    assert.ok(!/unauthorized|upstream|secret/i.test(err.message), `내부 용어 노출 ${upstream}`);
  }
});
