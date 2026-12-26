import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isAuthConfigured } from "@/lib/env";
import { getCurrentUser } from "@/modules/auth/session";
import ui from "@/ui/controls.module.css";
import { PlazaWorld } from "@/world/PlazaWorld";
import { LoginButton } from "./LoginButton";
import styles from "./login.module.css";

export const metadata: Metadata = { title: "들어가기" };

const MESSAGES: Record<string, string> = {
  not_member: "조직 디스코드 서버에서 회원님을 찾지 못했어요. 서버에 가입한 계정인지 확인해 주세요.",
  missing_role: "조직원 역할이 아직 없어요. 운영진에게 역할을 받은 뒤 다시 들어와 주세요.",
  suspended: "이용이 정지된 계정이에요. 운영진에게 문의해 주세요.",
  unavailable: "디스코드 확인을 마치지 못했어요. 잠시 뒤 다시 시도해 주세요. 계속되면 운영진에게 알려 주세요.",
  access_denied: "디스코드에서 허용을 누르지 않아 들어오지 못했어요.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string | string[] }> }) {
  if (await getCurrentUser()) redirect("/");
  const { error } = await searchParams;
  const message = typeof error === "string" ? (Object.hasOwn(MESSAGES, error) ? MESSAGES[error] : "디스코드 확인을 마치지 못했어요. 잠시 뒤 다시 시도해 주세요.") : null;
  return (
    <main className={styles.login}>
      <PlazaWorld backdrop />
      <section className={styles.panel}>
        <h1>폴리랜드</h1>
        <p>근무를 마친 조직원이 쉬어 가는 광장이에요.</p>
        {message && <p className={ui.error} role="alert">{message}</p>}
        {isAuthConfigured() ? <LoginButton /> : <p className={ui.error} role="alert">디스코드 로그인이 아직 설정되지 않았어요. 서버 관리자는 README를 확인해 주세요.</p>}
        <small>조직원인지 확인하려고 디스코드 이름과 조직 서버에서 쓰는 별명, 역할만 읽어요. 이름은 폴리랜드 닉네임이 돼요. 이메일과 메시지는 보지 않아요.</small>
      </section>
    </main>
  );
}
