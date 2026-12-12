/**
 * Proje açıklaması: düz metinde elle yazılmış "•", "-" ve "*" satırlarını liste olarak okur.
 * Biçim işareti (markdown) gerekmez; kullanıcı yazdığı gibi görünür.
 */
export type DescriptionBlock = { type: "p"; text: string } | { type: "ul"; items: string[] };

const BULLET = /^[•\-*]\s+/;

const normalize = (text: string) =>
  text
    .replace(/\r\n?/g, "\n")
    // Satır içinde araya girmiş "•" işaretlerini yeni satıra ayır
    .replace(/[ \t]+•[ \t]*/g, "\n• ");

export function parseDescription(text: string): DescriptionBlock[] {
  const blocks: DescriptionBlock[] = [];
  for (const raw of normalize(text).split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const last = blocks[blocks.length - 1];
    if (BULLET.test(line)) {
      const item = line.replace(BULLET, "");
      if (last?.type === "ul") last.items.push(item);
      else blocks.push({ type: "ul", items: [item] });
    } else {
      blocks.push({ type: "p", text: line });
    }
  }
  return blocks;
}

/** Kart özeti: liste işaretlerinden önceki ilk cümle (uzunsa kelime sınırında kesilir) */
export function descriptionSummary(text: string, max = 160): string {
  const first = parseDescription(text).find((b) => b.type === "p");
  const source = first?.type === "p" ? first.text : (parseDescription(text)[0] as { items?: string[] } | undefined)?.items?.[0] ?? "";
  const sentence = source.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? source;
  if (sentence.length <= max) return sentence;
  const cut = sentence.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(" ") > 40 ? cut.lastIndexOf(" ") : max)}…`;
}
