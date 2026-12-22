import { z } from "zod";

const database = z.object({ DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }) });

const snowflake = z.string().regex(/^\d{17,20}$/, "디스코드 ID는 17~20자리 숫자입니다");
const auth = z.object({
  APP_URL: z.url({ protocol: /^https?$/ }),
  AUTH_SECRET: z.string().min(32),
  DISCORD_CLIENT_ID: snowflake,
  DISCORD_CLIENT_SECRET: z.string().min(1),
  DISCORD_BOT_TOKEN: z.string().min(1),
  DISCORD_GUILD_ID: snowflake,
  DISCORD_ROLE_IDS: z
    .string()
    .transform((v) => v.split(",").map((s) => s.trim()).filter(Boolean))
    .pipe(z.array(snowflake).min(1)),
});

export type AuthEnv = z.infer<typeof auth>;

function parse<T extends z.ZodType>(schema: T): z.infer<T> {
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) throw new Error(`환경 변수를 확인하세요 (.env.example 참고)\n${z.prettifyError(parsed.error)}`);
  return parsed.data;
}

/** 필요한 코드가 처음 실행될 때 검증한다. */
export const serverEnv = () => parse(database);
export const authEnv = () => parse(auth);
export const isAuthConfigured = () => auth.safeParse(process.env).success;
