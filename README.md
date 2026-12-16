# Diário do Técnico

POC para registar tarefas realizadas (título, tipo, fotos, descrição, data/hora), consultáveis numa lista e num calendário. Uso pessoal, atrás de login (utilizador fixo).

**Produção:** https://lisnave-diario-do-tecnico.vercel.app

## Pré-requisitos

- Node.js 24+
- Um projeto Supabase, com:
  - Um único utilizador criado manualmente em Authentication → Users (email `rodrigo.coragem9@gmail.com`), com "Auto Confirm User" ativo
  - "Allow new users to sign up" desligado em Authentication → Providers (não há registo público)

## Configuração

Copiar `.env.example` para `.env.local` e preencher:

| Variável | Para quê |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL do Supabase (Project Settings → API). Vai para o browser. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable/anon key do Supabase. Vai para o browser. |
| `SUPABASE_PROJECT_REF` | `<ref>` de `https://<ref>.supabase.co`, usado pela CLI local. |
| `SUPABASE_ACCESS_TOKEN` | Token de acesso pessoal, usado só pela CLI local. |
| `SUPABASE_DB_PASSWORD` | Password da base de dados, usada só pela CLI local. |
| `E2E_EMAIL` / `E2E_PASSWORD` | Credenciais do utilizador fixo, usadas só pelos testes Playwright. |
| `PLAYWRIGHT_BASE_URL` | Opcional: corre os testes e2e contra um URL já em produção/preview em vez de arrancar um servidor local. |

Nunca colocar a `service_role`/`secret` key neste repositório nem na Vercel.

## Correr localmente

```bash
npm install
npm run dev
```

Abrir http://localhost:3000.

## Testes

```bash
npx playwright install chromium
npm run test:e2e          # auth.spec.ts + data-guard.spec.ts, contra o Supabase real
npm run check:auth-guard  # gate estático: toda a Server Action/página protegida chama requireSession()
```

Para correr os testes contra o URL já publicado:

```bash
PLAYWRIGHT_BASE_URL=https://lisnave-diario-bordo.vercel.app npm run test:e2e
```

## Base de dados

As migrações vivem em `supabase/migrations/`. Para aplicar ao projeto Supabase ligado:

```bash
set -a; . ./.env.local; set +a
npx supabase link --project-ref "$SUPABASE_PROJECT_REF"
npx supabase db push --remote --password "$SUPABASE_DB_PASSWORD" --yes
```

## Deploy

```bash
npx vercel deploy --prod
```

Só as duas variáveis `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` vão para a Vercel (Production e Preview). Nenhum segredo (access token, db password, credenciais de teste, service_role) sai do `.env.local`.

## Regra de segurança

`src/proxy.ts` é só um atalho de UX e refresh de sessão — nunca o único gate (CVE-2025-29927). Toda a Server Action com `'use server'` (exceto o próprio login/logout) e toda a página/layout protegido chama `requireSession()` de forma independente, o que é verificado estaticamente por `npm run check:auth-guard`.
