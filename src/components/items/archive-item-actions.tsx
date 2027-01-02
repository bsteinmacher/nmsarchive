"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useErrorText } from "@/i18n/use-error-text";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { archivedToNmsItem } from "@/lib/archive-export";
import { type NmsItemFile } from "@/lib/nmsitem";
import { downloadNmsItemFile } from "@/lib/nmsitem-zip";
import { trpc } from "@/lib/trpc";
import { useSaveSession } from "@/stores/save-session";
import type { ArchivedItemSummary } from "@/types/archive";
import { ApplyToSaveDialog } from "./apply-to-save-dialog";
import { ExportMenu } from "./export-menu";

export function ArchiveItemActions({
  item,
  onDetails,
}: {
  item: ArchivedItemSummary;
  onDetails: () => void;
}) {
  const t = useTranslations("common");
  const errorText = useErrorText();
  const router = useRouter();
  const utils = trpc.useUtils();
  const saveReady = useSaveSession((s) => s.status === "ready");
  const [choiceFile, setChoiceFile] = useState<NmsItemFile | null>(null);

  async function loadDetail() {
    return utils.items.get.fetch({ id: item.id });
  }

  async function onApply() {
    try {
      const detail = await loadDetail();
      const file = archivedToNmsItem(detail);
      if (!file) return;
      if (!saveReady) {
        router.push("/save");
        return;
      }
      setChoiceFile(file);
    } catch (err) {
      toast.error(errorText(err, t("failApply")));
    }
  }

  async function onDownload() {
    try {
      const detail = await loadDetail();
      const file = archivedToNmsItem(detail);
      if (!file) return;
      downloadNmsItemFile(file);
      toast.success(t("exportedNmsitem"));
    } catch (err) {
      toast.error(errorText(err, t("failExport")));
    }
  }

  return (
    <>
      <div className="flex flex-wrap justify-end gap-2">
        <Button size="sm" variant="ghost" onClick={onDetails}>
          {t("details")}
        </Button>
        <ExportMenu
          variant="archive"
          onApply={() => {
            if (!saveReady) {
              router.push("/save");
              return;
            }
            void onApply();
          }}
          onDownload={() => {
            void onDownload();
          }}
        />
      </div>
      <ApplyToSaveDialog
        open={choiceFile != null}
        onOpenChange={(next) => {
          if (!next) setChoiceFile(null);
        }}
        sourceFile={choiceFile}
      />
    </>
  );
}
