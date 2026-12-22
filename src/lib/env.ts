import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
});

/** DB가 필요한 코드가 처음 실행될 때 검증한다. DB 없이도 화면은 뜬다. */
export function serverEnv() {
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    throw new Error(`환경 변수를 확인하세요 (.env.example 참고)\n${z.prettifyError(parsed.error)}`);
  }
  return parsed.data;
}
