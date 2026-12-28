import { beforeStation, type Station } from "./parlors";

/** 놀고 돌아온 사람이 다시 서는 자리. 주소가 틀렸으면 문 앞이다. */
export function standAt(stations: readonly Station[], at: string | string[] | undefined) {
  const station = stations.find((s) => s.id === at);
  if (!station) return undefined;
  const [x, z] = beforeStation(station);
  return { x, z };
}
