export const PORT = 3100;
export const DATABASE_URL = process.env.E2E_DATABASE_URL ?? "postgres://polyland:polyland@127.0.0.1:5432/polyland_e2e";

/** 테스트 전용 값. 실제 디스코드 앱이나 운영 비밀 값과 관련이 없다. */
export const serverEnv = {
  DATABASE_URL,
  APP_URL: `http://127.0.0.1:${PORT}`,
  AUTH_SECRET: "e2e-only-secret-e2e-only-secret-e2e-only",
  DISCORD_CLIENT_ID: "100000000000000000",
  DISCORD_CLIENT_SECRET: "e2e-only",
  DISCORD_BOT_TOKEN: "e2e-bot",
  DISCORD_GUILD_ID: "100000000000000001",
  DISCORD_ROLE_IDS: "100000000000000002",
};
