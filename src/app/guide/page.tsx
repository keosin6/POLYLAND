import type { Metadata } from "next";
import Link from "@/ui/Link";
import { getDb } from "@/db";
import { requireUser } from "@/modules/auth/session";
import { getFirstSteps, type FirstSteps } from "@/modules/guide/guide";
import ui from "@/ui/controls.module.css";
import { SectionPage } from "@/ui/SectionPage";
import { restartGuide } from "./actions";
import styles from "./guide.module.css";

export const metadata: Metadata = { title: "처음 안내" };

const FIRST: readonly { id: keyof FirstSteps; title: string; text: string; href: string; go: string }[] = [
  { id: "attended", title: "출석하기", text: "하루에 한 번 포인트를 받아요. 이레를 이어서 오면 더 많이 줘요.", href: "/attendance", go: "출석하러 가기" },
  { id: "played", title: "게임 한 판 끝내기", text: "잘할수록 포인트를 더 받아요. 게임마다 하루에 받을 수 있는 포인트가 정해져 있어요.", href: "/arcade", go: "게임 고르기" },
  { id: "met", title: "주민과 인사하기", text: "이름표에 느낌표가 뜬 주민은 부탁이 있어요. 들어주면 포인트를 받아요.", href: "/", go: "광장으로 가기" },
  { id: "got", title: "새 아이템 얻기", text: "상점에서는 고른 것을 사고, 뽑기에서는 상자를 열어 얻어요. 얻은 것은 의상실에서 입어요.", href: "/gacha", go: "상자 구경하기" },
];

const PLACES: readonly [title: string, text: string, href: string][] = [
  ["오락실", "혼자 하는 게임과 다 함께 하는 윷놀이", "/arcade"],
  ["대결장", "체스, 장기, 오목 등을 조직원이나 AI와 1대1로", "/duel"],
  ["도박장", "섯다, 포커, 슬롯머신. 포인트를 걸지 않고 연습할 수도 있어요", "/casino"],
  ["의상실", "가진 아이템을 입고 머리와 옷 색 바꾸기", "/avatar"],
  ["명예의 전당", "게임별 순위와 업적 순위", "/hall"],
  ["도감 서고", "모은 아이템, 업적, 칭호", "/collection"],
  ["미션", "매일, 매주 새로 생기는 할 일과 보상", "/missions"],
  ["이벤트", "정해진 날에만 열리는 미션과 한정 선물", "/events"],
];

export default async function GuidePage() {
  const user = await requireUser(), steps = await getFirstSteps(getDb(), user.id), done = FIRST.filter((f) => steps[f.id]).length;
  return (
    <SectionPage href="/" title="처음 안내" summary="폴리랜드에서 무엇을 할 수 있는지 알려 드려요" icon="guide">
      <section className={styles.section} aria-label="먼저 해 볼 것">
        <h2>먼저 해 볼 것 <small>{done === FIRST.length ? "모두 해 봤어요" : `${done} / ${FIRST.length}`}</small></h2>
        <ol className={styles.first}>
          {FIRST.map((f) => (
            <li key={f.id} data-done={steps[f.id] || undefined}>
              <span role="img" aria-label={steps[f.id] ? "해 봤어요" : "아직이에요"} />
              <div><strong>{f.title}</strong><p>{f.text}</p></div>
              <Link href={f.href}>{f.go}</Link>
            </li>
          ))}
        </ol>
      </section>
      <section className={styles.section} aria-label="둘러볼 곳">
        <h2>둘러볼 곳</h2>
        <dl className={styles.places}>{PLACES.map(([title, text, href]) => <div key={href}><dt><Link href={href}>{title}</Link></dt><dd>{text}</dd></div>)}</dl>
      </section>
      <section className={styles.section} aria-label="자주 묻는 것">
        <h2>자주 묻는 것</h2>
        <details><summary>광장이 끊기거나 흐려요</summary><p>광장 오른쪽 위의 화질을 눌러 바꿔 보세요. 끊기면 낮음으로, 흐리면 높음으로 바꾸면 돼요.</p></details>
        <details><summary>닉네임을 바꾸고 싶어요</summary><p>조직 디스코드 서버의 별명을 바꾼 뒤 폴리랜드에서 나갔다가 다시 로그인하면 새 이름으로 바뀌어요.</p></details>
        <details><summary>옷에 붙은 게임 포인트 +%는 무엇인가요?</summary><p>특급과 한정 아이템은 2%, 신화 아이템은 6%씩, 입고 있는 동안 게임 보상을 더 받아요. 모두 더해 30%까지예요. 도박장, 대결, 출석, 미션에는 붙지 않아요.</p></details>
        <details><summary>소리를 줄이거나 끄고 싶어요</summary><p>화면 오른쪽 위의 소리를 누르면 효과음과 배경음악의 크기를 따로 바꾸거나 끌 수 있어요. 이 기기에만 저장돼요.</p></details>
        <details><summary>채팅은 어디서 하나요?</summary><p>광장과 건물 안, 대결장과 도박 탁자, 윷놀이 마당에서 왼쪽 아래의 채팅을 누르세요. 컴퓨터에서는 T를 눌러도 열려요. 모든 회원이 함께 보고, 글은 이레 뒤에 지워져요.</p></details>
        <details><summary>포인트로 무엇을 할 수 있나요?</summary><p>아이템을 사거나 상자를 열고, 주민에게 선물하고, 대결과 도박장에서 걸 수 있어요. 현금이나 게임 속 돈으로는 바꿀 수 없어요.</p></details>
        <details><summary>오류를 찾았거나 바라는 점이 있어요</summary><p><Link href="/suggestions">건의함</Link>에 적어 주세요. 운영자가 읽고 답장해요.</p></details>
      </section>
      <form action={restartGuide}><button type="submit" className={ui.secondary}>광장에서 안내 다시 보기</button></form>
    </SectionPage>
  );
}
