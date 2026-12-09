import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const preloadPath = path.join(__dirname, "fix-win-readlink.cjs").replace(/\\/g, "/");
const nextBin = path.join(rootDir, "node_modules", "next", "dist", "bin", "next");

// Clean .next before building so dev-mode artifacts never cause /_not-found invariant errors
fs.rmSync(path.join(rootDir, ".next"), { recursive: true, force: true });

const existingOpts = process.env.NODE_OPTIONS ? `${process.env.NODE_OPTIONS} ` : "";
const env = {
  ...process.env,
  NODE_OPTIONS: `${existingOpts}--require "${preloadPath}"`,
};

const result = spawnSync(process.execPath, [nextBin, "build"], {
  cwd: rootDir,
  env,
  stdio: "inherit",
});

process.exit(result.status ?? 1);
