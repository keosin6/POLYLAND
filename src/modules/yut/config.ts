/** games 표에 함께 넣어 운영실에서 여닫는다. */
export const YUT_ID = "yut";
export const ROOMS = [
  { id: "big", title: "큰마당", tagline: "다 함께 모이는 넓은 자리" },
  { id: "plum", title: "매화마당", tagline: "몇이서 오붓하게" },
  { id: "chrysanthemum", title: "국화마당", tagline: "몇이서 오붓하게" },
] as const;
export const findRoom = (id: string) => ROOMS.find((r) => r.id === id);
export const TEAMS = [
  { name: "홍팀", color: "#c1483c", light: "#ec8f78" },
  { name: "청팀", color: "#43639a", light: "#8fb0de" },
  { name: "황팀", color: "#c98f2e", light: "#f3cf78" },
  { name: "녹팀", color: "#4f7a46", light: "#9cc487" },
] as const;
export const TEAM_COUNTS = [2, 3, 4] as const;
/** 한 편의 말. 두 개면 빨리 끝난다. */
export const PIECE_COUNTS = [2, 4] as const;
export const MAX_MEMBERS = 60;
