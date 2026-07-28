import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import App from "./App";

// Stub out the real components (Navbar/Welcome/Dock) so this test focuses
// purely on how App composes them, independent of their internal gsap/
// tooltip/dayjs behavior.
vi.mock("#components", () => ({
  Navbar: () => <div data-testid="navbar-stub">Navbar</div>,
  Welcome: () => <div data-testid="welcome-stub">Welcome</div>,
  Dock: () => <div data-testid="dock-stub">Dock</div>,
}));

describe("App", () => {
  it("renders Navbar, Welcome, and Dock inside a main element", () => {
    const { container } = render(<App />);
    const main = container.querySelector("main");

    expect(main).toBeInTheDocument();
    expect(screen.getByTestId("navbar-stub")).toBeInTheDocument();
    expect(screen.getByTestId("welcome-stub")).toBeInTheDocument();
    expect(screen.getByTestId("dock-stub")).toBeInTheDocument();
  });

  it("renders Navbar, Welcome, then Dock in that order (Dock added after Welcome)", () => {
    const { container } = render(<App />);
    const main = container.querySelector("main");
    const children = Array.from(main.children).map((el) =>
      el.getAttribute("data-testid")
    );

    expect(children).toEqual(["navbar-stub", "welcome-stub", "dock-stub"]);
  });
});