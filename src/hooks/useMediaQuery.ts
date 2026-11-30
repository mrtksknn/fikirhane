import { useEffect, useState } from "react";

/** CSS medya sorgusu eşleşiyor mu (canlı izler) — ör. "(pointer: coarse)" */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => typeof window !== "undefined" && window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const update = () => setMatches(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [query]);
  return matches;
}

/** Tablet: dokunmatik ve en az 768px (yatay iPad laptop genişliğinde olduğu için genişlik tek başına yetmez) */
export const TABLET_QUERY = "(min-width: 768px) and (pointer: coarse)";

/** Telefon: 768px altı (Panom'da "Bugün" akışı, görev ayrıntısı alttan panel) */
export const PHONE_QUERY = "(max-width: 767px)";
