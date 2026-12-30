// @vitest-environment jsdom

import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HomeEntrySequence, useHomeEntrySequence } from "@/components/home/HomeEntrySequence";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
}));

vi.mock("next/image", () => ({
  default: ({ alt, src }: { alt: string; src: string }) => <span role="img" aria-label={alt} data-src={src} />,
}));

/** Стенд-заменитель Hero: кнопка играет роль подтверждённого движения видео. */
function Probe() {
  const sequence = useHomeEntrySequence();
  return (
    <>
      <output data-testid="probe" data-content-visible={String(sequence.contentVisible)} />
      <button type="button" data-testid="reveal-video" onClick={sequence.reportVideoPlaying}>
        hero
      </button>
    </>
  );
}

function renderSequence() {
  return render(
    <HomeEntrySequence>
      <Probe />
    </HomeEntrySequence>,
  );
}

/** Заставка ещё на экране, а содержимое ещё закрыто от фокуса и скринридера. */
function bootLocked(container: HTMLElement) {
  const content = container.querySelector("[data-home-entry-content]");
  return {
    overlay: screen.queryByRole("progressbar", { name: "Загрузка сайта" }) !== null,
    inert: content?.hasAttribute("inert") ?? false,
    ariaHidden: content?.getAttribute("aria-hidden") === "true",
    contentVisible: screen.getByTestId("probe").getAttribute("data-content-visible") === "true",
  };
}

function advance(ms: number) {
  act(() => vi.advanceTimersByTime(ms));
}

function overlayPhase(container: HTMLElement) {
  return container.querySelector("[data-home-intro-phase]")?.getAttribute("data-home-intro-phase");
}

beforeEach(() => {
  vi.useFakeTimers();
  document.documentElement.style.removeProperty("overflow");
});

afterEach(() => {
  cleanup();
  document.documentElement.style.removeProperty("overflow");
  vi.useRealTimers();
});

describe("заставка главной", () => {
  it("блокирует прокрутку страницы под заставкой и восстанавливает прежнее значение", async () => {
    document.documentElement.style.overflow = "clip";
    const view = renderSequence();
    await act(async () => {});

    expect(document.documentElement.style.overflow).toBe("hidden");

    view.unmount();
    expect(document.documentElement.style.overflow).toBe("clip");
  });

  it("открывает страницу после заполнения и затухания круга, даже если видео не пошло", async () => {
    const view = renderSequence();
    await act(async () => {});

    expect(bootLocked(view.container)).toEqual({
      overlay: true,
      inert: true,
      ariaHidden: true,
      contentVisible: false,
    });

    advance(1_500);
    expect(overlayPhase(view.container)).toBe("ring-exit");
    expect(bootLocked(view.container).inert).toBe(true);

    advance(299);
    expect(overlayPhase(view.container)).toBe("ring-exit");
    advance(1);

    expect(overlayPhase(view.container)).toBeUndefined();
    expect(bootLocked(view.container)).toEqual({
      overlay: false,
      inert: false,
      ariaHidden: false,
      contentVisible: true,
    });
  });

  it("запоздалый старт видео не возвращает заставку", async () => {
    const view = renderSequence();
    await act(async () => {});
    advance(1_500);
    advance(300);
    act(() => screen.getByTestId("reveal-video").click());
    advance(2_000);

    expect(bootLocked(view.container)).toEqual({
      overlay: false,
      inert: false,
      ariaHidden: false,
      contentVisible: true,
    });
  });

  it("сохраняет полный показ круга и выпускает элементы после всех фаз видео", async () => {
    const view = renderSequence();
    await act(async () => {});
    act(() => screen.getByTestId("reveal-video").click());

    advance(1_499);
    expect(overlayPhase(view.container)).toBe("loading");
    advance(1);
    expect(overlayPhase(view.container)).toBe("ring-exit");
    advance(300);
    expect(overlayPhase(view.container)).toBe("video-entry");
    advance(300);
    expect(overlayPhase(view.container)).toBe("dimmed");
    advance(699);
    expect(overlayPhase(view.container)).toBe("dimmed");
    advance(1);
    expect(overlayPhase(view.container)).toBe("clearing");
    advance(300);
    expect(overlayPhase(view.container)).toBeUndefined();

    advance(799);
    expect(bootLocked(view.container)).toMatchObject({ inert: true, contentVisible: false });
    advance(1);
    expect(bootLocked(view.container)).toEqual({
      overlay: false,
      inert: false,
      ariaHidden: false,
      contentVisible: true,
    });
  });
});
