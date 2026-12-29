import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "@/ui/Link";
import { getDb } from "@/db";
import { hasRole, requireUser } from "@/modules/auth/session";
import { findRoom } from "@/modules/yut/config";
import { MOVE_MS, THROW_MS } from "@/modules/yut/room";
import { playRoom } from "@/modules/yut/rooms";
import { getEquippedItems } from "@/modules/profile/profile";
import { SectionPage } from "@/ui/SectionPage";
import styles from "../yut.module.css";
import { Yard } from "./Yard";

type Props = { params: Promise<{ room: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> { return { title: `윷놀이 ${findRoom((await params).room)?.title ?? ""}` }; }

export default async function YardPage({ params }: Props) {
  const room = findRoom((await params).room);
  if (!room) notFound();
  const user = await requireUser(), db = getDb();
  const [start, items] = await Promise.all([playRoom(db, user, room.id, { kind: "look", step: -1, roster: -1 }), getEquippedItems(db, user.id)]);
  return (
    <SectionPage chat href="/arcade" title={`윷놀이 ${room.title}`} summary={room.tagline} icon="yut">
      <Link href="/yut" className={styles.back}>다른 마당 보기</Link>
      <Yard id={room.id} me={user.id} items={items} leads={hasRole(user, "moderator")} start={start} />
      <details className={styles.rules}>
        <summary>윷놀이 규칙</summary>
        <ul>
          <li>윷가락 넷 가운데 평평한 배가 보이는 수만큼 가요. 하나면 <b>도</b>(1칸), 둘이면 <b>개</b>(2칸), 셋이면 <b>걸</b>(3칸), 넷이면 <b>윷</b>(4칸), 하나도 없으면 <b>모</b>(5칸)예요.</li>
          <li>표시된 가락만 배가 보이면 <b>빽도</b>라서 한 칸 뒤로 가요. 말판에 말이 없으면 그냥 쉬어요.</li>
          <li>윷이나 모가 나오거나 상대 말을 잡으면 한 번 더 던져요. 여러 번 던졌으면 쓰는 차례는 마음대로예요.</li>
          <li>우리 말이 있는 칸에 닿으면 업고 함께 가요. 모서리와 한가운데에 딱 멈추면 다음에 지름길로 가요.</li>
          <li>참먹이(출발한 곳)를 지나야 말이 나요. 참먹이에 딱 멈추면 아직 난 것이 아니에요. 말을 모두 먼저 낸 편이 이겨요.</li>
          <li>편 안에서는 적게 던진 사람부터 차례가 오고, 한 번 더 던질 때는 다음 사람이 던져요. 이번 판에 못 던졌으면 다음 판에 먼저 던져요.</li>
          <li>던지는 시간은 {THROW_MS / 1000}초, 옮기는 시간은 {MOVE_MS / 1000}초예요. 지나면 저절로 진행하고, 두 번 연달아 놓치면 돌아올 때까지 차례를 건너뛰어요. 사람이 없는 편은 컴퓨터가 해요.</li>
        </ul>
      </details>
    </SectionPage>
  );
}
