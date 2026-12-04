import fs from "node:fs";
import path from "node:path";
import { disconnectDB } from "../src/lib/db";
import { resetEnvCache } from "../src/lib/env";
import { seedDemoDatabase } from "../src/services/seed-service";

function loadEnvFile(filePath: string) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex === -1) continue;
    const key = line.slice(0, eqIndex).trim();
    const val = line.slice(eqIndex + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

async function main() {
  loadEnvFile(path.resolve(process.cwd(), ".env.local"));
  loadEnvFile(path.resolve(process.cwd(), ".env"));
  resetEnvCache();

  console.log("Seeding ShelfSense demo database...");
  const summary = await seedDemoDatabase({ force: true });
  console.log("Seed completed successfully:", summary);
  await disconnectDB();
  process.exit(0);
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
