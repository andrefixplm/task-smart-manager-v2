# STATUS — Task Smart Manager V2

**Última atualização:** 2026-05-29  
**Versão:** 2.0.0  
**Ambiente:** Desenvolvimento local (porta API 3333, frontend 5174)

---

## Estado geral: FUNCIONAL ✅

Todas as fases de desenvolvimento concluídas. Aplicação operacional em dev local.

---

## Fases concluídas

| Fase | Descrição | Status |
|------|-----------|--------|
| F0 | Setup — estrutura, dependências, shared/schemas.ts | ✅ Concluído |
| F1 | Auth JWT + bcrypt, seed admin, AppShell | ✅ Concluído |
| F2 | CRUD users/projects, dashboard, migração V1→V2 | ✅ Concluído |
| F3 | Tasks evolution, Kanban drag-drop, WIP, TaskInspector | ✅ Concluído |
| F4 | Sprints, dashboards, WorkloadBarChart, Gauge | ✅ Concluído |
| F5 | Calendar, Reports CSV, Risks, Documents (upload/download) | ✅ Concluído |
| F6 | Deploy VPS (PM2 + Nginx), scripts backup/deploy | ✅ Concluído |
| FX | Importação de tarefas via CSV (nova feature) | ✅ Concluído |

---

## Credenciais de desenvolvimento

| Campo | Valor |
|-------|-------|
| Email | `admin@tsm.local` |
| Senha | gerada no primeiro `npm run seed` (ver console) |
| Senha conhecida | `eY4RqHqp7AV8CE` (seed inicial desta instância) |

---

## Endpoints verificados (smoke test 2026-05-29)

| Endpoint | Resultado |
|----------|-----------|
| GET /api/health | ✅ 200 |
| POST /api/auth/login | ✅ 200 |
| GET /api/projects | ✅ 200 |
| GET /api/tasks | ✅ 200 |
| GET /api/kanban/columns | ✅ 200 |
| GET /api/analytics/dashboard | ✅ 200 |
| GET /api/risks | ✅ 200 |
| GET /api/auth/me (sem cookie) | ✅ 401 |
| POST /api/import/csv | ✅ 200 |

---

## Pendências / próximos passos opcionais

- Deploy efetivo em VPS (scripts prontos em `deploy/`)
- Testes automatizados de integração para rotas REST
- Notificações em tempo real (WebSocket/SSE) — não implementado
- Chunking do bundle frontend (aviso de 742KB gzip 212KB)
