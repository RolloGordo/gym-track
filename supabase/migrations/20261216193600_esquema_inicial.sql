-- Esquema de GymTrack (aplicado en el proyecto Supabase "gymtrack", región sa-east-1).
-- Cada tabla tiene Row Level Security: cada participante solo lee y escribe sus propias filas.

create table public.perfiles (
  id uuid primary key references auth.users(id) on delete cascade,
  codigo text unique,
  grupo text not null default 'experimental' check (grupo in ('experimental','control')),
  nombre text,
  objetivo text,
  lugar text,
  equipo text[] not null default '{}',
  dias_semana int check (dias_semana between 2 and 6),
  nivel text,
  altura_cm numeric(5,1),
  peso_kg numeric(5,1),
  edad int,
  lesiones text,
  coach_activo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.planes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  nombre text not null,
  semanas int not null default 12,
  semana_actual int not null default 1,
  origen text not null default 'reglas' check (origen in ('reglas','ia')),
  justificacion text,
  activo boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.plan_dias (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.planes(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  orden int not null,
  dia_semana text not null,
  nombre text not null
);

create table public.plan_ejercicios (
  id uuid primary key default gen_random_uuid(),
  plan_dia_id uuid not null references public.plan_dias(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  orden int not null,
  ejercicio text not null,
  series int not null check (series between 1 and 8),
  rep_min int not null default 8,
  rep_max int not null default 12,
  descanso_s int not null default 90,
  rir_objetivo int not null default 2,
  carga_kg numeric(6,2) not null default 0,
  reps_objetivo int not null default 8
);

create table public.sesiones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_dia_id uuid references public.plan_dias(id) on delete set null,
  semana int not null,
  inicio timestamptz not null default now(),
  fin timestamptz
);

create table public.series (
  id uuid primary key default gen_random_uuid(),
  sesion_id uuid not null references public.sesiones(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_ejercicio_id uuid references public.plan_ejercicios(id) on delete set null,
  ejercicio text not null,
  numero int not null,
  carga_sugerida numeric(6,2),
  reps_sugeridas int,
  carga_kg numeric(6,2) not null,
  reps int not null,
  rir int,
  corregida boolean not null default false,
  confirmada_at timestamptz not null default now()
);

create table public.eventos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  sesion_id uuid references public.sesiones(id) on delete cascade,
  serie_id uuid references public.series(id) on delete set null,
  tipo text not null,
  detalle jsonb not null default '{}',
  at timestamptz not null default now()
);

create table public.recomendaciones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_ejercicio_id uuid references public.plan_ejercicios(id) on delete cascade,
  sesion_id uuid references public.sesiones(id) on delete set null,
  carga_anterior numeric(6,2) not null,
  carga_nueva numeric(6,2) not null,
  reps_objetivo int not null,
  regla text not null,
  created_at timestamptz not null default now()
);

create table public.coach_mensajes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  rol text not null check (rol in ('usuario','coach')),
  texto text not null,
  created_at timestamptz not null default now()
);

create index on public.planes(user_id);
create index on public.plan_dias(plan_id);
create index on public.plan_dias(user_id);
create index on public.plan_ejercicios(plan_dia_id);
create index on public.plan_ejercicios(user_id);
create index on public.sesiones(user_id);
create index on public.sesiones(plan_dia_id);
create index on public.series(sesion_id);
create index on public.series(user_id);
create index on public.series(plan_ejercicio_id);
create index on public.eventos(user_id);
create index on public.eventos(sesion_id);
create index on public.eventos(serie_id);
create index on public.recomendaciones(user_id);
create index on public.recomendaciones(plan_ejercicio_id);
create index on public.recomendaciones(sesion_id);
create index on public.coach_mensajes(user_id);

alter table public.perfiles enable row level security;
alter table public.planes enable row level security;
alter table public.plan_dias enable row level security;
alter table public.plan_ejercicios enable row level security;
alter table public.sesiones enable row level security;
alter table public.series enable row level security;
alter table public.eventos enable row level security;
alter table public.recomendaciones enable row level security;
alter table public.coach_mensajes enable row level security;

create policy "propio perfil" on public.perfiles for all to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "propios planes" on public.planes for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "propios dias" on public.plan_dias for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "propios ejercicios" on public.plan_ejercicios for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "propias sesiones" on public.sesiones for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "propias series" on public.series for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "propios eventos" on public.eventos for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "propias recomendaciones" on public.recomendaciones for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "propios mensajes" on public.coach_mensajes for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Indicadores de la tesis por sesión: tiempo de gestión e interacciones por serie
create view public.indicadores_sesion with (security_invoker = true) as
select s.id as sesion_id, s.user_id, s.semana,
  extract(epoch from (s.fin - s.inicio)) as duracion_s,
  (select count(*) from public.series x where x.sesion_id = s.id) as series_registradas,
  (select count(*) from public.series x where x.sesion_id = s.id and x.corregida) as series_corregidas,
  (select count(*) from public.eventos e where e.sesion_id = s.id) as interacciones,
  round((select count(*) from public.eventos e where e.sesion_id = s.id)::numeric
    / nullif((select count(*) from public.series x where x.sesion_id = s.id), 0), 2) as interacciones_por_serie
from public.sesiones s;
