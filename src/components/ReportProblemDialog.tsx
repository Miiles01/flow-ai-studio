import { useState } from "react";
import { Loader2, MessageSquareWarning } from "lucide-react";
import { toast } from "sonner";
import dashboardI18n from "@/i18n";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const dt = (key: string): string => dashboardI18n.t(key) as string;
const MAX_MESSAGE_LENGTH = 2000;

type ReportProblemDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pagePath: string;
};

export default function ReportProblemDialog({ open, onOpenChange, pagePath }: ReportProblemDialogProps) {
  const { user } = useAuth();
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const text = message.trim();

  const send = async () => {
    if (!text || sending) return;
    if (!user) {
      toast.error(dt("dashboard.reportProblem.signIn"));
      return;
    }

    setSending(true);
    const { error } = await supabase.from("issue_reports").insert({
      user_id: user.id,
      message: text,
      page_path: pagePath.slice(0, 500) || null,
    });
    setSending(false);

    if (error) {
      toast.error(dt("dashboard.reportProblem.error"));
      return;
    }

    toast.success(dt("dashboard.reportProblem.success"));
    setMessage("");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => { if (!sending) onOpenChange(nextOpen); }}>
      <DialogContent className="w-[calc(100%-2rem)] gap-5 rounded-[24px] p-6 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 pr-6 font-normal">
            <MessageSquareWarning className="h-5 w-5" strokeWidth={1.5} />
            {dt("dashboard.reportProblem.title")}
          </DialogTitle>
          <DialogDescription className="font-light leading-relaxed">
            {dt("dashboard.reportProblem.description")}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <Label htmlFor="issue-report-message" className="font-normal">
            {dt("dashboard.reportProblem.label")}
          </Label>
          <Textarea
            id="issue-report-message"
            autoFocus
            value={message}
            maxLength={MAX_MESSAGE_LENGTH}
            onChange={(event) => setMessage(event.target.value)}
            placeholder={dt("dashboard.reportProblem.placeholder")}
            className="min-h-40 resize-none rounded-2xl p-4 font-light leading-relaxed"
            disabled={sending}
          />
        </div>

        <DialogFooter className="gap-2 sm:space-x-0">
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={sending}
            className="rounded-full font-light"
          >
            {dt("dashboard.reportProblem.cancel")}
          </Button>
          <Button
            type="button"
            onClick={send}
            disabled={!text || sending}
            className="rounded-full font-normal"
          >
            {sending && <Loader2 className="h-4 w-4 animate-spin" />}
            {sending ? dt("dashboard.reportProblem.sending") : dt("dashboard.reportProblem.send")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
