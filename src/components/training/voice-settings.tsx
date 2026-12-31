// Stimme & Ansagen: Coach an/aus, wie viel er spricht, welche Gerätestimme, Tempo – mit Hörprobe.
import { useEffect, useState } from "react";
import { Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Segmented } from "@/components/movelet-ui";
import { getRatePref, getVoicePref, listVoices, onVoicesReady, setRatePref, setVoicePref, speak, speechSupported, stopSpeaking, type VoiceOpt } from "@/lib/coach";
import { coachOn, setPref, setSoundOn, setTalkLevel, soundOn, talkLevel, type Talk } from "@/components/training/training-shared";
import { t } from "@/i18n";
import { COACH_STYLES, coachStyleLabel, getCoachStyle, setCoachStyle, type CoachStyle } from "@/lib/coach-style";
import { MusicVoiceSettings } from "@/components/training/music-voice-settings";
import { NeuralVoicePanel } from "@/components/training/neural-voice-panel";

const AUTO = "__auto";
const isIOS = () => typeof navigator !== "undefined" && /iPhone|iPad|iPod/.test(navigator.userAgent);
const isAndroid = () => typeof navigator !== "undefined" && /Android/.test(navigator.userAgent);

/** everywhere: im Profil – zeigt zusätzlich den Schalter für die Büro-Sprachansage. onChange: nach jeder Änderung (z. B. Kurzstatus aktualisieren). */
export function VoiceSettings({ onCoach, onSound, everywhere, onChange }: { onCoach?: (v: boolean) => void; onSound?: (v: boolean) => void; everywhere?: boolean; onChange?: () => void }) {
  const [voices, setVoices] = useState<VoiceOpt[]>([]);
  const [uri, setUri] = useState(getVoicePref() || AUTO);
  const [rate, setRate] = useState(getRatePref());
  const [talk, setTalk] = useState<Talk>(talkLevel);
  const [coach, setCoach] = useState(coachOn);
  const [snd, setSnd] = useState(soundOn);
  const [office, setOffice] = useState(() => localStorage.getItem("movelet:voice") !== "0");
  const [style, setStyle] = useState<CoachStyle>(getCoachStyle);
  useEffect(() => onVoicesReady(() => setVoices(listVoices())), []);
  const best = voices[0];
  const current = uri === AUTO ? best : voices.find((v) => v.uri === uri) ?? best;
  const sample = () => { stopSpeaking(); speak(t("Satz zwei. Zweiundsechzig Komma fünf Kilo, acht bis zehn Wiederholungen. Los geht's, du schaffst das!")); };
  /* Änderungen sofort hörbar machen – so merkt man den Unterschied direkt */
  const preview = (fn: () => void) => { fn(); window.setTimeout(sample, 60); };
  const weak = !current || current.quality === "basis";

  return (
    <div className="space-y-4">
      {everywhere && (
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="vs-office" className="text-sm">{t("Sprachansage in Büro-Pausen")}<span className="block text-xs font-normal text-foreground/65">{t("Liest Übung und Anleitung vor.")}</span></Label>
          <Switch id="vs-office" checked={office} onCheckedChange={(v) => { setOffice(v); localStorage.setItem("movelet:voice", v ? "1" : "0"); if (!v) stopSpeaking(); onChange?.(); }} />
        </div>
      )}
      <div className="flex items-center justify-between gap-3">
        <Label htmlFor="vs-coach" className="text-sm">{everywhere ? t("Coach-Stimme im Studio") : t("Coach-Stimme")}{everywhere && <span className="block text-xs font-normal text-foreground/65">{t("Sagt Sätze, Gewichte, Seitenwechsel und Pausen an.")}</span>}</Label>
        <Switch id="vs-coach" checked={coach} onCheckedChange={(v) => { setCoach(v); setPref("movelet:gymCoach", v); onCoach?.(v); if (!v) stopSpeaking(); onChange?.(); }} />
      </div>
      <div className="flex items-center justify-between gap-3">
        <Label htmlFor="vs-sound" className="text-sm">{t("Signaltöne")}{everywhere && <span className="block text-xs font-normal text-foreground/65">{t("3-2-1-Töne vor jedem Wechsel, in Büro und Studio.")}</span>}</Label>
        <Switch id="vs-sound" checked={snd} onCheckedChange={(v) => { setSnd(v); setSoundOn(v); onSound?.(v); onChange?.(); }} />
      </div>
      {(coach || (everywhere && office)) && (
        <>
          <div className="space-y-1.5">
            <Label htmlFor="vs-style" className="text-sm">{t("Ton des Coaches")}</Label>
            <Select value={style} onValueChange={(v) => { const s = v as CoachStyle; setStyle(s); setCoachStyle(s); onChange?.(); window.setTimeout(() => { stopSpeaking(); speak(t("Satz zwei. Zweiundsechzig Komma fünf Kilo, acht bis zehn Wiederholungen. Los geht's, du schaffst das!")); }, 60); }}>
              <SelectTrigger id="vs-style" className="h-11 w-full"><SelectValue>{coachStyleLabel(style)}</SelectValue></SelectTrigger>
              <SelectContent className="mv-train z-[90]">
                {COACH_STYLES.map((s) => <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <p className="text-xs text-foreground/70">{COACH_STYLES.find((s) => s.id === style)?.desc}</p>
          </div>
          <Segmented label={t("Wie viel spricht der Coach?")} value={talk} onChange={(v) => { setTalk(v); setTalkLevel(v); onChange?.(); }}
            options={[{ value: "knapp", label: t("Knapp") }, { value: "normal", label: t("Normal") }, { value: "viel", label: t("Viel") }]} />
          <p className="-mt-2 text-xs text-foreground/70">
            {talk === "knapp" ? t("Nur das Nötigste: Übung, Satz, Gewicht, Pausenende. Keine Tipps, keine Motivation.") : talk === "normal" ? t("Dazu ein Technik- oder Atemtipp mitten im Satz und in der Pause ein Ausblick auf das, was kommt.") : t("Dazu Motivation an den harten Stellen (letzte Wiederholungen, letzte 10 Sekunden), Wissen zur Übung und Erholungstipps in jeder Pause.")}
          </p>
          {speechSupported() && (
            <div className="space-y-1.5">
              <Label htmlFor="vs-voice" className="text-sm">{t("Stimme")}</Label>
              <div className="flex gap-2">
                <Select value={uri} onValueChange={(v) => preview(() => { setUri(v); setVoicePref(v === AUTO ? "" : v); })}>
                  <SelectTrigger id="vs-voice" className="h-11 min-w-0 flex-1"><SelectValue /></SelectTrigger>
                  <SelectContent className="mv-train z-[90]">
                    <SelectItem value={AUTO}>{best ? t("Automatisch – {n}", { n: best.name }) : t("Automatisch")}</SelectItem>
                    {voices.map((v) => (
                      <SelectItem key={v.uri} value={v.uri}>{v.name}{v.quality === "top" ? ` · ${t("sehr natürlich")}` : v.quality === "gut" ? ` · ${t("gut")}` : ""}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button variant="outline" className="h-11 shrink-0" onClick={sample}><Play aria-hidden="true" />{t("Probe")}</Button>
              </div>
              <p className="text-xs text-foreground/70">{voices.length <= 1
                ? t("Dein Gerät stellt der App gerade nur {n} Stimme bereit. In eingebetteten Browsern (z. B. in der Microsoft-App) sind es oft weniger – öffne Kineo direkt in Safari oder Chrome bzw. über das Symbol auf dem Startbildschirm, dann stehen alle Gerätestimmen zur Wahl.", { n: Math.max(1, voices.length) })
                : t("{n} Stimmen auf diesem Gerät. Die Auswahl spielt sofort eine Hörprobe ab.", { n: voices.length })}</p>
            </div>
          )}
          <Segmented label={t("Sprechtempo")} value={rate} onChange={(v) => preview(() => { setRate(v); setRatePref(v); })}
            options={[{ value: 0.86, label: t("Ruhig") }, { value: 1, label: t("Normal") }, { value: 1.12, label: t("Zügig") }, { value: 1.25, label: t("Schnell") }]} />
          <NeuralVoicePanel />
          {weak && (
            <p className="rounded-xl border border-line bg-sunken px-3 py-2 text-xs leading-relaxed text-foreground/80">
              {isIOS() ? t("Natürlicher klingt es mit einer Premium-Stimme: iPhone-Einstellungen › Bedienungshilfen › Gesprochene Inhalte › Stimmen › Deutsch › z. B. „Anna (Premium)“ oder „Markus (Erweitert)“ laden. Danach Kineo neu öffnen und hier auswählen.")
                : isAndroid() ? t("Natürlicher klingt es mit Google-Sprachausgabe: Android-Einstellungen › Bedienungshilfen › Text-in-Sprache › Google › Deutsch › Stimme mit hoher Qualität laden.")
                  : t("Natürlicher klingt es mit einer „Natural“-Stimme: In Microsoft Edge sind sie eingebaut, in Chrome die Stimme „Google Deutsch“ wählen.")}
            </p>
          )}
        </>
      )}
      <MusicVoiceSettings />
    </div>
  );
}
