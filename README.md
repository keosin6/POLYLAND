# 폴리랜드 (POLYLAND)

GTA5 봉누도 서버 경찰 조직원을 위한 게임 및 복지 플랫폼입니다. 조직원은 자기 캐릭터를 꾸미고, 미니게임 기록을 겨루고, 아이템과 업적을 모읍니다.

현재 단계는 **6단계(확장)** 입니다. 조직원이 디스코드로 로그인해 모습을 정하고 함께 접속한 조직원과 광장과 여덟 지역을 걸어 다니며, 지역마다 있는 미니게임 16종을 하고 기록과 포인트를 모을 수 있습니다. 모은 포인트로 상점에서 아이템을 사거나 뽑기로 상자를 열고, 의상실에서 갈아입으며 머리색과 옷의 주 색상, 부 색상을 RGB로 정합니다. 명예의 전당에서 순위를 겨루고, 날마다 출석하고, 일일 및 주간 미션을 채우고, 서로의 프로필을 볼 수 있습니다. 도감에서 모은 아이템을 살펴보고, 업적을 채워 칭호를 받습니다.

## 실행하기

필요한 것: Node.js 22 이상, pnpm 10, Docker(로컬 PostgreSQL용)

```bash
pnpm install
cp .env.example .env
pnpm db:up
pnpm db:migrate
pnpm db:seed
pnpm dev
```

http://localhost:3000 에서 로그인 화면이 열립니다. 들어가려면 아래 디스코드 설정이 필요합니다. DB 연결은 http://localhost:3000/api/health 에서 확인합니다.

## 디스코드 로그인 설정

로그인한 사람이 누구인지는 디스코드 로그인으로, 조직원인지는 조직 서버에 들어간 봇으로 확인합니다. 둘 다 같은 애플리케이션 하나로 됩니다.

1. [디스코드 개발자 포털](https://discord.com/developers/applications)에서 애플리케이션을 만듭니다.
2. **OAuth2** 화면의 Redirects에 `http://localhost:3000/api/auth/callback/discord`를 추가합니다. 운영 주소도 같은 방식으로 추가합니다.
3. 같은 화면의 Client ID와 Client Secret을 `.env`의 `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`에 넣습니다.
4. **Bot** 화면에서 토큰을 만들어 `DISCORD_BOT_TOKEN`에 넣습니다. Public Bot은 끄는 것을 권합니다. Privileged Gateway Intents는 켜지 않아도 됩니다.
5. **OAuth2 → URL Generator**에서 `bot`만 고르고, 권한은 아무것도 고르지 않은 채 나온 주소로 봇을 조직 서버에 초대합니다. 서버 관리 권한이 있는 사람이 해야 합니다.
6. 디스코드 앱의 설정 → 고급에서 개발자 모드를 켭니다. 서버 이름을 오른쪽 클릭해 ID를 복사하고 `DISCORD_GUILD_ID`에 넣습니다.
7. 서버 설정 → 역할에서 조직원 역할의 ID를 복사해 `DISCORD_ROLE_IDS`에 넣습니다. 여러 개면 쉼표로 나눕니다.
8. `openssl rand -base64 32`의 결과를 `AUTH_SECRET`에 넣습니다. 이 값을 바꾸면 모두 다시 로그인해야 합니다.

채운 값은 다음 명령으로 확인합니다. 비밀 값은 출력하지 않습니다.

```bash
pnpm discord:check
```

봇 토큰, Client Secret, `AUTH_SECRET`은 채팅이나 저장소에 올리지 마세요. 봇 프로그램을 따로 켜 둘 필요는 없습니다. 서버 목록에서 봇이 오프라인으로 보여도 정상입니다.

**봇을 서버에서 빼면 로그인할 수 없습니다.** 이미 로그인한 회원도 마지막 확인에서 72시간이 지나면 들어올 수 없습니다. 원인은 서버 로그에 남습니다.

### 닉네임

닉네임은 따로 정하지 않고 조직 서버의 별명을 씁니다. 별명이 없으면 디스코드 표시 이름, 그것도 없으면 사용자명입니다. 한글, 영문, 숫자, 밑줄만 남겨 12자까지 쓰고, 다른 회원과 겹치면 뒤에 숫자를 붙입니다. 쓸 수 있는 글자가 2자보다 적거나 `운영자` 같은 이름이면 `조직원1`처럼 됩니다. 디스코드에서 이름을 바꾸면 다시 로그인할 때, 또는 한 시간마다 하는 조직원 확인 때 저절로 반영됩니다.

## 배포

무료로 올리는 순서, 백업, 복구는 [DEPLOY.md](DEPLOY.md)에 있습니다.

## 회원 관리

운영자와 관리자는 광장 위쪽의 **운영실**(`/admin`)에서 회원 정지와 해제, 기록 취소, 게임 열고 닫기, 감사 기록 조회를 할 수 있습니다. 자기보다 낮은 역할의 회원만 다룰 수 있고, 게임을 열고 닫는 일은 관리자만 합니다. 모든 조치에는 사유가 필요하며 감사 기록에 남습니다.

- **공지**: 운영자 이상이 운영실의 "공지"에서 올립니다. 정한 기간 동안 광장 왼쪽 위에 뜨고, 지나면 `/notices`의 지난 공지에 남습니다. 고칠 수는 없으니 내리고 다시 올립니다.
- **포인트 보내기**: 관리자만 할 수 있습니다. "회원"에서 한 사람을 찾아 한 번에 5,000까지, 활동 중인 모두에게는 1,000까지 보냅니다. 적은 말이 받는 사람에게 보이고, 보낸 뒤에는 되돌릴 수 없습니다.

역할은 명령으로만 줍니다. 첫 관리자도 한 번 로그인해 첫 입장을 마친 뒤 이렇게 정합니다. 닉네임은 디스코드 이름이 아니라 폴리랜드 화면에 보이는 것을 넣습니다. 역할은 `member`(조직원), `moderator`(운영자), `admin`(관리자)입니다.

```bash
pnpm user role <닉네임> admin <사유>
```

정지와 탈퇴도 명령으로 할 수 있습니다.

```bash
pnpm user suspend <닉네임> <사유>
```

`suspend`(정지), `restore`(정지 해제), `withdraw`(탈퇴, 되돌릴 수 없음)를 쓸 수 있습니다. 디스코드에서 역할을 회수한 사람은 따로 처리하지 않아도, 마지막 확인에서 한 시간이 지난 뒤 접속하면 로그아웃됩니다.

## 기록 관리

부정 기록은 운영실에서 취소하거나, 아래 명령으로 판 ID를 찾아 취소합니다. 최고 기록과 순위가 다시 계산되고, 그 판으로 받은 포인트를 회수합니다. 이미 써 버린 포인트는 가진 만큼만 회수하고, 그 기록이 없으면 조건에 못 미치는 업적과 칭호도 거두며, 되돌릴 수 없습니다.

```bash
pnpm record list <닉네임>
```

```bash
pnpm record revoke <판 ID> <사유>
```

## 포인트 검사

원장, 잔액, 게임 보상, 구매 내역이 서로 맞는지 확인합니다. 읽기만 하며, 어긋난 것이 있으면 내용을 출력하고 종료 코드 1로 끝납니다. 운영에서는 매일 저절로 검사하고, 어긋나면 운영실에 경고를 남깁니다.

```bash
pnpm points:check
```

## 명령어

| 명령 | 하는 일 |
| --- | --- |
| `pnpm check` | 린트, 타입 검사, 단위 및 DB 테스트. 외부 DB가 필요 없습니다 |
| `pnpm e2e` | 빌드한 앱을 브라우저로 확인(데스크톱, 모바일). `pnpm db:up` 필요. `polyland_e2e` DB를 매번 새로 만듭니다 |
| `pnpm build`, `pnpm start` | 운영용 빌드와 실행 |
| `pnpm db:generate` | 스키마 변경에서 마이그레이션 생성 |
| `pnpm load [사람 수] [초] [casino\|yut\|duel]` | 여러 명이 동시에 게임하는 부하 시험. 이 컴퓨터의 서버와 DB에서만 돌고, 시험용 회원이 DB에 남습니다 |
| `pnpm db:migrate`, `pnpm db:seed` | 마이그레이션 적용, 게임, 아이템, 미션, 업적 동기화. 배포할 때마다 둘 다 실행합니다 |

`TEST_DATABASE_URL`에 **비어 있는 테스트 전용** PostgreSQL 주소를 넣고 `pnpm test`를 실행하면 동시 요청 테스트까지 실행됩니다. 이 테스트는 해당 DB에 사용자와 거래를 남깁니다.

E2E에 쓸 브라우저가 없다면 `pnpm exec playwright install chromium`을 먼저 실행하세요.

## 폴더 구조

```
src/
  app/        화면 주소와 API (얇게 유지)
  world/      HD-2D 광장: 장면, 텍스처 생성, 이동
  games/      게임 목록, 게임 계약(sdk), 게임별 폴더
  modules/    업무 규칙: auth(로그인), profile(닉네임), points(원장, 검사), runs(판과 보상), avatar(레이어 합성, 의상실), shop(구매, 랜덤 상자), missions(미션), folk(주민, 친밀도, 심부름), attendance(출석), events(이벤트 일정과 보상), casino(도박장), achievements(업적), collection(도감), ranking(순위)
  db/         스키마와 연결
  ui/         디자인 토큰과 공통 부품
drizzle/      SQL 마이그레이션
scripts/      마이그레이션, 시드
tests/        DB 테스트, E2E
```

## 문서

- [PROJECT_PLAN.md](PROJECT_PLAN.md): 범위, 단계, 결정이 필요한 일
- [TASKS.md](TASKS.md): 단계별 작업 목록
- [ARCHITECTURE.md](ARCHITECTURE.md): 기술 스택 근거, 모듈, 점수 검증, 보안
- [DATABASE_DESIGN.md](DATABASE_DESIGN.md): 테이블과 무결성 규칙
- [DESIGN_GUIDE.md](DESIGN_GUIDE.md): HD-2D 디자인 시스템

## 글꼴

[Galmuri](https://github.com/quiple/galmuri)와 [Pretendard](https://github.com/orioncactus/pretendard)를 사용합니다. 둘 다 SIL OFL 1.1입니다. 광장의 그림은 모두 이 저장소의 코드가 그립니다.
