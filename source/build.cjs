/* Modified for the generic Store Operations Hub public edition on 2026-12-05.
 * SPDX-License-Identifier: GPL-2.0-or-later */
const fs = require("fs");
const esbuild = require("esbuild");
const postcss = require("postcss");
process.chdir(__dirname);
fs.mkdirSync("../assets", { recursive: true });
esbuild.buildSync({
  absWorkingDir: __dirname,
  entryPoints: ["src/main.tsx"],
  bundle: true,
  minify: true,
  banner: { js: "/*! Store Operations Hub public edition; modified 2026-12-05; GPL-2.0-or-later. See THIRD-PARTY.md. */" },
  format: "iife",
  target: "es2022",
  define: { "process.env.NODE_ENV": '"production"' },
  outfile: "../assets/hub.js",
});
const input = fs.readFileSync("src/original.css", "utf8");
const root = postcss.parse(input);
root.walkRules((rule) => {
  if (rule.parent.type === "atrule" && /keyframes$/.test(rule.parent.name))
    return;
  rule.selectors = rule.selectors.map((selector) =>
    [":root", "html", "body"].includes(selector)
      ? "#store-ops-root"
      : "#store-ops-root " + selector,
  );
});
fs.writeFileSync(
  "../assets/hub.css",
  root.toString() +
    "\n" +
    fs.readFileSync("overrides.css", "utf8") +
    "\n" +
    fs.readFileSync("dashboard.css", "utf8"),
);
