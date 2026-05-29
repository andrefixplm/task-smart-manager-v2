import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { usersApi } from "../api/endpoints/users";
import { roleLabel, fmtDate } from "../lib/format";
import { useAuthStore } from "../stores/useAuthStore";
import type { User, CreateUserInput } from "@shared/schemas";
import { UserPlus, Edit2, Trash2, Lock, Unlock, X, Check } from "lucide-react";

const ROLES = ["admin", "manager", "member", "viewer"] as const;

function UserModal({
  onClose,
  onSave,
}: {
  onClose: () => void;
  onSave: (input: CreateUserInput) => void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"admin" | "manager" | "member" | "viewer">("member");
  const [err, setErr] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name || !email || !password) { setErr("Preencha todos os campos."); return; }
    onSave({ name, email, password, role });
  }

  return (
    <div className="modal-backdrop">
      <div className="modal">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <h2>Novo usuário</h2>
          <button className="btn btn-ghost" onClick={onClose}><X size={18} /></button>
        </div>
        <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div><label className="label">Nome</label><input className="input" value={name} onChange={(e) => setName(e.target.value)} required /></div>
          <div><label className="label">Email</label><input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
          <div><label className="label">Senha</label><input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} /></div>
          <div>
            <label className="label">Perfil</label>
            <select className="select" value={role} onChange={(e) => setRole(e.target.value as typeof role)}>
              {(["admin","manager","member","viewer"] as const).map((r) => <option key={r} value={r}>{roleLabel(r)}</option>)}
            </select>
          </div>
          {err && <div className="auth-error">{err}</div>}
          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
            <button type="button" className="btn" onClick={onClose}>Cancelar</button>
            <button type="submit" className="btn btn-primary"><Check size={14} /> Criar</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function EditRoleModal({
  user,
  onClose,
  onSave,
}: {
  user: User;
  onClose: () => void;
  onSave: (role: string) => void;
}) {
  const [role, setRole] = useState(user.role);
  return (
    <div className="modal-backdrop">
      <div className="modal" style={{ minWidth: 320 }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
          <h2>Editar perfil</h2>
          <button className="btn btn-ghost" onClick={onClose}><X size={18} /></button>
        </div>
        <p style={{ color: "var(--muted)", marginBottom: 12 }}>{user.name} — {user.email}</p>
        <div>
          <label className="label">Perfil</label>
          <select className="select" value={role} onChange={(e) => setRole(e.target.value as "admin" | "manager" | "member" | "viewer")}>
            {ROLES.map((r) => <option key={r} value={r}>{roleLabel(r)}</option>)}
          </select>
        </div>
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 16 }}>
          <button className="btn" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" onClick={() => onSave(role)}><Check size={14} /> Salvar</button>
        </div>
      </div>
    </div>
  );
}

export function TeamPage() {
  const qc = useQueryClient();
  const { user: me } = useAuthStore();
  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);

  const { data: users = [], isLoading } = useQuery({ queryKey: ["users"], queryFn: usersApi.list });

  const create = useMutation({
    mutationFn: usersApi.create,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["users"] }); setShowCreate(false); },
  });

  const update = useMutation({
    mutationFn: ({ id, input }: { id: string; input: Parameters<typeof usersApi.update>[1] }) =>
      usersApi.update(id, input),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["users"] }); setEditing(null); },
  });

  const remove = useMutation({
    mutationFn: usersApi.delete,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["users"] }),
  });

  const isAdmin = me?.role === "admin";

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <h1 style={{ fontFamily: "var(--font-display)", fontSize: 26 }}>Equipe</h1>
        {isAdmin && (
          <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
            <UserPlus size={16} /> Novo usuário
          </button>
        )}
      </div>

      {isLoading ? (
        <p style={{ color: "var(--muted)" }}>Carregando…</p>
      ) : (
        <div className="card" style={{ padding: 0, overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--line)", background: "var(--rail)" }}>
                {["Nome", "Email", "Perfil", "Último acesso", "Status", ""].map((h) => (
                  <th key={h} style={{ padding: "10px 16px", textAlign: "left", fontSize: 12, color: "var(--muted)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.04em" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} style={{ borderBottom: "1px solid var(--line)" }}>
                  <td style={{ padding: "12px 16px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <div className="avatar" style={{ width: 28, height: 28, fontSize: 11 }}>
                        {u.name.slice(0, 2).toUpperCase()}
                      </div>
                      <strong>{u.name}</strong>
                    </div>
                  </td>
                  <td style={{ padding: "12px 16px", color: "var(--muted)" }}>{u.email}</td>
                  <td style={{ padding: "12px 16px" }}>
                    <span className="badge" style={{ background: "var(--panel-3)", color: "var(--text)" }}>{roleLabel(u.role)}</span>
                  </td>
                  <td style={{ padding: "12px 16px", color: "var(--muted)", fontSize: 12 }}>{fmtDate(u.last_login_at)}</td>
                  <td style={{ padding: "12px 16px" }}>
                    <span style={{ color: u.is_blocked ? "var(--danger)" : "var(--ok)", fontSize: 12 }}>
                      {u.is_blocked ? "Bloqueado" : "Ativo"}
                    </span>
                  </td>
                  <td style={{ padding: "12px 16px" }}>
                    {isAdmin && u.id !== me?.id && (
                      <div style={{ display: "flex", gap: 4 }}>
                        <button className="btn btn-ghost" title="Editar perfil" onClick={() => setEditing(u)} style={{ padding: "4px 8px" }}>
                          <Edit2 size={14} />
                        </button>
                        <button
                          className="btn btn-ghost"
                          title={u.is_blocked ? "Desbloquear" : "Bloquear"}
                          onClick={() => update.mutate({ id: u.id, input: { is_blocked: u.is_blocked ? 0 : 1 } })}
                          style={{ padding: "4px 8px" }}
                        >
                          {u.is_blocked ? <Unlock size={14} /> : <Lock size={14} />}
                        </button>
                        <button
                          className="btn btn-ghost"
                          title="Remover"
                          onClick={() => { if (confirm(`Remover ${u.name}?`)) remove.mutate(u.id); }}
                          style={{ padding: "4px 8px", color: "var(--danger)" }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showCreate && (
        <UserModal
          onClose={() => setShowCreate(false)}
          onSave={(input) => create.mutate(input)}
        />
      )}

      {editing && (
        <EditRoleModal
          user={editing}
          onClose={() => setEditing(null)}
          onSave={(role) => update.mutate({ id: editing.id, input: { role: role as any } })}
        />
      )}
    </div>
  );
}
