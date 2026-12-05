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

/** Обещанный пользователю предел показа заставки. */
const BOOT_DEADLINE_MS = 1_500;

/** Стенд-заменитель Hero: кнопка играет роль подтверждённого движения видео. */
function Probe() {
  const sequence = useHomeEntrySequence();
  return (
    <>
      <output data-testid="probe" data-content-visible={String(sequence.contentVisible)} />
      <button type="button" data-testid="reveal-video" onClick={sequence.revealVideo}>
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

beforeEach(() => {
  vi.useFakeTimers();
  document.documentElement.style.removeProperty("overflow");
});

afterEach(() => {
  cleanup();
  document.documentElement.style.removeProperty("overflow");
  vi.useRealTimers();
});

describe("предел показа заставки главной", () => {
  it("блокирует прокрутку страницы под заставкой и восстанавливает прежнее значение", async () => {
    document.documentElement.style.overflow = "clip";
    const view = renderSequence();
    await act(async () => {});

    expect(document.documentElement.style.overflow).toBe("hidden");

    view.unmount();
    expect(document.documentElement.style.overflow).toBe("clip");
  });

  it("снимает заставку и inert не позже 1500 мс, даже если видео так и не пошло", async () => {
    const view = renderSequence();
    // `sequenceArmed` выставляется микрозадачей после монтирования.
    await act(async () => {});

    expect(bootLocked(view.container)).toEqual({
      overlay: true,
      inert: true,
      ariaHidden: true,
      contentVisible: false,
    });

    // Ни одного сигнала от видео за всё это время — сценарий «зависший поток».
    act(() => {
      vi.advanceTimersByTime(BOOT_DEADLINE_MS - 1);
    });
    expect(bootLocked(view.container).overlay).toBe(true);

    act(() => {
      vi.advanceTimersByTime(1);
    });

    // Ровно по дедлайну и одним шагом: overlay убран, inert/aria-hidden сняты,
    // boot завершён. Дополнительных внутренних фаз после дедлайна нет.
    expect(bootLocked(view.container)).toEqual({
      overlay: false,
      inert: false,
      ariaHidden: false,
      contentVisible: true,
    });
  });

  it("после дедлайна ничего не возвращает страницу за заставку", async () => {
    const view = renderSequence();
    await act(async () => {});
    act(() => {
      vi.advanceTimersByTime(BOOT_DEADLINE_MS);
    });

    act(() => {
      vi.advanceTimersByTime(2_000);
    });

    expect(bootLocked(view.container)).toEqual({
      overlay: false,
      inert: false,
      ariaHidden: false,
      contentVisible: true,
    });
  });

  it("показывает затемнённое видео с логотипом, затем 1,5 секунды только видео", async () => {
    const view = renderSequence();
    await act(async () => {});
    const overlay = () => view.container.querySelector("[data-home-intro-phase]");

    act(() => screen.getByTestId("reveal-video").click());
    expect(overlay()?.getAttribute("data-home-intro-phase")).toBe("dimmed");
    expect(bootLocked(view.container)).toMatchObject({ overlay: false, inert: true, contentVisible: false });

    act(() => vi.advanceTimersByTime(320));
    expect(overlay()?.getAttribute("data-home-intro-phase")).toBe("clearing");
    act(() => vi.advanceTimersByTime(360));
    expect(overlay()).toBeNull();

    act(() => vi.advanceTimersByTime(1_499));
    expect(bootLocked(view.container)).toMatchObject({ inert: true, contentVisible: false });
    act(() => vi.advanceTimersByTime(1));
    expect(bootLocked(view.container)).toEqual({
      overlay: false,
      inert: false,
      ariaHidden: false,
      contentVisible: true,
    });
  });
});
