INSERT OR IGNORE INTO kanban_rules (status, label, wip_limit, column_order, is_hidden) VALUES
  ('nao_iniciada',       'Nao iniciada',       15, 0, 0),
  ('levantamento',       'Levantamento',       10, 1, 0),
  ('em_desenvolvimento', 'Em desenvolvimento', 20, 2, 0),
  ('concluida',          'Concluida',          NULL, 3, 0),
  ('cancelada',          'Cancelada',          NULL, 4, 0);
