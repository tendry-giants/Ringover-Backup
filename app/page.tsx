import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { signOut, syncNow } from "./actions";

const PAGE_SIZE = 50;

export const dynamic = "force-dynamic";
export const maxDuration = 300; // le bouton de synchro peut prendre du temps

function fmtDate(d: string | null) {
  return d
    ? new Date(d).toLocaleString("fr-BE", { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Brussels" })
    : "—";
}

function fmtDuration(s: number | null) {
  if (s == null) return "—";
  return `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, "0")} s`;
}

type Search = { q?: string; dir?: string; page?: string; msg?: string };

export default async function Home({ searchParams }: { searchParams: Promise<Search> }) {
  const { q = "", dir = "", page = "1", msg } = await searchParams;
  const pageNum = Math.max(1, Number(page) || 1);
  const supabase = await createClient();

  let query = supabase
    .from("calls")
    .select("id, started_at, direction, duration_s, transcript", { count: "exact" })
    .order("started_at", { ascending: false })
    .range((pageNum - 1) * PAGE_SIZE, pageNum * PAGE_SIZE - 1);
  if (q) query = query.ilike("transcript", `%${q}%`);
  if (dir === "in" || dir === "out") query = query.eq("direction", dir);

  const [{ data: calls, count, error }, { data: runs }] = await Promise.all([
    query,
    supabase.from("sync_runs").select("*").order("ran_at", { ascending: false }).limit(1),
  ]);
  const lastRun = runs?.[0];
  const totalPages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));
  const qs = (p: number) => `/?${new URLSearchParams({ q, dir, page: String(p) })}`;

  return (
    <main>
      <header className="top">
        <h1>Appels de {process.env.RINGOVER_TARGET_USER ?? "Lalaina"}</h1>
        <div className="actions">
          <a className="button secondary" href="/api/export">
            Exporter pour l&apos;IA (JSONL)
          </a>
          <form action={signOut}>
            <button className="secondary">Déconnexion</button>
          </form>
        </div>
      </header>

      <section className="card sync">
        <div>
          <strong>{count ?? 0}</strong> appel(s) enregistré(s)
          {lastRun && (
            <span className="muted">
              {" "}
              · dernière synchro {fmtDate(lastRun.ran_at)}
              {lastRun.error ? ` (erreur : ${lastRun.error})` : ` (${lastRun.saved} appel(s))`}
            </span>
          )}
        </div>
        <form action={syncNow} className="inline">
          <select name="days" defaultValue="3">
            <option value="3">3 derniers jours</option>
            <option value="30">30 derniers jours</option>
            <option value="90">90 derniers jours</option>
          </select>
          <button>Synchroniser maintenant</button>
        </form>
      </section>
      {msg && <p className="notice">{msg}</p>}

      <form className="filters" method="get">
        <input name="q" defaultValue={q} placeholder="Rechercher dans les transcriptions…" />
        <select name="dir" defaultValue={dir}>
          <option value="">Entrants et sortants</option>
          <option value="in">Entrants</option>
          <option value="out">Sortants</option>
        </select>
        <button>Filtrer</button>
      </form>

      {error && <p className="error">Erreur Supabase : {error.message}</p>}

      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Sens</th>
            <th>Durée</th>
            <th>Début de la transcription</th>
          </tr>
        </thead>
        <tbody>
          {calls?.map((c) => (
            <tr key={c.id}>
              <td>
                <Link href={`/calls/${encodeURIComponent(c.id)}`}>{fmtDate(c.started_at)}</Link>
              </td>
              <td>{c.direction === "in" ? "↙ Entrant" : c.direction === "out" ? "↗ Sortant" : "—"}</td>
              <td>{fmtDuration(c.duration_s)}</td>
              <td className="excerpt">
                <Link href={`/calls/${encodeURIComponent(c.id)}`}>
                  {c.transcript ? c.transcript.slice(0, 140) + "…" : <em className="muted">Transcription pas encore disponible</em>}
                </Link>
              </td>
            </tr>
          ))}
          {calls?.length === 0 && (
            <tr>
              <td colSpan={4} className="muted center">
                Aucun appel pour l&apos;instant. Lancez une synchronisation.
              </td>
            </tr>
          )}
        </tbody>
      </table>

      {totalPages > 1 && (
        <nav className="pager">
          {pageNum > 1 && <Link href={qs(pageNum - 1)}>← Précédent</Link>}
          <span>
            Page {pageNum} / {totalPages}
          </span>
          {pageNum < totalPages && <Link href={qs(pageNum + 1)}>Suivant →</Link>}
        </nav>
      )}
    </main>
  );
}
