import type { Metadata } from "next";
import { GAME_CATALOG } from "@/games/catalog";
import { SectionPage } from "@/ui/SectionPage";
import styles from "./arcade.module.css";

export const metadata: Metadata = { title: "오락실" };

export default function ArcadePage() {
  const genres = [...new Set(GAME_CATALOG.map((g) => g.genre))];
  return (
    <SectionPage href="/arcade">
      <p className={styles.intro}>게임 {GAME_CATALOG.length}종을 준비하고 있어요. 2048, 지뢰찾기, 반응속도 테스트가 가장 먼저 열려요.</p>
      {genres.map((genre) => (
        <section key={genre} className={styles.genre}>
          <h2>{genre}</h2>
          <ul>
            {GAME_CATALOG.filter((g) => g.genre === genre).map((game) => (
              <li key={game.id}>
                <h3>{game.title}</h3>
                <p>{game.tagline}</p>
                {game.status === "planned" && <span>준비 중</span>}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </SectionPage>
  );
}
