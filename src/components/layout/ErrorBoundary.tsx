import React from "react";
import { RefreshCw, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui";
import { cn } from "@/lib/utils";

/** Kod parçası inmedi: yeni sürüm yayınlandı ya da bağlantı koptu (Vite/Chromium/Safari/Firefox iletileri) */
export const isChunkLoadError = (error: unknown): boolean => {
  if (!(error instanceof Error)) return false;
  return (
    error.name === "ChunkLoadError" ||
    /dynamically imported module|Importing a module script failed|error loading dynamically imported module|Failed to fetch/i.test(error.message)
  );
};

export interface ErrorBoundaryProps {
  children: React.ReactNode;
  /** "root": tüm uygulama (yönlendirici dışında da çalışır) · "page": tek sayfa, menü yerinde kalır */
  scope?: "root" | "page";
  /** Değişince sınır sıfırlanır (ör. adres): başka sayfaya geçince hata kartı kalmaz */
  resetKey?: string;
}

interface State {
  error: Error | null;
}

/**
 * Hata sınırı: bir bileşen hata verirse ekran beyaza düşmez, Türkçe bir kart çıkar.
 * Kod parçası yüklenemediyse "Sayfayı yenile" önerilir; diğer hatalarda "Yeniden dene".
 */
export class ErrorBoundary extends React.Component<ErrorBoundaryProps, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("[FikirHane] Yakalanan hata:", error, info.componentStack);
  }

  componentDidUpdate(prev: ErrorBoundaryProps) {
    if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: null });
  }

  private reset = () => this.setState({ error: null });

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    const chunk = isChunkLoadError(error);
    const root = this.props.scope === "root";

    return (
      <div className={cn("relative z-10 flex flex-1 items-center justify-center px-4 py-16", root && "min-h-screen")}>
        <section role="alert" className="glass-panel flex w-full max-w-md flex-col items-center rounded-panel px-6 py-10 text-center">
          <span className="relative z-10 mb-4 flex size-12 items-center justify-center rounded-tile bg-warning/10 text-warning">
            {chunk ? <RefreshCw className="size-6" aria-hidden="true" /> : <TriangleAlert className="size-6" aria-hidden="true" />}
          </span>
          <h1 className="relative z-10 font-display text-xl font-semibold tracking-heading text-foreground">
            {chunk ? "Sayfa yüklenemedi" : "Bu ekran açılırken bir sorun çıktı"}
          </h1>
          <p className="relative z-10 mt-2 max-w-measure-tight text-sm text-muted-foreground">
            {chunk
              ? "Uygulamanın yeni bir sürümü yayınlanmış ya da bağlantı kopmuş olabilir. Sayfayı yenilemek genellikle yeter."
              : "Verilerin güvende; yalnızca bu görünüm çizilemedi. Tekrar dene, düzelmezse ana sayfaya dön."}
          </p>
          <div className="relative z-10 mt-6 flex flex-wrap justify-center gap-2">
            {chunk || root ? (
              <Button variant="primary" leftIcon={<RefreshCw />} onClick={() => window.location.reload()}>
                Sayfayı yenile
              </Button>
            ) : (
              <Button variant="primary" onClick={this.reset}>
                Yeniden dene
              </Button>
            )}
            <Button variant="outline" onClick={() => window.location.assign("/dashboard")}>
              Panoma dön
            </Button>
          </div>
          {import.meta.env.DEV && (
            <pre className="relative z-10 mt-6 max-h-40 w-full overflow-auto rounded-tile bg-foreground/5 p-3 text-left text-caption text-muted-foreground">
              {error.message}
            </pre>
          )}
        </section>
      </div>
    );
  }
}
