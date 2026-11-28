/** Görev kodu öneki: proje adının ilk harfleri ("Split-Ease: Adisyon" → "SE") */
export const taskPrefix = (title: string): string => {
  const words = title
    .split(/[\s:\-–—_/]+/)
    .map((w) => w.replace(/[^\p{L}\p{N}]/gu, ""))
    .filter(Boolean);
  const letters = words.slice(0, 2).map((w) => w[0]).join("");
  return (letters || "PR").toLocaleUpperCase("tr");
};

/** "BP-07" — numara sunucuda verilir (proje içi sıra) */
export const taskCode = (projectTitle: string, task: { number: number }) =>
  `${taskPrefix(projectTitle)}-${String(task.number).padStart(2, "0")}`;
