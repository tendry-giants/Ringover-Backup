"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { syncCalls } from "@/lib/sync";

export async function signIn(formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: String(formData.get("email")),
    password: String(formData.get("password")),
  });
  if (error) redirect("/login?error=1");
  redirect("/");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

/** Bouton « Synchroniser maintenant » : réservé aux utilisateurs connectés. */
export async function syncNow(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const days = Math.min(Math.max(Number(formData.get("days")) || 3, 1), 90);
  const result = await syncCalls(days);
  revalidatePath("/");
  const msg = result.error ? `Erreur : ${result.error}` : `${result.saved} appel(s) synchronisé(s) sur ${days} jours`;
  redirect(`/?msg=${encodeURIComponent(msg)}`);
}
