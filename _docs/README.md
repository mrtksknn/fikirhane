# _docs

Projenin kalıcı belgeleri ve Supabase betikleri. Repoya girenler ve girmeyenler aşağıda.

## Repoda

| Dosya | Ne için |
|---|---|
| `components-guide.md` | Bileşenlerin kullanımı |
| `css-rules.md` | Stil kuralları (`scripts/check-styles.mjs` ile denetlenir) |
| `mvp-plan.md` | MVP kapsamı ve sırası |
| `tasarim-yenileme-plani.md` | Arayüz yenileme planı |
| `supabase_README.md` | Betiklerin hangi sırayla çalıştırılacağı |
| `supabase_*.sql` | Şema, RLS ve RPC betikleri |
| `tests/*_checks.sql` | Betiklerden sonra çalıştırılan SQL kontrolleri |

Tasarım kararlarının asıl kaynağı kökteki `DESIGN.md` ve `PRODUCT.md` dosyalarıdır.

## Repoda değil (`.gitignore`)

| Dosya | Neden |
|---|---|
| `ai-workflow.md`, `awesome-design.md`, `architecture.md`, `fikirhane-proje-kaydi.md` | Yapay zekâ ile çalışırken tutulan bir kerelik notlar |
| `denetim-listesi.html` | Aralık 2026 denetiminin çalışma listesi; maddeleri artık uygulamadaki FikirHane projesinde görev olarak duruyor |

Yeni bir belge eklerken: ekip için kalıcıysa repoya, kişisel ya da bir kerelikse `.gitignore`'daki listeye.
