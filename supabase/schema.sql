-- ============================================================================
-- prontuario-diario-mvp — Schema Relacional de Referência (PostgreSQL/Supabase)
-- ============================================================================
-- NOTA ARQUITETURAL:
-- Em modo vitrine/demonstração (`demo_vitrine`), a aplicação roda de forma
-- totalmente autossuficiente sem exigir conexão com Supabase ou banco externo.
-- Este arquivo documenta a modelagem relacional oficial (tabelas, índices,
-- triggers, políticas RLS e Storage) para ativação futura em PostgreSQL/Supabase.
-- ============================================================================

-- Extensão necessária para geração de UUIDs com gen_random_uuid()
create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. Tipos enumerados
-- ----------------------------------------------------------------------------
do $$
begin
  create type public.user_role as enum ('enfermeiro', 'cuidador', 'gestor');
exception
  when duplicate_object then null;
end $$;

-- ----------------------------------------------------------------------------
-- 2. Função utilitária para manter updated_at sempre atualizado
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 3. Tabela: public.profiles
-- Perfis da equipe multidisciplinar vinculados a auth.users
-- Papéis previstos: enfermeiro, cuidador, gestor
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  email text unique,
  role public.user_role not null default 'cuidador',
  professional_registry text, -- Ex.: COREN ou registro interno
  active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

comment on table public.profiles is
  'Perfis de profissionais da equipe (enfermeiro, cuidador, gestor) vinculados ao Supabase Auth.';
comment on column public.profiles.role is
  'Papel operacional do usuário: enfermeiro, cuidador ou gestor.';

create index if not exists idx_profiles_role on public.profiles (role);
create index if not exists idx_profiles_active on public.profiles (active);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row
  execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. Tabela: public.residents
-- Cadastro de residentes atendidos pela instituição
-- ----------------------------------------------------------------------------
create table if not exists public.residents (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  preferred_name text,
  birth_date date,
  room_number text, -- Ex.: "Quarto 102 - Leito A"
  care_level text, -- Ex.: "Grau I", "Grau II", "Grau III"
  allergies text,
  clinical_notes text,
  emergency_contact_name text,
  emergency_contact_phone text,
  -- Caminho ou URL pública/assinada no bucket Storage "resident-avatars"
  -- Convenção sugerida: resident-avatars/<resident_id>/avatar.webp
  avatar_url text,
  active boolean not null default true,
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

comment on table public.residents is
  'Cadastro de residentes acompanhados diariamente, incluindo avatar no bucket resident-avatars.';
comment on column public.residents.avatar_url is
  'URL ou path relativo da foto de perfil armazenada no bucket resident-avatars.';

create index if not exists idx_residents_active on public.residents (active);
create index if not exists idx_residents_full_name on public.residents (full_name);
create index if not exists idx_residents_room_number on public.residents (room_number);

drop trigger if exists trg_residents_updated_at on public.residents;
create trigger trg_residents_updated_at
  before update on public.residents
  for each row
  execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. Tabela: public.daily_records
-- Prontuário diário com rotina em JSONB + colunas estruturadas, contagem de
-- fraldas, intercorrências, data de referência e rastreabilidade completa.
-- ----------------------------------------------------------------------------
create table if not exists public.daily_records (
  id uuid primary key default gen_random_uuid(),
  resident_id uuid not null references public.residents (id) on delete cascade,
  reference_date date not null,
  shift text not null default 'integral'
    check (shift in ('manha', 'tarde', 'noite', 'integral')),

  -- Estrutura JSONB da rotina diária (exemplo de payload):
  -- {
  --   "alimentacao": { "cafe": "aceitou_bem", "almoco": "parcial", "lanche": "aceitou_bem", "jantar": "aceitou_bem" },
  --   "higiene": { "banho": true, "higiene_oral": true, "cuidados_pele": true },
  --   "sono": "tranquilo",
  --   "humor": "estavel",
  --   "mobilidade": "deambulacao_assistida",
  --   "medicacao_administrada": true,
  --   "sinais_vitais": { "pa": "120/80", "fc": 74, "temp_c": 36.4, "spo2": 98 }
  -- }
  routine jsonb not null default '{}'::jsonb,

  -- Colunas estruturadas para consulta rápida e indicadores
  hydration_ml integer check (hydration_ml is null or hydration_ml >= 0),
  diaper_changes_count integer not null default 0 check (diaper_changes_count >= 0),
  diaper_notes text,

  -- Intercorrências clínicas/operacionais do dia
  has_incident boolean not null default false,
  incident_severity text
    check (incident_severity is null or incident_severity in ('leve', 'moderada', 'alta')),
  incidents text,

  -- Observações gerais da evolução diária
  general_notes text,

  -- Rastreabilidade completa de autoria e alteração
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),

  constraint uq_daily_records_resident_date_shift
    unique (resident_id, reference_date, shift)
);

comment on table public.daily_records is
  'Registros diários de cuidado por residente, contendo rotina em JSONB, contagem de fraldas, intercorrências e trilha de auditoria.';
comment on column public.daily_records.routine is
  'Dados estruturados da rotina diária (alimentação, higiene, sono, humor, mobilidade, medicação e sinais vitais).';
comment on column public.daily_records.diaper_changes_count is
  'Quantidade total de trocas de fralda registradas na data/turno de referência.';
comment on column public.daily_records.incidents is
  'Descrição detalhada de intercorrências observadas no período.';

create index if not exists idx_daily_records_resident_date
  on public.daily_records (resident_id, reference_date desc);
create index if not exists idx_daily_records_reference_date
  on public.daily_records (reference_date desc);
create index if not exists idx_daily_records_has_incident
  on public.daily_records (has_incident)
  where has_incident = true;
create index if not exists idx_daily_records_routine_gin
  on public.daily_records using gin (routine);

drop trigger if exists trg_daily_records_updated_at on public.daily_records;
create trigger trg_daily_records_updated_at
  before update on public.daily_records
  for each row
  execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 6. Função auxiliar de papel do usuário autenticado (uso em políticas RLS)
-- ----------------------------------------------------------------------------
create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role
  from public.profiles
  where id = auth.uid()
    and active = true
  limit 1;
$$;

-- ----------------------------------------------------------------------------
-- 7. Row Level Security (RLS) — Políticas Estruturadas
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.residents enable row level security;
alter table public.daily_records enable row level security;

-- === Políticas para public.profiles ===

-- Equipe autenticada pode visualizar perfis ativos (para exibir autoria em evoluções)
drop policy if exists "profiles_select_authenticated" on public.profiles;
create policy "profiles_select_authenticated"
  on public.profiles
  for select
  to authenticated
  using (active = true or id = auth.uid() or public.current_user_role() = 'gestor');

-- Usuário pode atualizar apenas seu próprio perfil (ou gestor pode atualizar qualquer perfil)
drop policy if exists "profiles_update_self_or_gestor" on public.profiles;
create policy "profiles_update_self_or_gestor"
  on public.profiles
  for update
  to authenticated
  using (id = auth.uid() or public.current_user_role() = 'gestor')
  with check (id = auth.uid() or public.current_user_role() = 'gestor');

-- Apenas gestores podem criar/remover perfis diretamente
drop policy if exists "profiles_insert_gestor" on public.profiles;
create policy "profiles_insert_gestor"
  on public.profiles
  for insert
  to authenticated
  with check (public.current_user_role() = 'gestor');

drop policy if exists "profiles_delete_gestor" on public.profiles;
create policy "profiles_delete_gestor"
  on public.profiles
  for delete
  to authenticated
  using (public.current_user_role() = 'gestor');

-- === Políticas para public.residents ===

-- Toda a equipe autenticada (enfermeiro, cuidador, gestor) pode consultar residentes
drop policy if exists "residents_select_staff" on public.residents;
create policy "residents_select_staff"
  on public.residents
  for select
  to authenticated
  using (public.current_user_role() in ('enfermeiro', 'cuidador', 'gestor'));

-- Enfermeiros e gestores podem cadastrar e atualizar dados de residentes
drop policy if exists "residents_insert_enfermeiro_gestor" on public.residents;
create policy "residents_insert_enfermeiro_gestor"
  on public.residents
  for insert
  to authenticated
  with check (public.current_user_role() in ('enfermeiro', 'gestor'));

drop policy if exists "residents_update_enfermeiro_gestor" on public.residents;
create policy "residents_update_enfermeiro_gestor"
  on public.residents
  for update
  to authenticated
  using (public.current_user_role() in ('enfermeiro', 'gestor'))
  with check (public.current_user_role() in ('enfermeiro', 'gestor'));

-- Exclusão definitiva restrita a gestores (preferir inativação via active = false)
drop policy if exists "residents_delete_gestor" on public.residents;
create policy "residents_delete_gestor"
  on public.residents
  for delete
  to authenticated
  using (public.current_user_role() = 'gestor');

-- === Políticas para public.daily_records ===

-- Toda a equipe autenticada pode visualizar registros diários
drop policy if exists "daily_records_select_staff" on public.daily_records;
create policy "daily_records_select_staff"
  on public.daily_records
  for select
  to authenticated
  using (public.current_user_role() in ('enfermeiro', 'cuidador', 'gestor'));

-- Enfermeiros, cuidadores e gestores podem registrar evoluções atribuídas a si mesmos
drop policy if exists "daily_records_insert_staff" on public.daily_records;
create policy "daily_records_insert_staff"
  on public.daily_records
  for insert
  to authenticated
  with check (
    public.current_user_role() in ('enfermeiro', 'cuidador', 'gestor')
    and (created_by is null or created_by = auth.uid())
  );

-- Autor do registro, enfermeiros e gestores podem editar registros diários
drop policy if exists "daily_records_update_author_enfermeiro_gestor" on public.daily_records;
create policy "daily_records_update_author_enfermeiro_gestor"
  on public.daily_records
  for update
  to authenticated
  using (
    created_by = auth.uid()
    or public.current_user_role() in ('enfermeiro', 'gestor')
  )
  with check (
    created_by = auth.uid()
    or public.current_user_role() in ('enfermeiro', 'gestor')
  );

-- Exclusão restrita a gestores para preservar rastreabilidade clínica
drop policy if exists "daily_records_delete_gestor" on public.daily_records;
create policy "daily_records_delete_gestor"
  on public.daily_records
  for delete
  to authenticated
  using (public.current_user_role() = 'gestor');

-- ----------------------------------------------------------------------------
-- 8. Storage Bucket — Fotos de perfil dos residentes ("resident-avatars")
-- ----------------------------------------------------------------------------
-- Cria o bucket com limite de 5 MB e tipos de imagem permitidos.
-- Nota: caso deseje URLs estritamente privadas (assinadas), altere public para false.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'resident-avatars',
  'resident-avatars',
  true,
  5242880, -- 5 MB
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Políticas de acesso ao bucket "resident-avatars" em storage.objects:

-- Leitura de avatares para equipe autenticada (e exibição no app)
drop policy if exists "resident_avatars_select_authenticated" on storage.objects;
create policy "resident_avatars_select_authenticated"
  on storage.objects
  for select
  to authenticated
  using (bucket_id = 'resident-avatars');

-- Upload de fotos permitido para enfermeiros e gestores
drop policy if exists "resident_avatars_insert_enfermeiro_gestor" on storage.objects;
create policy "resident_avatars_insert_enfermeiro_gestor"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'resident-avatars'
    and public.current_user_role() in ('enfermeiro', 'gestor')
  );

-- Atualização/substituição de fotos permitida para enfermeiros e gestores
drop policy if exists "resident_avatars_update_enfermeiro_gestor" on storage.objects;
create policy "resident_avatars_update_enfermeiro_gestor"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'resident-avatars'
    and public.current_user_role() in ('enfermeiro', 'gestor')
  )
  with check (
    bucket_id = 'resident-avatars'
    and public.current_user_role() in ('enfermeiro', 'gestor')
  );

-- Remoção de fotos restrita a gestores
drop policy if exists "resident_avatars_delete_gestor" on storage.objects;
create policy "resident_avatars_delete_gestor"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'resident-avatars'
    and public.current_user_role() = 'gestor'
  );
