import type { IconName } from "./PixelIcon";

export interface Destination {
  href: string;
  title: string;
  /** 좁은 메뉴에 쓰는 짧은 이름. */
  short?: string;
  icon: IconName;
  summary: string;
  /** 광장에서 건물 문 앞 위치. */
  door: readonly [x: number, z: number];
  /** 표지판 높이. */
  signY: number;
}

/** 메뉴, 광장의 건물, 표지판이 모두 이 목록에서 나온다. */
export const DESTINATIONS: readonly Destination[] = [
  { href: "/arcade", title: "오락실", icon: "arcade", summary: "미니게임을 고르고 기록에 도전하는 곳", door: [-8.4, -1.1], signY: 3.55 },
  { href: "/avatar", title: "의상실", icon: "avatar", summary: "내 캐릭터를 꾸미는 곳", door: [-4.9, -6.1], signY: 3.5 },
  { href: "/hall", title: "명예의 전당", short: "전당", icon: "hall", summary: "최고 기록과 랭킹이 걸리는 곳", door: [0, -6.4], signY: 4.3 },
  { href: "/collection", title: "도감 서고", short: "도감", icon: "collection", summary: "모은 아이템과 업적을 보관하는 곳", door: [4.9, -6.1], signY: 3.5 },
  { href: "/shop", title: "상점", icon: "shop", summary: "꾸미기 아이템을 사고 랜덤 상자를 여는 곳", door: [8.4, -1.1], signY: 3.55 },
];

export const profileHref = (nickname: string) => `/u/${encodeURIComponent(nickname)}`;
