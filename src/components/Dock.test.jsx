import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";
import Dock from "./Dock";
import gsap from "gsap";

const mockDockApps = [
  { id: "finder", name: "Portfolio", icon: "finder.png", canOpen: true },
  { id: "safari", name: "Articles", icon: "safari.png", canOpen: true },
  { id: "trash", name: "Archive", icon: "trash.png", canOpen: false },
];

vi.mock("#constants", () => ({
  get dockApps() {
    return mockDockApps;
  },
}));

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

vi.mock("react-tooltip", () => ({
  Tooltip: ({ id, place, className }) => (
    <div
      data-testid="mock-tooltip"
      data-id={id}
      data-place={place}
      className={className}
    />
  ),
}));

// Helper to stub getBoundingClientRect with predictable values for pointer math
const setRect = (el, { left = 0, width = 0 } = {}) => {
  el.getBoundingClientRect = () => ({
    left,
    width,
    top: 0,
    right: left + width,
    bottom: 0,
    height: 40,
    x: left,
    y: 0,
    toJSON() {},
  });
};

describe("Dock", () => {
  beforeEach(() => {
    gsap.to.mockClear();
    gsap.killTweensOf.mockClear();
  });

  it("renders a section with the dock id", () => {
    const { container } = render(<Dock />);
    expect(container.querySelector("section#dock")).toBeInTheDocument();
  });

  it("renders one button per app with the correct aria-label", () => {
    render(<Dock />);
    mockDockApps.forEach(({ name }) => {
      expect(screen.getByRole("button", { name })).toBeInTheDocument();
    });
  });

  it("renders each icon image with the correct src", () => {
    const { container } = render(<Dock />);
    mockDockApps.forEach(({ icon }) => {
      const img = container.querySelector(`img[src="images/${icon}"]`);
      expect(img).toBeInTheDocument();
    });
  });

  it("disables buttons for apps where canOpen is false", () => {
    render(<Dock />);
    expect(screen.getByRole("button", { name: "Archive" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Portfolio" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Articles" })).toBeEnabled();
  });

  it("applies the opacity-60 class to the image only when the app cannot be opened", () => {
    render(<Dock />);
    const enabledImg = screen.getByRole("button", { name: "Portfolio" }).querySelector("img");
    const disabledImg = screen.getByRole("button", { name: "Archive" }).querySelector("img");
    expect(enabledImg.className).not.toContain("opacity-60");
    expect(disabledImg.className).toContain("opacity-60");
  });

  it("adds react-tooltip data attributes with the app name and delay", () => {
    render(<Dock />);
    const button = screen.getByRole("button", { name: "Portfolio" });
    expect(button).toHaveAttribute("data-tooltip-id", "dock-tooltip");
    expect(button).toHaveAttribute("data-tooltip-content", "Portfolio");
    expect(button).toHaveAttribute("data-tooltip-delay-show", "150");
  });

  it("renders a single Tooltip bound to the dock icons", () => {
    render(<Dock />);
    const tooltip = screen.getByTestId("mock-tooltip");
    expect(tooltip).toHaveAttribute("data-id", "dock-tooltip");
    expect(tooltip).toHaveAttribute("data-place", "top");
    expect(tooltip).toHaveClass("tooltip");
  });

  it("does not throw when clicking an enabled icon (toggleApp is currently a no-op)", () => {
    render(<Dock />);
    const button = screen.getByRole("button", { name: "Portfolio" });
    expect(() => fireEvent.click(button)).not.toThrow();
    // toggleApp is a stub, so it should not trigger any gsap animation itself
    expect(gsap.to).not.toHaveBeenCalled();
  });

  it("does not throw when clicking a disabled icon", () => {
    render(<Dock />);
    const button = screen.getByRole("button", { name: "Archive" });
    expect(() => fireEvent.click(button)).not.toThrow();
  });

  it("animates icons with gsap.to on pointermove, with intensity based on distance to the pointer", () => {
    const { container } = render(<Dock />);
    const dockContainer = container.querySelector(".dock-container");
    const icons = container.querySelectorAll(".dock-icon");

    setRect(dockContainer, { left: 0, width: 300 });
    icons.forEach((icon, i) => setRect(icon, { left: i * 50, width: 40 }));

    fireEvent.pointerMove(dockContainer, { clientX: 20 });

    // Closest icon (index 0, center at 20) should scale up the most
    expect(gsap.to).toHaveBeenCalledWith(
      icons[0],
      expect.objectContaining({
        scale: 1.25,
        y: -15,
        duration: 0.2,
        ease: "power1.out",
      })
    );

    // Farther icon (index 2, center at 120) should scale up less than the closest icon
    const farCall = gsap.to.mock.calls.find(([target]) => target === icons[2]);
    expect(farCall[1].scale).toBeLessThan(1.25);
    expect(farCall[1].scale).toBeGreaterThanOrEqual(1);
  });

  it("resets all icons to scale 1 and y 0 on pointerleave", () => {
    const { container } = render(<Dock />);
    const dockContainer = container.querySelector(".dock-container");
    const icons = container.querySelectorAll(".dock-icon");

    fireEvent.pointerLeave(dockContainer);

    icons.forEach((icon) => {
      expect(gsap.to).toHaveBeenCalledWith(
        icon,
        expect.objectContaining({
          scale: 1,
          y: 0,
          duration: 0.3,
          ease: "power1.out",
        })
      );
    });
  });

  it("removes pointer event listeners on unmount so no further animation is triggered", () => {
    const { container, unmount } = render(<Dock />);
    const dockContainer = container.querySelector(".dock-container");

    unmount();
    gsap.to.mockClear();

    // Dispatching directly on the detached node should be a no-op after cleanup
    fireEvent.pointerMove(dockContainer, { clientX: 20 });
    fireEvent.pointerLeave(dockContainer);

    expect(gsap.to).not.toHaveBeenCalled();
  });
});