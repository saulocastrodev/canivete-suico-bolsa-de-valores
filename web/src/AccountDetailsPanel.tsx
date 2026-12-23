import { useEffect, useState } from "react";

export type Account = { id: number; email: string; display_name: string; phone: string; created_at: string };

export function AccountDetailsPanel({ onAccountSaved, onPasswordChanged }: { onAccountSaved?: (account: Account) => void; onPasswordChanged?: () => void }) {
  const [account, setAccount] = useState<Account | null>(null);
  const [message, setMessage] = useState("");
  const [passwords, setPasswords] = useState({ code: "", new_password: "", confirmation: "" });
  const [codeRequested, setCodeRequested] = useState(false);
  const [codeCooldown, setCodeCooldown] = useState(0);

  useEffect(() => {
    if (codeCooldown <= 0) return;
    const timer = window.setInterval(() => setCodeCooldown((current) => Math.max(0, current - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [codeCooldown]);

  useEffect(() => {
    let active = true;
    void fetch("/api/account/details", { credentials: "include" }).then(async (response) => {
      if (!response.ok) throw new Error("não foi possível carregar os dados cadastrais");
      const payload = await response.json() as { account: Account };
      if (active) setAccount(payload.account);
    }).catch((reason) => { if (active) setMessage(reason instanceof Error ? reason.message : "dados cadastrais indisponíveis"); });
    return () => { active = false; };
  }, []);

  async function save() {
    if (!account) return;
    setMessage("");
    try {
      const response = await fetch("/api/account/details", { method: "PUT", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify({ display_name: account.display_name, phone: account.phone }) });
      const body = await response.json() as { account?: Account; detail?: unknown };
      if (!response.ok || !body.account) throw new Error(typeof body.detail === "string" ? body.detail : "não foi possível salvar os dados cadastrais");
      setAccount(body.account);
      onAccountSaved?.(body.account);
      setMessage("Dados cadastrais salvos.");
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : "não foi possível salvar os dados cadastrais");
    }
  }

  async function changePassword() {
    setMessage("");
    try {
      const response = await fetch("/api/account/password", { method: "PUT", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify(passwords) });
      const body = await response.json() as { message?: string; detail?: unknown };
      if (!response.ok) throw new Error(typeof body.detail === "string" ? body.detail : "não foi possível alterar a senha");
      setPasswords({ code: "", new_password: "", confirmation: "" });
      setMessage(body.message ?? "Senha atualizada. Entre novamente para continuar.");
      onPasswordChanged?.();
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : "não foi possível alterar a senha");
    }
  }

  async function requestPasswordCode() {
    if (codeCooldown > 0) return;
    setMessage("");
    try {
      const response = await fetch("/api/account/password/code", { method: "POST", credentials: "include" });
      const body = await response.json() as { message?: string; detail?: unknown };
      if (!response.ok) throw new Error(typeof body.detail === "string" ? body.detail : "não foi possível enviar o código");
      setCodeRequested(true);
      setCodeCooldown(60);
      setMessage(body.message ?? "Código enviado para o e-mail cadastrado.");
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : "não foi possível enviar o código");
    }
  }

  return <section className="profile-panel account-details-panel" aria-label="Dados cadastrais e segurança da conta"><div className="profile-heading"><div><span className="eyebrow">sua conta</span><h2>Dados cadastrais</h2><p className="universe-intro">Use seu nome e telefone para personalizar a experiência e os avisos da conta.</p></div></div>{account && <div className="profile-form account-details-form"><label>Nome para exibição<input value={account.display_name} onChange={(event) => setAccount({ ...account, display_name: event.target.value })} placeholder="Como devemos chamar você?" /></label><label>E-mail da conta<input value={account.email} readOnly aria-describedby="account-email-help" /></label><label>Telefone com DDD<input value={account.phone} onChange={(event) => setAccount({ ...account, phone: event.target.value })} placeholder="(31) 99999-9999" inputMode="tel" /></label><button type="button" className="secondary-button" onClick={() => void save()}>Salvar dados cadastrais</button></div>}<details className="account-password"><summary>Alterar senha</summary><p className="field-help">Enviaremos um código numérico de 6 dígitos para o seu e-mail.</p><button type="button" className="secondary-button" onClick={() => void requestPasswordCode()} disabled={codeCooldown > 0}>{codeCooldown > 0 ? `Reenviar código em ${codeCooldown}s` : "Enviar código por e-mail"}</button>{codeRequested && <div className="profile-form"><label>Código de 6 dígitos<input inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={passwords.code} onChange={(event) => setPasswords({ ...passwords, code: event.target.value.replace(/\D/g, "").slice(0, 6) })} autoComplete="one-time-code" /></label><label>Nova senha<input type="password" minLength={10} value={passwords.new_password} onChange={(event) => setPasswords({ ...passwords, new_password: event.target.value })} autoComplete="new-password" /></label><label>Confirmar nova senha<input type="password" value={passwords.confirmation} onChange={(event) => setPasswords({ ...passwords, confirmation: event.target.value })} autoComplete="new-password" /></label><button type="button" className="secondary-button" onClick={() => void changePassword()}>Atualizar senha</button></div>}<p className="field-help">O código expira em 10 minutos e só pode ser usado uma vez.</p></details>{message && <p className="field-help" role="status" aria-live="polite">{message}</p>}<small id="account-email-help" className="field-help">O e-mail é o identificador de acesso e não é alterado nesta tela.</small></section>;
}
