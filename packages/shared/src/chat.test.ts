import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CHAT_HISTORY_ITEM_MAX_LENGTH,
  CHAT_HISTORY_MAX_COUNT,
  classifyChatError,
  toChatHistory,
  type ChatTurn,
} from "./chat.js";

const turn = (role: ChatTurn["role"], content: string): ChatTurn => ({ role, content });

test("이전 대화는 순서를 지키고 앞뒤 공백을 자른다", () => {
  const out = toChatHistory([turn("user", " 첫 말 "), turn("assistant", "첫 답\n")]);
  assert.deepEqual(out, [turn("user", "첫 말"), turn("assistant", "첫 답")]);
});

test("빈 내용은 버린다(서버는 빈 줄을 400으로 거절한다)", () => {
  assert.deepEqual(toChatHistory([turn("user", "   "), turn("assistant", ""), turn("user", "말")]), [turn("user", "말")]);
  assert.deepEqual(toChatHistory([]), []);
});

test("최근 20개만 남기고 오래된 것부터 버린다", () => {
  const many = Array.from({ length: 25 }, (_, i) => turn(i % 2 === 0 ? "user" : "assistant", `말 ${i}`));
  const out = toChatHistory(many);
  assert.equal(out.length, CHAT_HISTORY_MAX_COUNT);
  assert.equal(out[0].content, "말 5");
  assert.equal(out[out.length - 1].content, "말 24");
});

test("빈 줄은 개수 한도를 차지하지 않는다", () => {
  const items = [...Array.from({ length: 20 }, (_, i) => turn("user", `말 ${i}`)), turn("assistant", " ")];
  const out = toChatHistory(items);
  assert.equal(out.length, 20);
  assert.equal(out[0].content, "말 0");
});

test("한 줄은 2000자를 넘지 않게 자른다", () => {
  const out = toChatHistory([turn("assistant", "가".repeat(CHAT_HISTORY_ITEM_MAX_LENGTH + 500))]);
  assert.equal(out[0].content.length, CHAT_HISTORY_ITEM_MAX_LENGTH);
});

test("원본 목록을 바꾸지 않는다", () => {
  const original = [turn("user", " 말 ")];
  toChatHistory(original);
  assert.equal(original[0].content, " 말 ");
});

test("401은 로그인 유도, 로그인 뒤 다시 시도할 수 있다", () => {
  assert.equal(classifyChatError(401, "unauthorized").kind, "login");
});

test("429는 하루 한도 소진이다(재시도 대상이 아님)", () => {
  const f = classifyChatError(429, "rate_limited");
  assert.equal(f.kind, "limit");
  assert.match(f.message, /내일/);
});

test("403은 이용 불가이고 탈퇴 유예 중이면 복구를 안내한다", () => {
  assert.equal(classifyChatError(403, "account_deleted").kind, "blocked");
  assert.match(classifyChatError(403, "account_deleted").message, /복구/);
  assert.equal(classifyChatError(403, "app_not_allowed").kind, "blocked");
  assert.doesNotMatch(classifyChatError(403, "app_not_allowed").message, /복구/);
});

test("400은 입력 오류, 재시도로 해결되지 않는다", () => {
  assert.equal(classifyChatError(400, "invalid_input").kind, "input");
});

test("503·500·404·알 수 없는 상태는 다시 시도할 수 있는 실패다", () => {
  for (const status of [503, 500, 502, 404, 418]) assert.equal(classifyChatError(status).kind, "retry", String(status));
});

test("상태 0은 네트워크 오류로 연결 확인을 안내한다", () => {
  const f = classifyChatError(0);
  assert.equal(f.kind, "retry");
  assert.match(f.message, /네트워크/);
});

test("모든 실패는 사용자에게 보여줄 문장이 있다", () => {
  for (const status of [0, 400, 401, 403, 404, 429, 500, 503]) {
    assert.ok(classifyChatError(status).message.length > 5, String(status));
  }
});
