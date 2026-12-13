# Requirements: Diário de Bordo (Lisnave)

**Defined:** 2026-12-13
**Core Value:** Registar uma tarefa realizada (com fotos) em segundos, e conseguir vê-la depois tanto numa lista como num calendário.

## v1 Requirements

### Auth

- [ ] **AUTH-01**: Utilizador faz login com email + password fixos (rodrigo.coragem9@gmail.com)
- [ ] **AUTH-02**: Sessão mantém-se após refresh da página
- [ ] **AUTH-03**: Utilizador pode fazer logout
- [ ] **AUTH-04**: Qualquer rota/ação de dados está protegida mesmo sem a UI (não só o middleware)

### Types

- [ ] **TYPE-01**: App tem types pré-definidos (seed) na primeira utilização, para o formulário já ter opções
- [ ] **TYPE-02**: Utilizador pode criar um type novo com nome e cor
- [ ] **TYPE-03**: Utilizador pode editar o nome/cor de um type existente, e a mudança reflete-se em todas as entradas já registadas desse type

### Entry (tarefa registada)

- [ ] **ENTRY-01**: Utilizador cria uma entrada com título, type, descrição, e data/hora (pré-preenchida com a atual, editável)
- [ ] **ENTRY-02**: Utilizador pode anexar foto(s) à entrada
- [ ] **ENTRY-03**: Fotos são comprimidas no browser antes do upload
- [ ] **ENTRY-04**: Utilizador pode editar uma entrada existente
- [ ] **ENTRY-05**: Utilizador pode apagar uma entrada existente

### List View

- [ ] **LIST-01**: Utilizador vê as entradas em lista, ordem cronológica inversa (mais recente primeiro), coloridas pelo type

### Calendar View

- [ ] **CAL-01**: Utilizador vê as entradas num calendário mensal, na respetiva data, coloridas pelo type
- [ ] **CAL-02**: Calendário e lista mostram os mesmos dados (uma só fonte, duas vistas)

### Detail View

- [ ] **DETAIL-01**: Utilizador pode abrir uma entrada (a partir da lista ou do calendário) e ver descrição completa e fotos

### Filter

- [ ] **FILTER-01**: Utilizador pode filtrar a lista/calendário por type

## v2 Requirements

Deferred to future release. Tracked but not in current roadmap.

### Analytics

- **ANLY-01**: Contagens/relatórios por type ao longo do tempo

### Export

- **EXPT-01**: Exportar entradas (CSV/PDF)

### Calendar

- **CAL-V2-01**: Vista semanal/diária do calendário
- **CAL-V2-02**: Indicador de densidade por dia (contagem/pontinhos por type)

### Tags

- **TAG-01**: Sistema de tags separado dos types

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| Multi-utilizador / partilha | POC de uso pessoal, uma só conta |
| OAuth / magic link / recuperação de password | Email + password fixo é suficiente para um utilizador único |
| Editor rich text / WYSIWYG na descrição | Textarea simples chega; evita dependências e sanitização extra |
| Apagar um type | Levanta a questão do que fazer às entradas já associadas; só criar/editar no v1 |
| Mood / weather / location nas entradas | Irrelevante ao domínio "tarefas realizadas" |
| Offline-first / PWA / sync | Engenharia significativa não necessária para validar o conceito |
| App nativa mobile | Web responsiva com `<input type="file" capture>` cobre a câmara do telemóvel |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| AUTH-01 | Phase 1 | Pending |
| AUTH-02 | Phase 1 | Pending |
| AUTH-03 | Phase 1 | Pending |
| AUTH-04 | Phase 1 | Pending |
| TYPE-01 | Phase 2 | Pending |
| TYPE-02 | Phase 2 | Pending |
| TYPE-03 | Phase 2 | Pending |
| ENTRY-01 | Phase 2 | Pending |
| ENTRY-02 | Phase 2 | Pending |
| ENTRY-03 | Phase 2 | Pending |
| ENTRY-04 | Phase 2 | Pending |
| ENTRY-05 | Phase 2 | Pending |
| LIST-01 | Phase 3 | Pending |
| CAL-01 | Phase 3 | Pending |
| CAL-02 | Phase 3 | Pending |
| DETAIL-01 | Phase 3 | Pending |
| FILTER-01 | Phase 3 | Pending |

**Coverage:**
- v1 requirements: 17 total
- Mapped to phases: 17/17 ✓
- Unmapped: 0

---
*Requirements defined: 2026-12-13*
*Last updated: 2026-12-13 after roadmap creation*
