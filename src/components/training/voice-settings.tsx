// Stimme & Ansagen: Coach an/aus, wie viel er spricht, welche Gerätestimme, Tempo – mit Hörprobe.
import { useEffect, useState } from "react";
import { Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Segmented } from "@/components/movelet-ui";
import { getRatePref, getVoicePref, listVoices, onVoicesReady, setRatePref, setVoicePref, speak, speechSupported, stopSpeaking, type VoiceOpt } from "@/lib/coach";
import { coachOn, setPref, setTalkLevel, soundOn, talkLevel, type Talk } from "@/components/training/training-shared";
import { t } from "@/i18n";

const AUTO = "__auto";
const isIOS = () => typeof navigator !== "undefined" && /iPhone|iPad|iPod/.test(navigator.userAgent);
const isAndroid = () => typeof navigator !== "undefined" && /Android/.test(navigator.userAgent);

export function VoiceSettings({ onCoach, onSound }: { onCoach?: (v: boolean) => void; onSound?: (v: boolean) => void }) {
  const [voices, setVoices] = useState<VoiceOpt[]>([]);
  const [uri, setUri] = useState(getVoicePref() || AUTO);
  const [rate, setRate] = useState(getRatePref());
  const [talk, setTalk] = useState<Talk>(talkLevel);
  const [coach, setCoach] = useState(coachOn);
  const [snd, setSnd] = useState(soundOn);
  useEffect(() => onVoicesReady(() => setVoices(listVoices())), []);
  const best = voices[0];
  const current = uri === AUTO ? best : voices.find((v) => v.uri === uri) ?? best;
  const sample = () => { stopSpeaking(); speak(t("Satz zwei. Zweiundsechzig Komma fünf Kilo, acht bis zehn Wiederholungen. Los geht's – du schaffst das!")); };
  const weak = !current || current.quality === "basis";

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <Label htmlFor="vs-coach" className="text-sm">{t("Coach-Stimme")}</Label>
        <Switch id="vs-coach" checked={coach} onCheckedChange={(v) => { setCoach(v); setPref("movelet:gymCoach", v); onCoach?.(v); if (!v) stopSpeaking(); }} />
      </div>
      <div className="flex items-center justify-between gap-3">
        <Label htmlFor="vs-sound" className="text-sm">{t("Signaltöne")}</Label>
        <Switch id="vs-sound" checked={snd} onCheckedChange={(v) => { setSnd(v); setPref("movelet:sound", v); onSound?.(v); }} />
      </div>
      {coach && (
        <>
          <Segmented label={t("Wie viel spricht der Coach?")} value={talk} onChange={(v) => { setTalk(v); setTalkLevel(v); }}
            options={[{ value: "knapp", label: t("Knapp") }, { value: "normal", label: t("Normal") }, { value: "viel", label: t("Viel") }]} />
          <p className="-mt-2 text-xs text-foreground/70">
            {talk === "knapp" ? t("Nur das Nötigste: Übung, Satz, Gewicht, Pausenende.") : talk === "normal" ? t("Dazu Technik und Atmung im Satz, Ausblick in der Pause.") : t("Dazu Motivation an den harten Stellen und Wissen zur Übung.")}
          </p>
          {speechSupported() && (
            <div className="space-y-1.5">
              <Label htmlFor="vs-voice" className="text-sm">{t("Stimme")}</Label>
              <div className="flex gap-2">
                <Select value={uri} onValueChange={(v) => { setUri(v); setVoicePref(v === AUTO ? "" : v); }}>
                  <SelectTrigger id="vs-voice" className="h-11 min-w-0 flex-1"><SelectValue /></SelectTrigger>
                  <SelectContent className="mv-train z-[90]">
                    <SelectItem value={AUTO}>{best ? t("Automatisch – {n}", { n: best.name }) : t("Automatisch")}</SelectItem>
                    {voices.slice(0, 14).map((v) => (
                      <SelectItem key={v.uri} value={v.uri}>{v.name}{v.quality === "top" ? ` · ${t("sehr natürlich")}` : v.quality === "gut" ? ` · ${t("gut")}` : ""}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button variant="outline" className="h-11 shrink-0" onClick={sample}><Play aria-hidden="true" />{t("Probe")}</Button>
              </div>
            </div>
          )}
          <Segmented label={t("Sprechtempo")} value={rate} onChange={(v) => { setRate(v); setRatePref(v); }}
            options={[{ value: 0.92, label: t("Ruhig") }, { value: 1, label: t("Normal") }, { value: 1.08, label: t("Zügig") }]} />
          {weak && (
            <p className="rounded-xl border border-line bg-sunken px-3 py-2 text-xs leading-relaxed text-foreground/80">
              {isIOS() ? t("Natürlicher klingt es mit einer Premium-Stimme: iPhone-Einstellungen › Bedienungshilfen › Gesprochene Inhalte › Stimmen › Deutsch › z. B. „Anna (Premium)“ laden. Danach hier auswählen.")
                : isAndroid() ? t("Natürlicher klingt es mit Google-Sprachausgabe: Android-Einstellungen › Bedienungshilfen › Text-in-Sprache › Google › Deutsch › Stimme mit hoher Qualität laden.")
                  : t("Natürlicher klingt es mit einer „Natural“-Stimme: In Microsoft Edge sind sie eingebaut, in Chrome die Stimme „Google Deutsch“ wählen.")}
            </p>
          )}
        </>
      )}
    </div>
  );
}
