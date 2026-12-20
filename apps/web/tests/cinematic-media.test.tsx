import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { CinematicMedia } from "@/features/marketing/cinematic-media";
import { arrival, type Media } from "@/lib/media-manifest";

const movie: Media = {
  ...arrival.lake,
  type: "video",
  duration: 5,
  desktopSource: { mp4: "/test-wide.mp4", webm: "/test-wide.webm" },
  mobileSource: { mp4: "/test-small.mp4" },
};

let visibility: (fraction: number) => void;
beforeEach(() => {
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(cb: (events: { intersectionRatio: number }[]) => void) {
        visibility = (intersectionRatio) =>
          act(() => cb([{ intersectionRatio }]));
      }
      observe() {}
      disconnect() {}
    },
  );
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.mocked(window.matchMedia).mockClear();
  vi.unstubAllGlobals();
});

it("loads only on entry, pauses offscreen and keeps the poster on failure", () => {
  vi.spyOn(HTMLMediaElement.prototype, "canPlayType").mockReturnValue(
    "probably",
  );
  const { container } = render(<CinematicMedia item={movie} />);
  const video = container.querySelector("video")!;
  expect(video).not.toHaveAttribute("src");
  visibility(0.2);
  expect(video.play).not.toHaveBeenCalled();
  visibility(0.3);
  expect(video).toHaveAttribute("src", "/test-wide.webm");
  expect(video.play).toHaveBeenCalledTimes(1);
  fireEvent.loadedData(video);
  fireEvent.playing(video);
  fireEvent.click(screen.getByRole("button", { name: "Tạm dừng phim" }));
  visibility(1);
  expect(video.play).toHaveBeenCalledTimes(1);
  fireEvent.pause(video);
  fireEvent.click(screen.getByRole("button", { name: "Phát phim" }));
  visibility(1);
  expect(video.play).toHaveBeenCalledTimes(2);
  vi.mocked(video.pause).mockClear();
  visibility(0);
  expect(video.pause).toHaveBeenCalled();
  fireEvent.error(video);
  expect(container.querySelector("video")).toBeNull();
  expect(screen.getByRole("img")).toHaveAttribute("src", movie.poster);
});

it("chooses the small MP4 at the mobile breakpoint", () => {
  vi.mocked(window.matchMedia)
    .mockReturnValueOnce({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    } as unknown as MediaQueryList)
    .mockReturnValueOnce({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    } as unknown as MediaQueryList);
  const { container } = render(<CinematicMedia item={movie} />);
  visibility(1);
  expect(container.querySelector("video")).toHaveAttribute(
    "src",
    "/test-small.mp4",
  );
});

it("leaves the source detached for reduced motion", () => {
  vi.mocked(window.matchMedia).mockReturnValueOnce({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  } as unknown as MediaQueryList);
  const { container } = render(<CinematicMedia item={movie} />);
  visibility(1);
  expect(container.querySelector("video")).not.toHaveAttribute("src");
  expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
});
