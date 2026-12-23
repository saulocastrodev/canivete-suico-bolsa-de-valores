export type ProtectedAppPage = "cockpit" | "ranking" | "profile" | "intraday" | "diary" | "robots" | "binance" | "binance-live";

export function isProtectedAppPage(page: string): page is ProtectedAppPage {
  return page !== "analysis";
}

export function publicPageAfterLogout(page: string): "analysis" | string {
  return isProtectedAppPage(page) ? "analysis" : page;
}
