import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { connect } from "@/db/connect";
import { serverEnv } from "@/lib/env";

const client = connect(serverEnv().DATABASE_URL, { max: 1, onnotice: () => {} });
try {
  await migrate(drizzle(client), { migrationsFolder: "drizzle" });
  console.log("마이그레이션을 적용했습니다.");
} finally {
  await client.end();
}
