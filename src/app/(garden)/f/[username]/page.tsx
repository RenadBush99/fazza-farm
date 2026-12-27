import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { FarmScreen } from "@/components/FarmScreen";
import { USERNAME } from "@/lib/text";
import { store } from "@/server/store";

type Props = { params: Promise<{ username: string }>; searchParams: Promise<{ tree?: string; new?: string }> };

const load = cache(async (raw: string) => {
  const username = decodeURIComponent(raw).toLowerCase();
  return USERNAME.test(username) ? store.findFarm(username) : null;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const farm = await load((await params).username);
  if (!farm) return { title: "مزرعة غير موجودة" };
  const description = `أهدِ ${farm.ownerName} شجرة تحمل اسمك وكلماتك، وتبقى تنمو في ${farm.name}.`;
  return {
    title: farm.name,
    description,
    openGraph: { title: farm.name, description, url: `/f/${farm.username}`, images: [{ url: "/share.jpg", width: 1200, height: 630 }] },
  };
}

export default async function FarmPage({ params, searchParams }: Props) {
  const [farm, me, query] = await Promise.all([load((await params).username), store.me().catch(() => null), searchParams]);
  if (!farm) notFound();
  const { ownerId, ...visible } = farm;
  return (
    <FarmScreen
      farm={visible}
      isOwner={me?.id === ownerId}
      mine={me ? (me.username ?? "") : null}
      localOnly={store.mode === "local"}
      openTree={query.tree}
      isNew={query.new === "1"}
    />
  );
}
