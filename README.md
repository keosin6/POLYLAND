# 폴리랜드 (POLYLAND)

GTA5 봉누도 서버 경찰 조직원을 위한 게임 및 복지 플랫폼입니다. 조직원은 자기 캐릭터를 꾸미고, 미니게임 기록을 겨루고, 아이템과 업적을 모읍니다.

현재 단계는 **0단계(기반 구축)** 입니다. 광장을 걸어 다닐 수 있고 메뉴와 데이터 구조가 준비되어 있습니다. 로그인, 게임, 상점, 랭킹은 아직 동작하지 않으며 화면에도 그렇게 표시됩니다.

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

http://localhost:3000 에서 광장이 열립니다. 화면만 볼 때는 DB 없이 `pnpm install`, `pnpm dev`만으로도 됩니다. DB 연결은 http://localhost:3000/api/health 에서 확인합니다.

## 명령어

| 명령 | 하는 일 |
| --- | --- |
| `pnpm check` | 린트, 타입 검사, 단위 및 DB 테스트. 외부 DB가 필요 없습니다 |
| `pnpm e2e` | 빌드한 앱을 브라우저로 확인(데스크톱, 모바일) |
| `pnpm build`, `pnpm start` | 운영용 빌드와 실행 |
| `pnpm db:generate` | 스키마 변경에서 마이그레이션 생성 |
| `pnpm db:migrate`, `pnpm db:seed` | 마이그레이션 적용, 게임 목록 동기화 |

`TEST_DATABASE_URL`에 **비어 있는 테스트 전용** PostgreSQL 주소를 넣고 `pnpm test`를 실행하면 동시 요청 테스트까지 실행됩니다. 이 테스트는 해당 DB에 사용자와 거래를 남깁니다.

E2E에 쓸 브라우저가 없다면 `pnpm exec playwright install chromium`을 먼저 실행하세요.

## 폴더 구조

```
src/
  app/        화면 주소와 API (얇게 유지)
  world/      HD-2D 광장: 장면, 텍스처 생성, 이동
  games/      게임 목록, 게임 계약(sdk), 게임별 폴더
  modules/    업무 규칙: points(원장), avatar(레이어 합성)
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
