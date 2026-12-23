import { readFile, readdir } from "node:fs/promises";
import { join, relative } from "node:path";
import { spawnSync } from "node:child_process";

const root = process.cwd();
const target = process.argv[2] ?? "src";

async function filesUnder(directory) {
  const entries = await readdir(join(root, directory), { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await filesUnder(path));
    else if (/\.test\.(ts|mjs)$/.test(entry.name)) files.push(path);
  }
  return files;
}

const files = (await filesUnder(target)).filter((file) => !file.endsWith(".vitest.test.ts"));
for (const file of files) {
  const isDesignSuite = target === "design-tests";
  const source = isDesignSuite ? await readFile(join(root, file), "utf8") : "";
  const needsRepositoryCwd = isDesignSuite && source.includes('"web/src/') || source.includes("'web/src/");
  const executionCwd = needsRepositoryCwd ? join(root, "..") : root;
  const executionFile = needsRepositoryCwd ? join("web", file) : file;
  const result = spawnSync(process.execPath, ["--experimental-strip-types", executionFile], {
    cwd: executionCwd,
    encoding: "utf8",
    stdio: "inherit",
  });
  if (result.status !== 0) {
    console.error(`Frontend test failed: ${relative(root, file)}`);
    process.exit(result.status ?? 1);
  }
}
console.log(`Frontend legacy tests passed: ${files.length}`);
