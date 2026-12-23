import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PULL_DISTANCE, STRIP_HEIGHT, pullProgress } from "@/lib/pull-to-refresh";
import { PullToRefresh } from "./pull-to-refresh";

const router = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const strip = () => document.querySelector<HTMLElement>(".ptr")!;

function drag(target: Element, dy: number, dx = 0) {
  fireEvent.touchStart(target, { touches: [{ clientX: 100, clientY: 100 }] });
  fireEvent.touchMove(target, { touches: [{ clientX: 100 + dx, clientY: 100 + dy }] });
}

describe("pullProgress", () => {
  it("reaches 1 at the pull distance and resists after it", () => {
    expect(pullProgress(-20)).toBe(0);
    expect(pullProgress(PULL_DISTANCE / 2)).toBe(0.5);
    expect(pullProgress(PULL_DISTANCE)).toBe(1);
    expect(pullProgress(PULL_DISTANCE * 10)).toBeLessThan(1.36);
  });
});

describe("PullToRefresh", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    router.refresh.mockClear();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    document.body.innerHTML = "";
  });

  it("refreshes after a full pull, then closes", () => {
    render(<PullToRefresh />);
    drag(document.body, PULL_DISTANCE + 10);
    expect(router.refresh).not.toHaveBeenCalled();
    fireEvent.touchEnd(document.body);
    expect(router.refresh).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("status")).toHaveTextContent("מרענן…");
    expect(strip().style.height).toBe(`${STRIP_HEIGHT}px`);

    act(() => vi.advanceTimersByTime(1100));
    expect(strip().dataset.phase).toBe("closing");
    act(() => vi.advanceTimersByTime(300));
    expect(strip().dataset.phase).toBe("idle");
    expect(strip().style.height).toBe("0px");
  });

  it("springs back without refreshing after a short pull", () => {
    render(<PullToRefresh />);
    drag(document.body, PULL_DISTANCE / 2);
    expect(strip().style.height).toBe(`${STRIP_HEIGHT / 2}px`);
    fireEvent.touchEnd(document.body);
    expect(strip().style.height).toBe("0px");
    expect(router.refresh).not.toHaveBeenCalled();
  });

  it("ignores sideways swipes and touches away from the top of the page", () => {
    render(<PullToRefresh />);
    drag(document.body, 200, 260);
    fireEvent.touchEnd(document.body);
    vi.stubGlobal("scrollY", 40);
    drag(document.body, 200);
    fireEvent.touchEnd(document.body);
    expect(router.refresh).not.toHaveBeenCalled();
  });

  it("does nothing while a dialog or the presentation is open", () => {
    render(
      <>
        <PullToRefresh />
        <div role="dialog" aria-modal="true" />
      </>,
    );
    drag(screen.getByRole("dialog"), 200);
    fireEvent.touchEnd(document.body);
    expect(router.refresh).not.toHaveBeenCalled();
  });
});
