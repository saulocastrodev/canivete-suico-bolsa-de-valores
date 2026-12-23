export type CockpitMobileActionsInput = {
  dataReady: boolean;
  planReady: boolean;
  preflightReady: boolean;
  orderStatus: string | null;
};

export function buildCockpitMobileActions(input: CockpitMobileActionsInput) {
  const ready = input.dataReady && input.planReady && input.preflightReady;
  return {
    buy: { disabled: !ready, label: "C · Compra" },
    sell: { disabled: !ready, label: "V · Venda" },
    nextAction: input.orderStatus ? "anotar resultado" : ready ? "revisar plano" : "corrigir bloqueios",
  } as const;
}
