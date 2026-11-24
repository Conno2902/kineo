// Bewegtes Gewicht greifbar machen (Welle 7): „so viel wie 2 Kleinwagen“. Durchschnittsgewichte, gerundet.
import { getLang, locale } from "@/i18n";

const THINGS: { kg: number; de: [string, string]; en: [string, string] }[] = [
  { kg: 12000, de: ["Linienbus", "Linienbusse"], en: ["city bus", "city buses"] },
  { kg: 5000, de: ["Elefant", "Elefanten"], en: ["elephant", "elephants"] },
  { kg: 2300, de: ["Nashorn", "Nashörner"], en: ["rhino", "rhinos"] },
  { kg: 1000, de: ["Kleinwagen", "Kleinwagen"], en: ["small car", "small cars"] },
  { kg: 500, de: ["Konzertflügel", "Konzertflügel"], en: ["grand piano", "grand pianos"] },
  { kg: 70, de: ["Waschmaschine", "Waschmaschinen"], en: ["washing machine", "washing machines"] },
];

/** z. B. „≈ 3,2 Kleinwagen“ – null bei sehr kleinem Volumen. */
export function volumeLike(kg: number): string | null {
  if (!(kg >= 70)) return null;
  const th = THINGS.find((x) => kg / x.kg >= 1) ?? THINGS[THINGS.length - 1];
  const n = kg / th.kg;
  const num = n >= 10 ? Math.round(n).toLocaleString(locale()) : (Math.round(n * 10) / 10).toLocaleString(locale(), { maximumFractionDigits: 1 });
  const names = getLang() === "en" ? th.en : th.de;
  const one = Math.round(n * 10) / 10 === 1;
  return getLang() === "en" ? `as much as ${num} ${one ? names[0] : names[1]}` : `so viel wie ${num} ${one ? names[0] : names[1]}`;
}
