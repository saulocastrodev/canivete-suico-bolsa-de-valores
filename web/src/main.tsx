import { Component, StrictMode, type ErrorInfo, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles.css";

class AppErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Falha ao renderizar a aplicação", error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return <main className="app-crash-state" role="alert"><span className="eyebrow">recuperação da aplicação</span><h1>Não foi possível renderizar esta tela.</h1><p>Um dado inesperado interrompeu a visualização. Recarregue a aplicação para tentar novamente.</p><code>{this.state.error.message}</code><button type="button" className="primary-button" onClick={() => window.location.reload()}>Recarregar aplicação</button></main>;
  }
}

if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  });
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </StrictMode>,
);
