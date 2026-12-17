import { NextResponse, type NextRequest } from "next/server";
import { syncCalls } from "@/lib/sync";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * Appelée chaque jour par la tâche planifiée Vercel (voir vercel.json).
 * Vercel envoie automatiquement "Authorization: Bearer <CRON_SECRET>".
 * Rattrapage manuel possible : /api/cron/sync?days=30 avec le même en-tête.
 */
export async function GET(request: NextRequest) {
  if (request.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }
  const days = Math.min(Math.max(Number(request.nextUrl.searchParams.get("days")) || 3, 1), 90);
  const result = await syncCalls(days);
  return NextResponse.json(result, { status: result.error ? 500 : 200 });
}
