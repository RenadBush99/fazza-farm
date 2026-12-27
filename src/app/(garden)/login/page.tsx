import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginScreen } from "@/components/AccountScreens";
import { showcaseGarden } from "@/garden/showcase";
import { store } from "@/server/store";

export const metadata: Metadata = { title: "الدخول إلى مزرعتك" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ confirm?: string }> }) {
  const me = await store.me().catch(() => null);
  if (me) redirect(me.username ? `/f/${me.username}` : "/create");
  return <LoginScreen garden={showcaseGarden()} confirmFailed={(await searchParams).confirm === "failed"} mode={store.mode} />;
}
