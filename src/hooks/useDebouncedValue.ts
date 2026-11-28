import { useEffect, useState } from "react";

/** Değer `delay` ms boyunca değişmezse güncellenir (ör. yazarken her tuşta istek atmamak için) */
export function useDebouncedValue<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}
