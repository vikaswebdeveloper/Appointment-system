"use client";

import { ImagePlus, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";

export function PhotoUpload({ value, onChange }: { value: string; onChange: (url: string) => void }) {
  const [uploading, setUploading] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be 5 MB or smaller");
      if (input.current) input.current.value = "";
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/owner/uploads", { method: "POST", body: fd });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Upload failed");
      onChange(json.url);
      toast.success("Photo uploaded");
    } catch (err) {
      toast.error((err as Error).message || "Upload failed");
    } finally {
      setUploading(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className="flex items-start gap-4">
      <div className="relative flex h-28 w-40 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted">
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="Place photo preview" className="h-full w-full object-cover" />
        ) : (
          <ImagePlus className="h-6 w-6 text-muted-foreground" />
        )}
        {uploading && (
          <div role="status" className="absolute inset-0">
            <Skeleton className="h-full w-full rounded-none" />
            <span className="sr-only">Uploading photo</span>
          </div>
        )}
      </div>
      <div>
        <input ref={input} id="place-photo" type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={onFile} />
        <div className="flex flex-wrap gap-2">
          <label htmlFor="place-photo" className="inline-flex h-9 cursor-pointer items-center rounded-lg border border-input bg-card px-3.5 text-sm font-medium hover:bg-muted">
            {value ? "Replace photo" : "Upload photo"}
          </label>
          {value && (
            <button type="button" onClick={() => onChange("")} className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm text-danger hover:bg-danger/10">
              <Trash2 className="h-4 w-4" />
              Remove photo
            </button>
          )}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">JPEG, PNG or WebP, up to 5 MB. Real photos of the space build trust.</p>
      </div>
    </div>
  );
}
