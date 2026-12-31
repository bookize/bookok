#!/usr/bin/env node
/**
 * `src/shared/api/bookok.ts`가 부르는 경로·메서드가 bookok-api의 `openapi.json`에 모두 있는지 확인한다.
 * 서버 계약이 바뀌었거나 앱이 없는 경로(옛 `/api/*` 별칭 등)를 부르면 실패한다. 필드 단위 대조는 하지 않는다.
 *
 * 사용: node scripts/check-api-contract.mjs [--url <openapi 주소>] [--spec <openapi 파일>] [--source <bookok.ts 경로>]
 *       기본은 운영 서버(https://api.bookok.kr/openapi.json)와 `src/shared/api/bookok.ts`다.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : fallback;
};

const sourcePath = opt("--source", fileURLToPath(new URL("../src/shared/api/bookok.ts", import.meta.url)));
const specPath = opt("--spec");
const specUrl = opt("--url", "https://api.bookok.kr/openapi.json");

const spec = specPath ? JSON.parse(readFileSync(specPath, "utf8")) : await (await fetch(specUrl)).json();
const source = readFileSync(sourcePath, "utf8");

/** 서버 경로의 `{name}`을 `{}`로 통일한 "메서드 경로" 집합 */
const served = new Set();
for (const [path, ops] of Object.entries(spec.paths)) {
  for (const method of Object.keys(ops)) served.add(`${method.toUpperCase()} ${path.replace(/\{[^}]+\}/g, "{}")}`);
}

/** `request(`의 여는 괄호부터 짝이 맞는 닫는 괄호까지의 인자 문자열 */
function callArgs(text, start) {
  let depth = 0;
  let quote = null;
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (quote) {
      if (c === "\\") i++;
      else if (c === quote) quote = null;
      continue;
    }
    if (c === '"' || c === "'" || c === "`") quote = c;
    else if (c === "(") depth++;
    else if (c === ")" && --depth === 0) return text.slice(start + 1, i);
  }
  return null;
}

/** 소스가 `${P}`로 쓰는 경로 접두사. 가정하지 않고 `const P = "…"` 선언에서 읽어 검사한다. */
const prefix = source.match(/^const P\s*=\s*"([^"]*)"\s*;?\s*$/m)?.[1];

/** 경로 템플릿을 비교용으로 바꾼다: `${P}` → 소스의 P 값, 그 밖의 `${...}` → {}, 쿼리 문자열 제거 */
function normalize(literal) {
  let p = literal.slice(1, -1).replaceAll("${P}", prefix ?? "");
  let out = "";
  for (let i = 0; i < p.length; i++) {
    if (p[i] === "$" && p[i + 1] === "{") {
      let depth = 0;
      let j = i + 1;
      for (; j < p.length; j++) {
        if (p[j] === "{") depth++;
        else if (p[j] === "}" && --depth === 0) break;
      }
      out += "{}";
      i = j;
    } else out += p[i];
  }
  return out.split("?")[0];
}

/**
 * `request`가 호출(`request(`) 또는 제네릭 호출(`request<…>(`)로 쓰인 자리를 모두 찾는다. 제네릭 인자 안에 `<`·`>`가 또 있어도
 * (`request<{ items: Array<X> }>(…)`) 짝을 맞춰 건너뛴다. 해석하지 못한 자리는 `open: null`로 돌려줘 조용히 빠뜨리지 않고 알린다.
 */
function findRequestCalls(text) {
  const calls = [];
  for (const m of text.matchAll(/\brequest\s*(?=[<(])/g)) {
    let i = m.index + m[0].length;
    if (text[i] === "<") {
      let depth = 0;
      for (; i < text.length; i++) {
        const c = text[i];
        if (c === "<") depth++;
        else if (c === ">" && text[i - 1] !== "=" && --depth === 0) break; // `=>`의 `>`는 닫는 괄호가 아니다
      }
      i++;
      while (/\s/.test(text[i] ?? "")) i++;
    }
    calls.push({ index: m.index, open: text[i] === "(" ? i : null });
  }
  return calls;
}

const problems = [];
if (prefix !== "/api/v1") problems.push(`bookok.ts의 경로 접두사 \`const P\`가 "/api/v1"이 아니에요: ${prefix === undefined ? "(선언을 찾지 못함)" : `"${prefix}"`}`);
let checked = 0;
for (const call of findRequestCalls(source)) {
  const argText = call.open === null ? null : callArgs(source, call.open);
  const line = source.slice(0, call.index).split("\n").length;
  if (argText === null) {
    problems.push(`bookok.ts:${line} request() 인자를 해석하지 못했어요`);
    continue;
  }
  const first = argText.trimStart();
  const literal = first.match(/^(`[^`]*`|"[^"]*")/)?.[0];
  if (!literal) {
    // 첫 인자가 경로 문자열이 아니면(분기·변수) 어느 경로를 부르는지 검사할 수 없다. 경로는 항상 문자열로 적는다.
    problems.push(`bookok.ts:${line} 경로가 문자열이 아니에요(분기·변수 금지): ${first.slice(0, 50)}`);
    continue;
  }
  // 경로 문자열 뒤에는 `,`(옵션)나 인자의 끝만 올 수 있다. `${P}/a` + "/b"처럼 이어 붙이면 런타임 경로가 달라서 검사할 수 없다.
  const rest = first.slice(literal.length).trimStart();
  if (rest !== "" && !rest.startsWith(",")) {
    problems.push(`bookok.ts:${line} 경로 문자열 뒤에 다른 표현식이 이어져요(연결·계산 금지): ${rest.slice(0, 40)}`);
    continue;
  }
  // `method`가 있으면 큰따옴표·작은따옴표·백틱 문자열이어야 한다. 값이 변수 등이라 읽지 못하면 GET으로 가정하지 않고 실패시킨다.
  let method = "GET";
  if (/\bmethod\s*:/.test(argText)) {
    const written = argText.match(/\bmethod\s*:\s*(["'`])(\w+)\1/)?.[2];
    if (!written) {
      problems.push(`bookok.ts:${line} method 값을 문자열로 읽지 못했어요(변수·계산 금지)`);
      continue;
    }
    method = written.toUpperCase();
  }
  const path = normalize(literal);
  checked++;
  if (!path.startsWith("/api/v1/")) problems.push(`bookok.ts:${line} ${method} ${path} — /api/v1이 아니에요(구 경로)`);
  else if (!served.has(`${method} ${path}`)) problems.push(`bookok.ts:${line} ${method} ${path} — 서버 openapi에 없어요`);
}

if (checked === 0) problems.push("검사할 request() 호출을 하나도 찾지 못했어요(스크립트나 파일 경로를 확인하세요)");
if (problems.length > 0) {
  console.error(`API 계약 불일치 ${problems.length}건 (검사한 호출 ${checked}개)`);
  for (const p of problems) console.error(`  ✘ ${p}`);
  process.exit(1);
}
console.log(`✔ bookok.ts의 호출 ${checked}개가 모두 서버 openapi에 있어요 (${specPath ?? specUrl})`);
