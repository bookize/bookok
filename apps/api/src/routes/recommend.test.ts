import { afterEach, mock, test } from "node:test";
import assert from "node:assert/strict";
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { RecommendUpstreamError, type RecommendClient, type UpstreamReply } from "../lib/recommend-client.js";
import type { AuthVars } from "../middleware/auth.js";
import { ENGAGEMENT_LIMIT, RECOMMEND_LIMIT, recommendRoutes } from "./recommend.js";

afterEach(() => mock.restoreAll());

const REQUEST_ID = "6f1c2e7a-1b2c-4d3e-8f90-123456789abc";
const ISBN = "9791162544327";
const CONCERN = "이직을 고민 중인데 용기가 나지 않아요";
const SECRET_CONCERN = "아무에게도 말 못 한 비밀 고민";

const validRequest = { ageGroup: "30", kdc: ["1", "8"], pageRange: "201-350", concern: CONCERN };
const item = {
  isbn: ISBN,
  title: "책",
  author: "저자",
  coverUrl: "https://image.yes24.com/goods/1.jpg",
  pages: 248,
  reason: "고민과 맞닿은 이야기를 차분하게 풀어 주는 책입니다.",
  reasonType: "llm",
  buyUrl: "https://www.yes24.com/product/goods/1",
};
const okResponse = { requestId: REQUEST_ID, concernApplied: true, items: [item, item, item], relaxSuggestions: [] };

interface Call {
  path: string;
  body: unknown;
  timeoutMs: number;
}

function fakeClient(handler: (call: Call) => UpstreamReply | Error) {
  const calls: Call[] = [];
  const client: RecommendClient = {
    async post(path, body, timeoutMs) {
      const call = { path, body, timeoutMs };
      calls.push(call);
      const result = handler(call);
      if (result instanceof Error) throw result;
      return result;
    },
  };
  return { calls, client };
}

/** x-test-uid 를 Firebase uid 로 쓰는 가짜 인증 + app.ts 와 같은 오류 처리 */
function appWith(client: RecommendClient) {
  const app = new Hono<{ Variables: AuthVars }>();
  app.use("*", async (c, next) => {
    const uid = c.req.header("x-test-uid");
    if (!uid) throw new HTTPException(401, { message: "로그인이 필요합니다." });
    c.set("firebaseUid", uid);
    c.set("authProvider", "google.com");
    await next();
  });
  app.route("/recommend", recommendRoutes(() => client));
  app.onError((err, c) => {
    if (err instanceof HTTPException) return c.json({ error: err.message }, err.status);
    return c.json({ error: "서버 오류가 발생했습니다." }, 500);
  });
  return app;
}

function post(app: ReturnType<typeof appWith>, path: string, body: unknown, uid = "alice") {
  return app.request(`/recommend${path}`, {
    method: "POST",
    headers: { "x-test-uid": uid, "content-type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

const errorOf = async (res: Response) => ((await res.json()) as { error: string }).error;

// ---- 추천 ----

test("추천: 검증된 필드만 업스트림에 넘기고 응답을 돌려준다(사용자 식별자는 넘기지 않는다)", async () => {
  const { calls, client } = fakeClient(() => ({ status: 200, body: okResponse }));
  const app = appWith(client);

  const res = await post(app, "", { ...validRequest, concern: `  ${CONCERN}  `, userId: "alice", extra: 1 });

  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), okResponse);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].path, "/api/recommendations");
  assert.equal(calls[0].timeoutMs, 30_000);
  assert.deepEqual(calls[0].body, validRequest); // 공백은 지워지고, 모르는 필드·uid 는 없다
});

test("추천 응답: 모르는 필드는 버리고, relaxSuggestions 가 없으면 빈 배열", async () => {
  const { client } = fakeClient(() => ({
    status: 200,
    body: { requestId: REQUEST_ID, concernApplied: false, items: [item], internalDebug: "x" },
  }));

  const res = await post(appWith(client), "", validRequest);

  assert.deepEqual(await res.json(), { requestId: REQUEST_ID, concernApplied: false, items: [item], relaxSuggestions: [] });
});

test("추천 응답이 약속과 다르면(4권·잘못된 값) 502", async () => {
  for (const body of [{ ...okResponse, items: [item, item, item, item] }, { ...okResponse, requestId: "x" }, "not json", undefined]) {
    const { client } = fakeClient(() => ({ status: 200, body }));
    const error = mock.method(console, "error", () => {});

    const res = await post(appWith(client), "", validRequest);

    assert.equal(res.status, 502, JSON.stringify(body));
    assert.match(await errorOf(res), /잠시 후 다시 시도/);
    error.mock.restore();
  }
});

test("입력 검증 실패는 400과 한글 문장, 업스트림은 부르지 않는다", async () => {
  const cases: Array<[unknown, string]> = [
    [{ ...validRequest, ageGroup: "8" }, "연령대를 선택해주세요."],
    [{ ...validRequest, kdc: [] }, "분야를 1개 이상 선택해주세요."],
    [{ ...validRequest, kdc: ["1", "2", "3", "4"] }, "분야는 3개까지 선택할 수 있어요."],
    [{ ...validRequest, kdc: ["1", "1"] }, "같은 분야를 두 번 선택할 수 없어요."],
    [{ ...validRequest, pageRange: "999" }, "분량을 선택해주세요."],
    [{ ...validRequest, concern: "   " }, "고민을 입력해주세요."],
    [{ ...validRequest, concern: "가".repeat(501) }, "고민은 500자까지 입력할 수 있어요."],
    [{}, "연령대를 선택해주세요."],
    ["{깨진 json", "요청 형식이 올바르지 않습니다."],
  ];
  const { calls, client } = fakeClient(() => ({ status: 200, body: okResponse }));
  const app = appWith(client);

  for (const [body, message] of cases) {
    const res = await post(app, "", body);
    assert.equal(res.status, 400, message);
    assert.equal(await errorOf(res), message);
  }
  assert.equal(calls.length, 0);
});

test("본문이 너무 크면 413, 업스트림은 부르지 않는다", async () => {
  const { calls, client } = fakeClient(() => ({ status: 200, body: okResponse }));

  const res = await post(appWith(client), "", { ...validRequest, concern: "가".repeat(20_000) });

  assert.equal(res.status, 413);
  assert.equal(calls.length, 0);
});

// ---- 오류 변환 ----

test("업스트림 오류는 사용자용 상태와 한글 문장으로 바뀐다(내부 용어 노출 없음)", async () => {
  const cases: Array<[number, number]> = [
    [503, 502], // 외부 API 전체 장애
    [500, 502],
    [401, 502], // 공유 시크릿 불일치는 사용자에게는 외부 장애
    [429, 429],
    [400, 400],
    [404, 404],
  ];
  for (const [upstream, expected] of cases) {
    const { client } = fakeClient(() => ({ status: upstream, body: { error: "upstream_unavailable" } }));
    const error = mock.method(console, "error", () => {});

    const res = await post(appWith(client), "", validRequest);

    assert.equal(res.status, expected, `upstream ${upstream}`);
    const message = await errorOf(res);
    assert.match(message, /[가-힣]/);
    assert.ok(!/upstream|unauthorized|secret|bookok-api/i.test(message), message);
    error.mock.restore();
  }
});

test("네트워크 오류·타임아웃은 502", async () => {
  for (const reason of ["network", "timeout"]) {
    const { client } = fakeClient(() => new RecommendUpstreamError(reason));
    const error = mock.method(console, "error", () => {});

    const res = await post(appWith(client), "", validRequest);

    assert.equal(res.status, 502, reason);
    assert.match(await errorOf(res), /잠시 후 다시 시도/);
    error.mock.restore();
  }
});

test("설정이 없으면(주소·시크릿 환경변수 없음) 503", async () => {
  const app = new Hono<{ Variables: AuthVars }>();
  app.use("*", async (c, next) => {
    c.set("firebaseUid", "alice");
    await next();
  });
  app.route("/recommend", recommendRoutes()); // 기본 클라이언트: 테스트 환경에는 RECOMMEND_API_* 가 없다
  app.onError((err, c) => (err instanceof HTTPException ? c.json({ error: err.message }, err.status) : c.json({ error: "x" }, 500)));

  const res = await app.request("/recommend", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(validRequest),
  });

  assert.equal(res.status, 503);
  assert.match(await errorOf(res), /설정되지 않았습니다/);
});

test("로그에 고민 원문·시크릿이 남지 않는다(업스트림 실패 경로)", async () => {
  const logged: string[] = [];
  for (const method of ["error", "warn", "log"] as const) {
    mock.method(console, method, (...args: unknown[]) => void logged.push(args.map(String).join(" ")));
  }
  const failures: Array<UpstreamReply | Error> = [
    new RecommendUpstreamError("network"),
    { status: 401, body: { error: "unauthorized" } },
    { status: 503, body: { error: "upstream_unavailable" } },
    { status: 200, body: { wrong: "shape" } },
  ];

  for (const failure of failures) {
    const { client } = fakeClient(() => failure);
    await post(appWith(client), "", { ...validRequest, concern: SECRET_CONCERN });
  }

  assert.ok(logged.length > 0, "운영자용 로그는 남는다");
  assert.ok(!logged.join("\n").includes(SECRET_CONCERN), "고민 원문이 로그에 있다");
});

// ---- 피드백·클릭 ----

test("피드백: 204, 검증된 필드만 넘긴다", async () => {
  const { calls, client } = fakeClient(() => ({ status: 204, body: undefined }));
  const app = appWith(client);

  const res = await post(app, "/feedback", { requestId: REQUEST_ID, isbn: ISBN, vote: "like", userId: "alice" });

  assert.equal(res.status, 204);
  assert.equal(await res.text(), "");
  assert.deepEqual(calls[0], { path: "/api/feedback", body: { requestId: REQUEST_ID, isbn: ISBN, vote: "like" }, timeoutMs: 10_000 });
});

test("피드백: 이미 보냈으면 409, 없는 추천이면 404, 잘못된 입력은 400(업스트림 호출 없음)", async () => {
  const body = { requestId: REQUEST_ID, isbn: ISBN, vote: "dislike" };
  for (const [upstream, expected] of [[409, 409], [404, 404]] as const) {
    const { client } = fakeClient(() => ({ status: upstream, body: { error: "x" } }));
    assert.equal((await post(appWith(client), "/feedback", body)).status, expected);
  }

  const { calls, client } = fakeClient(() => ({ status: 204, body: undefined }));
  const app = appWith(client);
  assert.equal((await post(app, "/feedback", { ...body, vote: "up" })).status, 400);
  assert.equal((await post(app, "/feedback", { ...body, requestId: "x" })).status, 400);
  assert.equal((await post(app, "/feedback", { ...body, isbn: "12" })).status, 400);
  assert.equal(calls.length, 0);
});

test("클릭: 구매 링크(buy)만 204, 다른 대상은 400", async () => {
  const { calls, client } = fakeClient(() => ({ status: 204, body: undefined }));
  const app = appWith(client);

  assert.equal((await post(app, "/clicks", { requestId: REQUEST_ID, isbn: ISBN, target: "buy" })).status, 204);
  assert.equal((await post(app, "/clicks", { requestId: REQUEST_ID, isbn: ISBN, target: "library" })).status, 400);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].path, "/api/clicks");
});

test("피드백·클릭 업스트림 장애는 502", async () => {
  const { client } = fakeClient(() => ({ status: 503, body: { error: "upstream_unavailable" } }));
  const app = appWith(client);

  assert.equal((await post(app, "/feedback", { requestId: REQUEST_ID, isbn: ISBN, vote: "like" })).status, 502);
  assert.equal((await post(app, "/clicks", { requestId: REQUEST_ID, isbn: ISBN, target: "buy" })).status, 502);
});

// ---- 요청 제한 ----

test("추천 제한: 한도를 넘긴 사용자만 429, 다른 사용자·같은 IP는 영향 없고 업스트림도 부르지 않는다", async () => {
  const { calls, client } = fakeClient(() => ({ status: 200, body: okResponse }));
  const app = appWith(client);

  for (let i = 0; i < RECOMMEND_LIMIT.limit; i++) assert.equal((await post(app, "", validRequest)).status, 200);
  const limited = await post(app, "", validRequest);

  assert.equal(limited.status, 429);
  assert.match(await errorOf(limited), /너무 많습니다/);
  assert.equal(calls.length, RECOMMEND_LIMIT.limit); // 제한된 요청은 비용이 드는 호출을 하지 않는다
  assert.equal((await post(app, "", validRequest, "bob")).status, 200);
});

test("추천 제한은 검증에 실패한 요청도 센다(잘못된 입력을 반복해 우회하지 못한다)", async () => {
  const { client } = fakeClient(() => ({ status: 200, body: okResponse }));
  const app = appWith(client);

  for (let i = 0; i < RECOMMEND_LIMIT.limit; i++) assert.equal((await post(app, "", { bad: true })).status, 400);

  assert.equal((await post(app, "", validRequest)).status, 429);
});

test("피드백·클릭은 한도를 함께 쓰고, 추천 한도와는 별개다", async () => {
  const { client } = fakeClient(() => ({ status: 204, body: undefined }));
  const app = appWith(client);
  const feedback = { requestId: REQUEST_ID, isbn: ISBN, vote: "like" };
  const click = { requestId: REQUEST_ID, isbn: ISBN, target: "buy" };

  for (let i = 0; i < ENGAGEMENT_LIMIT.limit; i++) {
    assert.equal((await post(app, i % 2 ? "/clicks" : "/feedback", i % 2 ? click : feedback)).status, 204);
  }

  assert.equal((await post(app, "/clicks", click)).status, 429);
  assert.equal((await post(app, "/feedback", feedback)).status, 429);
  assert.notEqual((await post(app, "", validRequest)).status, 429); // 추천 한도는 따로 센다
});
