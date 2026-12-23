export function experimentButtonDisabled(loading: boolean): boolean {
  return loading;
}

export function experimentButtonLabel(loading: boolean, hasRanking: boolean): string {
  if (loading) return "Comparando…";
  return hasRanking ? "Comparar cenários" : "Preparar e comparar cenários";
}

export const experimentPanelCopy = {
  eyebrow: "laboratório de cenários",
  title: "Compare formas de ler o mercado",
  description: "Veja como diferentes métodos teriam se comportado no histórico. Use o resultado para estudar cenários; ele não altera o ranking principal, não cria recomendação e não envia ordens.",
  loading: "Preparando ativos e comparando as últimas janelas históricas…",
  empty: "Ao iniciar, o sistema prepara automaticamente até 5 ativos do ranking histórico local.",
} as const;

export const experimentMonitorCopy = {
  eyebrow: "acompanhamento das comparações",
  ariaLabel: "Acompanhamento das comparações históricas",
  description: (count: number) => `${count} leitura(s) histórica(s) salva(s). Uma nova comparação só é sugerida quando aparece uma mudança relevante nos dados.`,
  refresh: "Atualizar leitura",
  rerun: "Comparar novamente",
  running: "Comparando…",
  globalEyebrow: "comparação entre ativos",
  globalTitle: "Padrões que aparecem em conjunto",
  globalDescription: (assets: number, observations: number, champion: string) => `${assets} ativos · ${observations} observações relativas por ativo · melhor método observado: ${champion}`,
  returnLabel: "Retorno no teste separado",
  confidenceLabel: "Estabilidade histórica",
} as const;
