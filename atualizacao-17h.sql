-- Reservas pelo site só até as 17h do próprio dia (equipe logada pode lançar depois).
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
  select sum(case when m between 9 and 14 then 2 else 4 end), min(case when m between 9 and 14 then 2 else 4 end)
    into lugares, menor from unnest(p_mesas) m;
  if lugares < p_pessoas or (cardinality(p_mesas) > 1 and lugares - menor >= p_pessoas)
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

grant execute on function public.reservar(date, int[], int, text, text, text) to anon, authenticated;
