// Bundles hr/js/app.js and hr/js/apply.js (plus what they import) into hr/dist, minified and split.
//   npm run build     rebuild with the current version stamp
//   npm run release   new version stamp everywhere, then rebuild (what every release does)
// The sources stay in hr/js and are what you edit. hr/dist is generated: never edit it by hand.
import { build } from "esbuild";
import { readFileSync, writeFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const HR = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "hr");
const read = (p) => readFileSync(join(HR, p), "utf8");
const write = (p, s) => writeFileSync(join(HR, p), s);

// 1) new version stamp (YYYYMMDDHHMM, Cairo time is not needed: it only has to differ)
let stamp = JSON.parse(read("version.json")).v;
if (process.argv.includes("--stamp")) {
  const d = new Date(), p2 = (n) => String(n).padStart(2, "0");
  const next = `${d.getUTCFullYear()}${p2(d.getUTCMonth() + 1)}${p2(d.getUTCDate())}${p2(d.getUTCHours())}${p2(d.getUTCMinutes())}`;
  if (next !== stamp) {
    const walk = (dir) => readdirSync(join(HR, dir), { withFileTypes: true }).flatMap((e) => {
      const rel = join(dir, e.name);
      if (e.isDirectory()) return rel === "dist" || rel === "fonts" || rel === "img" ? [] : walk(rel);
      return /\.(html|js|css|json)$/.test(e.name) && !rel.startsWith(join("js", "vendor")) ? [rel] : [];
    });
    for (const f of walk("")) { const s = read(f); if (s.includes(stamp)) write(f, s.split(stamp).join(next)); }
    stamp = next;
  }
}

// 2) bundle. Sources import "./x.js?v=STAMP" so browsers re-fetch; the bundler just needs the plain file.
const stripQuery = { name: "strip-version-query", setup(b) {
  b.onResolve({ filter: /\?v=\d+$/ }, (a) => b.resolve(a.path.replace(/\?v=\d+$/, ""), { resolveDir: a.resolveDir, kind: a.kind }));
} };
rmSync(join(HR, "dist"), { recursive: true, force: true });
const r = await build({
  entryPoints: { app: join(HR, "js/app.js"), apply: join(HR, "js/apply.js") },
  outdir: join(HR, "dist"), bundle: true, splitting: true, format: "esm", minify: true, target: "es2022",
  entryNames: "[name]", chunkNames: "chunks/[name]-[hash]", nodePaths: [join(dirname(fileURLToPath(import.meta.url)), "node_modules")], legalComments: "none", charset: "utf8", metafile: true, plugins: [stripQuery], logLevel: "warning",
});

// 3) preload hints: the chunks the start page needs right away (not the lazily loaded ones such as English)
const out = r.metafile.outputs, rel = (k) => k.replace(/^.*?hr\/dist\//, "").replace(/^dist\//, "");
const entry = (name) => Object.keys(out).find((k) => out[k].entryPoint && k.endsWith(`dist/${name}.js`));
const staticDeps = (k, seen = new Set()) => { if (seen.has(k)) return seen; seen.add(k); for (const i of out[k].imports) if (i.kind === "import-statement" && out[i.path]) staticDeps(i.path, seen); return seen; };
// the first page everybody sees (home) is fetched together with the core, not after the data arrives
const homeEntry = () => Object.keys(out).find((k) => out[k].entryPoint && /js\/tabs\/home\.js$/.test(out[k].entryPoint));
const preload = (name) => { const all = new Set(staticDeps(entry(name))); if (name === "app" && homeEntry()) for (const k of staticDeps(homeEntry())) all.add(k); return [...all].filter((k) => !k.endsWith(`dist/${name}.js`)).map((k) => `<link rel="modulepreload" href="dist/${rel(k)}">`).join("\n"); };
for (const [page, name] of [["index.html", "app"], ["apply.html", "apply"]]) {
  let s = read(page);
  s = s.replace(/<script type="module" src="(?:js|dist)\/\w+\.js\?v=\d+"><\/script>/, `<script type="module" src="dist/${name}.js?v=${stamp}"></script>`);
  const block = `<!-- build:preload -->\n${preload(name)}\n<!-- /build:preload -->`;
  s = /<!-- build:preload -->[\s\S]*?<!-- \/build:preload -->/.test(s) ? s.replace(/<!-- build:preload -->[\s\S]*?<!-- \/build:preload -->/, block) : s.replace("</head>", `${block}\n</head>`);
  s = s.replace(/<link rel="modulepreload" href="js\/[^"]*">\n/g, "");
  write(page, s);
}
write("version.json", JSON.stringify({ v: stamp }) + "\n");

// 4) report
const rows = Object.entries(out).filter(([k]) => k.endsWith(".js")).map(([k, v]) => [rel(k), v.bytes, gzipSync(readFileSync(k)).length]);
console.log(`stamp ${stamp}`);
for (const [k, b, g] of rows.sort((a, b) => b[1] - a[1])) console.log(`${k.padEnd(34)} ${String(Math.round(b / 1024)).padStart(5)} KB   gzip ${String(Math.round(g / 1024)).padStart(4)} KB`);
