import { notFound } from "next/navigation";
import { Studio } from "@/components/Studio";

/** Development only: photographs each tree on a transparent ground (npm run render:assets). */
export default function StudioPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <Studio />;
}
