import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useAuthStore } from "../stores/useAuthStore";
import { authApi } from "../api/endpoints/auth";
import { Lock } from "lucide-react";

export function SettingsPage() {
  const { user } = useAuthStore();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const mutation = useMutation({
    mutationFn: () => authApi.changePassword({ current_password: current, new_password: next }),
    onSuccess: () => {
      setSuccess("Senha alterada com sucesso!");
      setCurrent(""); setNext(""); setConfirm("");
      setError("");
    },
    onError: (e: Error) => {
      setError(e.message);
      setSuccess("");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (next !== confirm) { setError("Nova senha e confirmação não coincidem."); return; }
    if (next.length < 8) { setError("Nova senha deve ter pelo menos 8 caracteres."); return; }
    mutation.mutate();
  };

  return (
    <div style={{ maxWidth: 520 }}>
      <h1 style={{ fontFamily: "var(--font-display)", fontSize: 26, marginBottom: 4 }}>Configurações</h1>
      <p style={{ color: "var(--muted)", marginBottom: 24 }}>Gerencie suas preferências e conta.</p>

      {/* Info do usuário */}
      <div className="card" style={{ marginBottom: 20 }}>
        <h2 style={{ fontFamily: "var(--font-display)", fontSize: 16, marginBottom: 12 }}>Sua conta</h2>
        <div style={{ display: "grid", gap: 8 }}>
          <div style={{ display: "flex", gap: 8 }}>
            <span style={{ color: "var(--muted)", fontSize: 13, width: 80 }}>Nome</span>
            <span style={{ fontSize: 13 }}>{user?.name}</span>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <span style={{ color: "var(--muted)", fontSize: 13, width: 80 }}>Email</span>
            <span style={{ fontSize: 13 }}>{user?.email}</span>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <span style={{ color: "var(--muted)", fontSize: 13, width: 80 }}>Função</span>
            <span style={{ fontSize: 13, textTransform: "capitalize" }}>{user?.role}</span>
          </div>
        </div>
      </div>

      {/* Troca de senha */}
      <div className="card">
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
          <div style={{ width: 36, height: 36, borderRadius: "var(--radius)", background: "var(--accent-color)22", display: "grid", placeItems: "center" }}>
            <Lock size={16} style={{ color: "var(--accent-color)" }} />
          </div>
          <h2 style={{ fontFamily: "var(--font-display)", fontSize: 16 }}>Alterar senha</h2>
        </div>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div>
            <label style={{ fontSize: 12, color: "var(--muted)", display: "block", marginBottom: 4 }}>Senha atual</label>
            <input className="input" type="password" value={current} onChange={e => setCurrent(e.target.value)} required style={{ width: "100%" }} />
          </div>
          <div>
            <label style={{ fontSize: 12, color: "var(--muted)", display: "block", marginBottom: 4 }}>Nova senha</label>
            <input className="input" type="password" value={next} onChange={e => setNext(e.target.value)} required style={{ width: "100%" }} />
          </div>
          <div>
            <label style={{ fontSize: 12, color: "var(--muted)", display: "block", marginBottom: 4 }}>Confirmar nova senha</label>
            <input className="input" type="password" value={confirm} onChange={e => setConfirm(e.target.value)} required style={{ width: "100%" }} />
          </div>

          {error && <p style={{ color: "var(--danger)", fontSize: 13 }}>{error}</p>}
          {success && <p style={{ color: "var(--ok)", fontSize: 13 }}>{success}</p>}

          <button className="btn btn-primary" type="submit" disabled={mutation.isPending} style={{ alignSelf: "flex-start" }}>
            {mutation.isPending ? "Alterando…" : "Alterar senha"}
          </button>
        </form>
      </div>
    </div>
  );
}