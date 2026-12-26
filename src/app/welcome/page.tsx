import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { getCurrentUser } from "@/modules/auth/session";
import { pickNickname } from "@/modules/profile/profile";
import { WelcomeForm } from "./WelcomeForm";

export const metadata: Metadata = { title: "첫 입장" };

export default async function WelcomePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.status === "active") redirect("/");
  return <WelcomeForm nickname={await pickNickname(getDb(), user.id, user.name)} />;
}
