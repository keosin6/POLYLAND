"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { FolkReply } from "@/app/api/folk/route";
import { withJosa } from "@/lib/josa";
import { findResident, GIFTS, type GiftId, type Resident } from "@/modules/folk/catalog";
import type { FolkAction, FolkStatus } from "@/modules/folk/folk";
import { beats, GIFT_PRICE, HANDS, levelOf, LEVELS } from "@/modules/folk/rules";
import { AvatarPreview } from "@/ui/AvatarPreview";
import Link from "@/ui/Link";
import { zoneAt } from "./map";
import styles from "./talk.module.css";

async function visit(action: FolkAction): Promise<Extract<FolkReply, { ok: true }>> {
  let response: Response;
  try {
    response = await fetch("/api/folk", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(action) });
  } catch {
    throw new Error("연결이 끊겼어요. 잠시 뒤 다시 말을 걸어 주세요.");
  }
  if (response.status === 401) throw new Error("로그인이 풀렸어요. 새로고침해 주세요.");
  const reply = response.ok ? ((await response.json().catch(() => null)) as FolkReply | null) : null;
  if (!reply) throw new Error("문제가 생겼어요. 잠시 뒤 다시 시도해 주세요.");
  if (!reply.ok) throw new Error(reply.message);
  return reply;
}

export const whereIs = (r: Resident) => zoneAt(...r.path[0]!)?.title ?? "폴리랜드";
const calmly = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** 글자가 하나씩 나타나는 말. 자리는 처음부터 다 잡아 두어 창이 출렁이지 않는다. */
function Speech({ text }: { text: string }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const step = calmly() ? text.length : 1;
    const timer = setInterval(() => setShown((n) => { if (n + step >= text.length) clearInterval(timer); return n + step; }), 26);
    return () => clearInterval(timer);
  }, [text]);
  return <p className={styles.speech} role="status" onClick={() => setShown(text.length)}>{text.slice(0, shown)}<span>{text.slice(shown)}</span></p>;
}

const anyHand = () => Math.floor(Math.random() * HANDS.length);

type Menu = "main" | "rps" | "gift";

/** 주민과 나누는 대화. onPoints는 포인트가 바뀌었을 때 부른다. */
export function ResidentTalk({ resident, status, onStatus, onPoints, onClose }: { resident: Resident; status: FolkStatus; onStatus(status: FolkStatus): void; onPoints(): void; onClose(): void }) {
  const [text, setText] = useState(resident.hello);
  const [menu, setMenu] = useState<Menu>("main");
  const [notes, setNotes] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const told = useRef({ line: 0, secret: 0, greeted: false });
  const choices = useRef<HTMLDivElement>(null);
  const hearts = status.hearts[resident.id] ?? 0, level = levelOf(hearts), next = LEVELS[level + 1];
  const asking = status.errands.find((e) => e.giver === resident.id && e.status === "open");
  const waiting = status.errands.find((e) => e.receiver === resident.id && e.status === "carrying");
  const receiver = asking && findResident(asking.receiver);

  const show = (reply: Extract<FolkReply, { ok: true }>) => {
    onStatus(reply.status);
    const now = levelOf(reply.status.hearts[resident.id] ?? 0);
    setNotes([
      ...(reply.gained ? [`친밀도 +${reply.gained}`] : []),
      ...(reply.reward ? [`${reply.reward}포인트를 받았어요`] : []),
      ...(now > level ? [`이제 ${LEVELS[now]!.title}예요. 속 이야기가 열렸어요`] : []),
      ...reply.awards.map((a) => `업적 달성: ${a.title}${a.points ? ` +${a.points}` : ""}${a.itemName ? `, ${a.itemName}` : ""}`),
    ]);
    if (reply.awards.length) onPoints();
  };
  const act = async (action: FolkAction, said: string) => {
    setBusy(true);
    try {
      show(await visit(action));
      setText(said);
      if (action.kind === "deliver" || action.kind === "gift") onPoints();
    } catch (error) {
      setNotes([(error as Error).message]);
    } finally {
      setBusy(false);
      setMenu("main");
    }
  };

  // 오늘 처음 만났으면 인사한다. 개발 모드에서 두 번 불려도 한 번만 보낸다.
  useEffect(() => {
    if (told.current.greeted) return;
    told.current.greeted = true;
    if (!status.met.includes(resident.id)) visit({ kind: "greet", resident: resident.id }).then(show, (error: Error) => setNotes([error.message]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // 창이 열리거나 차림표가 바뀌면 첫 단추에 초점을 두어 자판만으로도 이어 갈 수 있다.
  useEffect(() => { choices.current?.querySelector<HTMLElement>("button, a")?.focus({ preventScroll: true }); }, [menu]);

  // 누른 단추가 잠기거나 사라지는 동안에는 초점이 창 밖에 있다. 그때 누른 Esc도 받는다.
  const escape = useEffectEvent((e: KeyboardEvent) => { if (e.key === "Escape" && !document.querySelector("dialog:modal")) onClose(); });
  useEffect(() => {
    const listen = (e: KeyboardEvent) => escape(e);
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, []);

  const tell = (from: readonly string[], key: "line" | "secret") => { setText(from[told.current[key]++ % from.length]!); setNotes([]); };
  const throwHand = (mine: number) => {
    const theirs = anyHand(), result = beats(mine, theirs);
    setText(`${HANDS[theirs]}! ${result > 0 ? "이런, 제가 졌네요. 한 번 더 해요!" : result < 0 ? "제가 이겼어요! 다시 도전할래요?" : "비겼네요. 마음이 통했나 봐요!"}`);
    setNotes([`나는 ${HANDS[mine]}, ${withJosa(resident.name, "은", "는")} ${HANDS[theirs]}`]);
  };
  const give = (gift: GiftId) => void act({ kind: "gift", resident: resident.id, gift },
    resident.likes === gift ? `${GIFTS[gift]}! 제가 정말 좋아하는 거예요. 어떻게 알았어요?` : `${withJosa(GIFTS[gift], "이", "가")} 생겼네요. 고마워요, 잘 간직할게요.`);

  return (
    <section className={styles.talk} role="dialog" aria-label={`${withJosa(resident.name, "과", "와")} 나누는 대화`}>
      <div className={styles.portrait}><AvatarPreview items={resident.look} scale={4} view="tile" animated /></div>
      <div className={styles.body}>
        <header>
          <h2>{resident.name}</h2>
          <span>{resident.role}</span>
          <p className={styles.bond} data-level={level}>{LEVELS[level]!.title}<meter min={0} max={next?.from ?? hearts} value={hearts} aria-label="친밀도" />{next ? `${hearts} / ${next.from}` : hearts}</p>
        </header>
        <Speech key={text} text={text} />
        {asking && receiver && menu === "main" && (
          <p className={styles.ask}><b>부탁</b> {whereIs(receiver)}에 있는 {receiver.name}에게 {withJosa(asking.parcel, "을", "를")} 전해 주세요.</p>
        )}
        {waiting && menu === "main" && <p className={styles.ask}><b>전할 물건</b> {findResident(waiting.giver)?.name}의 {waiting.parcel}</p>}
        <p className={styles.notes} role="status">{notes.join(" · ")}</p>
        <div ref={choices} className={styles.choices}>
          {menu === "main" && (
            <>
              {waiting && <button type="button" data-main disabled={busy} onClick={() => void act({ kind: "deliver", resident: resident.id }, `${withJosa(waiting.parcel, "을", "를")} 여기까지 가져다줬군요. 정말 고마워요!`)}>물건 전하기</button>}
              {asking && <button type="button" data-main disabled={busy} onClick={() => void act({ kind: "accept", resident: resident.id }, `고마워요! ${receiver!.name}에게 잘 부탁해요.`)}>부탁 들어주기</button>}
              <button type="button" onClick={() => tell(resident.lines, "line")}>이야기하기</button>
              {level > 0 && <button type="button" onClick={() => tell(resident.secrets.slice(0, level), "secret")}>속 이야기 듣기</button>}
              {resident.play === "rps" && <button type="button" onClick={() => { setMenu("rps"); setText("좋아요, 가위바위보! 안 내면 지는 거예요."); setNotes([]); }}>가위바위보</button>}
              {resident.play === "fortune" && <button type="button" onClick={() => { setText(status.fortune); setNotes(["오늘의 운세는 내일 바뀌어요"]); }}>오늘의 운세</button>}
              {status.gifted.includes(resident.id) ? <button type="button" disabled>선물은 내일 또</button> : <button type="button" onClick={() => setMenu("gift")}>선물하기</button>}
              {resident.link && <Link href={resident.link.href}>{resident.link.label}</Link>}
              <button type="button" data-quiet onClick={onClose}>다음에 봐요</button>
            </>
          )}
          {menu === "rps" && HANDS.map((hand, i) => <button key={hand} type="button" onClick={() => throwHand(i)}>{hand}</button>)}
          {menu === "gift" && (Object.keys(GIFTS) as GiftId[]).map((id) => <button key={id} type="button" disabled={busy} onClick={() => give(id)}>{GIFTS[id]} <small>{GIFT_PRICE}포인트</small></button>)}
          {menu !== "main" && <button type="button" data-quiet onClick={() => setMenu("main")}>돌아가기</button>}
        </div>
      </div>
    </section>
  );
}
