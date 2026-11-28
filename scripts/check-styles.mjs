#!/usr/bin/env node
/**
 * FikirHane stil denetimi — _docs/css-rules.md kurallarını mekanik olarak uygular.
 *
 *   npm run check:styles            → ihlal varsa çıkış kodu 1
 *   npm run check:styles -- --list  → eski (legacy) listedeki dosyaların ihlallerini de göster
 *
 * Kurallar
 *   R1  CSS dosyası yalnızca src/styles içinde olur.
 *   R2  CSS yalnızca main.tsx'ten (src/styles/index.css) yüklenir; font paketleri hariç.
 *   R3  Tailwind keyfi değer yok: text-[11px], rounded-[24px], bg-foreground/[0.06] ...
 *       (Keyfi seçici varyantı serbest: [&_svg]:size-4)
 *   R4  Satır içi style yalnızca CSS değişkeni taşır: style={{ "--fill": "40%" }}
 *   R5  Bileşende ham renk yok: #hex, rgb(), hsl(), oklch()
 *   R6  <style> etiketi yok.
 *
 * Bir satırı bilinçli olarak muaf tutmak için satır sonuna:  // style-ok: <neden>
 * Henüz taşınmamış eski dosyalar scripts/style-legacy.json içinde listelenir;
 * bir sayfa yeniden yazıldığında listeden çıkarılır (liste yalnızca küçülür).
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

const ROOT = process.cwd();
const SRC = join(ROOT, "src");
const STYLES_DIR = join(SRC, "styles");
const showLegacy = process.argv.includes("--list");

const legacy = new Set(
  JSON.parse(readFileSync(join(ROOT, "scripts", "style-legacy.json"), "utf8")).files
);

const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });

const rel = (p) => relative(ROOT, p).split(sep).join("/");

const RULES = [
  {
    id: "R3",
    // sınıf-adı-[değer] ya da renk/[opaklık]; önünde [ veya & olan seçici varyantları hariç
    re: /(?<![\w&\]\[])(?:[a-z0-9]+:)*-?[a-z][a-z0-9-]*(?:-\[[^\]\s"'`]+\]|\/\[[^\]\s"'`]+\])/g,
    msg: "Keyfi Tailwind değeri — tailwind.config.ts'e token ekleyin",
  },
  {
    id: "R4",
    re: /style=\{\{(?![^}]*["'[]--)[^}]*\}\}/g,
    msg: "Satır içi style yalnızca CSS değişkeni (--ad) taşıyabilir",
  },
  {
    id: "R5",
    re: /#[0-9a-fA-F]{3,8}\b(?=["'`\s;,)])|\b(?:rgba?|hsla?|oklch)\(/g,
    msg: "Ham renk — tokens.css değişkeni ya da Tailwind renk sınıfı kullanın",
  },
  { id: "R6", re: /<style[\s>]/g, msg: "<style> etiketi yasak — src/styles kullanın" },
];

const violations = [];
const legacyHits = new Map();

for (const file of walk(SRC)) {
  const r = rel(file);

  if (file.endsWith(".css")) {
    if (!file.startsWith(STYLES_DIR + sep)) {
      violations.push({ file: r, line: 1, id: "R1", msg: "CSS dosyası src/styles dışında", text: "" });
    }
    continue;
  }
  if (!/\.(tsx?|jsx?)$/.test(file)) continue;

  const lines = readFileSync(file, "utf8").split(/\r?\n/);
  lines.forEach((text, i) => {
    if (text.includes("style-ok:")) return;
    const trimmed = text.trim();
    // Yorum satırlarında örnek kod serbest
    if (trimmed.startsWith("//") || trimmed.startsWith("*") || trimmed.startsWith("/*")) return;

    const cssImport = text.match(/import\s+["']([^"']+\.css)["']/);
    if (cssImport && !(r === "src/main.tsx" && (cssImport[1] === "@/styles/index.css" || cssImport[1].startsWith("@fontsource")))) {
      violations.push({ file: r, line: i + 1, id: "R2", msg: "CSS yalnızca main.tsx → @/styles/index.css", text: trimmed });
    }

    for (const rule of RULES) {
      rule.re.lastIndex = 0;
      const found = text.match(rule.re);
      if (!found) continue;
      const hit = { file: r, line: i + 1, id: rule.id, msg: rule.msg, text: found.join(" ") };
      if (legacy.has(r)) {
        legacyHits.set(r, (legacyHits.get(r) ?? 0) + found.length);
        if (showLegacy) violations.push({ ...hit, legacy: true });
      } else {
        violations.push(hit);
      }
    }
  });
}

const blocking = violations.filter((v) => !v.legacy);

for (const v of violations) {
  const tag = v.legacy ? " (legacy)" : "";
  console.log(`${v.file}:${v.line}  ${v.id}${tag}  ${v.msg}\n    ${v.text}`);
}

const stale = [...legacy].filter((f) => !legacyHits.has(f));
if (stale.length) {
  console.log(`\nTemizlenmiş ya da silinmiş, legacy listesinden çıkarın:\n  ${stale.join("\n  ")}`);
}

const legacyTotal = [...legacyHits.values()].reduce((a, b) => a + b, 0);
console.log(
  `\nstil denetimi: ${blocking.length} ihlal · legacy: ${legacyHits.size} dosyada ${legacyTotal} eski kullanım`
);
process.exit(blocking.length || stale.length ? 1 : 0);
