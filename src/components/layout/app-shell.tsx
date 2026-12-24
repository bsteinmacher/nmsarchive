"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  ActivityRail,
  ActivityRailTrigger,
} from "@/components/layout/activity-rail";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { useSaveSession } from "@/stores/save-session";
import { isSavePath } from "@/types/nms";

export function AppShell({ children }: { children: ReactNode }) {
  const t = useTranslations("common");
  const nav = useTranslations("nav");
  const save = useTranslations("save");
  const pathname = usePathname();
  const saveReady = useSaveSession((s) => s.status === "ready");
  const saveName = useSaveSession((s) => s.summary?.saveName);
  const fileName = useSaveSession((s) => s.fileName);
  const inSave = isSavePath(pathname);
  const header =
    inSave && saveReady
      ? t("headerSave", {
          name: saveName || fileName || save("fallbackName"),
        })
      : nav("header");

  return (
    <>
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-3 focus:rounded-lg focus:bg-background focus:px-3 focus:py-2 focus:ring-3 focus:ring-ring/50"
      >
        {t("skipToContent")}
      </a>
      <AppSidebar />
      <SidebarInset className="h-svh max-h-svh overflow-hidden">
        <header className="flex h-12 shrink-0 items-center gap-2 border-b px-3">
          <SidebarTrigger />
          <Separator orientation="vertical" className="h-4" />
          <span className="text-sm text-muted-foreground">
            {header}
          </span>
          <div className="ml-auto md:hidden">
            <ActivityRailTrigger />
          </div>
        </header>
        <main
          id="conteudo"
          className="flex min-w-0 flex-1 flex-col overflow-y-auto p-6"
        >
          {children}
        </main>
      </SidebarInset>
      <ActivityRail />
    </>
  );
}
