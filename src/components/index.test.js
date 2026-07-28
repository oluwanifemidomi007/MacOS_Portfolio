import { describe, it, expect, vi } from "vitest";

// The barrel file re-exports Navbar/Welcome/Dock, whose own modules pull in
// gsap, react-tooltip, and dayjs. We only care that the re-export wiring is
// correct here, so the heavier dependencies are mocked to keep this a fast,
// isolated unit test of src/components/index.js.
vi.mock("@gsap/react", () => ({
  useGSAP: vi.fn(),
}));
vi.mock("gsap", () => ({
  default: { to: vi.fn(), killTweensOf: vi.fn() },
}));
vi.mock("react-tooltip", () => ({
  Tooltip: () => null,
}));
vi.mock("#constants", () => ({
  dockApps: [],
  navLinks: [],
  navIcons: [],
}));

import * as Components from "./index.js";
import NavbarDefault from "./Navbar";
import WelcomeDefault from "./Welcome";
import DockDefault from "./Dock";

describe("components/index.js", () => {
  it("exports exactly Navbar, Welcome, and Dock", () => {
    expect(Object.keys(Components).sort()).toEqual(
      ["Dock", "Navbar", "Welcome"].sort()
    );
  });

  it("re-exports the same component references as their source modules", () => {
    expect(Components.Navbar).toBe(NavbarDefault);
    expect(Components.Welcome).toBe(WelcomeDefault);
    expect(Components.Dock).toBe(DockDefault);
  });

  it("exposes each export as a function/component", () => {
    expect(typeof Components.Navbar).toBe("function");
    expect(typeof Components.Welcome).toBe("function");
    expect(typeof Components.Dock).toBe("function");
  });
});