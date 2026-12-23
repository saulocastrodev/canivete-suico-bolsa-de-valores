import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const assert = (condition: unknown, message: string) => {
  if (!condition) throw new Error(message);
};

const scanner = readFileSync(resolve(process.cwd(), "web/src/CockpitScanner.tsx"), "utf8");

assert(scanner.includes('useState<"all" | "observed" | "historical_only">("all")'), "o scanner deve abrir mostrando todos os níveis de prontidão");
assert(scanner.includes('useState<"all" | "confirmed" | "limited" | "unknown">("all")'), "o scanner deve abrir mostrando todas as classificações de liquidez");
assert(scanner.includes("Dados com volume observado"), "o filtro rigoroso de volume deve continuar disponível");
assert(scanner.includes("Confirmada"), "o filtro rigoroso de liquidez deve continuar disponível");

console.log("scanner default filters design tests passed");
