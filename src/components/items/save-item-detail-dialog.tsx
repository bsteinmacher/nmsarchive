"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useErrorText } from "@/i18n/use-error-text";
import { useGameTerm } from "@/i18n/use-game-term";
import { useItemName, useSlotLabel } from "@/i18n/use-slot-label";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { isTypingTarget, neighborSlots } from "@/lib/item-nav";
import { getAdapter, type ExtractedSlot } from "@/lib/nms/extract";
import {
  archivedScreenshotUrl,
  matchingArchivedItems,
  saveSlotUiCategory,
} from "@/lib/archive-match";
import { slotCardTags } from "@/lib/auto-tags";
import { downloadNmsItemFile } from "@/lib/nmsitem-zip";
import { trpc } from "@/lib/trpc";
import { useSaveSession } from "@/stores/save-session";
import type { Category } from "@/types/nms";
import { ConfirmDeleteDialog } from "./confirm-delete-dialog";
import { ImportModelDialog } from "./import-model-dialog";
import { ItemTags } from "./item-tags";
import { SeedLine } from "./seed-line";

export function SaveItemDetailDialog({
  item,
  category,
  open,
  onOpenChange,
  onArchive,
  navItems = [],
  onNavigate,
}: {
  item: ExtractedSlot | null;
  category: Category;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onArchive?: (item: ExtractedSlot) => void;
  navItems?: ExtractedSlot[];
  onNavigate?: (item: ExtractedSlot) => void;
}) {
  const t = useTranslations("archive");
  const common = useTranslations("common");
  const errorText = useErrorText();
  const gameTerm = useGameTerm();
  const slotLabel = useSlotLabel();
  const itemName = useItemName();
  const exportItem = useSaveSession((s) => s.exportItem);
  const clearSlot = useSaveSession((s) => s.clearSlot);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [importModel, setImportModel] = useState(false);
  const actionCategory = item?.category ?? category;
  const adapter = getAdapter(actionCategory);
  const { prev, next } = neighborSlots(navItems, item);
  const slot = item ? slotLabel(item.slotLabel, item.index) : "—";
  const canImportModel =
    item != null &&
    !item.empty &&
    !item.readonly &&
    (actionCategory === "ship" ||
      actionCategory === "multitool" ||
      actionCategory === "freighter");
  const canClear =
    item != null &&
    !item.empty &&
    !item.readonly &&
    adapter.clear != null &&
    !(actionCategory === "freighter" && item.index === 0);
  const archived = trpc.items.list.useQuery(
    { category: item ? saveSlotUiCategory(item) : undefined },
    {
      enabled: open && item != null && !item.empty && !item.readonly,
    },
  );
  const archivedItems = archived.data?.items ?? [];
  const alreadyArchived = item
    ? matchingArchivedItems(archivedItems, item).length > 0
    : false;
  const photo = item ? archivedScreenshotUrl(archivedItems, item) : null;
  const tags = item && !item.empty ? slotCardTags(item) : [];
  const extraTags = [
    ...(item?.category === "squadron" && item.extra.race
      ? [gameTerm(item.extra.race)]
      : []),
    ...(item?.category === "squadron"
      ? [
          item.extra.unlocked === "false"
            ? t("locked")
            : item.extra.unlocked === "true"
              ? t("unlocked")
              : "",
        ].filter(Boolean)
      : []),
  ];

  if (!open && (confirmDelete || importModel)) {
    setConfirmDelete(false);
    setImportModel(false);
  }

  useEffect(() => {
    if (!open || !onNavigate) return;
    function onKey(event: KeyboardEvent) {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      if (isTypingTarget(event.target)) return;
      event.preventDefault();
      if (event.key === "ArrowLeft" && prev) onNavigate?.(prev);
      if (event.key === "ArrowRight" && next) onNavigate?.(next);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onNavigate, prev, next]);

  async function onClear() {
    if (!item) return;
    setClearing(true);
    try {
      await clearSlot(item.category, item.index);
      toast.success(common("deletedFromSave"));
      setConfirmDelete(false);
      onOpenChange(false);
    } catch (err) {
      toast.error(errorText(err, common("failDelete")));
    } finally {
      setClearing(false);
    }
  }

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && confirmDelete) {
            setConfirmDelete(false);
            return;
          }
          onOpenChange(nextOpen);
        }}
      >
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <div className="flex items-start gap-2">
              {onNavigate ? (
                <Button
                  type="button"
                  size="icon-sm"
                  variant="ghost"
                  className="mt-[-2px] shrink-0"
                  disabled={!prev}
                  aria-label={common("previousItem")}
                  onClick={() => prev && onNavigate(prev)}
                >
                  <ChevronLeft />
                </Button>
              ) : null}
              <div className="min-w-0 flex-1">
                <DialogTitle>
                  {item?.name && !item.empty
                    ? itemName(item)
                    : common("slotTitle", { slot })}
                </DialogTitle>
                <DialogDescription>
                  {common("slotTitle", { slot })}
                </DialogDescription>
              </div>
              {onNavigate ? (
                <Button
                  type="button"
                  size="icon-sm"
                  variant="ghost"
                  className="mt-[-2px] mr-6 shrink-0"
                  disabled={!next}
                  aria-label={common("nextItem")}
                  onClick={() => next && onNavigate(next)}
                >
                  <ChevronRight />
                </Button>
              ) : null}
            </div>
          </DialogHeader>
          <DialogBody className="grid gap-4">
            {photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={photo}
                alt=""
                className="aspect-video w-full rounded-lg object-cover outline outline-1 outline-[oklch(0_0_0_/_0.1)] dark:outline-[oklch(1_0_0_/_0.1)]"
              />
            ) : null}
            {item?.warning ? (
              <p className="rounded-lg border bg-muted/20 px-3 py-2 text-sm">
                {errorText(item.warning)}
              </p>
            ) : null}
            {alreadyArchived ? (
              <p className="text-sm text-muted-foreground">{t("inArchive")}</p>
            ) : null}
            <ItemTags tags={[...tags, ...extraTags]} />
            {item && !item.empty ? <SeedLine seed={item.seed} /> : null}
          </DialogBody>
          <DialogFooter className="sm:justify-between">
            {canClear ? (
              <Button
                type="button"
                variant="ghost"
                onClick={() => setConfirmDelete(true)}
              >
                {common("delete")}
              </Button>
            ) : (
              <span />
            )}
            <div className="flex flex-wrap justify-end gap-2">
              {canImportModel ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setImportModel(true)}
                >
                  {t("importModel")}
                </Button>
              ) : null}
              {item && !item.readonly && !item.empty ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    try {
                      downloadNmsItemFile(
                        exportItem(item.category, item.index),
                      );
                      toast.success(common("exportedNmsitem"));
                    } catch (err) {
                      toast.error(errorText(err, common("failExport")));
                    }
                  }}
                >
                  {common("exportNmsitem")}
                </Button>
              ) : null}
              {item && !item.readonly && !item.empty ? (
                <Button
                  type="button"
                  onClick={() => {
                    onArchive?.(item);
                  }}
                >
                  {common("archive")}
                </Button>
              ) : null}
            </div>
          </DialogFooter>
          <ConfirmDeleteDialog
            open={confirmDelete && item != null}
            title={
              item
                ? common("excludeNamed", { name: itemName(item) })
                : common("excludeItem")
            }
            description={
              item?.category === "frigate"
                ? t("frigateDelete")
                : item?.category === "squadron"
                  ? t("squadronDelete")
                  : t("slotDelete")
            }
            confirmLabel={common("excludeFromSave")}
            pending={clearing}
            onCancel={() => setConfirmDelete(false)}
            onConfirm={() => void onClear()}
          />
        </DialogContent>
        <ImportModelDialog
          item={canImportModel ? item : null}
          open={importModel && canImportModel}
          onOpenChange={setImportModel}
        />
      </Dialog>
    </>
  );
}
