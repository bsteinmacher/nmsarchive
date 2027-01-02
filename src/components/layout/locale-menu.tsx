"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Languages } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { setLocale } from "@/i18n/actions";
import { localeLabels, locales } from "@/i18n/locales";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function LocaleMenu() {
  const locale = useLocale();
  const t = useTranslations("common");
  const router = useRouter();
  const [pending, setPending] = useState(false);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        disabled={pending}
        className="flex h-8 w-full items-center gap-2 rounded-lg px-2 text-sm hover:bg-muted hover:text-foreground disabled:opacity-50"
        aria-label={t("language")}
      >
        <Languages className="size-4" />
        <span className="group-data-[collapsible=icon]:hidden">{t("language")}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-44">
        <DropdownMenuRadioGroup
          value={locale}
          onValueChange={(next) => {
            if (next === locale) return;
            setPending(true);
            void (async () => {
              await setLocale(next);
              router.refresh();
              setPending(false);
            })();
          }}
        >
          {locales.map((code) => (
            <DropdownMenuRadioItem key={code} value={code}>
              {localeLabels[code]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
