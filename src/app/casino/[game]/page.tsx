import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDb } from "@/db";
import { requireUser } from "@/modules/auth/session";
import { getCasinoDay } from "@/modules/casino/bank";
import { casinoGame } from "@/modules/casino/config";
import { isQuick, quickGame, SYMBOLS, type QuickId } from "@/modules/casino/quick";
import { getStep } from "@/modules/casino/solo";
import { isStep, STEP_MAX, type StepId } from "@/modules/casino/steps";
import { getBalance } from "@/modules/points/ledger";
import { BackLink, type From } from "@/ui/BackLink";
import { SectionPage } from "@/ui/SectionPage";
import styles from "../casino.module.css";
import { Quick } from "./Quick";
import { Steps } from "./Steps";

interface Props { params: Promise<{ game: string }>; searchParams: From }
export async function generateMetadata({ params }: Props): Promise<Metadata> { return { title: casinoGame((await params).game)?.title ?? "도박장" }; }

const RULES: Record<QuickId | StepId, string[]> = {
  slots: [`세 개가 같으면 ${SYMBOLS.map((s) => `${s.title} ${s.triple}배`).join(", ")}를 받아요.`, `두 개가 같으면 ${SYMBOLS.map((s) => `${s.title} ${s.pair}배`).join(", ")}를 받아요. 1배는 본전이고 0.5배는 절반이에요.`],
  roulette: ["0부터 36까지 37칸 가운데 하나에 구슬이 멈춰요.", "숫자 하나는 36배, 12개 묶음은 3배, 나머지는 2배예요. 0이 나오면 숫자 0에 건 판만 맞아요."],
  dice: ["주사위 두 개를 굴려요. 합의 홀짝은 1.9배, 합이 7보다 낮거나 높으면 2.3배예요.", "합이 딱 7이거나 두 눈이 같으면 5.8배예요."],
  race: ["1등을 맞히면 이름 옆의 배수를 받아요.", "이길 확률은 토끼 35%, 고양이 25%, 강아지 20%, 오리 13%, 거북 7%예요."],
  plinko: ["구슬은 못에 닿을 때마다 왼쪽이나 오른쪽으로 똑같은 확률로 튀어요.", "가운데로 모이기 쉬워서 바깥 칸일수록 배수가 커요. 양 끝 20배는 500번에 한 번쯤이에요."],
  hilo: ["다음 카드가 지금 카드와 같거나 높을지, 같거나 낮을지 맞혀요. 2가 가장 낮고 A가 가장 높아요.", "맞힐 때마다 배수가 쌓이고, 언제든 받고 끝낼 수 있어요. 틀리면 건 포인트를 잃어요.", `${STEP_MAX}배에 닿으면 저절로 받아요.`],
  chests: ["상자 25개 가운데 함정이 숨어 있어요. 함정이 많을수록 배수가 빨리 커져요.", "하나 열 때마다 배수가 쌓이고, 언제든 받고 끝낼 수 있어요. 함정을 열면 건 포인트를 잃어요.", `${STEP_MAX}배에 닿으면 저절로 받아요.`],
};

export default async function CasinoGamePage({ params, searchParams }: Props) {
  const { game } = await params, about = casinoGame(game);
  if (!about || !(isQuick(game) || isStep(game))) notFound();
  const user = await requireUser(), db = getDb();
  const [round, balance, day] = await Promise.all([isStep(game) ? getStep(db, user.id, game) : null, getBalance(db, user.id), getCasinoDay(db, user.id)]);
  return (
    <SectionPage href="/casino" title={about.title} summary={about.tagline} icon={about.id}>
      <BackLink from={searchParams} home="/casino" at={about.id === "race" ? "yard" : about.id} title="도박장" className={styles.back} />
      {isStep(game) ? <Steps game={game} start={round} balance={balance} left={day.left} /> : <Quick game={game} balance={balance} left={day.left} />}
      <details className={styles.rules}>
        <summary>규칙</summary>
        <ul>
          {RULES[game].map((rule) => <li key={rule}>{rule}</li>)}
          <li>평균으로 {isQuick(game) ? quickGame(game).back : 96}%를 돌려받아요. 결과는 서버가 정해요.</li>
        </ul>
      </details>
    </SectionPage>
  );
}
