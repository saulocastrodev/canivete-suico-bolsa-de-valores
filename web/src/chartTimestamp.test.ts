import { formatChartTimestamp } from "./chartTimestamp.ts";

const daily = formatChartTimestamp("2026-12-04");
if (!daily.includes("04/12/2026")) throw new Error(`daily timestamp not formatted: ${daily}`);

const intraday = formatChartTimestamp("2026-12-04T17:30:45-03:00");
if (!intraday.includes("04/12/2026") || !intraday.includes("17:30:45")) {
  throw new Error(`intraday timestamp lost precision: ${intraday}`);
}

const intradayWithoutTimezone = formatChartTimestamp("2026-12-04T17:30:45");
if (!intradayWithoutTimezone.includes("04/12/2026") || !intradayWithoutTimezone.includes("17:30:45")) {
  throw new Error(`timezone-less intraday timestamp lost precision: ${intradayWithoutTimezone}`);
}

if (formatChartTimestamp("not-a-date") !== "not-a-date") throw new Error("invalid timestamp should be preserved");
console.log("chart timestamp tests passed");
