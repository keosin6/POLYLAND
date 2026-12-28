import { getDb } from "@/db";
import { requireUser } from "@/modules/auth/session";
import { getRaid } from "@/modules/casino/raids";
import { getEquippedItems } from "@/modules/profile/profile";
import { MeProvider } from "./Me";
import { RaidGuard } from "./raid/RaidGuard";

/** 도박장의 모든 화면에서 경찰 출동을 맞는다. 창을 닫았다 돌아와도 끝나지 않은 출동이 이어진다. */
export default async function CasinoLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser(), db = getDb();
  const [raid, items] = await Promise.all([getRaid(db, user.id), getEquippedItems(db, user.id)]);
  return <MeProvider name={user.nickname ?? ""} items={items}>{children}<RaidGuard start={raid} items={items} /></MeProvider>;
}
