import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const assert = (condition: unknown, message: string) => { if (!condition) throw new Error(message); };
const app = readFileSync(resolve(process.cwd(), "web/src/App.tsx"), "utf8");
const css = readFileSync(resolve(process.cwd(), "web/src/styles.css"), "utf8");

assert(app.includes("archived_exposure"), "Diário deve consumir posições arquivadas");
assert(app.includes("/api/trader/position-archives"), "Diário deve usar o endpoint de arquivamento");
assert(app.includes("Arquivar posição"), "posição ativa deve ter ação acessível de arquivar");
assert(app.includes("Restaurar posição"), "posição arquivada deve ter ação acessível de restaurar");
assert(app.includes("average_price"), "arquivamento deve enviar o preço médio da fotografia");
assert(app.includes("Não foi possível arquivar"), "falha ao arquivar deve aparecer para o usuário");
assert(app.includes("Não foi possível restaurar"), "falha ao restaurar deve aparecer para o usuário");
assert(app.includes("Object.values(paperAccount.positions)"), "backup deve manter a exposição financeira real");
assert(app.includes("diaryRequestIdRef"), "resposta antiga do Diário não deve atravessar a troca de sessão");
assert(css.includes(".diary-exposure-actions"), "ações da exposição devem ter estilo próprio");
assert(css.includes(".diary-archived-exposure"), "posição arquivada deve ter estilo próprio");

console.log("diary position archive design tests passed");
