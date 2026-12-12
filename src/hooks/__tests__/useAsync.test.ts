import { describe, expect, it } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { useAsync } from "../useAsync";

const deferred = <T,>() => {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

describe("useAsync", () => {
  it("yükleniyor → başarılı", async () => {
    const { result } = renderHook(() => useAsync(async () => 42, []));
    expect(result.current.isLoading).toBe(true);
    await waitFor(() => expect(result.current.status).toBe("success"));
    expect(result.current.data).toBe(42);
  });

  it("hata durumunu tutar, reload yeniden dener", async () => {
    let calls = 0;
    const { result } = renderHook(() =>
      useAsync(async () => {
        calls += 1;
        if (calls === 1) throw new Error("ağ yok");
        return "tamam";
      }, [])
    );
    await waitFor(() => expect(result.current.status).toBe("error"));
    act(() => result.current.reload());
    await waitFor(() => expect(result.current.data).toBe("tamam"));
  });

  it("bağımlılık değişince eski isteğin sonucu yok sayılır", async () => {
    const first = deferred<string>();
    const second = deferred<string>();
    const { result, rerender } = renderHook(({ id }) => useAsync(() => (id === 1 ? first.promise : second.promise), [id]), {
      initialProps: { id: 1 },
    });
    rerender({ id: 2 });
    second.resolve("yeni");
    await waitFor(() => expect(result.current.data).toBe("yeni"));
    first.resolve("eski");
    await new Promise((r) => setTimeout(r, 0));
    expect(result.current.data).toBe("yeni");
  });

  it("enabled false iken istek atmaz", () => {
    let called = false;
    const { result } = renderHook(() =>
      useAsync(
        async () => {
          called = true;
        },
        [],
        { enabled: false }
      )
    );
    expect(called).toBe(false);
    expect(result.current.status).toBe("idle");
  });
});
