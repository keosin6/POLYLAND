import { describe, expect, it } from "vitest";
import { withJosa } from "@/lib/josa";
import { findItem } from "@/modules/avatar/catalog";
import { OBSTACLES, SPOTS, zoneAt, ZONES } from "@/world/map";
import { blocked } from "@/world/movement";
import { FORTUNES, RESIDENTS } from "./catalog";
import { beats, ERRANDS_A_DAY, errandsOf, fortuneOf, levelOf } from "./rules";

describe("주민 목록", () => {
  it("id와 이름이 겹치지 않고, 모습은 모두 실제 아이템이거나 색이다", () => {
    expect(new Set(RESIDENTS.map((r) => r.id)).size).toBe(RESIDENTS.length);
    expect(new Set(RESIDENTS.map((r) => r.name)).size).toBe(RESIDENTS.length);
    for (const r of RESIDENTS) {
      for (const entry of r.look) expect(/^((skin|eyes|main|sub):)?#[0-9a-f]{6}$/.test(entry) || !!findItem(entry)?.part, `${r.name} ${entry}`).toBe(true);
      const slots = r.look.flatMap((id) => findItem(id)?.slot ?? []);
      expect(new Set(slots).size, r.name).toBe(slots.length);
      expect(slots, r.name).toEqual(expect.arrayContaining(["hair", "face", "outfit"]));
      if (r.link) expect(r.link.href, r.name).toMatch(/^\//);
    }
  });

  it("모든 지역에 네 명 이상 살고, 막힌 곳에 서거나 막힌 길을 지나지 않는다", () => {
    for (const zone of ZONES) expect(RESIDENTS.filter((r) => zoneAt(...r.path[0]!)?.id === zone.id).length, zone.title).toBeGreaterThanOrEqual(4);
    for (const { name, path } of RESIDENTS) path.forEach(([x, z], i) => {
      const [tx, tz] = path[(i + 1) % path.length]!;
      for (let t = 0; t <= 1; t += 0.02) expect(blocked(x + (tx - x) * t, z + (tz - z) * t, OBSTACLES), `${name} ${(x + (tx - x) * t).toFixed(1)},${(z + (tz - z) * t).toFixed(1)}`).toBe(false);
    });
  });

  it("문 앞을 막지 않고, 서 있는 자리가 서로 겹치지 않는다", () => {
    for (const { name, path } of RESIDENTS) if (path.length === 1) for (const { title, door } of SPOTS) expect(Math.hypot(path[0]![0] - door[0], path[0]![1] - door[1]), `${name}, ${title}`).toBeGreaterThan(1.8);
    RESIDENTS.forEach((a, i) => RESIDENTS.slice(i + 1).forEach((b) => expect(Math.hypot(a.path[0]![0] - b.path[0]![0], a.path[0]![1] - b.path[0]![1]), `${a.name}, ${b.name}`).toBeGreaterThan(2)));
  });
});

describe("규칙", () => {
  it("심부름은 사람과 날짜로 정해지고, 여섯 주민이 겹치지 않는다", () => {
    expect(errandsOf("a", "2027-01-04")).toEqual(errandsOf("a", "2027-01-04"));
    expect(errandsOf("a", "2027-01-04")).not.toEqual(errandsOf("a", "2027-01-05"));
    const givers = new Set<string>();
    for (let i = 0; i < 300; i++) {
      const errands = errandsOf(`user-${i}`, "2027-01-04");
      expect(errands).toHaveLength(ERRANDS_A_DAY);
      expect(new Set(errands.flatMap((e) => [e.giver, e.receiver])).size).toBe(ERRANDS_A_DAY * 2);
      errands.forEach((e) => givers.add(e.giver));
    }
    expect(givers.size).toBe(RESIDENTS.length);
  });

  it("운세, 친밀도 단계, 가위바위보, 조사", () => {
    expect(FORTUNES).toContain(fortuneOf("a", "2027-01-04"));
    expect([0, 3, 4, 12, 24, 25, 90].map(levelOf)).toEqual([0, 0, 1, 2, 2, 3, 3]);
    // 가위 0, 바위 1, 보 2
    expect([beats(1, 0), beats(2, 1), beats(0, 2), beats(0, 1), beats(2, 2)]).toEqual([1, 1, 1, -1, 0]);
    expect([withJosa("도넛", "을", "를"), withJosa("커피", "을", "를")]).toEqual(["도넛을", "커피를"]);
  });
});
