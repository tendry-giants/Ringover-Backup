import { createHmac } from "crypto";

const PATTERNS: [RegExp, string][] = [
  [/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[EMAIL]"],
  [/\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){2,7}\b/g, "[IBAN]"],
  [/\b(?:\d[ -]?){13,19}\b/g, "[NUMERO_CARTE]"],
  [/(?:\+|00)?\d[\d .\-/]{7,}\d/g, "[TEL]"],
  [
    /\b\d{1,4}\s?,?\s?(?:rue|avenue|av\.|boulevard|bd|chaussée|place|chemin|straat|laan)\s+[\p{L}' -]+/giu,
    "[ADRESSE]",
  ],
];

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Noms à masquer, définis dans la variable d'environnement ANON_NAMES (séparés par des virgules). */
function namesToMask(): string[] {
  return (process.env.ANON_NAMES ?? "")
    .split(",")
    .map((n) => n.trim())
    .filter(Boolean);
}

export function anonymize(text: string, extras: (string | undefined | null)[] = []): string {
  let out = text;
  for (const value of extras) {
    if (value) out = out.split(String(value)).join("[TEL]");
  }
  for (const [re, rep] of PATTERNS) out = out.replace(re, rep);
  for (const name of namesToMask()) {
    out = out.replace(new RegExp(`(?<![\\p{L}])${escapeRegExp(name)}(?![\\p{L}])`, "giu"), "[NOM]");
  }
  return out;
}

/** Remplace un numéro par un code stable et non réversible (HMAC avec un secret). */
export function pseudonymize(value?: string | null): string | null {
  if (!value) return null;
  const salt = process.env.HASH_SECRET ?? "";
  return createHmac("sha256", salt).update(String(value)).digest("hex").slice(0, 12);
}
