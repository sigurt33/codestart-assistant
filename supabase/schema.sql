create extension if not exists vector;

drop table if exists public.chunks cascade;
drop table if exists public.documents cascade;
drop function if exists public.match_chunks(vector, int) cascade;

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  source_name text not null,
  created_at timestamptz not null default now()
);
create table public.chunks (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete cascade,
  content text not null,
  embedding vector(1024),
  chunk_index int not null default 0,
  created_at timestamptz not null default now()
);
create index on public.chunks using hnsw (embedding vector_cosine_ops);

-- поиск релевантных кусков; security definer => не зависит от RLS
create or replace function public.match_chunks(query_embedding vector(1024), match_count int)
returns table (content text, source_name text, similarity float)
language sql stable security definer set search_path = public as $$
  select c.content, d.source_name, 1 - (c.embedding <=> query_embedding) as similarity
  from public.chunks c join public.documents d on d.id = c.document_id
  order by c.embedding <=> query_embedding
  limit match_count
$$;

alter table public.documents enable row level security;
alter table public.chunks enable row level security;
-- прямого доступа к таблицам с клиента нет; всё через Edge Function (service_role) и RPC.
