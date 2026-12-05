import fs from "node:fs";
import path from "node:path";

const dataDir = path.join(process.cwd(), "data");
const files = ["app.db", "app.db-shm", "app.db-wal"];

let removed = 0;
for (const file of files) {
  const fullPath = path.join(dataDir, file);
  if (fs.existsSync(fullPath)) {
    fs.unlinkSync(fullPath);
    removed++;
  }
}

console.log(
  removed > 0
    ? `Reset complete: removed ${removed} database file(s) from ${dataDir}`
    : "Reset complete: data/app.db was already clean"
);
