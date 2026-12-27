"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { Close } from "./icons";

/**
 * A sheet of paper beside the garden (below it on phones). Never a full-screen
 * modal: the tree being talked about stays in view and explorable.
 */
export function Panel({ label, onClose, children, tall = false, solo = false }: { label: string; onClose?: () => void; children: ReactNode; tall?: boolean; /** No header on this page to keep clear of. */ solo?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  // iOS slides the keyboard over fixed elements; lift the paper to sit on top of it.
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const fit = () => {
      const el = ref.current;
      if (!el) return;
      const hidden = window.innerHeight - vv.height - vv.offsetTop;
      const lift = vv.scale === 1 && hidden > 90 && window.innerWidth < 640;
      el.style.bottom = lift ? `${hidden + 8}px` : "";
      el.style.maxHeight = lift ? `${vv.height - 16}px` : "";
    };
    vv.addEventListener("resize", fit);
    vv.addEventListener("scroll", fit);
    return () => {
      vv.removeEventListener("resize", fit);
      vv.removeEventListener("scroll", fit);
    };
  }, []);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    ref.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close.current?.();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      if (before?.isConnected) before.focus({ preventScroll: true });
    };
  }, []);
  return (
    <div
      ref={ref} role="dialog" aria-label={label} tabIndex={-1}
      className={`paper rise quiet-scroll pointer-events-auto fixed inset-x-2.5 bottom-[max(.625rem,env(safe-area-inset-bottom))] z-30 rounded-leaf-lg p-5 outline-none sm:inset-x-auto sm:start-8 sm:bottom-auto sm:w-[25rem] sm:p-7 ${solo ? "max-h-[88dvh] sm:top-1/2 sm:max-h-[94dvh] sm:[translate:0_-50%]" : tall ? "max-h-[84dvh] sm:top-32 sm:max-h-[calc(100dvh-9rem)]" : "max-h-[58dvh] sm:top-1/2 sm:max-h-[calc(100dvh-16rem)] sm:[translate:0_-44%]"}`}
    >
      {onClose && (
        <button className="round absolute end-3 top-3 z-10" onClick={onClose} aria-label="إغلاق"><Close /></button>
      )}
      {children}
    </div>
  );
}
