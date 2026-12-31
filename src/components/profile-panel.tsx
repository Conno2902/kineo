// Profil-Bereich „Profile auf diesem Gerät": mehrere Personen (oder Test-/Zweitprofil)
// getrennt halten. Ein Wechsel sichert den aktuellen Stand und lädt den des Zielprofils;
// die Seite wird danach neu geladen, damit jede Komponente den neuen Stand liest.
import { useState } from "react";
import { Check, Plus, Trash2, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Panel } from "@/components/movelet-ui";
import { t as tr } from "@/i18n";
import { useConfirm } from "@/hooks/use-confirm";
import {
  activeProfileId, cleanProfileId, PROFILES_KEY, readProfiles, syncFileName, switchProfile,
  type ProfileInfo,
} from "@/lib/profile-id";

const MAX_PROFILES = 6;

function writeList(list: ProfileInfo[]) {
  try { localStorage.setItem(PROFILES_KEY, JSON.stringify(list)); } catch { /* voll */ }
}

export function ProfilePanel() {
  const confirm = useConfirm();
  const [list, setList] = useState<ProfileInfo[]>(() => readProfiles(localStorage));
  const active = activeProfileId(localStorage);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  const add = () => {
    const clean = name.trim().slice(0, 24);
    if (!clean) return;
    if (list.length >= MAX_PROFILES) return;
    const base = clean.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 20) || "profil";
    let id = base;
    let n = 2;
    while (list.some((p) => p.id === id)) { id = `${base}-${n++}`; }
    const next: ProfileInfo = { id, name: clean, createdAt: new Date().toISOString() };
    const updated = [...list, next];
    writeList(updated);
    setList(updated);
    setName("");
  };

  const use = async (id: string) => {
    if (id === active || busy) return;
    const p = list.find((x) => x.id === id);
    const ok = await confirm({
      title: tr("Zu „{n}“ wechseln?", { n: p?.name ?? id }),
      description: tr("Der aktuelle Stand wird gesichert und beim Zurückwechseln wieder geladen. Die Seite lädt danach neu."),
      confirmLabel: tr("Wechseln"),
    });
    if (!ok) return;
    setBusy(true);
    switchProfile(localStorage, id);
    window.location.reload();
  };

  const remove = async (id: string) => {
    if (id === active || busy) return;
    const p = list.find((x) => x.id === id);
    const ok = await confirm({
      title: tr("Profil „{n}“ löschen?", { n: p?.name ?? id }),
      description: tr("Die Daten dieses Profils werden von diesem Gerät entfernt. Das lässt sich nicht rückgängig machen."),
      confirmLabel: tr("Löschen"),
      destructive: true,
    });
    if (!ok) return;
    try { localStorage.removeItem(`kineo:profileData:${id}`); } catch { /* egal */ }
    const updated = list.filter((x) => x.id !== id);
    writeList(updated);
    setList(updated);
  };

  return (
    <div className="space-y-4">
      <Panel className="space-y-4 p-5">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary" aria-hidden="true"><UserRound className="size-5" /></span>
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-semibold">{tr("Mehrere Profile auf einem Gerät")}</h3>
            <p className="text-sm text-foreground/80">
              {tr("Jedes Profil hat eigenen Verlauf, eigene Einstellungen und eine eigene Sync-Datei. Praktisch für ein geteiltes Gerät – oder zum Ausprobieren, ohne die eigenen Daten anzufassen.")}
            </p>
          </div>
        </div>
        <ul className="space-y-2">
          {list.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-sunken/50 px-3 py-2.5">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{p.name}</span>
                <span className="block truncate text-xs text-foreground/70">{syncFileName(p.id)}</span>
              </span>
              {p.id === active ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2.5 py-1 text-xs font-medium text-primary">
                  <Check className="size-3.5" aria-hidden="true" />{tr("Aktiv")}
                </span>
              ) : (
                <>
                  <Button variant="outline" size="sm" className="h-9 rounded-xl" disabled={busy} onClick={() => void use(p.id)}>{tr("Wechseln")}</Button>
                  <Button variant="ghost" size="icon" className="size-9 rounded-xl text-foreground/70 hover:text-destructive" aria-label={tr("Profil {n} löschen", { n: p.name })} disabled={busy || list.length <= 1} onClick={() => void remove(p.id)}>
                    <Trash2 className="size-4" aria-hidden="true" />
                  </Button>
                </>
              )}
            </li>
          ))}
        </ul>
        {list.length < MAX_PROFILES && (
          <div className="flex flex-wrap items-end gap-2">
            <div className="min-w-0 flex-1">
              <Label htmlFor="prof-new-name" className="text-sm">{tr("Neues Profil (Name)")}</Label>
              <Input id="prof-new-name" value={name} maxLength={24} onChange={(e) => setName(e.target.value)} placeholder={tr("z. B. Partnerin, Testprofil")} className="mt-1 h-10" />
            </div>
            <Button className="h-10 rounded-xl" disabled={!name.trim()} onClick={add}>
              <Plus className="size-4" aria-hidden="true" />{tr("Anlegen")}
            </Button>
          </div>
        )}
        {cleanProfileId(active) === null && (
          <p role="status" className="text-xs text-foreground/70">{tr("Aktives Profil: Standard (lässt sich nicht löschen).")}</p>
        )}
      </Panel>
    </div>
  );
}
