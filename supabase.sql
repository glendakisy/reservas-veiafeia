-- =====================================================================
-- Reservas Chopperia Véia Feia
-- Cole tudo no Supabase: SQL Editor > New query > Run.
-- Antes de rodar, troque o e-mail da equipe na última parte.
-- =====================================================================

-- 1. Tabela de reservas -------------------------------------------------
create table if not exists public.reservas (
  id         uuid primary key default gen_random_uuid(),
  codigo     text not null unique,
  dia        date not null,
  mesas      int[] not null,
  pessoas    int  not null check (pessoas between 1 and 40),
  nome       text not null check (char_length(nome) between 1 and 80),
  fone       text not null check (char_length(fone) between 8 and 30),
  obs        text check (obs is null or char_length(obs) <= 300),
  chegou     boolean not null default false,
  cancelada  boolean not null default false,
  criada_em  timestamptz not null default now()
);
create index if not exists reservas_dia on public.reservas (dia) where not cancelada;

-- 2. Quem é da equipe ---------------------------------------------------
create table if not exists public.equipe (email text primary key);
alter table public.equipe enable row level security;

create or replace function public.eh_equipe() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from equipe where lower(email) = lower(auth.jwt() ->> 'email'));
$$;

-- 3. Segurança: cliente não lê a tabela; só a equipe lê e edita ---------
alter table public.reservas enable row level security;
drop policy if exists equipe_le on public.reservas;
drop policy if exists equipe_edita on public.reservas;
create policy equipe_le    on public.reservas for select to authenticated using (public.eh_equipe());
create policy equipe_edita on public.reservas for update to authenticated using (public.eh_equipe()) with check (public.eh_equipe());

-- 4. O que o cliente vê: só dia e número da mesa, nunca o nome ----------
create or replace function public.mesas_ocupadas(d_ini date, d_fim date)
returns table (dia date, mesa int)
language sql stable security definer set search_path = public as $$
  select r.dia, m
  from reservas r, unnest(r.mesas) m
  where not r.cancelada
    and r.dia between d_ini and least(d_fim, d_ini + 31);
$$;

-- 5. Fazer a reserva, com todas as regras da casa -----------------------
create or replace function public.reservar(
  p_dia date, p_mesas int[], p_pessoas int, p_nome text, p_fone text, p_obs text default null)
returns text
language plpgsql security definer set search_path = public as $$
declare
  agora   timestamp := now() at time zone 'America/Recife';
  hoje    date := agora::date;
  dow     int  := extract(isodow from p_dia);           -- 1 = segunda ... 7 = domingo
  externa int[] := array[15,16,23,24,25,26,27,28,29,30,31];
  cod     text;
  lugares int;
  menor   int;
begin
  if p_dia < hoje or p_dia > hoje + 30 then raise exception 'DIA_INVALIDO'; end if;
  if dow = 1 then raise exception 'FECHADO'; end if;
  if p_dia = hoje and agora::time >= time '17:00' and not public.eh_equipe() then raise exception 'TARDE'; end if;
  if p_mesas is null or cardinality(p_mesas) = 0
     or exists (select 1 from unnest(p_mesas) m where m < 1 or m > 31)
     or cardinality(p_mesas) <> (select count(distinct m) from unnest(p_mesas) m)
  then raise exception 'MESA_INVALIDA'; end if;
  -- bistrôs da casa de vidro (9 a 14) têm 2 lugares; as outras mesas têm 4
  -- regra da casa: sobrou 1 pessoa, vai 1 cadeira extra (se houver mesa de 4); sobrou 2+, abre outra mesa
  select sum(case when m between 9 and 14 then 2 else 4 end), count(*) filter (where m not between 9 and 14)
    into lugares, menor from unnest(p_mesas) m;
  if lugares + (case when menor > 0 then 1 else 0 end) < p_pessoas
     or (cardinality(p_mesas) > 1 and exists (
       select 1 from unnest(p_mesas) m
       where lugares - (case when m between 9 and 14 then 2 else 4 end)
             + (case when menor - (case when m between 9 and 14 then 0 else 1 end) > 0 then 1 else 0 end) >= p_pessoas))
  then raise exception 'MESAS_PESSOAS'; end if;
  if dow not in (5, 6) and p_mesas && externa then raise exception 'EXTERNA_FECHADA'; end if;

  -- trava o dia pra duas pessoas não pegarem a mesma mesa ao mesmo tempo
  perform pg_advisory_xact_lock(hashtext('vf' || p_dia::text));
  if exists (select 1 from reservas where dia = p_dia and not cancelada and mesas && p_mesas)
  then raise exception 'MESA_OCUPADA'; end if;

  loop
    cod := 'VF-' || (1000 + floor(random() * 9000))::int;
    exit when not exists (select 1 from reservas where codigo = cod);
  end loop;

  insert into reservas (codigo, dia, mesas, pessoas, nome, fone, obs)
  values (cod, p_dia, p_mesas, p_pessoas, trim(p_nome), trim(p_fone), nullif(trim(coalesce(p_obs, '')), ''));
  return cod;
end;
$$;

revoke all on function public.mesas_ocupadas(date, date) from public;
revoke all on function public.reservar(date, int[], int, text, text, text) from public;
grant execute on function public.mesas_ocupadas(date, date) to anon, authenticated;
grant execute on function public.reservar(date, int[], int, text, text, text) to anon, authenticated;

-- 6. E-mail(s) da equipe: troque pelo e-mail que você criou em Authentication > Users
insert into public.equipe (email) values ('COLOQUE-O-EMAIL-DA-EQUIPE-AQUI@exemplo.com')
on conflict do nothing;

-- Permissões de tabela (projetos novos do Supabase não dão por padrão)
grant select, update on public.reservas to authenticated;
revoke all on public.reservas from anon;
alter table public.reservas drop constraint if exists nome_ok;
alter table public.reservas add constraint nome_ok check (length(trim(nome)) >= 2) not valid;
