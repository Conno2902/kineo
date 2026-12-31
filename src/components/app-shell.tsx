import type React from "react";
import { Outlet } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { useIsDark } from "@/lib/theme";
import { t } from "@/i18n";
import { useUiEnLoaded } from "@/i18n/use-ui-en";
import { SpeechCaption } from "@/components/speech-caption";

export function AppShell() {
  const dark = useIsDark();
  /* Die englische Tabelle kommt per dynamic import – ankommen = neu rendern */
  useUiEnLoaded();
  // Lichtpunkt der Karten folgt dem Mauszeiger (rein dekorativ)
  const onHover = (e: React.MouseEvent<HTMLDivElement>) => {
    if (document.documentElement.dataset.input === "touch") return;
    const el = (e.target as Element | null)?.closest?.(".mv-glow-card") as HTMLElement | null;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
  };
  return (
    <div className="mv-backdrop flex min-h-svh flex-col text-foreground" onMouseMove={onHover}>
      <a
        href="#arbeitsbereich"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-background focus:px-3 focus:py-2 focus:text-sm focus:shadow"
      >
        {t("Zum Inhalt springen")}
      </a>
      <main className="flex flex-1 flex-col">
        <Outlet />
      </main>
      <SpeechCaption />
      <Toaster theme={dark ? "dark" : "light"} />
    </div>
  );
}

export default AppShell;
