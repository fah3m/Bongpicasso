import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { MotionConfig } from "motion/react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Preloader } from "./components/Preloader";
import { StitchLine } from "./components/StitchLine";
import { Header } from "./components/Header";
import { Hero } from "./components/Hero";
import { MarqueeBand } from "./components/MarqueeBand";
import { MadeByHand } from "./components/MadeByHand";
import { RouteTransition } from "./components/RouteTransition";
import { CartProvider } from "./components/CartContext";
import CartDrawer, { CartFab } from "./components/CartDrawer";

gsap.registerPlugin(ScrollTrigger);

const MenuOverlay = lazy(() =>
  import("./components/MenuOverlay").then((m) => ({ default: m.MenuOverlay })),
);
const ProcessSection = lazy(() => import("./components/ProcessSection"));
const NewPiecesSection = lazy(() => import("./components/NewPiecesSection"));
const NotesSection = lazy(() => import("./components/NotesSection"));
const CredentialsSection = lazy(
  () => import("./components/CredentialsSection"),
);
const CommissionBand = lazy(() => import("./components/CommissionBand"));
const StayInLoop = lazy(() => import("./components/StayInLoop"));
const Footer = lazy(() => import("./components/Footer"));
const PiecesArchivePage = lazy(() => import("./components/PiecesArchivePage"));

export default function App() {
  const [theme, setTheme] = useState(() => {
    if (typeof document === "undefined") return "dark";
    return document.documentElement.getAttribute("data-theme") || "dark";
  });

  const [route, setRoute] = useState("home");
  const [routeTransitioning, setRouteTransitioning] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [themeFallbackWipe, setThemeFallbackWipe] = useState(false);

  const [curtainDone, setCurtainDone] = useState(() => {
    if (typeof window === "undefined") return true;
    try {
      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      const played = sessionStorage.getItem("ss-preloader-played") === "1";
      return reduced || played;
    } catch {
      return true;
    }
  });

  const lenisRef = useRef(null);
  const menuButtonRef = useRef(null);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("ss-theme", theme);
    } catch {
      // Storage unavailable.
    }
  }, [theme]);

  // Single shared ticker driving Lenis & ScrollTrigger
  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      return undefined;
    }

    const lenis = new Lenis({
      lerp: 0.1,
      smoothWheel: true,
      syncTouch: false,
    });
    lenisRef.current = lenis;

    const handleLenisScroll = () => ScrollTrigger.update();
    lenis.on("scroll", handleLenisScroll);

    const tick = (time) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    // Refresh ScrollTrigger once fonts and images finish settling
    let cancelled = false;
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) ScrollTrigger.refresh();
      });
    }
    const handleLoad = () => {
      if (!cancelled) ScrollTrigger.refresh();
    };
    window.addEventListener("load", handleLoad);

    return () => {
      cancelled = true;
      window.removeEventListener("load", handleLoad);
      gsap.ticker.remove(tick);
      lenis.off("scroll", handleLenisScroll);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Refresh ScrollTrigger when returning to home route after lazy sections render
  useEffect(() => {
    if (route === "home") {
      const id = window.setTimeout(() => ScrollTrigger.refresh(), 160);
      return () => window.clearTimeout(id);
    }
    return undefined;
  }, [route]);

  const handleToggleTheme = useCallback(() => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!prefersReduced && typeof document.startViewTransition === "function") {
      document.startViewTransition(() => {
        flushSync(() => {
          document.documentElement.setAttribute("data-theme", nextTheme);
          setTheme(nextTheme);
        });
      });
      return;
    }

    if (!prefersReduced) {
      setThemeFallbackWipe(true);
      window.setTimeout(() => {
        setTheme(nextTheme);
      }, 150);
      window.setTimeout(() => {
        setThemeFallbackWipe(false);
      }, 360);
      return;
    }

    setTheme(nextTheme);
  }, [theme]);

  const scrollToHref = useCallback(
    (e, href) => {
      if (!href || !href.startsWith("#")) return;
      if (e) e.preventDefault();

      const performScroll = () => {
        const target = document.querySelector(href);
        if (!target) return;
        if (lenisRef.current) {
          lenisRef.current.scrollTo(target, { offset: -64 });
        } else {
          target.scrollIntoView({ behavior: "auto" });
        }
      };

      if (route !== "home") {
        setRoute("home");
        window.setTimeout(performScroll, 120);
      } else {
        performScroll();
      }
    },
    [route],
  );

  const handleBackToTop = useCallback(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0);
    } else {
      window.scrollTo(0, 0);
    }
  }, []);

  const switchRoute = useCallback((nextRoute) => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      setRoute(nextRoute);
      window.scrollTo(0, 0);
      return;
    }

    setRouteTransitioning(true);
    window.setTimeout(() => {
      setRoute(nextRoute);
      if (lenisRef.current) {
        lenisRef.current.scrollTo(0, { immediate: true });
      } else {
        window.scrollTo(0, 0);
      }
    }, 320);

    window.setTimeout(() => {
      setRouteTransitioning(false);
    }, 760);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <CartProvider>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[90] focus:bg-accent focus:text-on-accent focus:px-4 focus:py-2 focus:font-sans focus:text-small"
        >
          Skip to content
        </a>

        <Preloader onDone={() => setCurtainDone(true)} />
        <RouteTransition active={routeTransitioning} />

        {themeFallbackWipe && (
          <div
            aria-hidden="true"
            className="fixed inset-0 z-[85] pointer-events-none bg-surface"
          />
        )}

        <div className="min-h-screen flex flex-col bg-page text-text">
          <Header
            theme={theme}
            onToggleTheme={handleToggleTheme}
            onOpenMenu={() => setMenuOpen(true)}
            onCommissionClick={(e) => scrollToHref(e, "#commission")}
            onHomeClick={(e) => {
              if (route !== "home") {
                e.preventDefault();
                switchRoute("home");
              } else {
                scrollToHref(e, "#top");
              }
            }}
            menuButtonRef={menuButtonRef}
          />

          {menuOpen && (
            <Suspense fallback={null}>
              <MenuOverlay
                open={menuOpen}
                onClose={() => setMenuOpen(false)}
                onNavigate={scrollToHref}
                onOpenArchive={() => switchRoute("archive")}
                returnFocusRef={menuButtonRef}
              />
            </Suspense>
          )}

          {route === "home" ? (
            <>
              <StitchLine disabled={route !== "home"} />

              <main id="main-content" className="relative z-10 flex-1 bg-page">
                <Hero curtainDone={curtainDone} onAnchorClick={scrollToHref} />
                <MarqueeBand />
                <MadeByHand onAnchorClick={scrollToHref} />

                <Suspense
                  fallback={
                    <div className="py-20 bg-page" aria-hidden="true" />
                  }
                >
                  <ProcessSection />
                  <NewPiecesSection
                    onOpenArchive={() => switchRoute("archive")}
                  />
                  <NotesSection />
                  <CredentialsSection />
                  <CommissionBand />
                  <StayInLoop />
                </Suspense>
              </main>

              <Suspense fallback={null}>
                <Footer
                  onAnchorClick={scrollToHref}
                  onBackToTop={handleBackToTop}
                  onOpenArchive={() => switchRoute("archive")}
                />
              </Suspense>
            </>
          ) : (
            <main id="main-content" className="relative z-10 flex-1 bg-page">
              <Suspense
                fallback={
                  <div className="min-h-screen pt-28 px-5 md:px-10 text-muted">
                    Loading archive...
                  </div>
                }
              >
                <PiecesArchivePage onBackHome={() => switchRoute("home")} />
              </Suspense>
            </main>
          )}
        </div>

        <CartFab />
        <CartDrawer />
      </CartProvider>
    </MotionConfig>
  );
}
