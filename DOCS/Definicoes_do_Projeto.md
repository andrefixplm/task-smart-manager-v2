# Definições do Projeto — Task Smart Manager V2

---

## Objetivo

Plataforma web de gestão de tarefas multi-projeto para equipes técnicas, com rastreabilidade completa (histórico, comentários, anexos), visão Kanban com controle de WIP, dashboards de saúde de projeto e importação de planos de trabalho via CSV.

Substitui a V1 (monoprojeto, sem autenticação) com arquitetura escalável e deploy autônomo em VPS.

---

## Contexto de origem

A V1 existia em `d:\W\DEV\TASK_SMART_MANAGER\` — React + Express + SQLite monoprojeto sem login. A V2 foi desenvolvida em `V2/` como refatoração evolutiva paralela, sem quebrar a V1. A migração de dados V1→V2 é feita via `npm run migrate:v1` (lê V1 read-only).

Caso de uso motivador real: importação do plano de projeto **DCTA GO LIVE** (`Projeto_DCTA_GO_LIVE.csv`) com 52 itens hierárquicos, responsáveis, prazos e status variados.

---

## Decisões técnicas

### Autenticação
- **JWT em httpOnly cookie** (não localStorage) — imune a XSS
- Access token 15 min + refresh token 7 dias em cookie separado path `/api/auth`
- `SameSite=Lax` mitiga CSRF para navegação normal

### Banco de dados
- **SQLite (WAL mode)** — deploy trivial, backup = copiar arquivo
- Migration runner versionado: tabela `_migrations` + arquivos `.sql` em `server/migrations/`
- Migrar para Postgres somente se concorrência crescer além de equipe pequena

### Tipos compartilhados
- `shared/schemas.ts` é a **única fonte de verdade** — Zod schemas + `z.infer<>` usados em BE e FE
- Alterar um schema = revisar ambos os lados

### WIP enforcement
- Validado **no servidor** (`kanban.routes.ts`) — cliente só exibe o estado
- Limites padrão: Não iniciada=15, Levantamento=10, Em desenvolvimento=20

### Upload de arquivos
- Multer disk storage em `data/uploads/`
- Nunca exposto diretamente via Nginx (deny all para `/data/uploads/`)
- Download via Express com `Content-Disposition` + verificação de permissão

### Importação CSV
- Parser RFC 4180 manual (sem dependência externa) — suporta campos com aspas e quebras de linha
- Idempotente via `external_ref UNIQUE` (campo `Item` do CSV)
- Lookup de usuário por nome case-insensitive
- Status mapeados: 6 valores CSV → 5 statuses V2

---

## Modelo de dados (tabelas principais)

| Tabela | Descrição |
|--------|-----------|
| `users` | Autenticação, roles, bloqueio |
| `projects` | Projetos com código único, saúde, orçamento, qualidade |
| `sprints` | Sprints por projeto com capacidade em horas |
| `tasks` | Tarefas com código auto-gerado (`PROJ-ANO-T###`), enriquecidas com risk_level e next_action |
| `tags` / `task_tags` | Tags coloridas M:N com tarefas |
| `attachments` | Arquivos por tarefa (path físico + metadados) |
| `risks` | Matriz probabilidade×impacto por projeto |
| `comments` | Comentários de usuário, importação ou sistema |
| `task_history` | Audit trail de campo alterado, valor anterior/novo, quem alterou |
| `kanban_rules` | Label, WIP limit e ordem de cada coluna |

---

## Roles e permissões

| Role | Leitura | Criação/Edição tarefas | Criação projetos/sprints | CRUD usuários |
|------|---------|----------------------|--------------------------|---------------|
| viewer | ✅ | ❌ | ❌ | ❌ |
| member | ✅ | ✅ | ❌ | ❌ |
| manager | ✅ | ✅ | ✅ | ❌ |
| admin | ✅ | ✅ | ✅ | ✅ |

---

## API REST — resumo de endpoints

```
POST   /api/auth/login           # login → set-cookie
POST   /api/auth/logout          # limpa cookie
GET    /api/auth/me              # usuário atual
POST   /api/auth/refresh         # rotação de token

GET/POST/PATCH/DELETE /api/users[/:id]
GET/POST/PATCH/DELETE /api/projects[/:id]
GET    /api/projects/:id/dashboard

GET/POST/PATCH/DELETE /api/sprints[/:id]
GET/POST/PATCH/DELETE /api/tasks[/:id]
GET/POST              /api/tasks/:id/comments
GET/POST/DELETE       /api/tasks/:id/attachments[/:attId]
GET                   /api/attachments/:id/download

GET/POST/PATCH/DELETE /api/tags[/:id]
GET/POST/PATCH/DELETE /api/risks[/:id]

POST   /api/kanban/move
GET/PATCH /api/kanban/columns[/:status]

GET    /api/analytics/dashboard
GET    /api/analytics/project/:id
GET    /api/analytics/workload

POST   /api/import/csv           # importação via CSV

GET    /api/health               # público
```

---

## Páginas do frontend

| Rota | Página | Descrição |
|------|--------|-----------|
| `/login` | LoginPage | Autenticação email+senha |
| `/painel` | DashboardPage | Visão global multi-projeto + workload |
| `/projetos` | ProjectsListPage | Cards de projetos com saúde |
| `/projetos/:id` | ProjectDetailPage | Kanban + gauge saúde + importação CSV |
| `/tarefas` | TasksPage | Lista cross-project com filtros |
| `/calendario` | CalendarPage | Grade mensal de prazos |
| `/relatorios` | ReportsPage | Exportação CSV de tarefas |
| `/riscos` | RisksPage | Matriz de riscos por projeto |
| `/documentos` | DocumentsPage | Anexos com upload/download |
| `/equipe` | TeamPage | CRUD de usuários e roles |
| `/configuracoes` | SettingsPage | Configurações da aplicação |

---

## Regras de negócio críticas

1. **Código de tarefa** gerado automaticamente no formato `PROJ-ANO-T###` (ex: `LEGACY-2026-T031`) — imutável após criação
2. **Risk level** calculado em `enrichTask()` no backend: overdue + prioridade alta + aging > 30d = crítico
3. **Next action** calculado por status: `nao_iniciada` → iniciar levantamento; `em_desenvolvimento` + overdue → revisar prazo urgente
4. **WIP**: ultrapassar limite bloqueia drag-and-drop com erro 422 no servidor
5. **Migração V1**: prioridade `media` (V1) mapeada para `medio` (V2) via `PRIORITY_MAP`
6. **Importação CSV**: linha sem `Descrição` é ignorada; `external_ref` duplicado pula silenciosamente (idempotente)

---

## Infraestrutura de produção

```
Browser HTTPS :443
    ↓
Nginx (TLS Let's Encrypt, gzip, cache /assets/ 7d, HSTS)
    ├── / → dist/ (SPA React, try_files)
    └── /api/* → proxy_pass http://127.0.0.1:3333

Node + PM2 fork (max_memory 512M, restart_delay 3s)
    └── server/index.ts (Express 5 + better-sqlite3)
          └── data/tsm.sqlite (WAL, foreign_keys ON)

Backup: cron 02:00 diário → data/backups/tsm-YYYY-MM-DD.sqlite (retenção 7 dias)
```
