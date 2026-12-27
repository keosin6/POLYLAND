import type { Metadata } from "next";
import Link from "@/ui/Link";
import { getDb } from "@/db";
import { requireUser } from "@/modules/auth/session";
import { ROOMS, TEAMS } from "@/modules/yut/config";
import { getRooms, isYutOpen } from "@/modules/yut/rooms";
import { Pixels } from "@/ui/Pixels";
import { SectionPage } from "@/ui/SectionPage";
import { HORSE, horseColors } from "./art";
import styles from "./yut.module.css";

export const metadata: Metadata = { title: "윷놀이" };

export default async function YutPage() {
  const user = await requireUser(), db = getDb();
  const [rooms, open] = await Promise.all([getRooms(db, user.id), isYutOpen(db)]);
  return (
    <SectionPage href="/arcade" title="윷놀이" summary="편을 갈라 던지고, 업고, 잡고. 혼자 와도 컴퓨터와 할 수 있어요" icon="yut">
      {!open && <p className={styles.note}>윷놀이는 지금 쉬는 중이에요. 이미 시작한 판은 끝까지 할 수 있어요.</p>}
      <ul className={styles.rooms}>
        {ROOMS.map((room, i) => {
          const now = rooms.find((r) => r.id === room.id)!;
          return (
            <li key={room.id}>
              <Link href={`/yut/${room.id}`} data-big={room.id === "big" || undefined}>
                <span>{TEAMS.slice(0, i ? 2 : 4).map((t) => <Pixels key={t.name} rows={HORSE} size={i ? 48 : 64} colors={horseColors(t)} />)}</span>
                <h2>{room.title}</h2>
                <p>{room.tagline}</p>
                <strong>{now.mine ? "내 자리로 돌아가기" : now.people ? `${now.people}명 ${now.playing ? "놀이 중" : "모이는 중"}` : "비어 있어요"}</strong>
              </Link>
            </li>
          );
        })}
      </ul>
      <p className={styles.note}>포인트를 걸지 않는 놀이예요. 들어가서 구경만 해도 되고, 한 마당에 60명까지 편에 들 수 있어요.</p>
    </SectionPage>
  );
}
