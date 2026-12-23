import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const certDirectory = resolve(process.cwd(), "certs");
const certificatePath = resolve(certDirectory, "localhost+3.pem");
const keyPath = resolve(certDirectory, "localhost+3-key.pem");
const https = existsSync(certificatePath) && existsSync(keyPath)
  ? { cert: readFileSync(certificatePath), key: readFileSync(keyPath) }
  : undefined;

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    ...(https ? { https } : {}),
    proxy: {
      "/api": "http://127.0.0.1:8005",
    },
    allowedHosts: ["localhost", "lausaria.dev.br", "previa-precos-acoes-mercado-financeiro.vercel.app"],
  },
});
