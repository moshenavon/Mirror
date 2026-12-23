"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { LogoMark } from "@/components/logo-mark";
import { STRIP_HEIGHT, canStartPull, pullProgress } from "@/lib/pull-to-refresh";

/** "cancelled" springs back from a short pull; "closing" ends a refresh. */
type Phase = "idle" | "cancelled" | "refreshing" | "closing";

/** Fast refreshes still show the logo turning, instead of a flicker. */
const MIN_REFRESH_MS = 1100;
/** Stop showing the logo when the server does not answer. */
const MAX_REFRESH_MS = 12_000;
const CLOSE_MS = 300;
/** Finger travel (px) before a touch counts as a vertical or a sideways move. */
const SLOP = 3;

/**
 * Pull-to-refresh with the logo instead of the browser's spinner (which
 * `overscroll-behavior` in globals.css turns off). It is a strip in the page
 * flow, below the header, so the content moves without a transform – that
 * would break the `fixed` and `sticky` elements inside it.
 */
export function PullToRefresh() {
  const router = useRouter();
  const strip = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [isPending, startTransition] = useTransition();
  const startedAt = useRef(0);

  useEffect(() => {
    // Written straight to the element: this runs on every touch move.
    const show = (progress: number) => {
      strip.current?.style.setProperty("--pull", String(Math.min(progress, 1)));
      if (strip.current) strip.current.style.height = `${STRIP_HEIGHT * progress}px`;
    };

    if (phase === "refreshing") {
      show(1);
      const limit = setTimeout(() => setPhase("closing"), MAX_REFRESH_MS);
      return () => clearTimeout(limit);
    }
    if (phase === "closing" || phase === "cancelled") {
      if (strip.current) strip.current.style.height = "0px";
      const done = setTimeout(() => setPhase("idle"), CLOSE_MS);
      return () => clearTimeout(done);
    }

    // idle: follow the finger.
    let start: { x: number; y: number } | null = null;
    let pulling = false;
    let progress = 0;

    const onStart = (e: TouchEvent) => {
      if (e.touches.length > 1) return onCancel();
      const touch = e.touches[0];
      start = canStartPull(e.target) ? { x: touch.clientX, y: touch.clientY } : null;
    };
    const onMove = (e: TouchEvent) => {
      if (!start) return;
      const dx = e.touches[0].clientX - start.x;
      const dy = e.touches[0].clientY - start.y;
      if (!pulling) {
        if (Math.hypot(dx, dy) < SLOP) return;
        if (dy <= Math.abs(dx)) {
          start = null;
          return;
        }
        pulling = true;
      }
      // Keeps iOS from bouncing the page (or showing its own spinner) as well.
      if (e.cancelable) e.preventDefault();
      progress = pullProgress(dy);
      show(progress);
    };
    const onEnd = () => {
      if (pulling && progress >= 1) {
        startedAt.current = Date.now();
        setPhase("refreshing");
        startTransition(() => router.refresh());
      } else {
        onCancel();
      }
      start = null;
      pulling = false;
    };
    const onCancel = () => {
      if (pulling) setPhase("cancelled");
      start = null;
      pulling = false;
    };

    show(0);
    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchmove", onMove, { passive: false });
    window.addEventListener("touchend", onEnd);
    window.addEventListener("touchcancel", onCancel);
    return () => {
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onEnd);
      window.removeEventListener("touchcancel", onCancel);
    };
  }, [phase, router]);

  // The new data has arrived: close, but not before the minimum time.
  useEffect(() => {
    if (phase !== "refreshing" || isPending) return;
    const wait = Math.max(0, MIN_REFRESH_MS - (Date.now() - startedAt.current));
    const timer = setTimeout(() => setPhase("closing"), wait);
    return () => clearTimeout(timer);
  }, [phase, isPending]);

  return (
    <div ref={strip} className="ptr" data-phase={phase}>
      <LogoMark id="ptr" className="ptr-logo" irisClassName="ptr-iris" starClassName="ptr-star">
        <rect width="256" height="256" rx="56" fill="none" strokeWidth="5" className="stroke-primary/50" />
      </LogoMark>
      <span role="status" className="sr-only">
        {phase === "refreshing" ? "מרענן…" : ""}
      </span>
    </div>
  );
}
