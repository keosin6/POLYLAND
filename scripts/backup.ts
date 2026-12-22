import { spawnSync } from "node:child_process";
import { closeSync, mkdirSync, openSync, renameSync, rmSync, statSync } from "node:fs";
import { serverEnv } from "@/lib/env";
import { kstDate } from "@/lib/time";

// 운영 DB 전체를 backups/에 파일 하나로 저장한다. 회원의 디스코드 ID가 들어 있으므로 저장소나 채팅에 올리지 않는다.
const url = new URL(serverEnv().DATABASE_URL);
// 백업에는 한 연결을 계속 쓰는 길이 필요하다. Supabase에서는 같은 주소의 5432 포트다.
if (url.port === "6543") url.port = "5432";
const env = { ...process.env, PGPASSWORD: decodeURIComponent(url.password) };
url.password = "";
const args = ["--format=custom", "--no-owner", "--no-privileges", "--schema=public", "--schema=drizzle", url.href];
const local = spawnSync("pg_dump", ["--version"], { encoding: "utf8" });
const useLocal = Number(/ (\d+)/.exec(local.stdout ?? "")?.[1] ?? 0) >= 17 || ["localhost", "127.0.0.1"].includes(url.hostname);

mkdirSync("backups", { recursive: true });
const time = new Date(), file = `backups/polyland-${kstDate(time)}-${String(time.getTime()).slice(-6)}.dump`, partial = `${file}.partial`;
const out = openSync(partial, "w", 0o600);
const run = useLocal
  ? spawnSync("pg_dump", args, { env, stdio: ["ignore", out, "inherit"] })
  : spawnSync("docker", ["run", "--rm", "-e", "PGPASSWORD", "postgres:17-alpine", "pg_dump", ...args], { env, stdio: ["ignore", out, "inherit"] });
closeSync(out);
if (run.status !== 0 || !statSync(partial).size) {
  rmSync(partial);
  console.error(run.error ? "pg_dump 17 이상이나 Docker가 필요합니다." : "백업하지 못했습니다. 위의 내용을 확인하세요.");
  process.exit(1);
}
renameSync(partial, file);
console.log(`${file}에 저장했습니다 (${Math.ceil(statSync(file).size / 1024)}KB).`);
