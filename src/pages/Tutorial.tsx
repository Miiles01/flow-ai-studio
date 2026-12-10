import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import OnboardingTour, { TOUR_STAGES } from "@/components/onboarding/OnboardingTour";

/**
 * Solo el tutorial del onboarding, sin pedir datos: lo abre desde su perfil quien ya tiene cuenta,
 * las veces que quiera. Al terminar, omitir o regresar vuelve al perfil.
 */
export default function Tutorial() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stage, setStage] = useState(0);
  const [fullName, setFullName] = useState(() => {
    const meta = user?.user_metadata as Record<string, unknown> | undefined;
    const raw = meta?.full_name || meta?.name || "";
    return typeof raw === "string" ? raw.trim() : "";
  });
  const [username, setUsername] = useState("");

  useEffect(() => {
    if (!user) return;
    supabase.from("profiles").select("display_name, username").eq("user_id", user.id).maybeSingle().then(({ data }) => {
      const p = data as { display_name?: string | null; username?: string | null } | null;
      if (p?.display_name && !p.display_name.includes("@")) setFullName(p.display_name);
      if (p?.username) setUsername(p.username);
    });
  }, [user?.id]);

  const exit = () => navigate("/profile", { replace: true });
  const next = () => (stage < TOUR_STAGES - 1 ? setStage((s) => s + 1) : exit());

  return (
    <div className="relative min-h-[100dvh] bg-white dark:bg-[#0f0f11] flex flex-col text-neutral-950 dark:text-white overflow-x-hidden">
      <div className="flex-none flex items-center justify-between px-4 sm:px-6 h-[68px]">
        <button
          type="button"
          onClick={exit}
          className="p-2.5 rounded-full hover:bg-neutral-100 dark:hover:bg-white/10 transition-colors text-neutral-800 dark:text-white/90"
          title="Volver al perfil"
          aria-label="Volver al perfil"
        >
          <ArrowLeft size={20} />
        </button>
        <button
          type="button"
          onClick={exit}
          className="px-3 py-2 rounded-full text-sm font-medium text-neutral-500 dark:text-white/50 hover:text-neutral-900 dark:hover:text-white transition-colors"
        >
          Omitir
        </button>
      </div>
      <OnboardingTour
        stage={stage}
        active
        name={fullName.split(/\s+/)[0] || ""}
        fullName={fullName}
        username={username}
        onNext={next}
        onJump={setStage}
      />
    </div>
  );
}
