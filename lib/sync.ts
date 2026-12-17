import { createAdminClient } from "./supabase/admin";
import { belongsTo, getTranscript, isRecorded, listCalls, transcriptToText } from "./ringover";
import { anonymize, pseudonymize } from "./anonymize";

type CallRow = {
  id: string;
  ringover_user: string;
  started_at: string | null;
  direction: string | null;
  duration_s: number | null;
  correspondent: string | null;
  transcript: string | null;
  synced_at: string;
};

export type SyncResult = { days: number; found: number; saved: number; error?: string };

/**
 * Récupère les appels enregistrés de l'utilisateur cible sur les N derniers jours
 * et les enregistre dans Supabase (transcription anonymisée uniquement).
 * Relancer ne crée pas de doublons ; une transcription arrivée plus tard complète la ligne existante.
 */
export async function syncCalls(days: number): Promise<SyncResult> {
  const target = process.env.RINGOVER_TARGET_USER ?? "Lalaina";
  const supabase = createAdminClient();
  const result: SyncResult = { days, found: 0, saved: 0 };

  try {
    const end = new Date();
    const start = new Date(end.getTime() - days * 86400_000);
    const calls = (await listCalls(start, end)).filter((c) => belongsTo(c, target) && isRecorded(c));
    result.found = calls.length;

    const withText: CallRow[] = [];
    const withoutText: CallRow[] = [];
    for (const c of calls) {
      const raw = transcriptToText(await getTranscript(c));
      const counterpart = c.direction === "out" ? c.to_number : c.from_number;
      const row: CallRow = {
        id: String(c.cdr_id ?? c.call_id),
        ringover_user: target,
        started_at: c.start_time ?? null,
        direction: c.direction ?? null,
        duration_s: c.incall_duration ?? c.total_duration ?? null,
        correspondent: pseudonymize(counterpart),
        transcript: raw ? anonymize(raw, [c.from_number, c.to_number]) : null,
        synced_at: new Date().toISOString(),
      };
      (row.transcript ? withText : withoutText).push(row);
    }

    if (withText.length) {
      const { error } = await supabase.from("calls").upsert(withText, { onConflict: "id" });
      if (error) throw error;
    }
    if (withoutText.length) {
      // Ne pas écraser une transcription déjà enregistrée
      const { error } = await supabase.from("calls").upsert(withoutText, { onConflict: "id", ignoreDuplicates: true });
      if (error) throw error;
    }
    result.saved = withText.length + withoutText.length;
  } catch (e) {
    result.error = e instanceof Error ? e.message : String(e);
  }

  await supabase.from("sync_runs").insert(result);
  return result;
}
