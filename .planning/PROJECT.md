# Diário do Técnico (Lisnave)

## What This Is

POC para registar tarefas realizadas. O utilizador adiciona tarefas (título, tipo, fotos, descrição, data/hora) através de um formulário, e vê-las numa lista ou num calendário (cada tarefa colorida pelo seu tipo). Uso pessoal, atrás de login.

## Core Value

Registar uma tarefa realizada (com fotos) em segundos, e conseguir vê-la depois tanto numa lista como num calendário.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] Login com email + password fixo (rodrigo.coragem9@gmail.com)
- [ ] Formulário para adicionar tarefa: título, tipo, uploads (fotos), descrição, data e hora (pré-preenchida com a atual, editável)
- [ ] Upload de fotos com compressão antes/depois do upload
- [ ] Gestão de "types": criar/editar types e associar uma cor a cada um, dentro da app
- [ ] Lista de tarefas registadas
- [ ] Calendário como vista alternativa à lista, mostrando as tarefas na sua data, coloridas pelo type

### Out of Scope

- Multi-utilizador / partilha de dados entre contas — POC é de uso pessoal
- OAuth / magic link — decidido password fixo para simplificar o POC
- Lista fixa de types no código — decidido que types são geridos na app

## Context

- Nome do projeto sugere ligação à Lisnave (reparação naval, Lisboa) — as "tarefas realizadas" são o contexto de trabalho do utilizador lá.
- Projeto greenfield, sem código existente.
- Ambiente de desenvolvimento: Vercel (Next.js assumido por omissão, a confirmar nas fases de research/roadmap).
- Repo: https://github.com/rcoragem/lisnave-diario-bordo

## Constraints

- **Escopo**: É um POC — manter simples, as três peças (lista, formulário, calendário) são o suficiente para validar a ideia.
- **Auth**: Login único, email fixo rodrigo.coragem9@gmail.com — sem necessidade de multi-conta.
- **Stack**: Vercel (hosting) + Supabase (DB, auth, storage de fotos) — substitui a recomendação inicial de research (Neon/Drizzle/iron-session/Vercel Blob). A confirmar em detalhe na fase de planeamento/stack.

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Login email + password fixo | Simplicidade para POC de utilizador único | — Pending |
| Types editáveis na app (não fixos no código) | Utilizador quer poder ajustar types e cores sem deploy | — Pending |
| Calendário é vista alternativa à lista (mesmos dados) | Pedido explícito do utilizador | — Pending |
| Vercel + Supabase como stack (não Neon/Drizzle/iron-session) | Pedido explícito do utilizador; Supabase cobre DB+Auth+Storage num só serviço | — Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd:complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-12-13 after initialization*
