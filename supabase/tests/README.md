# supabase/tests/

Pasta reservada para testes SQL de isolamento Multi-Tenant (Row Level Security):

- Garantir que um usuário autenticado da Loja A nunca consiga ler, atualizar ou excluir registros da Loja B.
- Garantir que consultas públicas de vitrine exponham apenas dados públicos da loja ativa (sem dados privados do proprietário).
- Validar restrições de papel (`owner`, `manager`, `staff`, `super_admin`).

> Testes serão implementados na etapa de criação do schema e RLS.
