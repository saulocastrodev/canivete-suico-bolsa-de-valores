export type PaperTradePreparation = {
  quantity: string;
  message: string;
};

export function buildPaperTradePreparation(ticker: string, quantity: number): PaperTradePreparation {
  return {
    quantity: String(quantity),
    message: `Plano preparado para ${ticker}. Revise os limites e confirme a operação separadamente no paper trading.`
  };
}
