import { useState } from "react";
import { toast } from "sonner";
import { Upload, Loader2, Building2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Image } from "@/components/ui/image";

export default function LogoUpload({ value, onChange }) {
  const [uploading, setUploading] = useState(false);

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Please choose an image smaller than 2 MB.");
      return;
    }
    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadPublicFile({ file });
      onChange(file_url);
      toast.success("Logo uploaded");
    } catch (error) {
      toast.error(error?.message || "The logo could not be uploaded.");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };

  return (
    <div className="flex items-center gap-3">
      <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted/40">
        {value ? (
          <Image src={value} alt="Company logo" className="h-full w-full" fittingType="fill" />
        ) : (
          <Building2 className="h-5 w-5 text-muted-foreground" />
        )}
      </div>
      <div className="flex-1">
        <label className="inline-flex">
          <input type="file" accept="image/*" className="hidden" onChange={handleFile} />
          <Button type="button" variant="outline" size="sm" className="gap-1.5" asChild>
            <span>
              {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
              {uploading ? "Uploading" : "Upload logo"}
            </span>
          </Button>
        </label>
        <p className="mt-1 text-[10.5px] text-muted-foreground">PNG or SVG, up to 2 MB.</p>
      </div>
    </div>
  );
}