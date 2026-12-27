#!/usr/bin/env bash
# GitHub Actions(.github/workflows/backup.yml)가 매일 실행한다. 쓰는 법은 DEPLOY.md의 "백업".
#   dump <폴더>    운영 DB를 받아 암호를 걸고 <폴더>에 저장한다.
#   verify <폴더>  암호를 풀어 빈 시험용 DB에 실제로 복구해 본다.
# 저장소가 공개라 로그와 결과 파일을 누구나 볼 수 있다. 주소, 회원 정보, 도구의 오류 원문을 출력하지 않는다.
set -euo pipefail
umask 077
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mode=${1:?dump 또는 verify} dir=${2:?폴더}
fail() { echo "::error::$1"; exit 1; }
# 운영 DB(17)보다 낮은 버전으로는 받을 수 없다. 17 이상이 없으면 컨테이너로 실행한다.
pg() {
  if [ -n "${PG_LOCAL:-}" ]; then "$@"; else
    docker run --rm -i --network host -e PGHOST -e PGPORT -e PGUSER -e PGPASSWORD -e PGDATABASE -e PGSSLMODE -e PGCONNECT_TIMEOUT postgres:17-alpine "$@"
  fi
}
connect() {
  local re='^postgres(ql)?://([^:/@]+):([^@]+)@([^:/@]+):([0-9]+)/([^?]+)'
  [[ $1 =~ $re ]] || return 1
  export PGUSER=${BASH_REMATCH[2]} PGPASSWORD=${BASH_REMATCH[3]} PGHOST=${BASH_REMATCH[4]} PGPORT=${BASH_REMATCH[5]} PGDATABASE=${BASH_REMATCH[6]} PGCONNECT_TIMEOUT=20
  PGPASSWORD=$(printf '%b' "${PGPASSWORD//%/\\x}")
}
lock() { gpg --batch --quiet --no-symkey-cache --pinentry-mode loopback --passphrase-fd 3 "$@" 3<<<"$BACKUP_PASSPHRASE" 2>/dev/null; }

[ -n "${BACKUP_PASSPHRASE:-}" ] || fail "저장소의 비밀 값 BACKUP_PASSPHRASE가 비어 있습니다."
[ ${#BACKUP_PASSPHRASE} -ge 24 ] || fail "BACKUP_PASSPHRASE는 24자 이상이어야 합니다."

case $mode in
  dump)
    [ -n "${BACKUP_DATABASE_URL:-}" ] || fail "저장소의 비밀 값 BACKUP_DATABASE_URL이 비어 있습니다."
    connect "$BACKUP_DATABASE_URL" || fail "BACKUP_DATABASE_URL의 형식이 올바르지 않습니다."
    if [ -n "${GITHUB_ACTIONS:-}" ]; then for v in "$PGPASSWORD" "$PGHOST" "$PGUSER"; do echo "::add-mask::$v"; done; fi
    # 백업에는 한 연결을 계속 쓰는 길이 필요하다. Supabase에서는 같은 주소의 5432 포트다.
    [ "$PGPORT" != 6543 ] || export PGPORT=5432
    export PGSSLMODE=${PGSSLMODE:-require}
    # 로그인 상태는 담지 않는다. 복구한 뒤에는 모두 다시 로그인한다.
    pg pg_dump --format=custom --no-owner --no-privileges --schema=public --schema=drizzle \
      --exclude-table-data=public.sessions --exclude-table-data=public.verifications --exclude-table-data=public.rate_limits \
      > "$work/dump" 2> "$work/error" || {
        if grep -qi "password authentication" "$work/error"; then fail "DB 비밀번호가 맞지 않습니다. BACKUP_DATABASE_URL을 확인하세요."; fi
        if grep -qi "version mismatch" "$work/error"; then fail "운영 DB의 버전이 백업 도구보다 높습니다."; fi
        fail "DB에 연결하지 못했거나 백업이 중간에 끊겼습니다. Supabase 프로젝트가 멈춰 있지 않은지 확인하세요."
      }
    mkdir -p "$dir"
    file="$dir/polyland-$(TZ=Asia/Seoul date +%Y-%m-%d).dump.gpg"
    rm -f "$file"
    lock --symmetric --cipher-algo AES256 --s2k-digest-algo SHA512 --s2k-count 65011712 --output "$file" "$work/dump" || fail "백업 파일에 암호를 걸지 못했습니다."
    echo "암호를 건 백업을 만들었습니다 ($(($(stat -c %s "$file") / 1024 + 1))KB)."
    ;;
  verify)
    connect "${VERIFY_DATABASE_URL:?}" || fail "시험용 DB 주소가 올바르지 않습니다."
    case $PGHOST in localhost | 127.0.0.1) ;; *) fail "복구 시험은 이 컴퓨터의 DB에만 할 수 있습니다." ;; esac
    files=("$dir"/polyland-*.dump.gpg)
    [ ${#files[@]} = 1 ] && [ -f "${files[0]}" ] || fail "백업 파일이 하나가 아닙니다."
    lock --decrypt --output "$work/dump" "${files[0]}" || fail "백업 파일의 암호를 풀지 못했습니다."
    [ "$(pg psql -XAtc "select count(*) from pg_tables where schemaname in ('public', 'drizzle')")" = 0 ] || fail "시험용 DB가 비어 있지 않습니다."
    pg psql -Xqc "drop schema public" >/dev/null 2>&1 || fail "시험용 DB를 준비하지 못했습니다."
    pg pg_restore --no-owner --no-privileges --exit-on-error --single-transaction --dbname="$PGDATABASE" < "$work/dump" >/dev/null 2>&1 || fail "백업을 복구하지 못했습니다."
    [ "$(pg psql -XAtc "select exists (select from users) and exists (select from items) and exists (select from drizzle.__drizzle_migrations)")" = t ] || fail "복구한 DB에 회원이나 아이템이 없습니다."
    [ "$(pg psql -XAtc "select count(*) from (select a.user_id from point_accounts a left join point_transactions t using (user_id) group by a.user_id, a.balance having a.balance <> coalesce(sum(t.amount), 0)) s")" = 0 ] || fail "백업은 복구되지만 포인트 잔액과 내역이 맞지 않는 회원이 있습니다."
    echo "백업을 시험용 DB에 복구했고 회원, 아이템, 포인트가 모두 맞습니다."
    ;;
  *) fail "dump나 verify만 할 수 있습니다." ;;
esac
