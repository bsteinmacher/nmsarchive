import { getRequestConfig } from "next-intl/server";
import { cookies, headers } from "next/headers";
import { loadMessages } from "@/i18n/messages";
import {
  hasLocale,
  localeCookie,
  localeFromAcceptLanguage,
  type Locale,
} from "@/i18n/locales";

export default getRequestConfig(async () => {
  const store = await cookies();
  const requested = store.get(localeCookie)?.value;
  let locale: Locale;
  if (requested && hasLocale(requested)) {
    locale = requested;
  } else {
    const headerStore = await headers();
    locale = localeFromAcceptLanguage(headerStore.get("accept-language"));
  }
  return {
    locale,
    messages: await loadMessages(locale),
    timeZone: "America/Sao_Paulo",
  };
});
