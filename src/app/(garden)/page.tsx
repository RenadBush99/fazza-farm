import { HomeScreen } from "@/components/HomeScreen";
import { showcaseGarden } from "@/garden/showcase";
import { store } from "@/server/store";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const me = await store.me().catch(() => null);
  return <HomeScreen garden={showcaseGarden()} mine={me ? (me.username ?? "") : null} />;
}
