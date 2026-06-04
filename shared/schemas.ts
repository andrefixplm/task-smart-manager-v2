import { z } from 'zod';

// ============ ENUMS ============

export const ROLES = ['admin', 'manager', 'member', 'viewer'] as const;
export const RoleSchema = z.enum(ROLES);
export type Role = z.infer<typeof RoleSchema>;

export const TASK_STATUSES = [
  'nao_iniciada',
  'levantamento',
  'em_desenvolvimento',
  'concluida',
  'cancelada',
] as const;
export const TaskStatusSchema = z.enum(TASK_STATUSES);
export type TaskStatus = z.infer<typeof TaskStatusSchema>;

export const PRIORITIES = ['baixo', 'medio', 'alto', 'critico'] as const;
export const PrioritySchema = z.enum(PRIORITIES);
export type Priority = z.infer<typeof PrioritySchema>;

export const PROJECT_STATUSES = ['ativo', 'pausado', 'concluido', 'cancelado'] as const;
export const ProjectStatusSchema = z.enum(PROJECT_STATUSES);
export type ProjectStatus = z.infer<typeof ProjectStatusSchema>;

export const RISK_STATUSES = ['aberto', 'mitigado', 'aceito', 'fechado'] as const;
export const RiskStatusSchema = z.enum(RISK_STATUSES);
export type RiskStatus = z.infer<typeof RiskStatusSchema>;

export const COMMENT_KINDS = ['comentario', 'importacao', 'sistema'] as const;
export const CommentKindSchema = z.enum(COMMENT_KINDS);
export type CommentKind = z.infer<typeof CommentKindSchema>;

export const RISK_LEVELS = ['baixo', 'medio', 'alto', 'critico'] as const;
export const RiskLevelSchema = z.enum(RISK_LEVELS);
export type RiskLevel = z.infer<typeof RiskLevelSchema>;

// ============ USER ============

export const UserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().email(),
  role: RoleSchema,
  is_blocked: z.number().int().min(0).max(1),
  last_login_at: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});
export type User = z.infer<typeof UserSchema>;

export const CreateUserSchema = z.object({
  name: z.string().min(1).max(120),
  email: z.string().email(),
  password: z.string().min(8).max(120),
  role: RoleSchema.default('member'),
});
export type CreateUserInput = z.infer<typeof CreateUserSchema>;

export const UpdateUserSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  email: z.string().email().optional(),
  password: z.string().min(8).max(120).optional(),
  role: RoleSchema.optional(),
  is_blocked: z.number().int().min(0).max(1).optional(),
});
export type UpdateUserInput = z.infer<typeof UpdateUserSchema>;

export const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});
export type LoginInput = z.infer<typeof LoginSchema>;

export const ChangePasswordSchema = z.object({
  current_password: z.string().min(1),
  new_password: z.string().min(8).max(120),
});
export type ChangePasswordInput = z.infer<typeof ChangePasswordSchema>;

// ============ PROJECT ============

export const ProjectSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  status: ProjectStatusSchema,
  health_percent: z.number().int().min(0).max(100),
  due_date: z.string().nullable(),
  budget_planned: z.number().nullable(),
  budget_actual: z.number().nullable(),
  scope_done_percent: z.number().int().min(0).max(100),
  quality_score: z.number().int().min(0).max(100),
  owner_user_id: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});
export type Project = z.infer<typeof ProjectSchema>;

export const CreateProjectSchema = z.object({
  code: z.string().min(2).max(40).regex(/^[A-Z0-9-]+$/, 'Apenas A-Z 0-9 e hífen'),
  name: z.string().min(1).max(200),
  description: z.string().optional().nullable(),
  status: ProjectStatusSchema.default('ativo'),
  health_percent: z.number().int().min(0).max(100).default(100),
  due_date: z.string().optional().nullable(),
  budget_planned: z.number().optional().nullable(),
  budget_actual: z.number().optional().nullable(),
  scope_done_percent: z.number().int().min(0).max(100).default(0),
  quality_score: z.number().int().min(0).max(100).default(100),
  owner_user_id: z.string().optional().nullable(),
});
export type CreateProjectInput = z.infer<typeof CreateProjectSchema>;

export const UpdateProjectSchema = CreateProjectSchema.partial();
export type UpdateProjectInput = z.infer<typeof UpdateProjectSchema>;

// ============ SPRINT ============

export const SprintSchema = z.object({
  id: z.string(),
  project_id: z.string(),
  name: z.string(),
  goal: z.string().nullable(),
  start_date: z.string(),
  end_date: z.string(),
  capacity_hours: z.number().int().nullable(),
  created_at: z.string(),
});
export type Sprint = z.infer<typeof SprintSchema>;

export const CreateSprintSchema = z.object({
  project_id: z.string(),
  name: z.string().min(1).max(120),
  goal: z.string().optional().nullable(),
  start_date: z.string(),
  end_date: z.string(),
  capacity_hours: z.number().int().optional().nullable(),
});
export type CreateSprintInput = z.infer<typeof CreateSprintSchema>;

export const UpdateSprintSchema = CreateSprintSchema.partial().omit({ project_id: true });
export type UpdateSprintInput = z.infer<typeof UpdateSprintSchema>;

// ============ TASK ============

export const TaskSchema = z.object({
  id: z.string(),
  code: z.string(),
  project_id: z.string(),
  sprint_id: z.string().nullable(),
  title: z.string(),
  description: z.string().nullable(),
  status: TaskStatusSchema,
  responsible_user_id: z.string().nullable(),
  due_date: z.string().nullable(),
  priority: PrioritySchema,
  estimate_hours: z.number().nullable(),
  progress_percent: z.number().int().min(0).max(100),
  external_ref: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
  status_changed_at: z.string(),
  // enriched
  comments_count: z.number().int().optional(),
  risk_level: RiskLevelSchema.optional(),
  next_action: z.string().optional(),
  aging_days: z.number().int().optional(),
  responsible_name: z.string().nullable().optional(),
  project_code: z.string().optional(),
  tags: z.array(z.object({ id: z.string(), name: z.string(), color: z.string() })).optional(),
});
export type Task = z.infer<typeof TaskSchema>;

export const CreateTaskSchema = z.object({
  project_id: z.string(),
  sprint_id: z.string().optional().nullable(),
  title: z.string().min(1).max(200),
  description: z.string().optional().nullable(),
  status: TaskStatusSchema.default('nao_iniciada'),
  responsible_user_id: z.string().optional().nullable(),
  due_date: z.string().optional().nullable(),
  priority: PrioritySchema.default('medio'),
  estimate_hours: z.number().optional().nullable(),
  progress_percent: z.number().int().min(0).max(100).default(0),
  external_ref: z.string().optional().nullable(),
  tag_ids: z.array(z.string()).optional(),
  initial_comments: z.array(z.string()).optional(),
});
export type CreateTaskInput = z.infer<typeof CreateTaskSchema>;

export const UpdateTaskSchema = CreateTaskSchema.partial().omit({ project_id: true });
export type UpdateTaskInput = z.infer<typeof UpdateTaskSchema>;

export const MoveTaskSchema = z.object({
  taskId: z.string(),
  status: TaskStatusSchema,
});
export type MoveTaskInput = z.infer<typeof MoveTaskSchema>;

export const BatchUpdateTasksSchema = z.object({
  task_ids: z.array(z.string()).min(1),
  updates: UpdateTaskSchema,
});
export type BatchUpdateTasksInput = z.infer<typeof BatchUpdateTasksSchema>;

// ============ COMMENT ============

export const CommentSchema = z.object({
  id: z.string(),
  task_id: z.string(),
  author_user_id: z.string().nullable(),
  author_name: z.string().nullable().optional(),
  body: z.string(),
  kind: CommentKindSchema,
  created_at: z.string(),
});
export type Comment = z.infer<typeof CommentSchema>;

export const CreateCommentSchema = z.object({
  body: z.string().min(1).max(5000),
});
export type CreateCommentInput = z.infer<typeof CreateCommentSchema>;

// ============ TASK HISTORY ============

export const TaskHistorySchema = z.object({
  id: z.string(),
  task_id: z.string(),
  field: z.string(),
  old_value: z.string().nullable(),
  new_value: z.string().nullable(),
  changed_by: z.string().nullable(),
  changed_by_name: z.string().nullable().optional(),
  created_at: z.string(),
});
export type TaskHistory = z.infer<typeof TaskHistorySchema>;

// ============ TAG ============

export const TagSchema = z.object({
  id: z.string(),
  name: z.string(),
  color: z.string(),
});
export type Tag = z.infer<typeof TagSchema>;

export const CreateTagSchema = z.object({
  name: z.string().min(1).max(40),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default('#888888'),
});
export type CreateTagInput = z.infer<typeof CreateTagSchema>;

// ============ ATTACHMENT ============

export const AttachmentSchema = z.object({
  id: z.string(),
  task_id: z.string(),
  filename: z.string(),
  mime: z.string(),
  size_bytes: z.number().int(),
  storage_path: z.string(),
  uploaded_by: z.string().nullable(),
  uploaded_by_name: z.string().nullable().optional(),
  created_at: z.string(),
});
export type Attachment = z.infer<typeof AttachmentSchema>;

// ============ RISK ============

export const RiskSchema = z.object({
  id: z.string(),
  project_id: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  probability: z.number().int().min(1).max(5),
  impact: z.number().int().min(1).max(5),
  status: RiskStatusSchema,
  owner_user_id: z.string().nullable(),
  owner_name: z.string().nullable().optional(),
  created_at: z.string(),
  updated_at: z.string(),
});
export type Risk = z.infer<typeof RiskSchema>;

export const CreateRiskSchema = z.object({
  project_id: z.string(),
  title: z.string().min(1).max(200),
  description: z.string().optional().nullable(),
  probability: z.number().int().min(1).max(5),
  impact: z.number().int().min(1).max(5),
  status: RiskStatusSchema.default('aberto'),
  owner_user_id: z.string().optional().nullable(),
});
export type CreateRiskInput = z.infer<typeof CreateRiskSchema>;

export const UpdateRiskSchema = CreateRiskSchema.partial().omit({ project_id: true });
export type UpdateRiskInput = z.infer<typeof UpdateRiskSchema>;

// ============ KANBAN ============

export const KanbanColumnSchema = z.object({
  status: TaskStatusSchema,
  label: z.string(),
  wip_limit: z.number().int().nullable(),
  column_order: z.number().int(),
  is_hidden: z.number().int().min(0).max(1),
});
export type KanbanColumn = z.infer<typeof KanbanColumnSchema>;

export const UpdateKanbanColumnSchema = z.object({
  label: z.string().min(1).max(60).optional(),
  wip_limit: z.number().int().min(0).nullable().optional(),
  column_order: z.number().int().optional(),
  is_hidden: z.number().int().min(0).max(1).optional(),
});
export type UpdateKanbanColumnInput = z.infer<typeof UpdateKanbanColumnSchema>;

// ============ DETAIL ============

export const TaskDetailSchema = z.object({
  task: TaskSchema,
  comments: z.array(CommentSchema),
  history: z.array(TaskHistorySchema),
  attachments: z.array(AttachmentSchema),
});
export type TaskDetail = z.infer<typeof TaskDetailSchema>;

// ============ ANALYTICS ============

export const ProjectDashboardSchema = z.object({
  project: ProjectSchema,
  totals: z.object({
    tasks: z.number().int(),
    completed: z.number().int(),
    in_progress: z.number().int(),
    overdue: z.number().int(),
    cancelled: z.number().int(),
  }),
  by_status: z.record(z.string(), z.number().int()),
  by_assignee: z.array(z.object({
    user_id: z.string().nullable(),
    user_name: z.string(),
    count: z.number().int(),
  })),
  active_sprint: SprintSchema.nullable(),
});
export type ProjectDashboard = z.infer<typeof ProjectDashboardSchema>;

export const WorkloadPointSchema = z.object({
  date: z.string(),
  user_id: z.string().nullable(),
  user_name: z.string(),
  hours: z.number(),
});
export type WorkloadPoint = z.infer<typeof WorkloadPointSchema>;

// ============ AUTH RESPONSE ============

export const AuthResponseSchema = z.object({
  user: UserSchema,
});
export type AuthResponse = z.infer<typeof AuthResponseSchema>;

// ============ IMPORT ============

export const ImportResultSchema = z.object({
  created: z.number().int(),
  skipped: z.number().int(),
  errors: z.array(z.object({ row: z.number().int(), reason: z.string() })),
});
export type ImportResult = z.infer<typeof ImportResultSchema>;

// ============ API ERROR ============

export const ApiErrorSchema = z.object({
  error: z.string(),
  code: z.string(),
  details: z.unknown().optional(),
});
export type ApiError = z.infer<typeof ApiErrorSchema>;
