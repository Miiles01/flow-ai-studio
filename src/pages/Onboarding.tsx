import { forwardRef, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { ArrowLeft, Loader2, ChevronDown, Search, Mail, Phone, Gift, Copy, Check } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import onboardingDone from "@/assets/onboarding-done.webp";
import { hasPendingHomePrompt } from "@/lib/homePrompt";
import { getFlowSession } from "@/lib/userFlow";
import { isValidUsername } from "@/lib/referral";
import { STORAGE_PREFIX } from "@/components/TutorialModal";
import OnboardingTour, { TOUR_STAGES } from "@/components/onboarding/OnboardingTour";

const slideVariants = {
  enter: (dir: number) => ({ x: dir > 0 ? 120 : -120, opacity: 0, scale: 0.96 }),
  center: { x: 0, opacity: 1, scale: 1 },
  exit: (dir: number) => ({ x: dir > 0 ? -120 : 120, opacity: 0, scale: 0.96 }),
};

/* Custom SplitText using framer-motion matching requested curve */
export const AnimatedText = forwardRef<HTMLDivElement, { text: string; className?: string }>(({ text, className = "" }, ref) => {
  const words = text.split(" ");
  return (
    <motion.div
      ref={ref}
      initial="hidden"
      animate="visible"
      className={className}
      variants={{ visible: { transition: { staggerChildren: 0.06 } } }}
    >
      {words.map((word, i) => (
        <span key={i} className="inline-block overflow-hidden mr-[0.25em] py-[0.1em] -my-[0.1em]">
          <motion.span
            className="inline-block"
            variants={{
              hidden: { y: "110%" },
              visible: { y: "0%", transition: { duration: 0.6, ease: [0.625, 0.05, 0, 1] } },
            }}
          >
            {word}
          </motion.span>
        </span>
      ))}
    </motion.div>
  );
});
AnimatedText.displayName = "AnimatedText";

const COUNTRY_CODES = [
  { code: "+52", country: "México", flag: "🇲🇽" },
  { code: "+1", country: "Estados Unidos", flag: "🇺🇸" },
  { code: "+1", country: "Canadá", flag: "🇨🇦" },
  { code: "+54", country: "Argentina", flag: "🇦🇷" },
  { code: "+55", country: "Brasil", flag: "🇧🇷" },
  { code: "+56", country: "Chile", flag: "🇨🇱" },
  { code: "+57", country: "Colombia", flag: "🇨🇴" },
  { code: "+506", country: "Costa Rica", flag: "🇨🇷" },
  { code: "+593", country: "Ecuador", flag: "🇪🇨" },
  { code: "+503", country: "El Salvador", flag: "🇸🇻" },
  { code: "+34", country: "España", flag: "🇪🇸" },
  { code: "+502", country: "Guatemala", flag: "🇬🇹" },
  { code: "+504", country: "Honduras", flag: "🇭🇳" },
  { code: "+505", country: "Nicaragua", flag: "🇳🇮" },
  { code: "+507", country: "Panamá", flag: "🇵🇦" },
  { code: "+595", country: "Paraguay", flag: "🇵🇾" },
  { code: "+51", country: "Perú", flag: "🇵🇪" },
  { code: "+1", country: "Puerto Rico", flag: "🇵🇷" },
  { code: "+1", country: "Rep. Dominicana", flag: "🇩🇴" },
  { code: "+598", country: "Uruguay", flag: "🇺🇾" },
  { code: "+58", country: "Venezuela", flag: "🇻🇪" },
  { code: "+44", country: "Reino Unido", flag: "🇬🇧" },
  { code: "+33", country: "Francia", flag: "🇫🇷" },
  { code: "+49", country: "Alemania", flag: "🇩🇪" },
  { code: "+39", country: "Italia", flag: "🇮🇹" },
  { code: "+351", country: "Portugal", flag: "🇵🇹" },
  { code: "+81", country: "Japón", flag: "🇯🇵" },
  { code: "+82", country: "Corea del Sur", flag: "🇰🇷" },
  { code: "+91", country: "India", flag: "🇮🇳" },
  { code: "+86", country: "China", flag: "🇨🇳" },
  { code: "+61", country: "Australia", flag: "🇦🇺" },
];

type Step = "nombre" | "perfil" | "contacto" | `tour-${number}` | "afiliados" | "listo";

/** Same base the affiliate popup in the dashboard uses. */
const AFFILIATE_BASE = "https://miiles.app";

/** Name the account already brings: Google sends it; an email sign-up does not. */
function nameFromAccount(meta: Record<string, unknown> | undefined): string {
  const raw = meta?.full_name || meta?.name || "";
  return typeof raw === "string" ? raw.trim() : "";
}

/** Gmail accounts get their address (before the @) as the suggested username. */
function usernameFromGmail(email: string | undefined, provider: unknown): string {
  if (!email) return "";
  const [local, domain] = email.toLowerCase().split("@");
  if (provider !== "google" && domain !== "gmail.com") return "";
  return local.replace(/[^a-z0-9_-]/g, "").slice(0, 30);
}

const titleClass = "text-2xl sm:text-3xl font-normal text-neutral-950 dark:text-white tracking-tight";
const leadClass = "text-neutral-700 dark:text-white/70 font-normal text-sm sm:text-base leading-relaxed";
const fieldClass = "bg-neutral-100 dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/10 text-neutral-950 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-white/35 font-medium h-11 rounded-xl shadow-none";

const Onboarding = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Users who already finished onboarding never see it again (protects their saved data)
  useEffect(() => {
    if (!user) return;
    supabase.from("profiles").select("onboarding_completed").eq("user_id", user.id).maybeSingle()
      .then(({ data }) => { if (data?.onboarding_completed) navigate("/dashboard", { replace: true }); });
  }, [user?.id, navigate]);

  // The name question only exists when the account came without a name.
  const [askName] = useState(() => !nameFromAccount(user?.user_metadata));
  const steps: Step[] = [
    ...(askName ? (["nombre"] as Step[]) : []),
    "perfil",
    "contacto",
    ...Array.from({ length: TOUR_STAGES }, (_, i) => `tour-${i}` as Step),
    "afiliados",
    "listo",
  ];
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState(1);
  const [saving, setSaving] = useState(false);
  const step = steps[index];
  const tourStage = step.startsWith("tour-") ? Number(step.slice(5)) : -1;

  useEffect(() => {
    if (!user) return;
    window.__lovableEvents?.track?.("project.onboarding_step", { step: index + 1 });
    try {
      void supabase.rpc("record_user_flow", { p_session: getFlowSession(), p_route: "onboarding", p_step: index + 1 }).then(() => {});
    } catch { /* Tracking must not interrupt onboarding. */ }
  }, [index, user?.id]);

  // Form state
  const [name, setName] = useState(() => nameFromAccount(user?.user_metadata));
  const [bio, setBio] = useState("");
  const [username, setUsername] = useState(() => usernameFromGmail(user?.email, user?.app_metadata?.provider));
  const [contactBy, setContactBy] = useState<"phone" | "email">("email");
  const [phone, setPhone] = useState("");
  const [contactEmail, setContactEmail] = useState(user?.email || "");
  const [countryCode, setCountryCode] = useState(COUNTRY_CODES[0]);
  const [showCountryPicker, setShowCountryPicker] = useState(false);
  const [countrySearch, setCountrySearch] = useState("");

  // Someone who left halfway comes back to what they already saved.
  useEffect(() => {
    if (!user) return;
    supabase.from("profiles").select("*").eq("user_id", user.id).maybeSingle().then(({ data }) => {
      const p = data as unknown as Record<string, string | null> | null;
      if (!p) return;
      if (p.bio) setBio(p.bio);
      if (p.username) setUsername(p.username);
      if (p.contact_email) { setContactEmail(p.contact_email); setContactBy("email"); }
      if (p.phone) {
        const match = COUNTRY_CODES.find((cc) => p.phone!.startsWith(cc.code + " "));
        if (match) { setCountryCode(match); setPhone(p.phone.slice(match.code.length + 1)); } else setPhone(p.phone);
        setContactBy("phone");
      }
    });
  }, [user?.id]);

  const firstName = name.trim().split(/\s+/)[0] || "";

  const go = (to: number) => {
    setDir(to > index ? 1 : -1);
    setIndex(Math.max(0, Math.min(to, steps.length - 1)));
  };
  const next = () => go(index + 1);
  const prev = () => go(tourStage >= 0 ? steps.indexOf("contacto") : index - 1);

  const save = async (fields: Record<string, unknown>) => {
    if (!user) return false;
    setSaving(true);
    const { error } = await supabase.from("profiles").update(fields as any).eq("user_id", user.id);
    setSaving(false);
    if (error) {
      const isUnique = (error as any).code === "23505" || /duplicate|unique/i.test(error.message || "");
      toast.error(isUnique ? "Ese nombre de usuario ya está en uso" : "No pudimos guardar, inténtalo de nuevo");
      return false;
    }
    return true;
  };

  const saveName = async () => {
    const clean = name.trim();
    if (!clean) return;
    if (await save({ display_name: clean })) {
      void supabase.auth.updateUser({ data: { full_name: clean } });
      next();
    }
  };

  const saveProfile = async () => {
    const clean = username.trim();
    if (!bio.trim()) { toast.error("Escribe algo sobre ti"); return; }
    if (!clean) { toast.error("Elige tu nombre de usuario"); return; }
    if (!isValidUsername(clean)) { toast.error("Usa de 3 a 30 letras, números, guion o guion bajo"); return; }
    if (await save({ bio: bio.trim(), username: clean })) next();
  };

  const saveContact = async () => {
    const email = contactEmail.trim();
    const digits = phone.replace(/\D/g, "");
    if (contactBy === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error(email ? "Revisa el correo" : "Escribe tu correo");
      return;
    }
    if (contactBy === "phone" && digits.length < 7) {
      toast.error(digits ? "Revisa el número" : "Escribe tu número");
      return;
    }
    const fields = contactBy === "phone"
      ? { phone: `${countryCode.code} ${phone.trim()}` }
      : { contact_email: email };
    if (await save(fields)) next();
  };

  // Reaching the end finishes onboarding; the dashboard's own tutorial is already covered here.
  useEffect(() => {
    if (step !== "listo" || !user) return;
    void save({ onboarding_completed: true });
    try { localStorage.setItem(`${STORAGE_PREFIX}:${user.id}`, "1"); } catch { /* ignore */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, user?.id]);

  // Everyone has an affiliate link from day one: it is their username.
  const affiliateLink = `${AFFILIATE_BASE}/?ref=${username.trim()}`;
  const [linkCopied, setLinkCopied] = useState(false);
  const copyAffiliate = async () => {
    try {
      await navigator.clipboard.writeText(affiliateLink);
      setLinkCopied(true);
      toast.success("Link copiado");
      window.setTimeout(() => setLinkCopied(false), 1800);
    } catch {
      toast.error("No se pudo copiar, cópialo a mano");
    }
  };

  const handleFinish = () => {
    navigate(hasPendingHomePrompt() ? "/boards" : "/dashboard", { replace: true });
  };

  const canGoBack = index > 0 && step !== "listo";

  return (
    <div className="relative min-h-[100dvh] bg-white dark:bg-[#0f0f11] flex flex-col text-neutral-950 dark:text-white overflow-x-hidden">
      <div className="flex-none flex items-center justify-between px-4 sm:px-6 h-[68px]">
        {canGoBack ? (
          <button
            type="button"
            onClick={prev}
            className="p-2.5 rounded-full hover:bg-neutral-100 dark:hover:bg-white/10 transition-colors text-neutral-800 dark:text-white/90 hover:text-neutral-950 dark:hover:text-white"
            title="Atrás"
          >
            <ArrowLeft size={20} />
          </button>
        ) : <span />}
        {/* Only the tour can be skipped; name, profile and contact are required */}
        {tourStage >= 0 && (
          <button
            type="button"
            onClick={() => go(steps.indexOf("afiliados"))}
            className="px-3 py-2 rounded-full text-sm font-medium text-neutral-500 dark:text-white/50 hover:text-neutral-900 dark:hover:text-white transition-colors"
          >
            Omitir
          </button>
        )}
      </div>

      {/* The tour mounts in the background from Contacto (hidden) so its app, images and video are
          ready when it starts; it stays mounted between scenes so the app mock moves instead of reloading. */}
      {index >= steps.indexOf("contacto") && step !== "afiliados" && step !== "listo" && (
        <div
          className={tourStage >= 0 ? "" : "invisible pointer-events-none absolute inset-x-0 top-[68px] -z-10"}
          aria-hidden={tourStage < 0}
        >
          <OnboardingTour
            stage={Math.max(0, tourStage)}
            active={tourStage >= 0}
            name={firstName}
            fullName={name.trim()}
            username={username.trim()}
            onNext={next}
            onJump={(i) => go(steps.indexOf(`tour-${i}` as Step))}
          />
        </div>
      )}
      {tourStage < 0 && (
        <div className="flex-1 flex items-center justify-center p-4 sm:p-6 pb-16">
          <div className="w-full max-w-2xl">
            <AnimatePresence mode="wait" custom={dir}>
              <motion.div
                key={step}
                custom={dir}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.5, type: "spring", stiffness: 200, damping: 25 }}
              >
                {/* Name, only when the account came without one */}
                {step === "nombre" && (
                  <form className="max-w-md mx-auto space-y-6" onSubmit={(e) => { e.preventDefault(); void saveName(); }}>
                    <div>
                      <AnimatedText text="¿Cómo te llamas?" className={titleClass} />
                      <p className={`${leadClass} mt-1.5`}>Así sabremos cómo saludarte.</p>
                    </div>
                    <Input
                      autoFocus
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Tu nombre"
                      className={`${fieldClass} px-4 text-base`}
                      maxLength={60}
                    />
                    <Button type="submit" disabled={saving || !name.trim()} className="px-10 rounded-full font-medium text-sm h-11">
                      {saving ? <Loader2 size={16} className="animate-spin" /> : "Continuar"}
                    </Button>
                  </form>
                )}

                {/* Greeting + about you + username */}
                {step === "perfil" && (
                  <form className="max-w-lg mx-auto space-y-8" onSubmit={(e) => { e.preventDefault(); void saveProfile(); }}>
                    <div>
                      <AnimatedText text={firstName ? `¡Hola ${firstName}!` : "¡Hola!"} className="text-3xl sm:text-4xl font-normal text-neutral-950 dark:text-white tracking-tight" />
                      <p className={`${leadClass} mt-2`}>Cuéntanos sobre ti y elige tu nombre de usuario.</p>
                    </div>
                    <div className="space-y-2">
                      <label htmlFor="onb-bio" className="text-sm font-semibold text-neutral-900 dark:text-white block">Sobre ti</label>
                      <Textarea
                        id="onb-bio"
                        value={bio}
                        onChange={(e) => setBio(e.target.value)}
                        placeholder="Me dedico a crear contenido sobre estilo de vida, fotografía y tecnología..."
                        className="min-h-[120px] bg-neutral-100 dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/10 rounded-2xl shadow-none resize-none p-4 text-base font-normal text-neutral-950 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-white/35 leading-relaxed focus-visible:ring-0"
                        maxLength={200}
                      />
                      <p className="text-xs text-neutral-600 dark:text-white/60 font-medium text-right">{bio.length}/200</p>
                    </div>
                    <div>
                      <label htmlFor="onb-username" className="text-sm font-semibold text-neutral-900 dark:text-white block mb-2">Elige tu nombre de usuario</label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-600 dark:text-white/60 font-semibold text-sm">@</span>
                        <Input
                          id="onb-username"
                          value={username}
                          onChange={(e) => setUsername(e.target.value.replace(/\s/g, ""))}
                          placeholder="tunombre"
                          className={`${fieldClass} pl-8`}
                          maxLength={30}
                        />
                      </div>
                      <p className="text-xs text-neutral-600 dark:text-white/60 font-normal mt-2">Es tu nombre en Miiles y en tus links. Podrás cambiarlo después.</p>
                    </div>
                    <div className="flex justify-end">
                      <Button type="submit" disabled={saving} className="rounded-full px-9 text-sm font-medium h-11">
                        {saving ? <Loader2 size={16} className="animate-spin" /> : "Continuar"}
                      </Button>
                    </div>
                  </form>
                )}

                {/* Contact: phone or email */}
                {step === "contacto" && (
                  <form className="max-w-md mx-auto space-y-6" onSubmit={(e) => { e.preventDefault(); void saveContact(); }}>
                    <div>
                      <AnimatedText text="Contacto" className={titleClass} />
                      <p className={`${leadClass} mt-1.5`}>¿Cómo pueden contactarte directamente?</p>
                    </div>
                    <div>
                      <label htmlFor="onb-contact" className="text-xs text-neutral-800 dark:text-white/90 mb-2 block font-semibold">
                        {contactBy === "email" ? "Correo" : "Número celular"}
                      </label>
                      {/* One field: the button inside switches between email and phone */}
                      <div className="relative flex items-center h-12 rounded-xl bg-neutral-100 dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/10 focus-within:border-black/20 dark:focus-within:border-white/25 transition-colors">
                        {contactBy === "phone" && (
                          <button
                            type="button"
                            onClick={() => { setShowCountryPicker(!showCountryPicker); setCountrySearch(""); }}
                            className="flex items-center gap-1.5 h-full pl-4 pr-2 text-neutral-950 dark:text-white text-sm font-medium whitespace-nowrap"
                          >
                            <span className="text-base">{countryCode.flag}</span>
                            <span>{countryCode.code}</span>
                            <ChevronDown size={14} className="text-neutral-600 dark:text-white/60" />
                          </button>
                        )}
                        <input
                          key={contactBy}
                          id="onb-contact"
                          autoFocus
                          value={contactBy === "email" ? contactEmail : phone}
                          onChange={(e) => contactBy === "email"
                            ? setContactEmail(e.target.value)
                            : setPhone(e.target.value.replace(/[^0-9\s]/g, ""))}
                          placeholder={contactBy === "email" ? "tu@email.com" : "55 1234 5678"}
                          type={contactBy === "email" ? "email" : "tel"}
                          className={`flex-1 min-w-0 h-full bg-transparent outline-none text-base sm:text-sm font-medium text-neutral-950 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-white/35 ${contactBy === "email" ? "pl-4" : "pl-1"}`}
                        />
                        <button
                          type="button"
                          onClick={() => { setContactBy(contactBy === "email" ? "phone" : "email"); setShowCountryPicker(false); }}
                          aria-label={contactBy === "email" ? "Cambiar a número" : "Cambiar a correo"}
                          title={contactBy === "email" ? "Cambiar a número" : "Cambiar a correo"}
                          className="shrink-0 mr-1.5 h-9 w-9 rounded-lg inline-flex items-center justify-center text-neutral-700 dark:text-white/70 bg-white dark:bg-white/10 hover:text-neutral-950 dark:hover:text-white transition-colors"
                        >
                          {contactBy === "email" ? <Phone size={16} /> : <Mail size={16} />}
                        </button>
                        <AnimatePresence>
                          {contactBy === "phone" && showCountryPicker && (
                            <motion.div
                              initial={{ opacity: 0, y: 4 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: 4 }}
                              className="absolute top-14 left-0 z-50 w-64 max-h-60 overflow-hidden rounded-2xl bg-white dark:bg-[#1C1C1E] border border-neutral-200 dark:border-white/10 flex flex-col"
                            >
                              <div className="p-2">
                                <div className="flex items-center gap-2 px-3 rounded-xl bg-neutral-100 dark:bg-white/[0.06]">
                                  <Search size={14} className="text-neutral-500 dark:text-white/50" />
                                  <input
                                    autoFocus
                                    value={countrySearch}
                                    onChange={(e) => setCountrySearch(e.target.value)}
                                    placeholder="Buscar país..."
                                    className="flex-1 bg-transparent border-none outline-none text-sm py-2 text-neutral-950 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-white/35 font-normal"
                                  />
                                </div>
                              </div>
                              <div className="overflow-y-auto flex-1 p-1">
                                {COUNTRY_CODES.filter((cc) =>
                                  cc.country.toLowerCase().includes(countrySearch.toLowerCase()) || cc.code.includes(countrySearch),
                                ).map((cc, i) => (
                                  <button
                                    key={`${cc.code}-${cc.country}-${i}`}
                                    type="button"
                                    onClick={() => { setCountryCode(cc); setShowCountryPicker(false); }}
                                    className="w-full flex items-center gap-3 px-3.5 py-2.5 text-sm rounded-xl hover:bg-neutral-100 dark:hover:bg-white/10 transition-colors text-left text-neutral-900 dark:text-white"
                                  >
                                    <span className="text-base">{cc.flag}</span>
                                    <span className="flex-1 font-medium">{cc.country}</span>
                                    <span className="text-neutral-600 dark:text-white/60 font-semibold text-xs">{cc.code}</span>
                                  </button>
                                ))}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>
                    <Button type="submit" disabled={saving} className="rounded-full px-9 text-sm font-medium h-11">
                      {saving ? <Loader2 size={16} className="animate-spin" /> : "Continuar"}
                    </Button>
                  </form>
                )}

                {/* Affiliate link, ready from the start with their username */}
                {step === "afiliados" && (
                  <div className="max-w-md mx-auto space-y-6">
                    <div className="w-12 h-12 rounded-full bg-neutral-100 dark:bg-white/[0.06] flex items-center justify-center">
                      <Gift size={20} className="text-neutral-950 dark:text-white" strokeWidth={1.7} />
                    </div>
                    <div>
                      <AnimatedText text="Tu link de afiliados" className={titleClass} />
                      <p className={`${leadClass} mt-1.5`}>Cópialo y recibe premios por cada persona que se une a Miiles con tu link.</p>
                    </div>
                    <div className="flex items-center h-12 rounded-xl bg-neutral-100 dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/10">
                      <span className="flex-1 min-w-0 truncate pl-4 text-sm font-medium text-neutral-950 dark:text-white">
                        {affiliateLink.replace("https://", "")}
                      </span>
                      <button
                        type="button"
                        onClick={copyAffiliate}
                        aria-label="Copiar link de afiliados"
                        title="Copiar"
                        className="shrink-0 mr-1.5 h-9 w-9 rounded-lg inline-flex items-center justify-center text-neutral-700 dark:text-white/80 bg-white dark:bg-white/10 hover:text-neutral-950 dark:hover:text-white transition-colors"
                      >
                        {linkCopied ? <Check size={16} /> : <Copy size={16} />}
                      </button>
                    </div>
                    <p className="text-xs text-neutral-600 dark:text-white/60">Ya está activo. Lo encuentras siempre en Afiliados, en el menú.</p>
                    <Button onClick={next} className="rounded-full px-9 text-sm font-medium h-11">Continuar</Button>
                  </div>
                )}

                {/* Done */}
                {step === "listo" && (
                  <div className="text-center space-y-6 max-w-md mx-auto">
                    <div className="mx-auto w-28 h-28">
                      <img src={onboardingDone} alt="Listo" className="w-full h-full object-contain" />
                    </div>
                    <AnimatedText text="¡Todo listo!" className="text-3xl sm:text-4xl font-normal text-neutral-950 dark:text-white tracking-tight" />
                    <p className="text-neutral-700 dark:text-white/70 font-normal text-base max-w-xs mx-auto leading-relaxed">
                      Empieza con una plantilla, una escena o un tablero.
                    </p>
                    <div className="pt-2">
                      <Button onClick={handleFinish} className="px-10 rounded-full font-medium text-sm h-11">
                        Ir a Miiles
                      </Button>
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      )}
    </div>
  );
};

export default Onboarding;
