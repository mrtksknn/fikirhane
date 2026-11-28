import { lazy, Suspense, useEffect } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { AppShell, AuroraBackground, Footer, GuestHeader, PageFallback } from "./components/layout";
// Giriş sayfası ana pakette: misafirin ilk ekranı beklemeden açılır
import { LoginPage } from "./pages/login";
import { AuthUser, AppPage } from "@/types";

// Diğer sayfalar ilk ziyarette ayrı parça olarak yüklenir (kod bölme)
const DashboardPage = lazy(() => import("./pages/dashboard").then((m) => ({ default: m.DashboardPage })));
const ExplorePage = lazy(() => import("./pages/explore").then((m) => ({ default: m.ExplorePage })));
const ProjectsPage = lazy(() => import("./pages/projects/ProjectsPage").then((m) => ({ default: m.ProjectsPage })));
const ProjectDetailPage = lazy(() => import("./pages/project-detail").then((m) => ({ default: m.ProjectDetailPage })));
const ProfilePage = lazy(() => import("./pages/profile/ProfilePage").then((m) => ({ default: m.ProfilePage })));
const MyProfileRedirect = lazy(() => import("./pages/profile/ProfilePage").then((m) => ({ default: m.MyProfileRedirect })));
import { useAuth } from "./context";
import { BrandMark, ToastContainer } from "./components/ui";
import { useGlassSpotlight } from "./hooks";

export type { AppPage };

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as [number, number, number, number];

/** Sayfa kimliği → adres. Proje detayı /projects/:projectId ile açılır. */
export const PAGE_PATHS: Record<Exclude<AppPage, "project-detail">, string> = {
  login: "/login",
  register: "/register",
  dashboard: "/dashboard",
  explore: "/explore",
  projects: "/projects",
  profile: "/profile",
};

/** Adresten sayfa kimliğini çıkarır (/projects/:id → projects) */
const pageFromPath = (pathname: string): AppPage => {
  const first = `/${pathname.split("/")[1] || ""}`;
  const match = (Object.keys(PAGE_PATHS) as (keyof typeof PAGE_PATHS)[]).find((k) => PAGE_PATHS[k] === first);
  return match ?? "login";
};

/**
 * Giriş sonrası dönülecek adres. Yalnızca uygulama içi yollar kabul edilir
 * ("//evil.com" gibi açık yönlendirmeler ve giriş sayfalarının kendisi elenir).
 */
const safeReturnPath = (from: unknown): string => {
  if (typeof from !== "string" || !from.startsWith("/") || from.startsWith("//")) return PAGE_PATHS.dashboard;
  if (from.startsWith(PAGE_PATHS.login) || from.startsWith(PAGE_PATHS.register)) return PAGE_PATHS.dashboard;
  return from;
};

/** Tanımlı adresler; diğerleri ana sayfaya döner (animasyon dışında, döngüsüz) */
const KNOWN_PATH = /^\/(?:login|register|dashboard|explore|projects(?:\/[^/]+)?|profile|u\/[a-z0-9_]{1,40})?\/?$/i;

export default function App() {
  const { user, isLoading, logout } = useAuth();
  const reduceMotion = useReducedMotion();
  const location = useLocation();
  const navigate = useNavigate();
  useGlassSpotlight();

  const currentPage = pageFromPath(location.pathname);
  const returnTo = safeReturnPath((location.state as { from?: unknown } | null)?.from);

  // Yol değişince başa kaydır; sekme değişimi (?tab=) kaydırmaz
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  const handleNavigate = (page: string) => {
    const path = PAGE_PATHS[page as keyof typeof PAGE_PATHS];
    navigate(path ?? PAGE_PATHS.dashboard);
  };

  const handleAuthSuccess = (authUser?: AuthUser) => {
    if (authUser) navigate(returnTo, { replace: true });
  };

  const handleLogout = async () => {
    await logout();
    navigate(PAGE_PATHS.login, { replace: true });
  };

  const authPage = (mode: "login" | "register") => (
    <LoginPage authMode={mode} onNavigate={handleNavigate} onSuccess={handleAuthSuccess} />
  );

  // Giriş ↔ kayıt aynı sayfanın iki hali: geçiş sayfa içinde yapılır
  const pageKey = currentPage === "login" || currentPage === "register" ? "auth" : location.pathname;

  // İlk yüklemede oturum kontrolü yapılırken yüklenme ekranı
  if (isLoading) {
    return (
      <div className="relative min-h-screen text-foreground flex items-center justify-center overflow-hidden">
        <AuroraBackground />
        <motion.div
          initial={{ opacity: 0, scale: 0.94, filter: "blur(8px)" }}
          animate={{ opacity: 1, scale: 1, filter: "blur(0px)", transitionEnd: { filter: "none" } }}
          transition={{ duration: 0.6, ease: EASE_OUT_EXPO }}
          className="relative z-10 flex flex-col items-center gap-4 px-8 py-7 rounded-sheet glass-panel"
          role="status"
        >
          <motion.span
            animate={reduceMotion ? undefined : { scale: [1, 1.08, 1] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
            className="inline-flex"
          >
            <BrandMark className="size-12 rounded-2xl" />
          </motion.span>
          <span className="text-sm font-medium text-muted-foreground">Oturum doğrulanıyor…</span>
        </motion.div>
      </div>
    );
  }

  // Yönlendirmeler sayfa geçiş animasyonunun DIŞINDA, tek yerde yapılır.
  // (İçeride olursa çıkış animasyonundaki eski sayfa <Navigate>'i tekrar tekrar
  //  çalıştırır → "Maximum update depth exceeded".)
  const onAuthPage = location.pathname === PAGE_PATHS.login || location.pathname === PAGE_PATHS.register;
  if (!KNOWN_PATH.test(location.pathname)) {
    return <Navigate to="/" replace />;
  }
  if (!user && !onAuthPage) {
    // Misafir: girişe, geldiği adres saklanır (giriş sonrası oraya döner)
    const from = location.pathname === "/" ? undefined : location.pathname + location.search;
    return <Navigate to={PAGE_PATHS.login} replace state={from ? { from } : undefined} />;
  }
  if (user && (onAuthPage || location.pathname === "/")) {
    return <Navigate to={returnTo} replace />;
  }

  // Sayfa geçişi: eski sayfa bulanıklaşarak çekilir, yenisi netleşerek gelir
  const routes = (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={pageKey}
        className="flex flex-1 flex-col"
        initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 18, filter: "blur(10px)" }}
        // Animasyon bitince filter/transform kalkar: içerideki fixed modallar
        // sayfa sarmalayıcısına değil, ekrana göre konumlanır.
        animate={
          reduceMotion
            ? { opacity: 1 }
            : { opacity: 1, y: 0, filter: "blur(0px)", transitionEnd: { filter: "none", transform: "none" } }
        }
        exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -10, filter: "blur(6px)" }}
        transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
      >
        {/* Çıkış animasyonu sırasında eski sayfa eski adresle kalır */}
        <Suspense fallback={<PageFallback />}>
          <Routes location={location}>
            <Route path="/login" element={authPage("login")} />
            <Route path="/register" element={authPage("register")} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/explore" element={<ExplorePage />} />
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/projects/:projectId" element={<ProjectDetailPage />} />
            <Route path="/profile" element={<MyProfileRedirect />} />
            <Route path="/u/:username" element={<ProfilePage />} />
          </Routes>
        </Suspense>
      </motion.div>
    </AnimatePresence>
  );

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden text-foreground">
      {/* Canlı aurora arka plan (tokens.css → --aurora-*) */}
      <AuroraBackground />

      {/* Üst bildirimler */}
      <ToastContainer />

      {user ? (
        // Giriş yapmış: sol cam menü (masaüstü) / üst + alt çubuk (mobil)
        <AppShell user={user} onLogout={handleLogout}>
          {routes}
        </AppShell>
      ) : (
        // Misafir: üst çubuk + giriş/kayıt + alt bilgi
        <>
          <GuestHeader />
          <main className="relative z-10 flex flex-1 flex-col justify-center">{routes}</main>
          <Footer />
        </>
      )}
    </div>
  );
}
