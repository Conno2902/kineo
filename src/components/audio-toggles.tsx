// Stimme und Signaltöne im laufenden Player: zwei klar beschriftete Schalter mit sichtbarem Zustand.
// An = getönt in Akzentfarbe + „an“, Aus = Umriss, durchgestrichenes Symbol + „aus“. Farbe ist nie das einzige Signal.
// Getönt statt gefüllt: Die Hauptaktion des Players (Start/Pause/Satz geschafft) bleibt die einzige volle Akzentfläche.
import { Bell, BellOff, Settings2, Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";
import { t } from "@/i18n";

function Pill({ on, onClick, disabled, iconOn: On, iconOff: Off, label, compact, kbd, iconOnly, className }: {
  on: boolean; onClick: () => void; disabled?: boolean; iconOn: typeof Bell; iconOff: typeof Bell; label: string; compact?: boolean; kbd?: string; iconOnly?: boolean; className?: string;
}) {
  const Icon = on ? On : Off;
  // Nur Symbol: rund, an = gefüllt in Akzentfarbe, aus = Umriss mit durchgestrichenem Symbol (Zustand nie nur über Farbe)
  if (iconOnly) return (
    <button type="button" onClick={onClick} disabled={disabled} aria-pressed={on} aria-keyshortcuts={kbd}
      aria-label={`${label}: ${on ? t("an") : t("aus")}`} title={`${label} ${on ? t("ausschalten") : t("einschalten")}`}
      className={cn("mv-press mv-hit relative grid size-10 shrink-0 place-items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-40",
        on ? "border-primary/70 bg-primary/15 text-primary" : "border-line-strong bg-transparent text-foreground/70 hover:bg-sunken", "forced-colors:border-[ButtonText]", className)}>
      <Icon className="size-[1.15rem]" aria-hidden="true" />
    </button>
  );
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-pressed={on} aria-keyshortcuts={kbd}
      aria-label={`${label}: ${on ? t("an") : t("aus")}`}
      title={`${label} ${on ? t("ausschalten") : t("einschalten")}`}
      className={cn(
        "mv-press inline-flex min-h-11 items-center gap-2 rounded-full border px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-50",
        compact && "min-h-10 gap-1.5 px-2.5 text-xs",
        on ? "border-primary/70 bg-primary/15 text-foreground" : "border-line-strong bg-transparent text-foreground/85 hover:bg-sunken",
        "forced-colors:border-[ButtonText]",
      )}>
      <Icon className={cn("shrink-0", compact ? "size-4" : "size-[1.1rem]")} aria-hidden="true" />
      <span className="whitespace-nowrap">{label}</span>
      <span aria-hidden="true" className={cn("rounded-full px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide",
        on ? "bg-primary/25 text-primary" : "bg-foreground/10 line-through decoration-1")}>{on ? t("an") : t("aus")}</span>
    </button>
  );
}

/** Zwei Schalter „Stimme“ und „Töne“; optional ein Knopf für die ausführlichen Ton-Einstellungen. */
export function AudioToggles({ voice, onVoice, sound, onSound, voiceDisabled, compact, onMore, className, iconOnly, soundInSheetOnPhone }: {
  voice: boolean; onVoice: (v: boolean) => void; sound: boolean; onSound: (v: boolean) => void;
  voiceDisabled?: boolean; compact?: boolean; onMore?: () => void; className?: string; iconOnly?: boolean;
  /** Am Handy (unter 640 px) liegt „Töne“ nur im Einstellungsblatt – der Kopf bleibt ruhig. */
  soundInSheetOnPhone?: boolean;
}) {
  return (
    <div role="group" aria-label={t("Ton im Training")} className={cn("flex items-center gap-1.5", className)}>
      <Pill on={voice} onClick={() => onVoice(!voice)} disabled={voiceDisabled} iconOn={Volume2} iconOff={VolumeX} label={t("Stimme")} compact={compact} kbd="V" iconOnly={iconOnly} />
      <Pill on={sound} onClick={() => onSound(!sound)} iconOn={Bell} iconOff={BellOff} label={t("Töne")} compact={compact} kbd="M" iconOnly={iconOnly} className={soundInSheetOnPhone ? "max-sm:hidden" : undefined} />
      {onMore && (
        <button type="button" onClick={onMore} aria-label={t("Ton, Stimme und Sprachsteuerung")} title={t("Ton, Stimme und Sprachsteuerung")}
          className="mv-press mv-hit grid size-10 shrink-0 place-items-center rounded-full text-foreground/80 hover:bg-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <Settings2 className="size-[1.1rem]" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
