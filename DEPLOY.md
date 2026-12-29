# 배포 안내 (무료)

앱은 Vercel Hobby, DB는 Supabase Free에 올린다. 둘 다 서울 지역을 쓴다. 카드를 등록하지 않으면 한도를 넘어도 돈이 나가지 않고, 대신 멈춘다.

## 무료의 조건

| | 한도 | 넘으면 |
| --- | --- | --- |
| Vercel | 한 달에 CPU 4시간, 요청 100만 번, 전송 100GB | 길게는 30일까지 멈춘다 |
| Supabase | DB 500MB | 새 기록을 저장하지 못할 수 있다 |
| Supabase | 일주일 동안 거의 쓰지 않으면 일시 정지 | 대시보드에서 Resume project를 누르면 그대로 돌아온다 |

- 개발 환경에서 재 보니 화면 하나를 여는 데 CPU를 0.15초쯤 쓴다. 하루에 화면 3,000번쯤이 한도다. 광장의 3D와 실시간 게임은 브라우저에서 돌아가 한도를 쓰지 않는다. 함께 걷기는 요청 하나에 0.005초쯤이고 한 달 60만 번을 넘지 않게 스스로 느려지고 멈추므로, CPU 50분쯤이 가장 많이 쓰는 양이다. 실제 값은 Vercel의 Usage 화면에서 본다.
- **Vercel Hobby는 비상업용만 허용한다.** 광고, 유료 판매, 제작비 지급처럼 누군가 이 사이트로 돈을 벌면 쓸 수 없다. 약관에는 Vercel이 Hobby 프로젝트를 언제든 끝낼 수 있다고도 되어 있다.
- 무료 Supabase에는 자동 백업이 없다. 대신 GitHub가 매일 백업하게 해 두었고, 비밀 값 두 개를 한 번 넣어야 켜진다(아래의 백업).

## 1. DB 만들기 (Supabase)

1. https://supabase.com 에서 가입하고 새 프로젝트를 만든다.
2. 지역은 **Northeast Asia (Seoul)** 를 고른다. 나중에 바꿀 수 없다.
3. DB 비밀번호는 영문과 숫자로만 길게 만들어 따로 보관한다. 특수 문자가 있으면 주소에 넣을 때 바꿔 적어야 한다.
4. **Data API**는 끈다. 폴리랜드는 쓰지 않는다. 켜져 있어도 앱이 모든 테이블을 잠가 두지만, 길 자체를 없애는 편이 안전하다.
5. 위쪽의 **Connect**에서 **Transaction pooler** 주소를 복사한다. 포트가 `6543`이어야 한다. `[YOUR-PASSWORD]` 자리에 비밀번호를 넣은 것이 `DATABASE_URL`이다.

## 2. 앱 올리기 (Vercel)

1. https://vercel.com 에 GitHub 계정으로 가입하고 **Hobby**를 고른다.
2. **Add New → Project**에서 이 저장소를 고른다. 프로젝트 이름이 주소가 된다. 예: `polyland-xxxx` → `https://polyland-xxxx.vercel.app`
3. 배포하기 전에 **Environment Variables**에 아래 값을 넣는다. 적용 대상은 Production만 고른다.
4. **Deploy**를 누른다. 앱을 만든 뒤 DB 구조와 게임, 아이템 목록까지 저절로 들어간다.

| 이름 | 값 |
| --- | --- |
| `DATABASE_URL` | 1단계의 주소 |
| `APP_URL` | `https://<프로젝트 이름>.vercel.app` (끝에 `/` 없이) |
| `AUTH_SECRET` | 32자 이상의 무작위 값 |
| `CRON_SECRET` | 위와 다른 무작위 값. 16자 이상 |
| `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, `DISCORD_BOT_TOKEN`, `DISCORD_GUILD_ID`, `DISCORD_ROLE_IDS` | README의 "디스코드 로그인 설정" 참고 |

실제 주소가 예상과 다르면 `APP_URL`을 고치고 **Redeploy**를 누른다. 값을 고친 뒤에는 늘 다시 배포해야 적용된다.

이 값들은 채팅이나 저장소에 올리지 않는다. 이 저장소가 공개 상태라면 더욱 조심한다.

## 3. 디스코드에 주소 알리기

디스코드 개발자 포털의 OAuth2 → Redirects에 `https://<프로젝트 이름>.vercel.app/api/auth/callback/discord`를 추가한다.

## 4. 확인하고 첫 관리자 정하기

1. `https://<프로젝트 이름>.vercel.app/api/health`를 열어 `"database":"ok"`가 나오는지 본다.
2. 사이트에 로그인해 첫 입장을 마친다. 닉네임은 디스코드 이름으로 저절로 정해진다.
3. Supabase의 **SQL Editor**에서 아래를 실행한다. `내닉네임`만 바꾼다. 디스코드 이름이 아니라 **폴리랜드 화면에 보이는 닉네임**을 넣는다. 기호를 빼거나 숫자를 붙이는 과정에서 이름이 달라질 수 있다. 그 뒤로 광장에 운영실이 보인다.

```sql
with changed as (
  update users set role = 'admin' where nickname = '내닉네임' and role <> 'admin' returning id
)
insert into audit_logs (action, target_type, target_id, detail)
select 'user.role', 'user', id::text, '{"reason": "첫 관리자", "from": "member", "to": "admin"}' from changed;
```

## 업데이트

연결한 브랜치에 푸시하면 저절로 배포된다. DB 구조 변경과 새 게임, 아이템도 함께 적용된다. 다른 브랜치는 미리 보기로만 만들어지고 운영 DB를 건드리지 않는다.

어느 브랜치가 운영으로 가는지는 Vercel의 Settings → Environments → Production에서 정한다.

## 이벤트와 개장일

이벤트는 날짜가 되면 저절로 열리고 끝난다. 일정은 운영실의 "이벤트"에서 보고, 개장일도 거기서 바꾼다(관리자만, 개장 축제가 시작하기 전까지). 개장 축제, 이웃 사귀기 주간, 50일 잔치가 개장일을 따라 움직인다. 문제가 생기면 같은 곳에서 이벤트를 멈춘다. 받지 않은 보상은 이벤트가 끝난 다음 날 새벽에 매일 점검이 넣어 준다.

새 이벤트는 `src/modules/events/catalog.ts`에 더하고, 한정 아이템은 `src/modules/avatar/sets/keepsakes.ts`에 그린다.

## 공개 전 초기화

시험 기간에 모은 포인트, 기록, 아이템을 모두 지우고 같은 출발선에서 시작한다. 관리자만 할 수 있고 되돌릴 수 없다. 개장 축제가 시작하기 전에는 몇 번이든, 시작한 뒤에는 사흘 안에 한 번만 할 수 있다. 시작한 뒤에 지우면 개장일이 오늘로 옮겨져 축제를 처음부터 다시 한다.

1. 언제 지우는지 공지로 미리 알린다.
2. **Actions → DB 백업 → Run workflow**를 눌러 초록색으로 끝나는지 본다.
3. 개장 전날 밤, 노는 사람이 적을 때 운영실의 "이벤트" 맨 아래 "시험 기록 초기화하기"를 누르고 "모두 초기화"라고 적는다.
4. 광장에서 포인트가 0인지 본다. 중간에 실패하면 아무것도 지워지지 않으므로 다시 하면 된다.

회원, 닉네임, 역할, 첫 입장 때 받은 옷과 머리, 공지, 건의, 운영 기록, 이벤트 일정은 남는다. 무엇을 지우고 남기는지는 `src/modules/admin/freshStart.ts`에 적혀 있다. 새 표를 만들면 그 목록에도 넣는다.

## 매일 점검

새벽 4시에서 5시 사이에 한 번, 기한이 지난 로그인 정보를 지우고 포인트가 서로 맞는지 검사한다(`vercel.json`). 어긋난 것이 있으면 운영실의 운영 기록에 "포인트 검사 경고"가 남는다.

## 백업

GitHub가 매일 새벽 5시 반쯤(몇십 분 늦을 수 있다) DB를 받아 암호를 걸고 30일 동안 보관한다(`.github/workflows/backup.yml`). 날마다 시험용 DB에 실제로 복구해 보고, 실패하면 저장소 주인을 부르는 이슈를 연다. 로그인 상태는 담지 않는다.

### 처음 한 번 켜기

1. 비밀번호 관리자로 영문과 숫자 40자쯤의 **백업 암호**를 만들어 보관한다. 24자보다 짧으면 백업하지 않는다. 잃어버리면 백업을 열 수 없다.
2. 저장소의 **Settings → Secrets and variables → Actions → New repository secret**에서 두 개를 만든다.
   - `BACKUP_DATABASE_URL`: Supabase의 **Connect**에 나오는 Session pooler 주소. `[YOUR-PASSWORD]` 자리에 DB 비밀번호를 넣는다. Transaction pooler 주소(`6543`)를 넣어도 된다. Direct connection 주소는 GitHub에서 연결되지 않는다.
   - `BACKUP_PASSPHRASE`: 1번의 백업 암호
3. **Actions → DB 백업 → Run workflow**를 눌러 초록색으로 끝나는지 본다.

DB 비밀번호를 바꾸면 `BACKUP_DATABASE_URL`도 바꾼다. 저장소에 60일 동안 변화가 없으면 GitHub가 예약을 멈추므로 **Actions → DB 백업**에서 다시 켠다.

### 백업 받기

**Actions → DB 백업**에서 날짜를 고르고 아래쪽 Artifacts의 `polyland-backup`을 받아 압축을 푼다. 저장소가 공개라 이 파일은 다른 사람도 받을 수 있지만 암호 없이는 열 수 없다. 저장소의 `backups` 폴더에 옮긴 뒤 암호를 푼다. Windows에서는 Git을 설치하면 함께 깔리는 **Git Bash**에서 실행한다.

```bash
gpg --output backups/polyland.dump --decrypt backups/<받은 파일 이름>
```

암호를 푼 파일에는 회원의 디스코드 ID가 들어 있으므로 다 쓰면 지운다. 되살리는 방법은 아래의 복구와 같다.

### 직접 한 번 더 하기

DB를 크게 바꾸기 전에는 직접 한 번 한다. PC에 저장소를 받고 `.env`의 `DATABASE_URL`에 운영 주소를 넣은 뒤 실행한다. Docker가 필요하다.

```bash
pnpm db:backup
```

`backups/`에 파일이 생긴다. 회원의 디스코드 ID와 접속 정보가 들어 있으므로 GitHub나 채팅에 올리지 않는다.

## 복구

지금 DB에 덮어쓰지 않고 **새 Supabase 프로젝트**에 복구한 뒤 주소를 바꾼다.

1. 새 프로젝트를 만들고 **Session pooler** 주소(포트 `5432`)를 준비한다.
2. 저장소 폴더에서 실행한다. `schema "public" already exists`라는 오류 하나는 정상이다.

```bash
docker run --rm -v "$PWD/backups:/backups" postgres:17-alpine pg_restore --no-owner --no-privileges -d "<새 주소>" /backups/<파일 이름>
```

3. `.env`의 주소를 새 DB로 바꾸고 `pnpm points:check`로 확인한다.
4. Vercel의 `DATABASE_URL`을 새 DB의 Transaction pooler 주소로 바꾸고 다시 배포한다.

## 무료로 부족해지면

- 사람이 늘어 한도에 닿으면 Railway(한 달 5~8달러 예상)로 옮기는 것이 가장 싸다. 위의 백업과 복구로 DB를 옮긴다.
- 섯다와 포커 탁자는 앉은 사람마다 2.5초에 한 번 묻는다. 한 사람이 한 시간에 약 1,400번이라, 36명이 두 시간 하면 약 10만 번(한 달 한도의 10%)이다. `pnpm load 50 40 casino`로 재 보니 소식 하나에 보통 0.01초, 최대 0.3초였다(개발 환경, DB가 같은 컴퓨터에 있을 때).
- 윷놀이는 한 사람이 3초에 한 번(8명까지는 2초) 묻는다. 50명이 두 시간 하면 약 12만 번(한 달 한도의 12%)이다. `pnpm load 50 45 yut`으로 개발 환경에서 재 보니 소식은 보통 0.03초였고 오류가 없었다.
- 1대1 대결은 두 사람이 한 시간 두면 약 2,500번 묻는다. 50명이 두 시간 두면 약 13만 번(한 달 한도의 13%)이다. AI와 두는 것은 서버에 묻지 않는다.
- 채팅은 광장과 방에서 함께 걷기 요청에 얹혀 온다. 대결, 도박 탁자, 윷놀이, 혼자 쓰는 방에서는 창을 펼친 사람만 4초에 한 번(한 시간에 900번) 더 묻고, 함께 걷기와 같은 하루 몫에서 센다.
- 함께 걷기는 하루에 최대 6만 번까지 묻는다(달 초 기준, 많이 쓴 달에는 줄어든다). 계산으로는 50명이 쉬지 않고 두 시간을 걸어도 멈추지 않는다. 한도는 `src/modules/plaza/usage.ts`의 `MONTHLY_REQUESTS`다. 50명이 한자리에 있으면 응답 하나가 20KB쯤이라, 큰 행사 날에는 Supabase의 전송량(Usage 화면의 Egress)도 확인한다.
- 50명이 저마다 다른 게임을 하는 상황을 개발 환경에서 `pnpm load 50 40`으로 쟀다. 오류는 없었고, 한 수를 두는 요청은 보통 0.04초, 판을 끝내는 요청은 보통 0.13초였다. DB 연결은 Supabase와 비슷하게 15개로 묶고 1ms씩 늦췄다.
- 요청 하나에 드는 CPU는 한 수가 약 9ms, 한 번 띄운 서버에서 여는 화면이 20~25ms다. 지뢰찾기, 솔리테어, 오목처럼 한 수마다 서버를 거치는 게임이 한도를 가장 많이 쓴다. 50명이 모두 이런 게임을 두 시간 동안 1.5초마다 두면 요청 24만 번(한 달 몫의 24%), CPU 37분(15%)이다. 실제 서버의 값은 다를 수 있으니 공개한 뒤 Vercel의 Usage를 한 주에 한 번 본다.
- 게임 한 판은 DB에 보통 1~2KB로 남는다. 50명이 날마다 30판씩 해도 하루 3MB 안팎이다.
- 대결 게임도 같은 방식(몇 초마다 묻기)으로 만들고, 만들 때 한도를 함께 나눈다.
