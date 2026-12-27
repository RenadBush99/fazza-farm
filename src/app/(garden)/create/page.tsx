import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CreateScreen } from "@/components/AccountScreens";
import { showcaseGarden } from "@/garden/showcase";
import { store } from "@/server/store";

export const metadata: Metadata = { title: "أنشئ مزرعتك" };

export default async function CreatePage() {
  const me = await store.me().catch(() => null);
  if (me?.username) redirect(`/f/${me.username}`);
  return <CreateScreen garden={showcaseGarden()} signedIn={!!me} mode={store.mode} />;
}
