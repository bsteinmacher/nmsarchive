"use client";

import { Copy } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function SeedLine({ seed }: { seed: string }) {
  const t = useTranslations("archive");
  if (!seed || seed === "0x0") return null;

  return (
    <div className="flex items-center gap-1 text-xs text-muted-foreground">
      <span>{t("seedLabel")}</span>
      <code className="font-mono break-all">{seed}</code>
      <Button
        type="button"
        size="icon-xs"
        variant="ghost"
        aria-label={t("copySeed")}
        onClick={() => {
          void navigator.clipboard.writeText(seed).then(() => {
            toast.success(t("seedCopied"));
          });
        }}
      >
        <Copy aria-hidden="true" />
      </Button>
    </div>
  );
}
