-- Ajuste: deixa a EQUIPE logada ver e editar as reservas (com nomes).
-- A segurança continua: só quem está na tabela "equipe" passa (RLS).
-- Clientes (anon) continuam sem ver nomes.
grant select, update on public.reservas to authenticated;
revoke all on public.reservas from anon;

-- Nome obrigatório também no servidor (mínimo 2 letras).
alter table public.reservas drop constraint if exists nome_ok;
alter table public.reservas add constraint nome_ok check (length(trim(nome)) >= 2) not valid;
