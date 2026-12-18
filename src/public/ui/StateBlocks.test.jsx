import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { EmptyState, ErrorState, SkeletonGrid } from "./StateBlocks";
import PosterFallback from "../three/PosterFallback";
import { I18nProvider } from "../../i18n/I18nContext";

describe("Public UI state blocks & Care Core fallback", () => {
  it("renders accessible loading skeleton cards", () => {
    render(<SkeletonGrid count={3} />);
    expect(screen.getByRole("status")).toBeInTheDocument();
  });

  it("renders ErrorState with working retry action without showing empty results copy", () => {
    const onRetry = vi.fn();
    render(<ErrorState title="Could not load specialists" message="Server unavailable" onRetry={onRetry} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Could not load specialists");
    fireEvent.click(screen.getByRole("button"));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/0 doctors/i)).toBeNull();
  });

  it("renders EmptyState with clear CTA link", () => {
    render(
      <MemoryRouter>
        <EmptyState title="No matches" description="Clear filters" actionLabel="Reset" actionTo="/doctors" />
      </MemoryRouter>,
    );
    expect(screen.getByRole("link", { name: "Reset" })).toHaveAttribute("href", "/doctors");
  });

  it("renders accessible static PosterFallback with aria-hidden for missing WebGL / reduced motion", () => {
    render(
      <I18nProvider>
        <PosterFallback stage="hero" />
      </I18nProvider>,
    );
    const poster = screen.getByTestId("care-core-poster");
    expect(poster).toHaveAttribute("aria-hidden", "true");
    expect(poster).toHaveAttribute("data-stage", "hero");
  });
});
