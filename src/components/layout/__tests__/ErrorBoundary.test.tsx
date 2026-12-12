import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { ErrorBoundary, isChunkLoadError } from "../ErrorBoundary";

const Boom = ({ error }: { error: Error }) => {
  throw error;
};

describe("ErrorBoundary", () => {
  it("bileşen hatasında Türkçe kart ve Yeniden dene gösterir", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <ErrorBoundary scope="page">
        <Boom error={new Error("x")} />
      </ErrorBoundary>
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Bu ekran açılırken bir sorun çıktı");
    expect(screen.getByRole("button", { name: "Yeniden dene" })).toBeInTheDocument();
  });

  it("kod parçası inmediyse Sayfayı yenile önerir", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <ErrorBoundary scope="page">
        <Boom error={new TypeError("Failed to fetch dynamically imported module: /src/a.tsx")} />
      </ErrorBoundary>
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Sayfa yüklenemedi");
    expect(screen.getByRole("button", { name: /Sayfayı yenile/ })).toBeInTheDocument();
  });

  it("resetKey değişince hata kartı kalkar", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { rerender } = render(
      <ErrorBoundary scope="page" resetKey="/a">
        <Boom error={new Error("x")} />
      </ErrorBoundary>
    );
    rerender(
      <ErrorBoundary scope="page" resetKey="/b">
        <p>Yeni sayfa</p>
      </ErrorBoundary>
    );
    expect(screen.getByText("Yeni sayfa")).toBeInTheDocument();
  });
});

describe("isChunkLoadError", () => {
  it("tarayıcıların kod parçası iletilerini tanır", () => {
    expect(isChunkLoadError(new TypeError("Importing a module script failed."))).toBe(true);
    expect(isChunkLoadError(new Error("başka bir hata"))).toBe(false);
    expect(isChunkLoadError("metin")).toBe(false);
  });
});
