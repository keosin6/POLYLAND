-- Supabase는 public 스키마의 테이블을 웹 API로도 내보낼 수 있다. 규칙 없이 행 보안을 켜면 그 길로는 아무 행도 읽거나 쓸 수 없다.
-- 앱은 테이블의 주인으로 접속하므로 영향이 없다. 새 테이블을 만들 때도 같은 문장을 넣는다(tests/db/integrity.test.ts가 확인한다).
DO $$
DECLARE t record;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.tablename);
  END LOOP;
END $$;
