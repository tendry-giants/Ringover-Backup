import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/** Export JSONL (une ligne par appel) des transcriptions anonymisées, prêt pour l'entraînement. */
export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non connecté" }, { status: 401 });

  const lines: string[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase
      .from("calls")
      .select("id, started_at, direction, duration_s, correspondent, transcript")
      .not("transcript", "is", null)
      .order("started_at", { ascending: true })
      .range(from, from + 999);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    for (const row of data) lines.push(JSON.stringify(row));
    if (data.length < 1000) break;
  }

  const date = new Date().toISOString().slice(0, 10);
  return new NextResponse(lines.join("\n") + "\n", {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Content-Disposition": `attachment; filename="appels-${date}.jsonl"`,
    },
  });
}
