import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
const files = readdirSync("dist", { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile() && f.name !== "sw.js")
  .map(
    (f) =>
      f.parentPath.slice(5) + (f.parentPath === "dist" ? "" : "/") + f.name,
  );
const hash = createHash("sha256");
for (const f of files) hash.update(readFileSync("dist/" + f));
const template = readFileSync("worker.template", "utf8");
writeFileSync(
  "dist/sw.js",
  template
    .replace("VERSION", hash.digest("hex").slice(0, 16))
    .replace("FILES", JSON.stringify(["./", ...files])),
);
