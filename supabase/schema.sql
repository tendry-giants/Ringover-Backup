-- À exécuter une fois dans Supabase : SQL Editor > New query > coller > Run

-- Appels enregistrés (transcription anonymisée uniquement, pas d'audio)
create table if not exists public.calls (
  id             text primary key,            -- identifiant Ringover (cdr_id)
  ringover_user  text not null,               -- utilisateur Ringover (ex. Lalaina)
  started_at     timestamptz,
  direction      text,                        -- 'in' ou 'out'
  duration_s     integer,
  correspondent  text,                        -- numéro du correspondant, remplacé par un code non réversible
  transcript     text,                        -- transcription anonymisée
  synced_at      timestamptz not null default now()
);

create index if not exists calls_started_at_idx on public.calls (started_at desc);

-- Historique des synchronisations
create table if not exists public.sync_runs (
  id       bigint generated always as identity primary key,
  ran_at   timestamptz not null default now(),
  days     integer,
  found    integer,
  saved    integer,
  error    text
);

-- Sécurité : seuls les utilisateurs connectés peuvent lire ; seule la synchro (clé service) écrit.
alter table public.calls enable row level security;
alter table public.sync_runs enable row level security;

drop policy if exists "lecture connectes" on public.calls;
create policy "lecture connectes" on public.calls
  for select to authenticated using (true);

drop policy if exists "lecture connectes" on public.sync_runs;
create policy "lecture connectes" on public.sync_runs
  for select to authenticated using (true);
