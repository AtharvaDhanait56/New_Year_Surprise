create table if not exists public.studio_documents (
  id text primary key,
  payload jsonb not null
);

alter table public.studio_documents enable row level security;
grant all on table public.studio_documents to service_role;
