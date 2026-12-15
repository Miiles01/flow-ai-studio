import LandingCursor from "@/components/LandingCursor";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate, useLocation } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { ThemeProvider } from "@/contexts/ThemeContext";
import DashboardLayout from "@/components/DashboardLayout";
import Landing from "./pages/Landing";
import LangRedirect from "@/components/LangRedirect";
import AuthLayout from "./components/AuthLayout";
import LanguageLayout from "./components/LanguageLayout";
import { oauthReturnPath } from "@/lib/oauth-return-path";
import { preloadRoute, routeLoaders } from "@/lib/routeLoaders";
import { Suspense, lazy, useEffect, useState } from "react";
import { capturePendingReferral, registerPendingReferral } from "@/lib/referral";
import { flowRoute, getFlowSession } from "@/lib/userFlow";

// La portada permanece en el paquete inicial; las demás secciones llegan al visitarlas.
const LandingDev = lazy(routeLoaders.landingDev);
const Afiliados = lazy(routeLoaders.afiliados);
const About = lazy(routeLoaders.about);
const Pricing = lazy(routeLoaders.pricing);
const BusinessInquiry = lazy(routeLoaders.businessInquiry);
const BusinessInquiryThanks = lazy(routeLoaders.businessInquiryThanks);
const Features = lazy(routeLoaders.features);
const Terms = lazy(routeLoaders.terms);
const Marca = lazy(routeLoaders.marca);
const BlogIndex = lazy(() => routeLoaders.blog().then((m) => ({ default: m.BlogIndex })));
const BlogArticle = lazy(() => routeLoaders.blog().then((m) => ({ default: m.BlogArticle })));
const Privacy = lazy(routeLoaders.privacy);
const ConectaIA = lazy(routeLoaders.conectaIA);
const DocumentationIndex = lazy(() => routeLoaders.documentation().then((m) => ({ default: m.DocumentationIndex })));
const DocumentationArticlePage = lazy(() => routeLoaders.documentation().then((m) => ({ default: m.DocumentationArticlePage })));
const ShopifyTutorial = lazy(routeLoaders.shopifyTutorial);
const Agentes = lazy(routeLoaders.agentes);
const Clinicas = lazy(routeLoaders.clinicas);
const AnimacionesIndex = lazy(() => routeLoaders.animaciones().then((m) => ({ default: m.AnimacionesIndex })));
const AnimacionesGrupo = lazy(() => routeLoaders.animaciones().then((m) => ({ default: m.AnimacionesGrupo })));
const Dashboard = lazy(routeLoaders.dashboard);
const Boards = lazy(routeLoaders.boards);
const SearchAI = lazy(routeLoaders.search);
const Trends = lazy(routeLoaders.trends);
const Index = lazy(routeLoaders.editor);
const Login = lazy(routeLoaders.login);
const Register = lazy(routeLoaders.register);
const Profile = lazy(routeLoaders.profile);
const Onboarding = lazy(routeLoaders.onboarding);
const Tutorial = lazy(routeLoaders.tutorial);
const NotFound = lazy(routeLoaders.notFound);
const ContractPublic = lazy(routeLoaders.contract);
const JoinFlow = lazy(routeLoaders.joinFlow);
const Admin = lazy(routeLoaders.admin);
const Ventas = lazy(routeLoaders.ventas);
const Studio = lazy(routeLoaders.studio);
const StudioTemplate = lazy(routeLoaders.studioTemplate);
const Constructor = lazy(routeLoaders.constructor);
const StudioComponentPage = lazy(routeLoaders.studioComponent);
const OAuthConsent = lazy(routeLoaders.oauthConsent);
const ProTrial = lazy(routeLoaders.proTrial);

const queryClient = new QueryClient();

const RoutePreloader = () => {
  useEffect(() => {
    const preload = (event: Event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest<HTMLAnchorElement>("a[href]");
      if (!anchor) return;

      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      void preloadRoute(url.pathname)?.catch(() => {
        // A failed preview must not block or alter the actual navigation.
      });
    };

    document.addEventListener("pointerover", preload, { passive: true });
    document.addEventListener("focusin", preload);
    document.addEventListener("touchstart", preload, { passive: true });
    return () => {
      document.removeEventListener("pointerover", preload);
      document.removeEventListener("focusin", preload);
      document.removeEventListener("touchstart", preload);
    };
  }, []);

  return null;
};

const ReferralTracker = () => {
  const { user, loading } = useAuth();
  const location = useLocation();
  useEffect(() => {
    if (loading) return;
    const route = flowRoute(location.pathname);
    if (!route) return;
    // Signed-in sections redirect visitors to log in, so they only count when someone is signed in.
    if (!user && ["dashboard", "boards", "studio", "architecture", "onboarding"].includes(route)) return;
    // Someone already signed in is bounced off the log-in page, so that visit is not a real log-in attempt.
    if (user && route === "login") return;
    try {
      void supabase.rpc("record_user_flow", { p_session: getFlowSession(), p_route: route }).then(() => {});
    } catch { /* Metrics must never interrupt navigation. */ }
  }, [location.pathname, location.key, loading, user?.id]);
  useEffect(() => {
    capturePendingReferral();
  }, []);
  useEffect(() => {
    if (user) registerPendingReferral();
  }, [user]);
  return null;
};

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useAuth();
  const [onboardingDone, setOnboardingDone] = useState<boolean | null>(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    const check = async (attempt = 0): Promise<void> => {
      const { data, error } = await supabase
        .from("profiles")
        .select("onboarding_completed")
        .eq("user_id", user.id)
        .maybeSingle();
      if (cancelled) return;
      if (error) {
        // Network/session hiccup: retry, and never force an existing user into onboarding by mistake
        if (attempt < 2) return check(attempt + 1);
        setOnboardingDone(true);
        return;
      }
      if (data?.onboarding_completed) { setOnboardingDone(true); return; }
      // Existing users with boards are not new — skip onboarding
      const { count } = await supabase.from("flows").select("id", { count: "exact", head: true }).eq("user_id", user.id);
      if (!cancelled) setOnboardingDone((count ?? 0) > 0);
    };
    check();
    return () => { cancelled = true; };
  }, [user?.id]);

  if (loading || (user && onboardingDone === null)) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (!onboardingDone) return <Navigate to="/onboarding" replace />;
  return <>{children}</>;
};

const PublicRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) {
    const params = new URLSearchParams(window.location.search);
    const next = oauthReturnPath(params.get("next") || "/dashboard");
    return <Navigate to={next} replace />;
  }
  return <>{children}</>;
};

const ProtectedOnboardingRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

const DashboardRoute = ({ children }: { children: React.ReactNode }) => (
  <ProtectedRoute>
    <DashboardLayout>{children}</DashboardLayout>
  </ProtectedRoute>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <ThemeProvider>
        <BrowserRouter>
          <AuthProvider>
            <ReferralTracker />
            <RoutePreloader />
            <LandingCursor />
            <Suspense fallback={null}>
            <Routes>
              <Route path="/.lovable/oauth/consent" element={<OAuthConsent />} />
              <Route path="/" element={<LangRedirect />} />
              <Route path="/home-dev" element={<LandingDev />} />
              <Route path="/acerca-de" element={<LangRedirect />} />
              <Route path="/afiliados" element={<LangRedirect />} />
              <Route path="/precios" element={<LangRedirect />} />
              <Route path="/precios/negocios" element={<LangRedirect />} />
              <Route path="/precios/negocios/gracias" element={<LangRedirect />} />
              <Route path="/funciones" element={<LangRedirect />} />
              <Route path="/terminos" element={<LangRedirect />} />
              <Route path="/marca" element={<LangRedirect />} />
              <Route path="/privacidad" element={<LangRedirect />} />
              <Route path="/dashboard" element={<DashboardRoute><Dashboard /></DashboardRoute>} />
              <Route path="/boards" element={<DashboardRoute><Boards /></DashboardRoute>} />
              <Route path="/trends" element={<DashboardRoute><Trends /></DashboardRoute>} />
              <Route path="/boards/new" element={<ProtectedRoute><Index /></ProtectedRoute>} />
              <Route path="/contrato/:publicId" element={<ContractPublic />} />
              <Route path="/boards/join/:token" element={<JoinFlow />} />
              <Route path="/boards/:id" element={<Index />} />
              <Route path="/studio" element={<DashboardRoute><Studio /></DashboardRoute>} />
              <Route path="/studio/componentes/:slug" element={<ProtectedRoute><StudioComponentPage /></ProtectedRoute>} />
              <Route path="/studio/:slug" element={<ProtectedRoute><StudioTemplate /></ProtectedRoute>} />
              {/* Constructor de páginas: desde «Crea una página» (dashboard) o Estudio → Personalizar */}
              <Route path="/constructor" element={<ProtectedRoute><Constructor modo="app" /></ProtectedRoute>} />
              <Route path="/search" element={<DashboardRoute><SearchAI /></DashboardRoute>} />
              <Route path="/search/:conversationId" element={<DashboardRoute><SearchAI /></DashboardRoute>} />
              {/* <Route path="/flows" element={<DashboardRoute><Index /></DashboardRoute>} /> */}
              <Route path="/profile" element={<DashboardRoute><Profile /></DashboardRoute>} />
              <Route path="/onboarding" element={<ProtectedOnboardingRoute><Onboarding /></ProtectedOnboardingRoute>} />
              <Route path="/tutorial" element={<ProtectedRoute><Tutorial /></ProtectedRoute>} />
              <Route element={<AuthLayout />}>
                <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
                <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />
                <Route path="/obtener-pro" element={<ProTrial />} />
              </Route>

              <Route path="/admin" element={<Admin />} />
              <Route path="/ventas" element={<Ventas />} />
              <Route path="/propuesta" element={<Navigate to="/es/afiliados" replace />} />
              <Route path="/blog" element={<LangRedirect />} />
              <Route path="/blog/:slug" element={<LangRedirect />} />
              <Route path="/docs" element={<LangRedirect />} />
              <Route path="/docs/:slug" element={<LangRedirect />} />
              <Route path="/shopify-tutorial" element={<LangRedirect />} />
              <Route path="/conecta-tu-ia" element={<LangRedirect />} />
              <Route path="/agentes" element={<LangRedirect />} />
              <Route path="/servicios" element={<LangRedirect />} />
              <Route path="/clinicas" element={<LangRedirect />} />

              {/* Rutas con prefijo de idioma (/es/..., /en/...) para las páginas públicas */}
              <Route path="/:lang" element={<LanguageLayout />}>
                <Route index element={<Landing />} />
                <Route path="acerca-de" element={<About />} />
                <Route path="afiliados" element={<Afiliados />} />
                <Route path="precios" element={<Pricing />} />
                <Route path="precios/negocios" element={<BusinessInquiry />} />
                <Route path="precios/negocios/gracias" element={<BusinessInquiryThanks />} />
                <Route path="funciones" element={<Features />} />
                <Route path="terminos" element={<Terms />} />
                <Route path="marca" element={<Marca />} />
                <Route path="privacidad" element={<Privacy />} />
                <Route path="agentes" element={<Agentes />} />
                <Route path="servicios" element={<Agentes />} />
                <Route path="clinicas" element={<Clinicas />} />
                <Route path="shopify-tutorial" element={<ShopifyTutorial />} />
                <Route path="conecta-tu-ia" element={<ConectaIA />} />
                <Route path="propuesta" element={<Navigate to="../afiliados" replace />} />
                <Route path="blog" element={<BlogIndex />} />
                <Route path="blog/:slug" element={<BlogArticle />} />
                <Route path="docs" element={<DocumentationIndex />} />
                <Route path="docs/:slug" element={<DocumentationArticlePage />} />
                <Route path="animaciones" element={<AnimacionesIndex />} />
                <Route path="animaciones/:grupo" element={<AnimacionesGrupo />} />
                <Route path="animations" element={<AnimacionesIndex />} />
                <Route path="animations/:grupo" element={<AnimacionesGrupo />} />
              </Route>

              <Route path="*" element={<NotFound />} />
            </Routes>
            </Suspense>
          </AuthProvider>
        </BrowserRouter>
      </ThemeProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
