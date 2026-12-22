import { getDb } from "@/db";
import { requireUser } from "@/modules/auth/session";
import { getBalance } from "@/modules/points/ledger";
import { getEquippedItems } from "@/modules/profile/profile";
import { Dock } from "@/ui/Dock";
import { SignOutButton } from "@/ui/SignOutButton";
import { PlazaWorld } from "@/world/PlazaWorld";
import styles from "./page.module.css";

export default async function PlazaPage() {
  const user = await requireUser();
  const [items, balance] = await Promise.all([getEquippedItems(getDb(), user.id), getBalance(getDb(), user.id)]);
  return (
    <main className={styles.plaza}>
      <PlazaWorld items={items} />
      <header className={styles.top}>
        <h1 className={styles.wordmark}>폴리랜드</h1>
        <div className={styles.player}>
          <div>
            <strong>{user.nickname}</strong>
            <span>{balance.toLocaleString("ko-KR")} 포인트</span>
          </div>
          <SignOutButton />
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
