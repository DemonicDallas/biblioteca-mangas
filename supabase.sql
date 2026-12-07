-- =============================================================
-- Script de criação da tabela "livros" no Supabase
-- Como usar: no painel do Supabase, abra "SQL Editor" > "New query",
-- cole este script inteiro e clique em "Run".
-- =============================================================

create table if not exists public.livros (
  id          bigint generated always as identity primary key,  -- identificador único (gerado automaticamente)
  titulo      text    not null,                                  -- título da obra (obrigatório)
  autor       text    not null,                                  -- autor(a) (obrigatório)
  tipo        text    not null default 'Mangá'
              check (tipo in ('Mangá', 'Livro', 'HQ', 'Light Novel')),
  volume      integer check (volume is null or volume > 0),      -- número do volume (opcional)
  editora     text,                                              -- editora (opcional)
  status      text    not null default 'Quero ler'
              check (status in ('Quero ler', 'Lendo', 'Lido')),
  nota        integer check (nota is null or (nota between 0 and 10)), -- avaliação de 0 a 10 (opcional)
  created_at  timestamptz not null default now()                 -- data de cadastro
);

-- -------------------------------------------------------------
-- Segurança (Row Level Security)
-- O Supabase ativa o RLS por padrão. Sem políticas, a chave pública
-- (anon) não consegue ler nem gravar nada. As políticas abaixo
-- liberam o CRUD para a chave anon — adequado para um trabalho
-- acadêmico sem login. Em um sistema real, use autenticação.
-- -------------------------------------------------------------
alter table public.livros enable row level security;

create policy "Leitura pública"   on public.livros for select using (true);
create policy "Inserção pública"  on public.livros for insert with check (true);
create policy "Edição pública"    on public.livros for update using (true) with check (true);
create policy "Exclusão pública"  on public.livros for delete using (true);

-- Alguns registros de exemplo (opcional)
insert into public.livros (titulo, autor, tipo, volume, editora, status, nota) values
  ('Berserk', 'Kentaro Miura', 'Mangá', 1, 'Panini', 'Lido', 10),
  ('Neuromancer', 'William Gibson', 'Livro', null, 'Aleph', 'Lendo', null),
  ('Vagabond', 'Takehiko Inoue', 'Mangá', 3, 'Panini', 'Quero ler', null);
