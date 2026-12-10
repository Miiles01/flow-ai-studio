import { useTranslation } from "react-i18next";
import dashboardI18n from "@/i18n";
const dt = (key: string, options?: Record<string, unknown>): string => dashboardI18n.t(key, options) as string;
import { BoardsSkeleton } from "@/components/PageSkeletons";
import { pageCache } from "@/lib/pageCache";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { hasPendingHomePrompt, takePendingHomePrompt } from "@/lib/homePrompt";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { Loader2, Plus, LayoutDashboard, Trash2, Users, LogOut } from "lucide-react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

type FlowRow = { id: string; name: string; updated_at: string };
type SharedFlow = FlowRow & { role: "editor" | "viewer" };

const FREE_BOARD_LIMIT = 10;

export default function Boards() {
  useTranslation();
  const { user } = useAuth();
  const { isDark } = useTheme();
  const navigate = useNavigate();
  const cached = pageCache.get<{ flows: FlowRow[]; shared: SharedFlow[]; plan: "free" | "pro" }>(`boards:${user?.id}`);
  const [flows, setFlows] = useState<FlowRow[]>(cached?.flows ?? []);
  const [shared, setShared] = useState<SharedFlow[]>(cached?.shared ?? []);
  const [loading, setLoading] = useState(!cached);
  const [plan, setPlan] = useState<"free" | "pro">(cached?.plan ?? "free");

  const fetchData = async () => {
    if (!user) return;
    const [{ data: flowsData, error: flowsErr }, { data: profileData }, { data: collabRows }] = await Promise.all([
      supabase
        .from("flows")
        .select("id, name, updated_at")
        .eq("user_id", user.id)
        .order("updated_at", { ascending: false }),
      supabase
        .from("profiles")
        .select("plan")
        .eq("user_id", user.id)
        .maybeSingle(),
      supabase
        .from("flow_collaborators")
        .select("flow_id, role")
        .eq("user_id", user.id),
    ]);
    if (flowsErr) toast.error(dt("dashboard.text47"));
    const nextFlows = (flowsData as FlowRow[]) || [];
    const nextPlan = (profileData?.plan as "free" | "pro") || "free";
    let nextShared: SharedFlow[] = [];
    setFlows(nextFlows);
    setPlan(nextPlan);

    const collabList = (collabRows as { flow_id: string; role: "editor" | "viewer" }[]) || [];
    if (collabList.length > 0) {
      const ids = collabList.map((c) => c.flow_id);
      const { data: sharedFlows } = await supabase
        .from("flows")
        .select("id, name, updated_at")
        .in("id", ids)
        .order("updated_at", { ascending: false });
      const roleById = new Map(collabList.map((c) => [c.flow_id, c.role] as const));
      nextShared = ((sharedFlows as FlowRow[]) || []).map((f) => ({ ...f, role: roleById.get(f.id) || "viewer" }));
      setShared(nextShared);
    } else {
      setShared([]);
    }
    pageCache.set(`boards:${user.id}`, { flows: nextFlows, shared: nextShared, plan: nextPlan });
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // Realtime: refresh when collaborators change
  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel(`boards-collab:${user.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "flow_collaborators", filter: `user_id=eq.${user.id}` },
        () => fetchData(),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const isPro = plan === "pro";
  const atLimit = !isPro && flows.length >= FREE_BOARD_LIMIT;

  const handleCreate = async (initialPrompt?: string) => {
    if (!user) return;
    if (atLimit) {
      toast.error(dt("dashboard.dynamic263", { value1: FREE_BOARD_LIMIT }));
      return;
    }
    const { data, error } = await supabase
      .from("flows")
      .insert([{ user_id: user.id, name: dt("dashboard.dynamic264", { value1: new Date().toLocaleDateString(dashboardI18n.language) }), nodes: [], edges: [] }])
      .select()
      .single();
    if (error || !data) {
      toast.error(dt("dashboard.text48"));
      return;
    }
    navigate(`/boards/${data.id}`, initialPrompt ? { state: { initialPrompt } } : undefined);
  };

  // Idea escrita en el home: crea el tablero y la manda a generar
  const autoCreatedRef = useRef(false);
  useEffect(() => {
    if (loading || autoCreatedRef.current || !hasPendingHomePrompt()) return;
    autoCreatedRef.current = true;
    const prompt = takePendingHomePrompt();
    if (prompt) handleCreate(prompt);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading]);

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const { error } = await supabase.from("flows").delete().eq("id", id);
    if (error) {
      toast.error(dt("dashboard.text49"));
      return;
    }
    toast.success(dt("dashboard.text50"));
    setFlows((prev) => prev.filter((f) => f.id !== id));
  };

  const handleLeave = async (e: React.MouseEvent, flowId: string) => {
    e.stopPropagation();
    if (!user) return;
    const { error } = await supabase
      .from("flow_collaborators")
      .delete()
      .eq("flow_id", flowId)
      .eq("user_id", user.id);
    if (error) {
      toast.error(dt("dashboard.text51"));
      return;
    }
    toast.success(dt("dashboard.text52"));
    setShared((prev) => prev.filter((f) => f.id !== flowId));
  };

  if (loading) {
    return <BoardsSkeleton />;
  }

  return (
    <div className="p-8 md:px-12 md:pb-12 md:pt-24 max-w-5xl mx-auto space-y-12">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1 className={`text-2xl md:text-3xl font-normal ${isDark ? 'text-white' : 'text-black'}`}>{dt("dashboard.text53")}</h1>
        <button
          disabled={atLimit}
          className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-light transition-colors ${
            atLimit
              ? "bg-miiles-gray-100 text-miiles-gray-400 cursor-not-allowed"
              : isDark
              ? "bg-black text-white border border-white/10 hover:bg-zinc-900"
              : "bg-black text-white hover:bg-miiles-pink"
          }`}
          onClick={() => handleCreate()}
        >
          <Plus size={16} />
           {dt("dashboard.text54")} </button>
      </div>

      {atLimit && (
        <div className="rounded-2xl bg-[#FFF8E6] border border-[#FDE68A] px-5 py-4 flex items-center justify-between flex-wrap gap-3">
          <p className="text-[13px] font-light text-[#92400E]">
             {dt("dashboard.text55")} {FREE_BOARD_LIMIT}  {dt("dashboard.text56")} </p>
          <button
            onClick={() => navigate("/precios")}
            className="text-[13px] font-normal px-4 py-2 rounded-full bg-black text-white hover:bg-miiles-pink transition-colors"
          >
             {dt("dashboard.text57")} </button>
        </div>
      )}

      {flows.length === 0 ? (
        <div className={`text-center py-20 rounded-2xl ${isDark ? 'bg-white/5' : 'bg-miiles-gray-50'}`}>
          <LayoutDashboard size={48} className="mx-auto text-miiles-gray-200 mb-4" />
          <h2 className={`text-lg font-normal mb-2 ${isDark ? 'text-white' : 'text-black'}`}>{dt("dashboard.text58")}</h2>
          <p className="text-sm font-light text-miiles-gray-400">{dt("dashboard.text59")}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {flows.map((flow, i) => (
            <motion.div
              key={flow.id}
              initial={{ y: 10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: i * 0.05 }}
              className={`aspect-[4/3] rounded-[24px] overflow-hidden cursor-pointer transition-colors group relative flex flex-col justify-end p-6 ${isDark ? 'bg-black hover:bg-zinc-900 ring-1 ring-white/10' : 'bg-white hover:bg-miiles-gray-50 ring-1 ring-[#E5E7EB]'}`}
              onClick={() => navigate(`/boards/${flow.id}`)}
            >
              <div className="flex items-center justify-between w-full">
                <div className={`flex items-center gap-3 min-w-0 ${isDark ? 'text-white' : 'text-black'}`}>
                  <LayoutDashboard className="w-[22px] h-[22px] shrink-0" strokeWidth={1.5} />
                  <span className="font-normal text-[16px] truncate">{flow.name}</span>
                </div>
                <button
                  onClick={(e) => handleDelete(e, flow.id)}
                  className={`p-2 rounded-full opacity-0 group-hover:opacity-100 transition-all ${isDark ? 'hover:bg-white/10 text-white/40 hover:text-white' : 'hover:bg-black/5 text-black/30 hover:text-black'}`}
                  aria-label={dt("dashboard.text60")}
                >
                  <Trash2 size={16} strokeWidth={1.5} />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Compartidos conmigo */}
      {shared.length > 0 && (
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <Users size={20} strokeWidth={1.5} className={isDark ? 'text-white/70' : 'text-miiles-gray-600'} />
            <h2 className={`text-lg font-normal ${isDark ? 'text-white' : 'text-black'}`}>{dt("dashboard.text61")}</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {shared.map((flow, i) => (
              <motion.div
                key={flow.id}
                initial={{ y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: i * 0.05 }}
                className={`aspect-[4/3] rounded-[24px] overflow-hidden cursor-pointer transition-colors group relative flex flex-col justify-between p-6 ${isDark ? 'bg-black hover:bg-zinc-900 ring-1 ring-white/10' : 'bg-white hover:bg-miiles-gray-50 ring-1 ring-[#E5E7EB]'}`}
                onClick={() => navigate(`/boards/${flow.id}`)}
              >
                <div className="flex items-center justify-between">
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-normal ${
                    flow.role === "editor"
                      ? isDark ? "bg-white/10 text-white/80" : "bg-miiles-blue-light text-miiles-blue"
                      : isDark ? "bg-white/5 text-white/50" : "bg-miiles-gray-100 text-miiles-gray-600"
                  }`}>
                    {flow.role === "editor" ? dt("dashboard.text62") : dt("dashboard.text63")}
                  </span>
                  <button
                    onClick={(e) => handleLeave(e, flow.id)}
                    className={`p-2 rounded-full opacity-0 group-hover:opacity-100 transition-all ${isDark ? 'hover:bg-white/10 text-white/40 hover:text-white' : 'hover:bg-black/5 text-black/30 hover:text-black'}`}
                    aria-label={dt("dashboard.text64")}
                    title={dt("dashboard.text64")}
                  >
                    <LogOut size={16} strokeWidth={1.5} />
                  </button>
                </div>
                <div className={`flex items-center gap-3 min-w-0 ${isDark ? 'text-white' : 'text-black'}`}>
                  <LayoutDashboard className="w-[22px] h-[22px] shrink-0" strokeWidth={1.5} />
                  <span className="font-normal text-[16px] truncate">{flow.name}</span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
