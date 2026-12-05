import fs from "node:fs";
import path from "node:path";

const SRC_DIR = path.join(process.cwd(), "src");

function walk(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full, files);
    } else if (
      /\.(tsx|jsx|ts|js)$/.test(entry.name) &&
      !entry.name.endsWith(".test.ts")
    ) {
      files.push(full);
    }
  }
  return files;
}

function extractOpeningTags(content, tagNames) {
  const tags = [];
  const pattern = new RegExp(`<(${tagNames.join("|")})(?=[\\s/>])`, "g");
  let match;
  while ((match = pattern.exec(content)) !== null) {
    const start = match.index;
    let i = start + match[0].length;
    let braceDepth = 0;
    let quote = null;

    while (i < content.length) {
      const ch = content[i];
      if (quote) {
        if (ch === "\\" && i + 1 < content.length) {
          i += 2;
          continue;
        }
        if (ch === quote) quote = null;
      } else {
        if (ch === '"' || ch === "'" || ch === "`") {
          quote = ch;
        } else if (ch === "{") {
          braceDepth++;
        } else if (ch === "}") {
          braceDepth = Math.max(0, braceDepth - 1);
        } else if (ch === ">" && braceDepth === 0) {
          tags.push(content.slice(start, i + 1));
          break;
        }
      }
      i++;
    }
  }
  return tags;
}

const violations = [];

for (const file of walk(SRC_DIR)) {
  const rel = path.relative(process.cwd(), file);
  const content = fs.readFileSync(file, "utf-8");

  if (/target\s*=\s*["']_blank["']/.test(content)) {
    violations.push(`${rel}: contains target="_blank"`);
  }

  if (/<select(?=\s|>)/i.test(content)) {
    violations.push(`${rel}: contains <select>`);
  }

  if (/type\s*=\s*["']file["']/i.test(content)) {
    violations.push(`${rel}: contains type="file"`);
  }

  for (const tag of extractOpeningTags(content, ["div"])) {
    if (/\bonClick\s*=/.test(tag)) {
      violations.push(`${rel}: contains <div> with onClick`);
    }
  }

  for (const tag of extractOpeningTags(content, ["input", "textarea"])) {
    if (!/\bplaceholder\s*=/.test(tag)) {
      violations.push(`${rel}: contains <input>/<textarea> without placeholder`);
    }
  }
}

if (violations.length > 0) {
  console.error("Robot check FAILED:");
  for (const v of violations) {
    console.error("  - " + v);
  }
  process.exit(1);
}

console.log("Robot check PASSED: 0 violations found in src/");
