// Bundles the function into one ESM file for Neon Functions: npm install && npm run build  ->  dist/index.mjs
import { build } from "esbuild";
import { mkdirSync } from "node:fs";
mkdirSync("dist", { recursive: true });
await build({
  entryPoints: ["index.ts"], outfile: "dist/index.mjs", bundle: true, platform: "node", format: "esm", target: "node24", minify: true,
  banner: { js: 'import { createRequire as __cr } from "node:module"; const require = __cr(import.meta.url);' },
});
