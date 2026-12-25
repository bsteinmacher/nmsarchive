"use client";

import { useId, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useErrorText } from "@/i18n/use-error-text";
import { useGameTerm } from "@/i18n/use-game-term";
import { toast } from "sonner";
import {
  autoTagsFromArchived,
  mergeAutoTags,
  replaceClassTag,
  replaceMultitoolTypeTag,
} from "@/lib/auto-tags";
import { archivedToNmsItem } from "@/lib/archive-export";
import { archiveMultitoolType } from "@/lib/nms/multitool-type";
import { downloadNmsItemFile } from "@/lib/nmsitem-zip";
import type { NmsItemFile } from "@/lib/nmsitem";
import { useSaveSession } from "@/stores/save-session";
import { trpc } from "@/lib/trpc";
import { ItemTags } from "@/components/items/item-tags";
import { ScreenshotField } from "@/components/items/screenshot-field";
import { SeedLine } from "@/components/items/seed-line";
import { TagInput } from "@/components/items/tag-input";
import { CompanionRankField } from "@/components/items/companion-rank-field";
import { MultitoolTypeField } from "@/components/items/multitool-type-field";
import { ApplyToSaveDialog } from "@/components/items/apply-to-save-dialog";
import { ConfirmDeleteDialog } from "@/components/items/confirm-delete-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  companionClassFromRank,
  companionRankExtra,
  companionRankFromMetadata,
  emptyCompanionRank,
  type CompanionRank,
} from "@/lib/nms/extract/companion-battle";

export function ItemDetailDialog({
  itemId,
  open,
  onOpenChange,
}: {
  itemId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("archive");
  const common = useTranslations("common");
  const errorText = useErrorText();
  const gameTerm = useGameTerm();
  const router = useRouter();
  const utils = trpc.useUtils();
  const query = trpc.items.get.useQuery(
    { id: itemId ?? "" },
    { enabled: open && itemId != null },
  );
  const update = trpc.items.update.useMutation();
  const remove = trpc.items.delete.useMutation();
  const item = query.data;
  const saveStatus = useSaveSession((s) => s.status);
  const titleId = useId();
  const notesId = useId();
  const tagsId = useId();
  const errorId = useId();
  const [draftId, setDraftId] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [description, setDescription] = useState("");
  const [notes, setNotes] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [screenshotPath, setScreenshotPath] = useState<string | null>(null);
  const [rank, setRank] = useState<CompanionRank>(emptyCompanionRank);
  const [toolType, setToolType] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [applyOpen, setApplyOpen] = useState(false);

  function loadDraft() {
    if (!item) return;
    setDescription(item.description);
    setNotes(item.notes);
    setTags(item.tags.map((tag) => tag.label));
    setScreenshotPath(item.screenshotPath);
    setRank(
      companionRankFromMetadata({
        className: item.className,
        extra: item.metadata.extra,
      }),
    );
    setToolType(
      item.category === "multitool"
        ? archiveMultitoolType(item.shipType)
        : item.shipType,
    );
    setError(null);
  }

  if (item && item.id !== draftId) {
    setDraftId(item.id);
    setEditing(false);
    setConfirmDelete(false);
    setDescription(item.description);
    setNotes(item.notes);
    setTags(item.tags.map((tag) => tag.label));
    setScreenshotPath(item.screenshotPath);
    setRank(
      companionRankFromMetadata({
        className: item.className,
        extra: item.metadata.extra,
      }),
    );
    setToolType(
      item.category === "multitool"
        ? archiveMultitoolType(item.shipType)
        : item.shipType,
    );
    setError(null);
  }
  if (!item && draftId != null) {
    setDraftId(null);
    setEditing(false);
  }
  if (!open && (editing || confirmDelete || applyOpen)) {
    setEditing(false);
    setConfirmDelete(false);
    setApplyOpen(false);
  }

  const saveReady = saveStatus === "ready";

  function toNmsItem(): NmsItemFile | null {
    if (!item) return null;
    return archivedToNmsItem(item);
  }

  function onApply() {
    const file = toNmsItem();
    if (!file) return;
    if (!saveReady) {
      router.push("/save");
      return;
    }
    setApplyOpen(true);
  }

  function startEdit() {
    if (!item) return;
    setEditing(true);
    setConfirmDelete(false);
    const nextType =
      item.category === "multitool"
        ? archiveMultitoolType(item.shipType)
        : item.shipType;
    setToolType(nextType);
    const merged = mergeAutoTags(
      item.tags.map((tag) => tag.label),
      autoTagsFromArchived(item),
    );
    setTags(
      item.category === "multitool"
        ? replaceMultitoolTypeTag(merged, nextType)
        : merged,
    );
  }

  function cancelEdit() {
    loadDraft();
    setEditing(false);
  }

  async function commitEdits() {
    if (!item) return;
    const trimmed = description.trim();
    if (!trimmed) {
      setError(common("emptyTitle"));
      document.getElementById(titleId)?.focus();
      return;
    }
    const className = companionClassFromRank(rank);
    const nextType =
      item.category === "multitool"
        ? toolType.trim() || item.shipType
        : item.shipType;
    const nextTags =
      item.category === "companion"
        ? replaceClassTag(tags, className)
        : item.category === "multitool"
          ? replaceMultitoolTypeTag(tags, nextType)
          : tags;
    try {
      await update.mutateAsync({
        id: item.id,
        description: trimmed,
        notes: notes.trim(),
        tags: nextTags,
        screenshotPath,
        ...(item.category === "companion"
          ? {
              className: className || null,
              extra: companionRankExtra(item.metadata.extra ?? {}, rank),
            }
          : {}),
        ...(item.category === "multitool"
          ? { shipType: nextType || null }
          : {}),
      });
      await Promise.all([
        utils.items.get.invalidate({ id: item.id }),
        utils.items.list.invalidate(),
        utils.items.filterOptions.invalidate(),
        utils.items.listTags.invalidate(),
        utils.logs.list.invalidate(),
      ]);
      toast.success(common("editsSaved"));
      setTags(nextTags);
      setError(null);
      setEditing(false);
    } catch (err) {
      toast.error(errorText(err, common("failUpdate")));
    }
  }

  async function onDelete() {
    if (!item) return;
    try {
      await remove.mutateAsync({ id: item.id });
      await Promise.all([
        utils.items.list.invalidate(),
        utils.items.counts.invalidate(),
        utils.logs.list.invalidate(),
      ]);
      toast.success(t("leftArchive", { name: item.name }));
      onOpenChange(false);
    } catch (err) {
      toast.error(errorText(err, common("failDelete")));
    }
  }

  const title = item
    ? editing
      ? t("editTitle", { name: item.description.trim() || item.name })
      : item.description.trim() || item.name
    : t("archivedItem");

  const viewTags = item
    ? [
        ...item.tags.map((tag) => tag.label),
        ...(item.category === "squadron" && item.extra?.race
          ? [gameTerm(item.extra.race)]
          : []),
        ...(item.category === "squadron" &&
        item.metadata.extra?.unlocked === "false"
          ? [t("locked")]
          : item.category === "squadron" &&
              item.metadata.extra?.unlocked === "true"
            ? [t("unlocked")]
            : []),
      ]
    : [];

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next && confirmDelete) {
            setConfirmDelete(false);
            return;
          }
          onOpenChange(next);
        }}
      >
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
          </DialogHeader>

          <DialogBody className="grid gap-4">
            {query.isLoading ? (
              <p className="text-sm text-muted-foreground">{common("loadingItem")}</p>
            ) : query.error ? (
              <p className="text-sm text-destructive">{errorText(query.error.message)}</p>
            ) : item ? (
              <form
                className="grid gap-4"
                onSubmit={(event: FormEvent) => {
                  event.preventDefault();
                  void commitEdits();
                }}
                noValidate
              >
                <ScreenshotField
                  path={screenshotPath}
                  onPathChange={setScreenshotPath}
                  disabled={!editing || update.isPending}
                  editable={editing}
                />

                {editing ? (
                  <>
                    <div className="grid gap-2">
                      <Label htmlFor={titleId}>{common("title")}</Label>
                      <Input
                        id={titleId}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        aria-invalid={error ? true : undefined}
                        aria-describedby={error ? errorId : undefined}
                      />
                      {error ? (
                        <p id={errorId} className="text-sm text-destructive">
                          {error}
                        </p>
                      ) : null}
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor={notesId}>{common("description")}</Label>
                      <Textarea
                        id={notesId}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                      />
                    </div>
                    {item.category === "multitool" ? (
                      <MultitoolTypeField
                        id={`${tagsId}-type`}
                        value={toolType}
                        onChange={(next) => {
                          setToolType(next);
                          setTags((current) =>
                            replaceMultitoolTypeTag(current, next),
                          );
                        }}
                        disabled={update.isPending}
                      />
                    ) : null}
                    <div className="grid gap-2">
                      <Label htmlFor={tagsId}>{common("tags")}</Label>
                      <TagInput
                        id={tagsId}
                        value={tags}
                        onChange={setTags}
                        placeholder={t("tagPlaceholder")}
                      />
                    </div>
                    {item.category === "companion" ? (
                      <CompanionRankField
                        value={rank}
                        onChange={(next) => {
                          setRank(next);
                          setTags((current) =>
                            replaceClassTag(
                              current,
                              companionClassFromRank(next),
                            ),
                          );
                        }}
                        disabled={update.isPending}
                      />
                    ) : null}
                  </>
                ) : (
                  <>
                    {item.notes.trim() ? (
                      <p className="text-sm whitespace-pre-wrap">{item.notes}</p>
                    ) : null}
                    <ItemTags tags={viewTags} />
                    {item.category === "companion" &&
                    rank.atk &&
                    rank.agi &&
                    rank.hp ? (
                      <p className="text-sm text-muted-foreground">
                        {t("companionRankLine", {
                          atk: rank.atk,
                          agi: rank.agi,
                          hp: rank.hp,
                        })}
                      </p>
                    ) : null}
                    <SeedLine seed={item.seed} />
                  </>
                )}
              </form>
            ) : null}
          </DialogBody>

          <DialogFooter className={editing ? undefined : "sm:justify-between"}>
            {editing ? (
              <div className="flex flex-wrap justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={cancelEdit}
                  disabled={update.isPending}
                >
                  {common("cancel")}
                </Button>
                <Button
                  type="button"
                  onClick={() => void commitEdits()}
                  disabled={!item || update.isPending}
                >
                  {update.isPending ? common("saving") : common("saveEdits")}
                </Button>
              </div>
            ) : (
              <>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setConfirmDelete(true)}
                  disabled={!item}
                >
                  {common("delete")}
                </Button>
                <div className="flex flex-wrap justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={startEdit}
                    disabled={!item}
                  >
                    {common("edit")}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      const file = toNmsItem();
                      if (!file) return;
                      downloadNmsItemFile(file);
                      toast.success(common("exportedNmsitem"));
                    }}
                    disabled={!item}
                  >
                    {common("exportNmsitem")}
                  </Button>
                  {saveReady ? (
                    <Button type="button" onClick={onApply} disabled={!item}>
                      {common("applyToSave")}
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      onClick={() => router.push("/save")}
                      disabled={!item}
                    >
                      {t("openSave")}
                    </Button>
                  )}
                </div>
              </>
            )}
          </DialogFooter>
          <ConfirmDeleteDialog
            open={confirmDelete && item != null}
            title={
              item
                ? common("excludeNamed", { name: item.name })
                : common("excludeItem")
            }
            description={t("deleteArchiveBody")}
            confirmLabel={common("excludeItemConfirm")}
            pending={remove.isPending}
            onCancel={() => setConfirmDelete(false)}
            onConfirm={() => void onDelete()}
          />
        </DialogContent>
      </Dialog>

      <ApplyToSaveDialog
        open={applyOpen}
        onOpenChange={setApplyOpen}
        sourceFile={applyOpen ? toNmsItem() : null}
        onApplied={() => onOpenChange(false)}
      />
    </>
  );
}
