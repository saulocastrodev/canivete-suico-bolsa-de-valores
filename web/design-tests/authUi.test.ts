import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const assert = (condition: unknown, message: string) => { if (!condition) throw new Error(message); };
const app = readFileSync(resolve(process.cwd(), "src/App.tsx"), "utf8");
const css = readFileSync(resolve(process.cwd(), "src/styles.css"), "utf8");

assert(app.includes("showAuthPassword"), "autenticação deve ter estado para exibir a senha");
assert(app.includes('type={showAuthPassword ? "text" : "password"}'), "campo de senha deve alternar entre texto e senha");
assert(app.includes("auth-password-field"), "campo de senha deve ter estrutura própria para o botão de visibilidade");
assert(app.includes("google-mark"), "login Google deve exibir uma marca visual identificável");
assert(app.includes("Mostrar senha") && app.includes("Ocultar senha"), "botão de senha deve ter rótulo acessível");
assert(css.includes(".auth-password-field"), "campo de senha deve permitir posicionar o botão de visibilidade");
assert(css.includes(".google-mark"), "marca Google deve ter estilo próprio");

console.log("auth UI tests passed");
