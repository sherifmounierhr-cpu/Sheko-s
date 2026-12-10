// Bundles the function into one ESM file for Neon Functions: node build.mjs  (needs: npm i hono pg @neon/functions esbuild)
import { build } from "esbuild";
import { mkdirSync } from "node:fs";
mkdirSync("dist", { recursive: true });
await build({
  entryPoints: ["index.ts"], outfile: "dist/index.mjs", bundle: true, platform: "node", format: "esm", target: "node24", minify: true,
  banner: { js: 'import { createRequire as __cr } from "node:module"; const require = __cr(import.meta.url);' },
  // the portal files are imported with a cache-busting "?v=..." that the bundler must ignore
  plugins: [{ name: "strip-query", setup(b) { b.onResolve({ filter: /\?v=/ }, (a) => b.resolve(a.path.replace(/\?.*$/, ""), { resolveDir: a.resolveDir, kind: a.kind })); } }],
});
