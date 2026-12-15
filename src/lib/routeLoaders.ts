import { isLang } from "@/i18n";

/**
 * One loader per route module. App uses these for React.lazy and link previews
 * reuse them, so hovering a link downloads exactly the chunk navigation needs.
 */
export const routeLoaders = {
  landingDev: () => import("@/pages/LandingDev"),
  afiliados: () => import("@/pages/Afiliados"),
  about: () => import("@/pages/About"),
  pricing: () => import("@/pages/Pricing"),
  businessInquiry: () => import("@/pages/BusinessInquiry"),
  businessInquiryThanks: () => import("@/pages/BusinessInquiryThanks"),
  features: () => import("@/pages/Features"),
  terms: () => import("@/pages/Terms"),
  marca: () => import("@/pages/Marca"),
  blog: () => import("@/pages/Blog"),
  privacy: () => import("@/pages/Privacy"),
  conectaIA: () => import("@/pages/ConectaIA"),
  documentation: () => import("@/pages/Documentation"),
  shopifyTutorial: () => import("@/pages/ShopifyTutorial"),
  agentes: () => import("@/pages/Agentes"),
  clinicas: () => import("@/pages/Clinicas"),
  animaciones: () => import("@/pages/Animaciones"),
  dashboard: () => import("@/pages/Dashboard"),
  constructor: () => import("@/pages/ConstructorDemo"),
  boards: () => import("@/pages/Boards"),
  search: () => import("@/pages/SearchAI"),
  trends: () => import("@/pages/Trends"),
  editor: () => import("@/pages/Index"),
  login: () => import("@/pages/Login"),
  register: () => import("@/pages/Register"),
  profile: () => import("@/pages/Profile"),
  onboarding: () => import("@/pages/Onboarding"),
  tutorial: () => import("@/pages/Tutorial"),
  notFound: () => import("@/pages/NotFound"),
  contract: () => import("@/pages/ContractPublic"),
  joinFlow: () => import("@/pages/JoinFlow"),
  admin: () => import("@/pages/Admin"),
  ventas: () => import("@/pages/Ventas"),
  studio: () => import("@/pages/Studio"),
  studioTemplate: () => import("@/pages/StudioTemplate"),
  studioComponent: () => import("@/pages/StudioComponent"),
  oauthConsent: () => import("@/pages/OAuthConsent"),
  proTrial: () => import("@/pages/ProTrial"),
};

type RouteLoader = () => Promise<unknown>;

const exactRoutes: Record<string, RouteLoader> = {
  "/home-dev": routeLoaders.landingDev,
  "/acerca-de": routeLoaders.about,
  "/afiliados": routeLoaders.afiliados,
  "/propuesta": routeLoaders.afiliados,
  "/precios": routeLoaders.pricing,
  "/precios/negocios": routeLoaders.businessInquiry,
  "/precios/negocios/gracias": routeLoaders.businessInquiryThanks,
  "/funciones": routeLoaders.features,
  "/terminos": routeLoaders.terms,
  "/marca": routeLoaders.marca,
  "/privacidad": routeLoaders.privacy,
  "/conecta-tu-ia": routeLoaders.conectaIA,
  "/agentes": routeLoaders.agentes,
  "/servicios": routeLoaders.agentes,
  "/clinicas": routeLoaders.clinicas,
  "/shopify-tutorial": routeLoaders.shopifyTutorial,
  "/dashboard": routeLoaders.dashboard,
  "/boards": routeLoaders.boards,
  "/boards/new": routeLoaders.editor,
  "/trends": routeLoaders.trends,
  "/studio": routeLoaders.studio,
  "/search": routeLoaders.search,
  "/profile": routeLoaders.profile,
  "/onboarding": routeLoaders.onboarding,
  "/tutorial": routeLoaders.tutorial,
  "/login": routeLoaders.login,
  "/register": routeLoaders.register,
  "/obtener-pro": routeLoaders.proTrial,
  "/admin": routeLoaders.admin,
  "/ventas": routeLoaders.ventas,
  "/.lovable/oauth/consent": routeLoaders.oauthConsent,
};

/** Resolves both localized public URLs and their unprefixed redirects. */
export function routeLoaderForPath(pathname: string): RouteLoader | undefined {
  const segments = pathname.split("/").filter(Boolean);
  const path = isLang(segments[0]) ? `/${segments.slice(1).join("/")}` : pathname;
  const normalized = path.length > 1 ? path.replace(/\/+$/, "") : path;

  if (exactRoutes[normalized]) return exactRoutes[normalized];
  if (normalized === "/blog" || normalized.startsWith("/blog/")) return routeLoaders.blog;
  if (normalized === "/docs" || normalized.startsWith("/docs/")) return routeLoaders.documentation;
  if (normalized === "/animaciones" || normalized.startsWith("/animaciones/")) return routeLoaders.animaciones;
  if (normalized === "/animations" || normalized.startsWith("/animations/")) return routeLoaders.animaciones;
  if (normalized.startsWith("/studio/componentes/")) return routeLoaders.studioComponent;
  if (normalized.startsWith("/studio/")) return routeLoaders.studioTemplate;
  if (normalized.startsWith("/search/")) return routeLoaders.search;
  if (normalized.startsWith("/boards/join/")) return routeLoaders.joinFlow;
  if (normalized.startsWith("/boards/")) return routeLoaders.editor;
  if (normalized.startsWith("/contrato/")) return routeLoaders.contract;
  return undefined;
}

const pendingPreloads = new Map<string, Promise<unknown>>();

export function preloadRoute(pathname: string): Promise<unknown> | undefined {
  const loader = routeLoaderForPath(pathname);
  if (!loader) return undefined;

  const key = pathname.replace(/\/+$/, "") || "/";
  const pending = pendingPreloads.get(key);
  if (pending) return pending;

  const request = loader().catch((error) => {
    pendingPreloads.delete(key);
    throw error;
  });
  pendingPreloads.set(key, request);
  return request;
}
