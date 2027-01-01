import { execSync, spawn } from "node:child_process";
import { rmSync } from "node:fs";
import { PORT, SERVER_ENV } from "./env";

// Starts the production build on a fresh, disposable database.
const env = { ...process.env, ...SERVER_ENV };
for (const suffix of ["", "-shm", "-wal"]) rmSync(`e2e.db${suffix}`, { force: true });
for (const script of ["migrate", "create-admin"]) {
  execSync(`node --import tsx scripts/${script}.ts`, { env, stdio: "inherit" });
}
for (const seed of ["seed", "seed-many"]) {
  execSync(`node --import tsx tests/e2e/${seed}.ts`, { env, stdio: "inherit" });
}
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], { env, stdio: "inherit" });
for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => server.kill());
server.on("exit", (code) => process.exit(code ?? 0));
