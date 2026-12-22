import postgres from "postgres";

/**
 * DB에 연결한다. 포트 6543은 Supabase의 트랜잭션 연결 중계기다.
 * 거래마다 다른 연결을 쓰므로 미리 준비한 문장(prepared statement)을 쓸 수 없다.
 */
export function connect(url: string, options: { max: number } & postgres.Options<Record<string, never>>) {
  const pooled = new URL(url).port === "6543";
  return postgres(url, { connect_timeout: 10, ...(pooled && { prepare: false, idle_timeout: 20 }), ...options });
}
