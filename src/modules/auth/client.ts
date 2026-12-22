async function post(path: string, body: unknown) {
  const response = await fetch(`/api/auth${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (response.status === 429) throw new Error("시도가 너무 잦아요. 1분 뒤에 다시 눌러 주세요.");
  if (!response.ok) throw new Error("서버에 연결하지 못했어요. 잠시 뒤 다시 눌러 주세요.");
  return response.json() as Promise<{ url?: string }>;
}

export async function signInWithDiscord() {
  const { url } = await post("/sign-in/social", { provider: "discord", callbackURL: "/", errorCallbackURL: "/login", disableRedirect: true });
  if (!url) throw new Error("디스코드로 이동하지 못했어요. 다시 눌러 주세요.");
  location.assign(url);
}

export async function signOut() {
  await post("/sign-out", {});
  // 이전 회원의 화면이 캐시에 남지 않도록 문서를 새로 연다.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  location.assign("/login");
}
