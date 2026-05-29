# Task Smart Manager V2

Plataforma multi-projeto de gestão de tarefas com Kanban, sprints, dashboards executivos, controle de riscos, documentos e importação de tarefas via CSV.

Evolução da V1 (monoprojeto sem auth) para plataforma completa com autenticação JWT, múltiplos projetos e deploy em VPS.

---

## Requisitos

- Node.js 20+
- npm 10+

---

## Instalação

```bash
cd V2
npm install
cp .env.example .env      # editar JWT_SECRET e demais variáveis
npm run seed              # cria admin inicial (exibe senha no console)
npm run dev               # API :3333 + frontend :5173
```

### Migração de dados da V1

```bash
npm run migrate:v1        # lê ../data/task-smart-manager.sqlite (read-only)
```

---

## Scripts disponíveis

| Script | Descrição |
|--------|-----------|
| `npm run dev` | API (tsx watch) + Vite em paralelo |
| `npm run build` | tsc check + vite build → dist/ |
| `npm run start` | API de produção (sem Vite) |
| `npm run seed` | Cria admin + projeto demo |
| `npm run migrate:v1` | Importa dados da V1 |
| `npm test` | Testes com tsx --test |

---

## Variáveis de ambiente (.env)

```env
NODE_ENV=development
PORT=3333
DB_PATH=./data/tsm.sqlite
JWT_SECRET=<string aleatória 256 bits>
JWT_EXPIRES=15m
REFRESH_EXPIRES=7d
BCRYPT_ROUNDS=12
ALLOWED_ORIGIN=http://127.0.0.1:5173
```

---

## Stack

| Camada | Tecnologia |
|--------|-----------|
| Frontend | React 19 + Vite 7 + TypeScript 5.9 |
| Roteamento | React Router 7 |
| Estado global | Zustand 5 |
| Dados assíncronos | TanStack React Query 5 |
| Formulários | React Hook Form + Zod |
| Gráficos | Recharts 2 |
| Ícones | Lucide React |
| Backend | Express 5 |
| Banco de dados | better-sqlite3 (WAL mode) |
| Auth | JWT (jsonwebtoken) + bcryptjs |
| Upload | Multer (disk storage) |
| Validação | Zod (shared/schemas.ts) |
| IDs | nanoid |

---

## Estrutura principal

```
V2/
├── shared/schemas.ts        # fonte única de tipos Zod + TypeScript
├── server/
│   ├── index.ts             # bootstrap Express
│   ├── db.ts                # SQLite + migration runner
│   ├── migrations/          # SQL versionado (001_init, 002_seed_kanban)
│   ├── middleware/          # auth, errorHandler, rateLimit
│   ├── services/            # authService, taskService, projectService…
│   └── routes/              # auth, users, projects, tasks, kanban, import…
├── src/
│   ├── api/                 # fetch client + endpoints por recurso
│   ├── stores/              # useAuthStore, useUIStore, useProjectStore
│   ├── components/
│   │   ├── domain/          # KanbanBoard, TaskInspector, CsvImportModal…
│   │   └── charts/          # Gauge, WorkloadBarChart
│   ├── pages/               # LoginPage, DashboardPage, ProjectDetailPage…
│   └── layouts/             # AppShell (sidebar + topbar), AuthLayout
├── scripts/
│   ├── seed.ts              # admin inicial
│   ├── migrate-v1-to-v2.ts  # migração de dados V1
│   ├── deploy.sh            # deploy VPS
│   └── backup.sh            # backup SQLite (cron diário)
└── deploy/
    ├── ecosystem.config.cjs  # PM2
    └── nginx.conf            # Nginx TLS + SPA fallback
```

---

## Importação de tarefas via CSV

Formato aceito (delimitador `;`):

```
Item;Descrição;Responsavel;Prazo;Status
1;Nome da tarefa;Nome Usuário;15/05/2026;Concluido
1.1;Subtarefa;Outro;03/06/2026;Iniciado
```

**Mapeamento de status:**

| CSV | V2 |
|-----|----|
| Concluido | concluida |
| Iniciado | em_desenvolvimento |
| Em Andamento | em_desenvolvimento |
| Em Modificação | em_desenvolvimento |
| A Confirmar | levantamento |
| Planejado / vazio | nao_iniciada |

Acesso: tela do projeto → botão **Importar CSV** → selecionar arquivo → confirmar preview.  
A importação é **idempotente**: reimportar o mesmo arquivo pula tarefas com `Item` já existente.

---

## Deploy em VPS

```bash
# No servidor
git clone <repo> /var/www/tsm
cd /var/www/tsm
cp .env.example .env    # editar variáveis de produção
npm ci --omit=dev
npm run seed
npm run build

# Iniciar com PM2
pm2 start deploy/ecosystem.config.cjs

# Nginx
cp deploy/nginx.conf /etc/nginx/sites-available/tsm
ln -s /etc/nginx/sites-available/tsm /etc/nginx/sites-enabled/
nginx -t && systemctl reload nginx

# Backup automático (cron)
# 0 2 * * * bash /var/www/tsm/scripts/backup.sh
```

---

## Autenticação

- Tokens JWT em cookies `httpOnly` + `SameSite=Lax`
- Access token: 15 min | Refresh token: 7 dias
- Hierarquia de roles: `viewer < member < manager < admin`
- Rate limit no login: 5 tentativas / 15 min por IP
