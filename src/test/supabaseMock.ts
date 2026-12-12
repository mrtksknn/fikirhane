import { vi } from "vitest";

/**
 * Zincirlenebilir Supabase sorgu taklidi: .from(...).update(...).eq(...) gibi her çağrı aynı nesneyi döner,
 * `await` edildiğinde verilen sonucu verir. Testte `result` değiştirilerek senaryo kurulur.
 */
export function createSupabaseMock() {
  const state: { result: { data?: unknown; error?: unknown; count?: number | null } } = {
    result: { data: null, error: null, count: null },
  };
  const calls: { method: string; args: unknown[] }[] = [];

  const chain: Record<string, unknown> = {};
  const record =
    (method: string) =>
    (...args: unknown[]) => {
      calls.push({ method, args });
      return chain;
    };
  for (const m of ["from", "select", "insert", "update", "delete", "eq", "order", "single", "maybeSingle", "in", "limit"]) {
    chain[m] = record(m);
  }
  chain.then = (resolve: (v: unknown) => unknown, reject?: (e: unknown) => unknown) =>
    Promise.resolve({ data: null, error: null, count: null, ...state.result }).then(resolve, reject);

  const rpc = vi.fn(async (fn: string, args: unknown) => {
    calls.push({ method: "rpc", args: [fn, args] });
    return { data: null, error: null, ...state.result };
  });

  return {
    state,
    calls,
    supabase: { from: chain.from as (t: string) => typeof chain, rpc, auth: { getUser: vi.fn() } },
  };
}
