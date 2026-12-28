import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { serverEnv } from "@/lib/env";
import { connect } from "./connect";
import { reviving } from "./revive";
import * as schema from "./schema";

/** 서비스 함수가 받는 타입. 운영 드라이버, 트랜잭션, 테스트용 PGlite를 모두 받는다. */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

const store = globalThis as unknown as { polylandDb?: PostgresJsDatabase<typeof schema> };

/** 첫 호출 때 연결한다. 개발 서버 재로드로 연결이 쌓이지 않게 전역에 보관한다. */
export function getDb(): Db {
  store.polylandDb ??= drizzle(reviving(() => {
    const client = connect(serverEnv().DATABASE_URL, { max: 10, connect_timeout: 5 });
    // drizzle이 날짜 해석 방식을 client에 적어 두므로 새로 맺을 때마다 거친다.
    drizzle(client);
    return client;
  }), { schema });
  return store.polylandDb;
}
