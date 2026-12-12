import { useCallback, useEffect, useRef, useState, type DependencyList } from "react";

export type AsyncStatus = "idle" | "loading" | "success" | "error";

export interface AsyncState<T> {
  data: T | undefined;
  error: unknown;
  status: AsyncStatus;
  /** İlk yükleme ya da bağımlılık değişimi sonrası yükleniyor */
  isLoading: boolean;
  /** Aynı isteği yeniden çalıştırır (hata kartındaki "Tekrar dene") */
  reload: () => void;
  /** Sunucuya gitmeden veriyi değiştirir (iyimser güncelleme, "daha fazla" ekleme) */
  setData: (update: T | ((prev: T | undefined) => T)) => void;
}

/**
 * Sayfaların ortak veri çekme kancası: yükleniyor / hata / yeniden dene ve iptal tek yerde.
 * Bağımlılık değişince eski isteğin sonucu yok sayılır (yarış olmaz); bileşen kalkınca istek iptal edilir.
 *
 *   const profile = useAsync((signal) => profileService.getProfileByUsername(username), [username]);
 *   const projects = useAsync(() => profileService.getUserPublicProjects(id!), [id], { enabled: !!id });
 */
export function useAsync<T>(
  fn: (signal: AbortSignal) => Promise<T>,
  deps: DependencyList,
  options: { enabled?: boolean } = {}
): AsyncState<T> {
  const enabled = options.enabled ?? true;
  const [state, setState] = useState<{ data: T | undefined; error: unknown; status: AsyncStatus }>({
    data: undefined,
    error: null,
    status: enabled ? "loading" : "idle",
  });
  const [attempt, setAttempt] = useState(0);
  const fnRef = useRef(fn);
  fnRef.current = fn;

  useEffect(() => {
    if (!enabled) {
      setState((s) => (s.status === "idle" ? s : { ...s, status: "idle" }));
      return;
    }
    const controller = new AbortController();
    setState((s) => ({ data: s.data, error: null, status: "loading" }));
    fnRef.current(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setState({ data, error: null, status: "success" });
      },
      (error: unknown) => {
        if (!controller.signal.aborted) setState((s) => ({ data: s.data, error, status: "error" }));
      }
    );
    return () => controller.abort();
    // Bağımlılıklar çağırandan gelir (useEffect ile aynı sözleşme)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, attempt, ...deps]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  const setData = useCallback((update: T | ((prev: T | undefined) => T)) => {
    setState((s) => ({
      ...s,
      data: typeof update === "function" ? (update as (prev: T | undefined) => T)(s.data) : update,
    }));
  }, []);

  return { ...state, isLoading: state.status === "loading", reload, setData };
}
