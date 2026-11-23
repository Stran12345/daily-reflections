// Runs Vitest with an uppercase Windows drive letter in the working directory.
// When the folder is opened as "c:\..." (as VS Code does), Vitest loads itself
// twice (once via "c:" and once via "C:") and every test file fails with
// "Cannot read properties of undefined (reading 'config')".
import { spawnSync } from "node:child_process";
import path from "node:path";

const cwd = process.cwd().replace(/^[a-z]:/, (drive) => drive.toUpperCase());
const vitestBin = path.join(cwd, "node_modules", "vitest", "vitest.mjs");

const result = spawnSync(process.execPath, [vitestBin, ...process.argv.slice(2)], {
  cwd,
  stdio: "inherit",
});
process.exit(result.status ?? 1);
