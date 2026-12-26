import type { Metadata } from "next";
import Link from "@/ui/Link";
import { getDb } from "@/db";
import { formatScore, GAME_CATALOG, modesOf } from "@/games/catalog";
import { requireUser } from "@/modules/auth/session";
import { getBests, getClosedGames } from "@/modules/runs/runs";
import { isIconName, PixelIcon } from "@/ui/PixelIcon";
import { SectionPage } from "@/ui/SectionPage";
import styles from "./arcade.module.css";

export const metadata: Metadata = { title: "오락실" };

export default async function ArcadePage() {
  const user = await requireUser();
  const [bests, closed] = await Promise.all([getBests(getDb(), user.id), getClosedGames(getDb())]);
  const live = GAME_CATALOG.filter((g) => g.status === "live");
  const planned = GAME_CATALOG.filter((g) => g.status === "planned");
  return (
    <SectionPage href="/arcade">
      <Link href="/duel" className={`${styles.casino} ${styles.duel}`}>
        <PixelIcon name="duel" size={48} />
        <span><strong>대결장</strong>체스, 장기, 오목, 오델로, 알까기. 조직원이나 AI와 1대1로 겨뤄요.</span>
      </Link>
      <Link href="/yut" className={`${styles.casino} ${styles.yut}`}>
        <PixelIcon name="yut" size={48} />
        <span><strong>윷놀이</strong>편을 갈라 다 함께 던져요. 혼자 와도 컴퓨터와 할 수 있어요.</span>
      </Link>
      <Link href="/casino" className={styles.casino}>
        <PixelIcon name="casino" size={48} />
        <span><strong>도박장</strong>크래시, 블랙잭, 섯다, 포커. 포인트 없이 연습도 할 수 있어요.</span>
      </Link>
      <ul className={styles.live}>
        {live.map((game) => {
          // 난이도가 여럿이면 기록이 있는 가장 어려운 난이도를 보여 준다.
          const mode = modesOf(game).findLast((m) => bests.some((b) => b.gameId === game.id && b.mode === m.id));
          const best = bests.find((b) => b.gameId === game.id && b.mode === mode?.id);
          return (
            <li key={game.id}>
              <Link href={`/arcade/${game.id}`}>
                {isIconName(game.id) && <PixelIcon name={game.id} size={72} />}
                <h2>{game.title}</h2>
                <p>{game.tagline}</p>
                <strong>{closed.has(game.id) ? "잠시 쉬는 중이에요" : best ? `${game.modes ? `${mode!.title} ` : ""}최고 ${formatScore(game, best.score)}` : "첫 기록에 도전해 보세요"}</strong>
              </Link>
            </li>
          );
        })}
      </ul>
      {planned.length > 0 && <section className={styles.planned}>
        <h2>준비 중인 게임</h2>
        <ul>{planned.map((game) => <li key={game.id}><b>{game.title}</b> {game.tagline}</li>)}</ul>
      </section>}
    </SectionPage>
  );
}
