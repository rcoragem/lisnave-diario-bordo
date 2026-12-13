# Phase 1: Login & Foundation - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-13
**Phase:** 1-Login & Foundation
**Areas discussed:** Mecanismo de auth, Duração da sessão, Comportamento de rota protegida, Falha de login

---

## Mecanismo de auth

| Option | Description | Selected |
|--------|-------------|----------|
| Supabase Auth | Cria o user no Supabase Auth (email+password), usa o SDK deles p/ login/sessão/RLS | ✓ |
| Check custom contra env vars | Compara email/password contra env vars, sessão própria (cookie assinado) | |

**User's choice:** Supabase Auth
**Notes:** Já se vai usar Supabase p/ DB e storage; menos código custom.

---

## Duração da sessão

| Option | Description | Selected |
|--------|-------------|----------|
| Default do Supabase | Sessão longa com refresh automático | ✓ |
| Curta (expira em horas) | Mais seguro, login mais frequente | |

**User's choice:** Default do Supabase
**Notes:** App pessoal, não vale a pena login frequente.

---

## Comportamento de rota protegida

| Option | Description | Selected |
|--------|-------------|----------|
| Redirect /login → volta à página pedida | Sem sessão vai p/ /login; depois do login volta à página original | ✓ |
| Redirect /login → sempre p/ lista | Depois do login vai sempre p/ a lista | |

**User's choice:** Redirect /login → volta à página pedida

---

## Falha de login

| Option | Description | Selected |
|--------|-------------|----------|
| Erro genérico, sem limite | "Credenciais inválidas" sem especificar campo; sem rate-limit próprio | ✓ |
| Erro genérico + rate-limit próprio | O mesmo erro, mas bloqueia após N falhas | |

**User's choice:** Erro genérico, sem limite
**Notes:** POC, confia na proteção base do Supabase Auth.

---

## Claude's Discretion

- Texto exato da mensagem de erro de login.
- Mecanismo de redirect pós-login (query param `?next=` ou outro) — detalhe de implementação.

## Deferred Ideas

None — discussion stayed within phase scope.
