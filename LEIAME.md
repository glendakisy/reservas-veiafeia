# Reservas Chopperia Véia Feia

- `index.html`: link dos clientes (mostra mesas ocupadas, nunca nomes).
- `equipe.html`: link da equipe (login com e-mail e senha do Supabase; mostra nomes, "Chegou" e "Cancelar").
- `supabase.sql`: cria a tabela e as regras. Colar no Supabase > SQL Editor > Run (trocar o e-mail da equipe no fim).
- `config.js`: Project URL e chave anon public do Supabase.
- `planta.js`: posição das mesas e desenho de cada área.

Regras: chegada até 19h30 (tolerância até 19h45), segunda fechado, área externa só sexta e sábado,
"quase lotando" com 3 mesas livres ou menos, "lotado" com todas cheias. As telas atualizam a cada 20 segundos.

Depois de criar o projeto no Supabase: Authentication > Sign In / Providers > desligar "Allow new users to sign up".
