import { Dock } from "@/ui/Dock";
import { PlazaWorld } from "@/world/PlazaWorld";
import styles from "./page.module.css";

export default function PlazaPage() {
  return (
    <main className={styles.plaza}>
      <PlazaWorld />
      <header className={styles.top}>
        <h1 className={styles.wordmark}>폴리랜드</h1>
        <div className={styles.guest}>
          <strong>손님으로 둘러보는 중</strong>
          <span>포인트와 기록은 로그인 기능이 열린 뒤부터 쌓여요</span>
        </div>
      </header>
      <div className={styles.bottom}>
        <p className={styles.hint}>
          <span className={styles.keys}>방향키나 WASD로 걷고, 문 앞에서 Enter로 들어가요</span>
          <span className={styles.touch}>바닥을 누르면 걸어가고, 간판을 누르면 들어가요</span>
        </p>
        <Dock current="/" />
      </div>
    </main>
  );
}
