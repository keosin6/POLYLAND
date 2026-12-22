# 데이터베이스 설계

PostgreSQL 16. 스키마 원본은 `src/db/schema/`, 실제 적용되는 SQL은 `drizzle/`에 있다. 이 문서는 구조와 이유를 설명한다.

## 관계

```
users ─┬─ sessions, accounts            로그인
       ├─ game_runs ── game_bests       기록 ──── games
       ├─ point_accounts ── point_transactions ── purchases
       ├─ user_items ── avatar_equips   보유와 장착 ──── items
       ├─ mission_progress              ──── missions
       └─ user_achievements             ──── achievements
```

## 테이블

| 테이블 | 역할 | 핵심 규칙 |
| --- | --- | --- |
| `users` | 회원. 역할(member, moderator, admin)과 상태(pending, active, suspended, deleted), 조직원 확인 시각 | 닉네임 2~12자, 대소문자 무시하고 유일. active면 닉네임 필수 |
| `sessions`, `accounts`, `verifications` | Better Auth 기본 구조 | 회원 삭제 시 함께 삭제 |
| `audit_logs` | 운영자 조치 기록 | 추가만 가능 |
| `games` | 게임 목록 사본. `enabled`로 긴급 중단 | 원본은 `catalog.ts`, `db:seed`로 동기화 |
| `game_runs` | 게임 한 판. 시드, 상태, 점수, 지급한 보상, 입력 기록 | 게임마다 진행 중인 판은 하나, 끝난 판은 수정 불가 |
| `game_bests` | 개인 최고 기록 | 근거가 된 판을 참조. 언제든 다시 계산 가능 |
| `point_accounts` | 현재 잔액 | 0 미만 불가 |
| `point_transactions` | 포인트 원장 | 추가만 가능, 멱등 키 유일 |
| `items` | 아이템. 칸, 등급, 가격, 판매 기간, 한정 수량 | 판매량이 한정 수량을 넘을 수 없음 |
| `user_items` | 보유 아이템 | 같은 아이템은 한 번만 보유 |
| `purchases` | 구매 내역과 당시 가격 | 원장 거래와 일대일 |
| `avatar_equips` | 칸별 장착 | 보유한 아이템을 맞는 칸에만 |
| `missions`, `mission_progress` | 일일 및 주간 미션과 지급 기록 | 기간마다 한 행 |
| `achievements`, `user_achievements` | 업적과 진행도 | 사용자마다 한 행 |

칭호는 별도 테이블 없이 `slot = 'title'`인 아이템으로 다룬다. 배경과 프로필 테두리도 같다. 그래서 지급, 장착, 도감이 한 가지 방식으로 끝난다.

## 무결성 규칙

코드에 실수가 있어도 DB가 막도록 했다. 표의 규칙은 대부분 `tests/db/`에서 확인한다.

| 막으려는 일 | 방법 |
| --- | --- |
| 같은 보상을 두 번 지급 | `idempotency_key` 유일 제약과 계정 행 잠금 |
| 없는 포인트 사용 | `balance >= 0` 검사 |
| 원장 조작 | UPDATE, DELETE, TRUNCATE 차단 트리거 |
| 끝난 기록의 점수 변경 | `protect_finished_run` 트리거. `verified → revoked`만 허용 |
| 진행 중인 판의 시드나 시작 시각 변경 | 같은 트리거 |
| 점수 없이 검증 완료 처리 | `game_runs_verified_complete` 검사 |
| 여러 탭에서 같은 게임 동시 진행 | 부분 유일 인덱스 `game_runs_one_active` |
| 갖지 않은 아이템 장착 | 복합 외래 키 (`user_id`, `item_id`) → `user_items` |
| 모자를 신발 칸에 장착 | 복합 외래 키 (`item_id`, `slot`) → `items` |

트리거는 앱의 실수를 막는 장치다. DB 소유자 계정은 트리거를 끌 수 있으므로, 운영에서는 앱 계정과 마이그레이션 계정을 나눈다.

### 멱등 키 규칙

| 사건 | 키 |
| --- | --- |
| 게임 보상 | `run:<판 id>` |
| 미션 보상 | `mission:<사용자>:<미션>:<기간>` |
| 업적 보상 | `achievement:<사용자>:<업적>` |
| 구매 | `purchase:<구매 id>` |
| 환불 | `refund:<구매 id>` |
| 운영자 조정 | `admin:<감사 기록 id>` |

잘못 지급한 포인트는 지우지 않고 반대 거래를 추가한다.

## 구매 처리 순서

한 트랜잭션에서 다음을 차례로 한다. 어느 하나라도 실패하면 모두 취소된다.

1. 아이템 행을 잠그고 판매 기간과 남은 수량을 확인한다.
2. `applyPoints`로 가격만큼 차감한다.
3. `user_items`에 추가한다. 이미 있으면 실패한다.
4. `purchases`에 남기고 `stock_sold`를 올린다.

화면에서 본 가격과 지금 가격이 다르면 사지 않는다. 구현은 `src/modules/shop/shop.ts`에 있다.

아이템의 이름, 등급, 가격은 `src/modules/avatar/catalog.ts`가 원본이고 `pnpm db:seed`가 DB에 맞춘다. 판매 기간과 한정 수량은 처음 넣을 때만 쓰고, 그 뒤로는 DB의 값을 지킨다.

`pnpm points:check`는 원장 합계와 잔액, 거래별 잔액, 게임 보상, 구매, 판매 수량을 서로 비교한다.

여러 행을 잠글 때는 항상 아이템, 포인트 계정 순서로 잠가 교착을 피한다.

## 랭킹

- **게임별 전체**: `game_bests`에서 조회한다. 동점이면 먼저 달성한 사람이 위다.
- **주간, 월간**: `game_runs`에서 `verified`이고 `ended_at`이 기간 안인 기록의 사용자별 최고 점수. 따로 초기화하지 않는다.
- **방향**: `games.score_order`를 따른다. 지뢰찾기처럼 시간이 짧을수록 좋은 게임은 `asc`다.
- **종합**: 점수 단위가 달라 더할 수 없으므로 게임별 순위를 점수로 바꿔 합친다. 1위 100, 2위 90, 3위 82, 4위 75, 5위 70점이고 6위부터 2점씩 줄어 최소 10점이다. 난이도가 여럿인 게임은 가장 점수가 높은 난이도 하나만 더하며, 지뢰찾기 초급은 60%, 중급은 80%로 친다. 동점이면 더 많은 게임을 한 사람, 먼저 달성한 사람 순이다.
- **속도**: 요청할 때마다 계산한다. 회원 300명, 기록 9,000건에서 12ms 이하였다.
- 정지되거나 삭제된 회원은 조회할 때 제외한다.

## 미션

진행도는 저장하지 않고 검증된 기록에서 계산한다(`src/modules/missions/missions.ts`). 그래서 초기화 작업이 필요 없고, 기록을 취소하면 진행도도 줄어든다. `mission_progress`에는 보상을 지급한 미션만 남으며 `progress`는 그때의 목표 값이다. 보상을 받을 만한 기록만 세므로, 시작하자마자 끝낸 판으로는 채울 수 없다.

보상은 기록을 저장하는 트랜잭션에서 자동으로 지급한다. 포인트 계정을 먼저 잠가서 서로 다른 게임을 동시에 끝내도 빠지거나 두 번 지급되지 않는다.

## 기록 취소

`revokeRun`이 한 트랜잭션에서 판을 `revoked`로 바꾸고, 최고 기록을 남은 판에서 다시 고르고, 보상을 `admin_adjust`로 회수하고, 감사 기록을 남긴다. 잔액이 모자라면 가진 만큼만 회수하고 그 양을 감사 기록에 적는다. 이미 지급한 미션 보상은 회수하지 않는다.

## 시간

모든 시각은 `timestamptz`로 저장한다. 일일 미션은 한국 시간 0시, 주간 미션과 랭킹은 월요일 0시에 바뀐다.

## 삭제와 보관

기록과 포인트가 있는 회원은 행을 지울 수 없다(`restrict`). 탈퇴하면 `deleted`로 바꾸고 이름, 이메일, 이미지, 닉네임을 익명 값으로 바꾸고 로그인 정보를 지운다(`withdrawUser`). 입력 기록(`evidence`)은 부정 기록을 조사할 때 필요하므로 `game_runs`에 그대로 보관한다. PostgreSQL이 압축해 저장하므로 지금 인원에서는 따로 옮기지 않는다. 표가 10GB를 넘으면 오래된 기록을 별도 테이블로 옮긴다.

## 스키마 변경

1. `src/db/schema/`를 고친다.
2. `pnpm db:generate --name <설명>`으로 SQL을 만들고 읽어 본다.
3. 트리거 같은 직접 작성 SQL은 `pnpm drizzle-kit generate --custom --name <설명>`으로 추가한다.
4. `pnpm check`를 실행한다. 이미 배포된 마이그레이션 파일은 고치지 않는다.
