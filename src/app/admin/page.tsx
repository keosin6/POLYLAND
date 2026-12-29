import type { Metadata } from "next";
import Link from "@/ui/Link";
import { getDb } from "@/db";
import { findGame, formatScore, GAME_CATALOG, modesOf } from "@/games/catalog";
import { formatKst } from "@/lib/time";
import { canManage, countActive, findMembers, getAuditLogs, getMember, getUnusualRuns, GRANT_MAX } from "@/modules/admin/admin";
import { lastReset, previewReset, RESET_PHRASE, resetWindow } from "@/modules/admin/freshStart";
import { hasRole, requireRole } from "@/modules/auth/session";
import { CASINO_ID } from "@/modules/casino/config";
import { FLOW_LEAST, getFlows } from "@/modules/casino/tables";
import { DUEL_ID } from "@/modules/duel/games";
import { YUT_ID } from "@/modules/yut/config";
import { findEvent, schedule } from "@/modules/events/catalog";
import { getEventSettings } from "@/modules/events/events";
import { eventDates, PHASES } from "../events/labels";
import { BODY_MAX, getNotices, NOTICE_DAYS, TITLE_MAX } from "@/modules/notices/notices";
import { getBalance } from "@/modules/points/ledger";
import { getClosedGames, getRecentRuns } from "@/modules/runs/runs";
import { getSuggestions, KINDS, REPLY_MAX } from "@/modules/suggestions/suggestions";
import { SectionPage } from "@/ui/SectionPage";
import ui from "@/ui/controls.module.css";
import styles from "./admin.module.css";
import { GrantForm, NoticeForm, ReplyForm, ResetForm } from "./SendForms";
import { ReasonForm } from "./ReasonForm";

export const metadata: Metadata = { title: "운영실" };

const TABS = [["", "살펴볼 기록"], ["members", "회원"], ["games", "게임"], ["events", "이벤트"], ["notices", "공지"], ["suggestions", "건의"], ["log", "운영 기록"]] as const;
const ROLES = { member: "조직원", moderator: "운영자", admin: "관리자" } as const;
const STATUS = { active: "활동 중", pending: "닉네임 정하기 전", suspended: "정지됨", deleted: "탈퇴" } as const;
const WIPED_AT = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" });
const ACTIONS: Record<string, string> = { "user.suspend": "회원 정지", "user.restore": "정지 해제", "user.withdraw": "탈퇴 처리", "user.role": "역할 변경", "run.revoke": "기록 취소", "system.reset": "시험 기록 초기화", "game.open": "게임 열기", "game.close": "게임 닫기", "event.pause": "이벤트 멈추기", "event.resume": "이벤트 다시 열기", "event.opening": "개장일 바꾸기", "notice.post": "공지 올리기", "notice.remove": "공지 내리기", "suggestion.reply": "건의 답장", "chat.hide": "채팅 가리기", "points.grant": "포인트 보내기", "points.mismatch": "포인트 검사 경고" };
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const DAY = 86_400_000;
const REVOKE_NOTE = "순위를 다시 계산하고 이 판의 보상을 회수해요. 되돌릴 수 없어요.";

const gameLabel = (gameId: string, mode?: string) => {
  const game = findGame(gameId);
  if (gameId === CASINO_ID) return "도박장";
  if (gameId === DUEL_ID) return "대결";
  if (gameId === YUT_ID) return "윷놀이";
  if (!game) return gameId;
  return game.modes && mode ? `${game.title} ${modesOf(game).find((m) => m.id === mode)?.title ?? mode}` : game.title;
};
const scoreLabel = (gameId: string, score: number) => { const game = findGame(gameId); return game ? formatScore(game, score) : String(score); };
const memberHref = (id: string) => `/admin?tab=members&user=${id}`;

function AuditList({ rows }: { rows: Awaited<ReturnType<typeof getAuditLogs>>["rows"] }) {
  if (!rows.length) return <p className={styles.empty}>아직 남은 기록이 없어요.</p>;
  return (
    <ul className={styles.log}>
      {rows.map((r) => {
        const detail = r.detail as { reason?: string; from?: keyof typeof ROLES; to?: keyof typeof ROLES; reward?: number; collected?: number; amount?: number; people?: number };
        return (
          <li key={r.id}>
            <time dateTime={r.createdAt.toISOString()}>{formatKst(r.createdAt)}</time>
            <div>
              <strong>{ACTIONS[r.action] ?? r.action}</strong> {r.targetType === "system" || r.targetType === "notice" || r.targetType === "suggestion" ? "" : r.targetType === "everyone" ? `모든 회원 ${detail.people}명` : r.targetType === "event" ? (findEvent(r.targetId)?.title ?? r.targetId) : r.targetType === "game" ? gameLabel(r.targetId) : (r.subject ?? "탈퇴한 회원")}
              {r.gameId && ` · ${gameLabel(r.gameId)} ${scoreLabel(r.gameId, r.score ?? 0)}`}
              {detail.from && detail.to && ` · ${ROLES[detail.from]}에서 ${ROLES[detail.to]}으로`}
              {!!detail.reward && ` · ${detail.reward}포인트 중 ${detail.collected}포인트 회수`}
              {!!detail.amount && ` · ${detail.amount.toLocaleString("ko-KR")}포인트${r.targetType === "everyone" ? "씩" : ""}`}
              <p>{detail.reason}</p>
            </div>
            <span>{r.actorId ? (r.actor ?? "탈퇴한 운영자") : r.targetType === "system" ? "자동 검사" : "서버 명령"}</span>
          </li>
        );
      })}
    </ul>
  );
}

type Search = Record<"tab" | "q" | "user" | "page", string | string[] | undefined>;

export default async function AdminPage({ searchParams }: { searchParams: Promise<Search> }) {
  const actor = await requireRole("moderator");
  const query = await searchParams, db = getDb();
  const text = (key: keyof Search) => { const v = query[key]; return typeof v === "string" ? v : ""; };
  const tab = TABS.find(([id]) => id === text("tab"))?.[0] ?? "";

  const review = async () => {
    // 운영 화면은 요청마다 새로 그리므로 지금 시각을 읽어도 된다.
    // eslint-disable-next-line react-hooks/purity
    const since = new Date(Date.now() - 14 * DAY);
    const [runs, flows] = await Promise.all([getUnusualRuns(db, since), getFlows(db, since)]);
    return (
      <>
        <p className={styles.note}>최근 2주 동안 자기 최고 기록을 두 배 넘게 뛰어넘었거나, 몇 판 하지 않고 1위에 오른 기록이에요. 실력이 갑자기 는 것일 수도 있으니 다른 판도 함께 보고 판단해 주세요.</p>
        {runs.length ? (
          <ul className={styles.rows}>
            {runs.map((r) => (
              <li key={r.runId}>
                <div>
                  <strong><Link href={memberHref(r.userId)}>{r.nickname}</Link></strong> {gameLabel(r.gameId, r.mode)} <b>{scoreLabel(r.gameId, r.score)}</b>
                  <p>{r.runs >= 5 ? `앞선 ${r.runs}판의 최고 기록은 ${scoreLabel(r.gameId, r.previous!)}` : `${r.runs + 1}번째 판에 1위`} · {formatKst(new Date(r.endedAt))}</p>
                </div>
                {canManage(actor, { id: r.userId, role: r.role }) && <ReasonForm action="revoke" target={r.runId} name={`${r.nickname} ${gameLabel(r.gameId, r.mode)} ${scoreLabel(r.gameId, r.score)}`} label="취소하기" note={REVOKE_NOTE} />}
              </li>
            ))}
          </ul>
        ) : <p className={styles.empty}>지금은 살펴볼 기록이 없어요.</p>}
        <h2 className={styles.flows}>한쪽으로 많이 옮겨 간 포인트</h2>
        <p className={styles.note}>최근 2주 동안 도박장 탁자와 1대1 대결에서 한 사람이 다른 한 사람에게 {FLOW_LEAST}포인트 넘게 잃은 짝이에요. 일부러 잃어 주었는지는 두 사람의 다른 기록과 함께 보고 판단해 주세요.</p>
        {flows.length ? <ul className={styles.rows}>{flows.map((f) => <li key={f.fromId + f.toId}><div><strong><Link href={memberHref(f.fromId)}>{f.from}</Link></strong>에서 <strong><Link href={memberHref(f.toId)}>{f.to}</Link></strong> 쪽으로 <b>{f.amount.toLocaleString("ko-KR")}포인트</b><p>함께 한 {f.hands}판을 더한 결과</p></div></li>)}</ul> : <p className={styles.empty}>지금은 살펴볼 짝이 없어요.</p>}
      </>
    );
  };

  const members = async () => {
    const id = text("user"), q = text("q");
    const member = UUID.test(id) ? await getMember(db, id) : null;
    const admin = hasRole(actor, "admin");
    const [people, found, runs, balance, log] = await Promise.all([admin && !member ? countActive(db) : 0, findMembers(db, q), member ? getRecentRuns(db, member.id, 30) : [], member ? getBalance(db, member.id) : 0, member ? getAuditLogs(db, { userId: member.id }) : null]);
    const mayManage = !!member && canManage(actor, member), name = member?.nickname ?? "이름 없는 회원";
    return (
      <>
        <form className={styles.search} role="search">
          <input type="hidden" name="tab" value="members" />
          <input type="search" name="q" defaultValue={q} aria-label="닉네임" placeholder="닉네임의 일부" autoComplete="off" />
          <button type="submit" className={ui.primary}>찾기</button>
        </form>
        {q && (found.length ? (
          <ul className={styles.rows}>{found.map((u) => <li key={u.id}><div><strong><Link href={memberHref(u.id)}>{u.nickname}</Link></strong><p>{ROLES[u.role]} · {STATUS[u.status]}</p></div></li>)}</ul>
        ) : <p className={styles.empty}>찾는 회원이 없어요.</p>)}
        {member && (
          <section className={styles.member} aria-label={name}>
            <div className={styles.head}>
              <div><h2>{name}</h2><p>{ROLES[member.role]} · {STATUS[member.status]} · {balance.toLocaleString("ko-KR")}포인트 · {formatKst(member.createdAt)} 가입</p></div>
              {mayManage ? <ReasonForm key={member.status} action={member.status === "suspended" ? "restore" : "suspend"} target={member.id} name={name} label={member.status === "suspended" ? "정지 풀기" : "정지하기"} note={member.status === "suspended" ? undefined : "모든 기기에서 바로 로그아웃되고 들어올 수 없어요. 기록과 아이템은 남아요."} /> : <p>{member.id === actor.id ? "내 계정은 여기서 바꿀 수 없어요." : "내 역할보다 낮은 회원만 다룰 수 있어요."}</p>}
            </div>
            {admin && mayManage && member.status === "active" && <GrantForm target={member.id} title={`${name}에게 포인트 보내기`} max={GRANT_MAX.one} note="받는 사람에게 적은 말이 함께 보여요. 보낸 뒤에는 되돌릴 수 없어요." />}
            <h3>최근 기록</h3>
            {runs.length ? (
              <ul className={styles.rows}>
                {runs.map((r) => (
                  <li key={r.id}>
                    <div>{gameLabel(r.gameId, r.mode)} <b>{scoreLabel(r.gameId, r.score)}</b><p>{formatKst(r.endedAt)}</p></div>
                    {mayManage && <ReasonForm action="revoke" target={r.id} name={`${gameLabel(r.gameId, r.mode)} ${scoreLabel(r.gameId, r.score)}`} label="취소하기" note={REVOKE_NOTE} />}
                  </li>
                ))}
              </ul>
            ) : <p className={styles.empty}>아직 남긴 기록이 없어요.</p>}
            <h3>이 회원에 관한 운영 기록</h3>
            <AuditList rows={log!.rows} />
          </section>
        )}
        {people > 0 && (
          <section className={styles.member} aria-label="모두에게 보내기">
            <h3>모두에게 보내기</h3>
            <p className={styles.note}>활동 중인 {people}명이 한꺼번에 받아요. 한 사람에게만 보내려면 위에서 찾아 주세요.</p>
            <GrantForm target="everyone" title="모두에게 포인트 보내기" max={GRANT_MAX.everyone} note={`${people}명이 저마다 이만큼 받아요. 보낸 뒤에는 되돌릴 수 없어요.`} />
          </section>
        )}
      </>
    );
  };

  const gameList = async () => {
    const closed = await getClosedGames(db), admin = hasRole(actor, "admin");
    return (
      <>
        <p className={styles.note}>닫으면 새 판을 시작할 수 없어요. 이미 시작한 판과 지난 기록은 그대로 남아요.{!admin && " 열고 닫는 일은 관리자만 할 수 있어요."}</p>
        <ul className={styles.rows}>
          {[...GAME_CATALOG.filter((g) => g.status === "live"), { id: CASINO_ID, title: "도박장" }, { id: YUT_ID, title: "윷놀이" }, { id: DUEL_ID, title: "대결" }].map((g) => (
            <li key={g.id}>
              <div><strong>{g.title}</strong><p>{closed.has(g.id) ? "닫힘" : "열림"}</p></div>
              {admin && <ReasonForm key={String(closed.has(g.id))} action={closed.has(g.id) ? "open" : "close"} target={g.id} name={g.title} label={closed.has(g.id) ? "열기" : "닫기"} />}
            </li>
          ))}
        </ul>
      </>
    );
  };

  const eventList = async () => {
    const { opening, paused } = await getEventSettings(db), admin = hasRole(actor, "admin"), list = schedule(opening, new Date());
    const changeable = admin && list.find((s) => s.event.id === "opening")!.phase === "upcoming", when = admin ? await resetWindow(db) : null, now = when ? await previewReset(db) : null, wiped = admin && !when ? await lastReset(db) : null;
    return (
      <>
        <p className={styles.note}>날짜가 되면 저절로 열리고, 끝나면 저절로 닫혀요. 멈추면 다시 열 때까지 아무도 보상을 받을 수 없어요.{!admin && " 바꾸는 일은 관리자만 할 수 있어요."}</p>
        <ul className={styles.rows}>
          <li>
            <div><strong>개장일</strong><b>{opening}</b><p>개장 축제, 이웃 사귀기 주간, 50일 잔치가 이 날짜를 따라 움직여요.</p></div>
            {changeable && <ReasonForm key={opening} action="opening" target="opening" name="개장일" label="바꾸기" day={opening} />}
          </li>
          {list.map((s) => {
            const { id, title } = s.event, off = paused.includes(id);
            return (
              <li key={id}>
                <div><strong>{title}</strong><b>{off ? "멈춤" : PHASES[s.phase]}</b><p>{eventDates(s)}</p></div>
                {admin && s.phase !== "past" && <ReasonForm key={String(off)} action={off ? "resume" : "pause"} target={id} name={title} label={off ? "다시 열기" : "멈추기"} />}
              </li>
            );
          })}
        </ul>
        {now && (
          <section className={styles.reset}>
            <h2>시험 기록 초기화</h2>
            <p>시험 기간에 모은 것을 모두 지우고 같은 출발선에서 시작해요. {when === "after" ? "이미 개장했기 때문에 개장하고 사흘 안에 한 번만 할 수 있어요." : "개장한 뒤에는 사흘 안에 한 번만 할 수 있어요."}</p>
            {when === "after" && <p><strong>개장일도 오늘로 옮겨요</strong> 개장 축제가 오늘부터 열흘 동안 처음부터 다시 열려요.</p>}
            <p><strong>지우는 것</strong> 포인트와 내역, 게임 기록과 순위, 얻은 아이템과 칭호, 출석, 미션, 업적, 이벤트 보상, 주민 친밀도, 도박장, 대결, 윷놀이 기록, 채팅</p>
            <p><strong>남기는 것</strong> 회원과 닉네임, 역할, 첫 입장 때 받은 옷과 머리, 공지, 건의, 운영 기록, 이벤트 일정</p>
            <p>지금 지우면 회원 {now.people}명의 {now.points.toLocaleString("ko-KR")}포인트, 게임 기록 {now.runs.toLocaleString("ko-KR")}개, 아이템 {now.items.toLocaleString("ko-KR")}개가 사라져요.</p>
            <ResetForm phrase={RESET_PHRASE} />
          </section>
        )}
        {wiped && <section className={styles.reset}><h2>시험 기록 초기화</h2><p>{WIPED_AT.format(wiped.at)}에 초기화를 마쳤어요. 이제 모은 것은 지워지지 않아요.</p></section>}
      </>
    );
  };

  const noticeList = async () => {
    const { live, old } = await getNotices(db);
    const list = (rows: typeof live, label: string) => (
      <ul className={styles.rows}>
        {rows.map((n) => (
          <li key={n.id}>
            <div><strong>{n.title}</strong><p>{formatKst(n.createdAt)}에 올림, {formatKst(n.endsAt)}까지</p></div>
            <ReasonForm action="unpost" target={n.id} name={n.title} label={label} note="지난 공지에서도 사라져요. 내용을 고치려면 내리고 다시 올려 주세요." />
          </li>
        ))}
      </ul>
    );
    return (
      <>
        <p className={styles.note}>올리면 광장 왼쪽 위에 바로 떠요. 기간이 지나면 저절로 내려가고 지난 공지에 남아요.</p>
        <NoticeForm days={NOTICE_DAYS} title={TITLE_MAX} body={BODY_MAX} />
        <h2 className={styles.flows}>띄워 둔 공지</h2>
        {live.length ? list(live, "내리기") : <p className={styles.empty}>지금 띄워 둔 공지가 없어요.</p>}
        {old.length > 0 && <><h2 className={styles.flows}>지난 공지</h2>{list(old, "지우기")}</>}
      </>
    );
  };

  const suggestionList = async () => {
    const { waiting, done } = await getSuggestions(db);
    const list = (rows: typeof waiting) => (
      <ul className={styles.letters}>
        {rows.map((s) => {
          const name = s.nickname ?? "탈퇴한 회원";
          return (
            <li key={s.id}>
              <div><strong><Link href={memberHref(s.userId)}>{name}</Link></strong> <b>{KINDS[s.kind]}</b> <time dateTime={s.createdAt.toISOString()}>{formatKst(s.createdAt)}</time></div>
              <p>{s.body}</p>
              {s.reply && <blockquote>{s.reply}</blockquote>}
              <ReplyForm target={s.id} name={name} max={REPLY_MAX} before={s.reply} />
            </li>
          );
        })}
      </ul>
    );
    return (
      <>
        <p className={styles.note}>조직원이 건의함에 보낸 글이에요. 운영자만 볼 수 있어요. 답장하면 보낸 사람의 광장에 알림이 떠요.</p>
        {waiting.length ? list(waiting) : <p className={styles.empty}>답장을 기다리는 건의가 없어요.</p>}
        {done.length > 0 && <><h2 className={styles.flows}>답장한 건의</h2>{list(done)}</>}
      </>
    );
  };

  const log = async () => {
    const page = Math.min(10_000, Math.max(0, Math.floor(Number(text("page"))) || 0));
    const { rows, pages } = await getAuditLogs(db, { page });
    return (
      <>
        <AuditList rows={rows} />
        {pages > 1 && <nav className={styles.pages} aria-label="쪽 이동">{page > 0 && <Link href={`/admin?tab=log&page=${page - 1}`}>더 새로운 기록</Link>}<span>{page + 1} / {pages}</span>{page + 1 < pages && <Link href={`/admin?tab=log&page=${page + 1}`}>더 오래된 기록</Link>}</nav>}
      </>
    );
  };

  return (
    <SectionPage href="/" title="운영실" summary="기록과 회원, 게임을 돌보는 곳" icon="flag">
      <nav className={styles.tabs} aria-label="운영 메뉴">
        {TABS.map(([id, title]) => <Link key={id} href={id ? `/admin?tab=${id}` : "/admin"} aria-current={id === tab ? "page" : undefined}>{title}</Link>)}
      </nav>
      {await { "": review, members, games: gameList, events: eventList, notices: noticeList, suggestions: suggestionList, log }[tab]()}
    </SectionPage>
  );
}
