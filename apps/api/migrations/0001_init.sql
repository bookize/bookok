-- 북콕 초기 스키마 (docs/plan.md §6)
-- 대상: Cloud SQL for PostgreSQL 16, 리전 asia-northeast3
-- 접근: api-gateway(Cloud Run)만 접속한다. 요청마다 트랜잭션 안에서
--        SET LOCAL app.user_id = '<users.id>' 를 걸고, RLS가 한 번 더 막는다.

BEGIN;

CREATE ROLE bookok_api NOLOGIN;  -- 실제 로그인 사용자(IAM DB 사용자 등)에게 GRANT 해서 쓴다

-- ---------- categories ----------
CREATE TABLE categories (
  code        text PRIMARY KEY,
  name        text NOT NULL,
  sort_order  int  NOT NULL
);

INSERT INTO categories (code, name, sort_order) VALUES
  ('NOVEL','소설',1), ('POEM_ESSAY','시·에세이',2), ('HUMANITIES','인문',3),
  ('SOCIETY','사회·정치',4), ('ECON_BIZ','경제·경영',5), ('SELF_DEV','자기계발',6),
  ('SCIENCE','과학',7), ('HISTORY','역사',8), ('ART','예술·대중문화',9),
  ('IT','IT·컴퓨터',10), ('TRAVEL_HOBBY','여행·취미·건강',11), ('RELIGION','종교',12),
  ('COMICS','만화',13), ('CHILD_YA','어린이·청소년',14), ('ETC','기타',15);

-- ---------- users ----------
CREATE TABLE users (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  firebase_uid   text NOT NULL UNIQUE,
  nickname       text CHECK (char_length(nickname) BETWEEN 1 AND 20),
  auth_provider  text NOT NULL,
  created_at     timestamptz NOT NULL DEFAULT now(),
  deleted_at     timestamptz              -- 계정 삭제 요청 시각, 7일 뒤 배치가 영구 삭제
);

-- ---------- books (도서 마스터 + 외부 API 캐시) ----------
CREATE TABLE books (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  isbn13           text UNIQUE CHECK (isbn13 ~ '^\d{13}$'),   -- 직접 입력 도서는 NULL 가능
  title            text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 300),
  authors          text[] NOT NULL DEFAULT '{}',
  publisher        text,
  published_at     date,
  cover_url        text,
  page_count       int CHECK (page_count > 0),
  category_code    text NOT NULL DEFAULT 'ETC' REFERENCES categories(code),
  source_category  text,     -- YES24 원본 카테고리 경로 (재매핑용)
  kdc              text,     -- 한국십진분류 (재매핑용)
  source           text NOT NULL CHECK (source IN ('yes24','nl','manual')),
  created_by       uuid REFERENCES users(id) ON DELETE CASCADE,  -- manual 도서만
  refreshed_at     timestamptz NOT NULL DEFAULT now(),
  CHECK ((source = 'manual') = (created_by IS NOT NULL))
);
CREATE INDEX books_category_code_idx ON books (category_code);
CREATE INDEX books_created_by_idx ON books (created_by) WHERE created_by IS NOT NULL;

-- ---------- reading_records ----------
CREATE TABLE reading_records (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id            uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  book_id            uuid NOT NULL REFERENCES books(id) ON DELETE RESTRICT,
  read_date          date NOT NULL,   -- KST 달력 날짜. 미래 날짜 금지는 API(zod)에서 검증
  rating             numeric(2,1) NOT NULL
                       CHECK (rating BETWEEN 0.5 AND 5.0 AND rating * 2 = floor(rating * 2)),
  review             text CHECK (char_length(review) <= 2000),
  category_override  text REFERENCES categories(code),
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, book_id, read_date)   -- 같은 책·같은 날 중복 기록 방지 (재독은 다른 날짜)
);
-- 목록·통계의 주 접근 경로: 내 기록을 날짜 범위로
CREATE INDEX reading_records_user_date_idx ON reading_records (user_id, read_date DESC);
CREATE INDEX reading_records_book_id_idx ON reading_records (book_id);
CREATE INDEX reading_records_category_override_idx ON reading_records (category_override)
  WHERE category_override IS NOT NULL;

-- ---------- reading_goals (2차) ----------
CREATE TABLE reading_goals (
  user_id       uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  year          int  NOT NULL CHECK (year BETWEEN 1900 AND 2100),
  target_count  int  NOT NULL CHECK (target_count BETWEEN 1 AND 1000),
  PRIMARY KEY (user_id, year)
);

-- ---------- updated_at ----------
CREATE FUNCTION set_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at := now(); RETURN NEW; END $$;
CREATE TRIGGER reading_records_updated_at BEFORE UPDATE ON reading_records
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------- RLS (방어선 2: API 필터가 1차) ----------
-- current_setting 을 (SELECT ...) 로 감싸 행마다 재평가하지 않게 한다.
ALTER TABLE reading_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY reading_records_owner ON reading_records FOR ALL TO bookok_api
  USING      (user_id = (SELECT current_setting('app.user_id', true))::uuid)
  WITH CHECK (user_id = (SELECT current_setting('app.user_id', true))::uuid);

ALTER TABLE reading_goals ENABLE ROW LEVEL SECURITY;
CREATE POLICY reading_goals_owner ON reading_goals FOR ALL TO bookok_api
  USING      (user_id = (SELECT current_setting('app.user_id', true))::uuid)
  WITH CHECK (user_id = (SELECT current_setting('app.user_id', true))::uuid);

-- books: 공용 도서는 모두 읽기, 직접 입력 도서는 만든 사람만
ALTER TABLE books ENABLE ROW LEVEL SECURITY;
CREATE POLICY books_read ON books FOR SELECT TO bookok_api
  USING (created_by IS NULL OR created_by = (SELECT current_setting('app.user_id', true))::uuid);
CREATE POLICY books_write_manual ON books FOR INSERT TO bookok_api
  WITH CHECK (source <> 'manual' OR created_by = (SELECT current_setting('app.user_id', true))::uuid);
CREATE POLICY books_refresh_catalog ON books FOR UPDATE TO bookok_api
  USING (created_by IS NULL OR created_by = (SELECT current_setting('app.user_id', true))::uuid);

GRANT SELECT ON categories TO bookok_api;
GRANT SELECT, INSERT, UPDATE ON users TO bookok_api;   -- users는 토큰 검증 후 서버가 firebase_uid로만 접근
GRANT SELECT, INSERT, UPDATE ON books TO bookok_api;
GRANT SELECT, INSERT, UPDATE, DELETE ON reading_records, reading_goals TO bookok_api;

COMMIT;
