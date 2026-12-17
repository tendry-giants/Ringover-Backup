/* eslint-disable @typescript-eslint/no-explicit-any */
// Client minimal de l'API publique Ringover v2.
// Limites connues : ~2 requêtes/seconde, 15 jours maximum par requête, 1000 résultats par page.

const BASE_URL = "https://public-api.ringover.com/v2";
const MAX_DAYS_PER_REQUEST = 15;
const PAGE_SIZE = 1000;

export type RingoverCall = Record<string, any>;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function ringoverGet(path: string, params: Record<string, string | number> = {}) {
  const key = process.env.RINGOVER_API_KEY;
  if (!key) throw new Error("RINGOVER_API_KEY manquante");
  const url = new URL(BASE_URL + path);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));

  await sleep(550);
  const res = await fetch(url, { headers: { Authorization: key }, cache: "no-store" });
  if (res.status === 204) return {};
  if (res.status === 401) throw new Error("Clé API Ringover refusée (401) : vérifiez la clé et ses permissions.");
  if (!res.ok) throw new Error(`Ringover ${path} : HTTP ${res.status} ${await res.text()}`);
  return res.json();
}

const iso = (d: Date) => d.toISOString().replace(/\.\d{3}Z$/, ".000Z");

/** Liste tous les appels entre deux dates (découpage en tranches de 15 jours + pagination). */
export async function listCalls(start: Date, end: Date): Promise<RingoverCall[]> {
  const calls: RingoverCall[] = [];
  let cursor = new Date(start);
  while (cursor < end) {
    const sliceEnd = new Date(Math.min(cursor.getTime() + MAX_DAYS_PER_REQUEST * 86400_000, end.getTime()));
    for (let offset = 0; ; offset += PAGE_SIZE) {
      const data = await ringoverGet("/calls", {
        start_date: iso(cursor),
        end_date: iso(sliceEnd),
        limit_count: PAGE_SIZE,
        limit_offset: offset,
        expand: "transcription",
      });
      const batch: RingoverCall[] = data.call_list ?? data.calls ?? [];
      calls.push(...batch);
      if (batch.length < PAGE_SIZE) break;
    }
    cursor = sliceEnd;
  }
  return calls;
}

export function belongsTo(call: RingoverCall, target: string): boolean {
  const u = call.user ?? {};
  const text = [u.firstname, u.lastname, u.email, u.concat_name].filter(Boolean).join(" ").toLowerCase();
  return text.includes(target.toLowerCase());
}

export function isRecorded(call: RingoverCall): boolean {
  return Boolean(call.record || call.private_record_link || call.record_url || call.transcription);
}

/** Récupère la transcription, depuis la liste ou à défaut depuis le détail de l'appel. */
export async function getTranscript(call: RingoverCall): Promise<any> {
  if (call.transcription) return call.transcription;
  if (!call.call_id) return null;
  try {
    const detail = await ringoverGet(`/calls/${call.call_id}`);
    const item = Array.isArray(detail?.call_list) ? detail.call_list[0] : detail;
    return item?.transcription ?? null;
  } catch {
    return null;
  }
}

/** Convertit la transcription Ringover (speeches / words) en dialogue lisible. */
export function transcriptToText(t: any): string | null {
  if (!t) return null;
  if (typeof t === "string") return t;
  const speeches = Array.isArray(t) ? t : t.speeches;
  if (!Array.isArray(speeches)) return JSON.stringify(t);
  const lines = speeches
    .filter((s) => s && typeof s === "object")
    .map((s) => {
      const text =
        s.text ??
        s.speech ??
        (Array.isArray(s.words) ? s.words.map((w: any) => (typeof w === "object" ? w.word : w)).join(" ") : "");
      const speaker = s.speaker ?? s.channel ?? s.side ?? "?";
      return `[${speaker}] ${String(text).trim()}`;
    })
    .filter((l) => l.length > 4);
  return lines.length ? lines.join("\n") : null;
}
