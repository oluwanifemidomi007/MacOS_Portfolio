import { render, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";
import Welcome from "./Welcome";
import gsap from "gsap";

vi.mock("@gsap/react", () => ({
  useGSAP: (callback, deps) => {
    React.useEffect(() => callback(), deps);
  },
}));

vi.mock("gsap", () => ({
  default: {
    to: vi.fn(),
    killTweensOf: vi.fn(),
  },
}));

const SUBTITLE_TEXT = "Hey, I'm Oluwanifemi! Welcome to my";
const TITLE_TEXT = "Portfolio";

const setRect = (el, { left = 0, width = 0 } = {}) => {
  el.getBoundingClientRect = () => ({
    left,
    width,
    top: 0,
    right: left + width,
    bottom: 0,
    height: 20,
    x: left,
    y: 0,
    toJSON() {},
  });
};

describe("Welcome", () => {
  beforeEach(() => {
    gsap.to.mockClear();
    gsap.killTweensOf.mockClear();
  });

  it("renders the subtitle text split into one span per character", () => {
    const { container } = render(<Welcome />);
    const subtitle = container.querySelector("#welcome > p");
    const spans = subtitle.querySelectorAll("span");
    expect(spans.length).toBe(SUBTITLE_TEXT.length);
    expect(subtitle.textContent).toBe(SUBTITLE_TEXT);
  });

  it("renders the title text split into one span per character with the smaller/updated class", () => {
    const { container } = render(<Welcome />);
    const title = container.querySelector("#welcome > h1");
    const spans = title.querySelectorAll("span");
    expect(spans.length).toBe(TITLE_TEXT.length);
    expect(title.textContent).toBe(TITLE_TEXT);
    spans.forEach((span) => {
      expect(span.className).toBe("text-9xl italic font-georama");
    });
  });

  it("uses the updated text-2xl subtitle class (regression for text-3xl -> text-2xl change)", () => {
    const { container } = render(<Welcome />);
    const subtitle = container.querySelector("#welcome > p");
    const spans = subtitle.querySelectorAll("span");
    spans.forEach((span) => {
      expect(span.className).toBe("text-2xl font-georama");
      expect(span.className).not.toContain("text-3xl");
    });
  });

  it("gives space characters 'pre' whiteSpace and other characters 'normal'", () => {
    const { container } = render(<Welcome />);
    const subtitle = container.querySelector("#welcome > p");
    const spans = subtitle.querySelectorAll("span");
    spans.forEach((span) => {
      if (span.textContent === " ") {
        expect(span.style.whiteSpace).toBe("pre");
      } else {
        expect(span.style.whiteSpace).toBe("normal");
      }
    });
  });

  it("initializes fontVariationSettings using each section's base weight", () => {
    const { container } = render(<Welcome />);
    const subtitleSpan = container.querySelector("#welcome > p span");
    const titleSpan = container.querySelector("#welcome > h1 span");
    expect(subtitleSpan.style.fontVariationSettings).toBe("'wght' 100");
    expect(titleSpan.style.fontVariationSettings).toBe("'wght' 400");
  });

  it("renders the small-screen notice", () => {
    const { container } = render(<Welcome />);
    expect(
      container.querySelector(".small-screen")?.textContent
    ).toContain("This Portfolio is designed for desktop/tablet screens only.");
  });

  it("animates the closest title letter to the max weight (900) on mousemove", () => {
    const { container } = render(<Welcome />);
    const title = container.querySelector("#welcome > h1");
    const letters = title.querySelectorAll("span");

    setRect(title, { left: 0, width: 200 });
    letters.forEach((letter, i) => setRect(letter, { left: i * 20, width: 15 }));

    fireEvent.mouseMove(title, { clientX: 7.5 });

    expect(gsap.to).toHaveBeenCalledWith(
      letters[0],
      expect.objectContaining({
        fontVariationSettings: "'wght' 900",
        duration: 0.25,
        ease: "power2.out",
      })
    );

    const farCall = gsap.to.mock.calls.find(
      ([target]) => target === letters[letters.length - 1]
    );
    const farWeight = Number(
      farCall[1].fontVariationSettings.replace("'wght' ", "")
    );
    expect(farWeight).toBeLessThan(900);
    expect(farWeight).toBeGreaterThanOrEqual(400);
  });

  it("resets all title letters to the base weight (400) with a 0.3s duration on mouseleave", () => {
    const { container } = render(<Welcome />);
    const title = container.querySelector("#welcome > h1");
    const letters = title.querySelectorAll("span");

    fireEvent.mouseLeave(title);

    letters.forEach((letter) => {
      expect(gsap.to).toHaveBeenCalledWith(
        letter,
        expect.objectContaining({
          fontVariationSettings: "'wght' 400",
          duration: 0.3,
          ease: "power2.out",
        })
      );
    });
  });

  it("resets all subtitle letters to the base weight (100) with a 0.3s duration on mouseleave", () => {
    const { container } = render(<Welcome />);
    const subtitle = container.querySelector("#welcome > p");
    const letters = subtitle.querySelectorAll("span");

    fireEvent.mouseLeave(subtitle);

    letters.forEach((letter) => {
      expect(gsap.to).toHaveBeenCalledWith(
        letter,
        expect.objectContaining({
          fontVariationSettings: "'wght' 100",
          duration: 0.3,
          ease: "power2.out",
        })
      );
    });
  });

  it("kills gsap tweens for both letter groups and removes listeners on unmount", () => {
    const { container, unmount } = render(<Welcome />);
    const titleLetters = container.querySelectorAll("#welcome > h1 span");
    const subtitleLetters = container.querySelectorAll("#welcome > p span");

    unmount();

    expect(gsap.killTweensOf).toHaveBeenCalledTimes(2);
    const killedLengths = gsap.killTweensOf.mock.calls.map(
      ([nodeList]) => nodeList.length
    );
    expect(killedLengths).toContain(titleLetters.length);
    expect(killedLengths).toContain(subtitleLetters.length);
  });

  it("does not animate after unmount since listeners are cleaned up", () => {
    const { container, unmount } = render(<Welcome />);
    const title = container.querySelector("#welcome > h1");

    unmount();
    gsap.to.mockClear();

    fireEvent.mouseMove(title, { clientX: 7.5 });
    fireEvent.mouseLeave(title);

    expect(gsap.to).not.toHaveBeenCalled();
  });
});