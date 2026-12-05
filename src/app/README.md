# src/app/

Responsável pelo futuro shell unificado da aplicação frontend:

- Configuração central de providers (`QueryClientProvider`, `TenantProvider`, `ThemeProvider`, `AuthProvider`).
- Definição unificada de rotas públicas (`/s/:slug`, `/pedido/:id`), administrativas (`/admin/*`) e Super Admin (`/super-admin/*`).

> Nesta etapa (1.2), o ponto de entrada ativo continua em `/index.tsx` → `/App.tsx` para preservar 100% da estabilidade atual.
