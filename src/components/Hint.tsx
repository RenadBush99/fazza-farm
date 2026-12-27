"use client";
import { useEffect, useState } from "react";
import { useGarden } from "@/garden/store";

/** One quiet line on how to move, gone at the first touch of the garden. */
export function Hint({ children }: { children?: string }) {
  const flat = useGarden((s) => s.failed);
  const [shown, setShown] = useState(true);
  useEffect(() => {
    const hide = (e: Event) => (e.target as HTMLElement).tagName === "CANVAS" && setShown(false);
    window.addEventListener("pointerdown", hide);
    const id = setTimeout(() => setShown(false), 9000);
    return () => {
      window.removeEventListener("pointerdown", hide);
      clearTimeout(id);
    };
  }, []);
  return (
    <p className="w-full pb-1.5 text-center transition-opacity duration-700" style={{ opacity: shown ? 1 : 0 }}>
      <span className="appear inline-block rounded-leaf bg-ink/75 px-4 py-2 text-[.9375rem] text-paper">{children ?? (flat ? "جهازك لا يعرض المشهد الحي، وكل الإهداءات في السجل" : "اسحب لتتجوّل، والمس شجرة لتقرأ إهداءها")}</span>
    </p>
  );
}
