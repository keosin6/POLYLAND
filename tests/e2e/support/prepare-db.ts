import postgres from "postgres";
import { DATABASE_URL } from "./env";

// 매번 빈 DB에서 시작한다. 실수로 다른 DB를 지우지 않도록 이름을 확인한다.
const url = new URL(DATABASE_URL);
const name = url.pathname.slice(1);
if (!/^[a-z0-9_]+_e2e$/.test(name)) throw new Error(`E2E DB 이름은 _e2e로 끝나야 합니다: ${name}`);
url.pathname = "/postgres";
const admin = postgres(url.href, { max: 1, onnotice: () => {} });
await admin.unsafe(`drop database if exists ${name} with (force)`);
await admin.unsafe(`create database ${name}`);
await admin.end();
