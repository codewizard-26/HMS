import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";

// loadEnvFile keeps existing values. Shell settings win, then root overrides.
for (const path of ["../../.env.local", "../.env"]) {
  const file = new URL(path, import.meta.url);
  if (existsSync(file)) loadEnvFile(file);
}
