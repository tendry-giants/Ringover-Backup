import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function CallPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: call } = await supabase.from("calls").select("*").eq("id", decodeURIComponent(id)).maybeSingle();
  if (!call) notFound();

  const lines: string[] = call.transcript ? call.transcript.split("\n") : [];

  return (
    <main>
      <p>
        <Link href="/">← Tous les appels</Link>
      </p>
      <h1>
        Appel du{" "}
        {call.started_at
          ? new Date(call.started_at).toLocaleString("fr-BE", {
              dateStyle: "full",
              timeStyle: "short",
              timeZone: "Europe/Brussels",
            })
          : "—"}
      </h1>
      <dl className="meta card">
        <div>
          <dt>Sens</dt>
          <dd>{call.direction === "in" ? "Entrant" : call.direction === "out" ? "Sortant" : "—"}</dd>
        </div>
        <div>
          <dt>Durée</dt>
          <dd>{call.duration_s != null ? `${Math.floor(call.duration_s / 60)} min ${call.duration_s % 60} s` : "—"}</dd>
        </div>
        <div>
          <dt>Correspondant (code)</dt>
          <dd>
            <code>{call.correspondent ?? "—"}</code>
          </dd>
        </div>
        <div>
          <dt>Identifiant Ringover</dt>
          <dd>
            <code>{call.id}</code>
          </dd>
        </div>
      </dl>

      <h2>Transcription anonymisée</h2>
      {lines.length ? (
        <div className="transcript card">
          {lines.map((line, i) => {
            const m = line.match(/^\[([^\]]+)\]\s?(.*)$/);
            return (
              <p key={i}>
                {m ? (
                  <>
                    <span className="speaker">{m[1]}</span> {m[2]}
                  </>
                ) : (
                  line
                )}
              </p>
            );
          })}
        </div>
      ) : (
        <p className="muted">La transcription n&apos;est pas encore disponible. Elle sera ajoutée à la prochaine synchro.</p>
      )}
    </main>
  );
}
