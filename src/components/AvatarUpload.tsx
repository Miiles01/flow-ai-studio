import { useState } from "react";
import { Camera, Loader2 } from "lucide-react";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { uploadAvatar } from "@/lib/avatarUpload";
import { toast } from "sonner";
import AvatarCropDialog from "@/components/AvatarCropDialog";

type Props = {
  userId: string;
  avatarUrl: string;
  fallback: string;
  onUploaded: (url: string) => void;
  size?: "sm" | "lg";
};

export default function AvatarUpload({ userId, avatarUrl, fallback, onUploaded, size = "lg" }: Props) {
  const [uploading, setUploading] = useState(false);
  const dim = size === "lg" ? "h-20 w-20" : "h-16 w-16";

  const [open, setOpen] = useState(false);

  const handleConfirm = async (blob: Blob) => {
    setUploading(true);
    try {
      const url = await uploadAvatar(userId, blob);
      onUploaded(url);
      toast.success("Foto actualizada");
    } finally {
      setUploading(false);
    }
  };

  return (
    <>
    <div className="relative group cursor-pointer" onClick={() => setOpen(true)}>
      <Avatar className={dim}>
        {avatarUrl && <AvatarImage src={avatarUrl} alt="Avatar" />}
        <AvatarFallback className="bg-foreground text-background text-lg">{fallback}</AvatarFallback>
      </Avatar>
      <div className="absolute inset-0 rounded-full bg-foreground/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
        {uploading ? (
          <Loader2 size={18} className="animate-spin text-background" />
        ) : (
          <Camera size={18} className="text-background" />
        )}
      </div>
    </div>
    <AvatarCropDialog open={open} onOpenChange={setOpen} onConfirm={handleConfirm} />
    </>
  );
}
