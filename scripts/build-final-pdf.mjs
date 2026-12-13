// Builds the CPE 334 Final Delivery PDF from docs/final/*.md.
//   node scripts/build-final-pdf.mjs [--no-appendix]
// Order: front.md, part-a.md, part-b.md, part-c.md, part-d.md, part-e.md, then the appendices
// (SRS, feature inventory, System-Level SDS, traceability, all feature contracts) unless --no-appendix.
// A missing part file gives a visible "MISSING SECTION" line and a warning.
// Page numbers in the contents table come from a two-pass render: the PDF is rendered, the page of each
// part is found from a hidden marker in the PDF text (pdftotext), and the PDF is rendered again.
// Needs: marked (devDependency), @playwright/test with Chromium, pdftotext (poppler).
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { marked } from "marked";
import { chromium } from "@playwright/test";

const DIR = "docs/final";
const OUT_PDF = path.join(DIR, "PurchaseFlow_Final_Delivery.pdf");
const NO_APPENDIX = process.argv.includes("--no-appendix");
const warnings = [];
const notes = [];

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Main parts, in order. The front page holds the contents table (marker <!-- CONTENTS -->).
const PARTS = [
  { key: "front", file: "front.md", name: "Front page", heading: null, what: "Team, theme, repository, release and deployment" },
  { key: "A", file: "part-a.md", name: "Part A", heading: "Part A. Final working product", what: "Completion table and demonstrations" },
  { key: "B", file: "part-b.md", name: "Part B", heading: "Part B. Engineering process and team evidence", what: "History, two Issue and PR chains, contributions, AI use" },
  { key: "C", file: "part-c.md", name: "Part C", heading: "Part C. Final requirements and verification traceability", what: "SRS, features, SDS, contracts, requirement to verification matrix" },
  { key: "D", file: "part-d.md", name: "Part D", heading: "Part D. Final QA and Product Definition of Done", what: "Final tests, UAT, defects, deployment, Definition of Done" },
  { key: "E", file: "part-e.md", name: "Part E", heading: "Part E. Demonstration video", what: "Video link and timestamp index" },
];

// Appendices: complete documents required by Part C. Each entry is one or more files.
const sprintFiles = (dir, re) =>
  fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => re.test(f)).sort().map((f) => path.join(dir, f)) : [];
const APPENDICES = NO_APPENDIX
  ? []
  : [
      { key: "C1", name: "Appendix C1", title: "Final software requirements specification (SRS)", files: ["docs/srs.md"] },
      { key: "C2", name: "Appendix C2", title: "Feature inventory", files: ["docs/features.md"] },
      { key: "C3", name: "Appendix C3", title: "System-Level software design specification (SDS)", files: ["docs/system-sds.md"] },
      { key: "C4", name: "Appendix C4", title: "Traceability matrix (planned and recorded test references)", files: ["docs/traceability.md"] },
      {
        key: "C5",
        name: "Appendix C5",
        title: "Feature contracts with acceptance criteria and test specifications",
        files: [
          ...sprintFiles("docs/sprints/sprint-1", /^(F-\d+|Q-).*\.md$/),
          ...sprintFiles("docs/sprints/sprint-2", /^F-\d+.*\.md$/),
          ...sprintFiles("docs/sprints/sprint-3", /^F-(1[3-8]|19-accessibility|20).*\.md$/),
          "docs/sprints/sprint-3/F-19-ac409-limitations.md",
        ],
      },
    ];

const read = (p) => fs.readFileSync(p, "utf8");

// Dash check for the authored parts. Appendix documents are repository files; their dashes are replaced.
const DASH = /[—–]/;
const checkText = (label, text) => {
  text.split("\n").forEach((line, i) => {
    if (DASH.test(line)) warnings.push(`${label}:${i + 1}: contains an em dash or en dash`);
    if (/TO FILL/.test(line)) warnings.push(`${label}:${i + 1}: TO FILL`);
  });
};
const stripDashes = (text, label) => {
  const n = (text.match(/[—–]/g) || []).length;
  if (n) notes.push(`${label}: ${n} dash character(s) replaced (appendix copy only)`);
  return text.replace(/–/g, "-").replace(/\s*—\s*/g, " - ");
};

// Markdown to HTML. Images are embedded from a path relative to docs/final.
const MIME = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".gif": "image/gif", ".svg": "image/svg+xml", ".webp": "image/webp" };
const embedImages = (html, baseDir, label) =>
  html.replace(/<img src="([^"]+)"(?: alt="([^"]*)")?[^>]*>/g, (_m, src, alt = "") => {
    if (/^data:/.test(src)) return _m;
    const p = path.resolve(baseDir, decodeURI(src));
    if (!fs.existsSync(p)) {
      warnings.push(`${label}: image not found: ${src}`);
      return `<p class="missing">MISSING IMAGE: ${esc(src)}</p>`;
    }
    const mime = MIME[path.extname(p).toLowerCase()] || "application/octet-stream";
    const data = fs.readFileSync(p).toString("base64");
    const img = `<img src="data:${mime};base64,${data}" alt="${esc(alt)}">`;
    return alt ? `<figure>${img}<figcaption>${alt}</figcaption></figure>` : `<figure>${img}</figure>`;
  }).replace(/<p>\s*(<figure>[\s\S]*?<\/figure>)\s*<\/p>/g, "$1");

const render = (md, baseDir, label) =>
  embedImages(marked.parse(md, { gfm: true }), baseDir, label)
    .replace(/<td>(PASS|FAIL|SKIPPED|INCOMPLETE)<\/td>/g, '<td class="res">$1</td>')
    .replace(/<th>Result<\/th>/g, '<th class="res">Result</th>');
const deepen = (md) => md.replace(/^(#{1,5}) /gm, (_m, h) => `${h}# `);

const marker = (key) => `<span class="mk">ZZPART${key}ZZ</span>`;

// Builds the body for one pass; pages maps part key to "start" and "end" page numbers.
function buildBody(pages) {
  const out = [];
  for (const part of PARTS) {
    const file = path.join(DIR, part.file);
    let md;
    if (!fs.existsSync(file)) {
      md = `${part.heading ? `# ${part.heading}\n\n` : "# Front page\n\n"}**MISSING SECTION: ${part.file} was not found.**\n`;
      warnings.push(`MISSING SECTION: ${file}`);
    } else {
      md = read(file);
      checkText(file, md);
      if (part.heading && !/^\s*# /.test(md)) md = `# ${part.heading}\n\n${md}`;
    }
    let html = render(md, DIR, file);
    if (part.key === "front") {
      html = html.replace(/<!--\s*CONTENTS\s*-->/, contentsTable(pages));
      if (!/<!--\s*CONTENTS\s*-->/.test(md)) warnings.push(`${file}: no <!-- CONTENTS --> marker; contents table not placed`);
    }
    out.push(`<section class="part${part.key === "front" ? " first" : ""}">${marker(part.key)}${html}</section>`);
  }
  for (const app of APPENDICES) {
    const chunks = [];
    for (const f of app.files) {
      if (!fs.existsSync(f)) {
        warnings.push(`MISSING appendix source: ${f}`);
        chunks.push(`<p class="missing">MISSING SECTION: ${esc(f)}</p>`);
        continue;
      }
      const md = stripDashes(read(f), f);
      if (/TO FILL/.test(md)) warnings.push(`${f}: TO FILL`);
      chunks.push(`<section class="doc"><p class="src">Source file: ${esc(f)}</p>${render(deepen(md), path.dirname(f), f)}</section>`);
    }
    out.push(`<section class="part">${marker(app.key)}<h1>${esc(app.name)}. ${esc(app.title)}</h1>${chunks.join("\n")}</section>`);
  }
  return out.join("\n");
}

function contentsTable(pages) {
  const rows = [...PARTS, ...APPENDICES].map((p) => {
    const pg = pages[p.key];
    const label = !pg ? "?" : pg.start === pg.end ? `${pg.start}` : `${pg.start} to ${pg.end}`;
    const what = p.what ?? p.title;
    return `<tr><td>${esc(p.name)}</td><td>${esc(what)}</td><td class="pg">${label}</td></tr>`;
  });
  return `<table class="toc"><thead><tr><th>Part</th><th>Contents</th><th>PDF pages</th></tr></thead><tbody>${rows.join("")}</tbody></table>`;
}

const css = `
@page { size: A4; margin: 17mm 16mm 18mm 16mm; }
html { color: #000; background: #fff; }
body { font: 10pt/1.45 "Liberation Sans", "DejaVu Sans", Helvetica, Arial, sans-serif; color: #000; background: #fff; margin: 0; }
section.part { break-before: page; }
section.part.first { break-before: auto; }
section.doc { break-before: page; }
section.part > section.doc:first-of-type { break-before: auto; }
.mk { color: transparent; font-size: 1pt; line-height: 0; }
h1 { font-size: 17pt; margin: 0 0 4mm; font-weight: 700; }
h2 { font-size: 13pt; margin: 6mm 0 2mm; break-after: avoid; }
h3 { font-size: 11pt; margin: 5mm 0 1.5mm; break-after: avoid; }
h4, h5, h6 { font-size: 10pt; margin: 3mm 0 1mm; break-after: avoid; }
p, li { margin: 1mm 0 2mm; }
ul, ol { margin: 1mm 0 2mm; padding-left: 6mm; }
a { color: #000; text-decoration: none; }
table { border-collapse: collapse; width: 100%; font-size: 8.2pt; line-height: 1.35; margin: 1mm 0 3mm; }
thead { display: table-header-group; }
tr { break-inside: avoid; }
th, td { text-align: left; vertical-align: top; padding: 1mm 1.5mm; border: 0; border-bottom: 0.3pt solid #ddd; overflow-wrap: anywhere; }
th { font-weight: 700; overflow-wrap: normal; }
td.pg, td.res, th.res { white-space: nowrap; }
code { font-family: "Liberation Mono", "DejaVu Sans Mono", monospace; font-size: 0.92em; }
pre { font-family: "Liberation Mono", "DejaVu Sans Mono", monospace; font-size: 7.6pt; line-height: 1.3; white-space: pre-wrap; overflow-wrap: anywhere; margin: 1mm 0 3mm; padding: 0; border: 0; background: none; }
pre code { font-size: inherit; }
blockquote { margin: 1mm 0 2mm 4mm; padding: 0; border: 0; }
hr { border: 0; margin: 3mm 0; height: 0; }
figure { margin: 2mm 0 3mm; break-inside: avoid; }
figure img { max-width: 100%; max-height: 200mm; display: block; }
figcaption { font-size: 8.2pt; margin-top: 1mm; }
.src { font-size: 8pt; margin: 0 0 2mm; }
.missing { font-weight: 700; }
`;

const htmlOf = (body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>PurchaseFlow Final Delivery</title><style>${css}</style></head><body>${body}</body></html>`;

const browser = await chromium.launch();
async function renderPdf(pages) {
  const page = await browser.newPage();
  await page.setContent(htmlOf(buildBody(pages)), { waitUntil: "load" });
  await page.pdf({
    path: OUT_PDF,
    format: "A4",
    printBackground: false,
    displayHeaderFooter: true,
    margin: { top: "17mm", bottom: "18mm", left: "16mm", right: "16mm" },
    headerTemplate: "<div></div>",
    footerTemplate: `<div style="width:100%;font-size:8px;text-align:center;font-family:Helvetica,Arial,sans-serif;color:#000">Page <span class="pageNumber"></span> of <span class="totalPages"></span></div>`,
  });
  await page.close();
}

function locate() {
  const text = execFileSync("pdftotext", ["-layout", OUT_PDF, "-"], { encoding: "utf8", maxBuffer: 1 << 28 });
  const pgs = text.split("\f");
  if (pgs[pgs.length - 1].trim() === "") pgs.pop();
  const total = pgs.length;
  const keys = [...PARTS, ...APPENDICES].map((p) => p.key);
  const start = {};
  pgs.forEach((t, i) => {
    for (const k of keys) {
      if (start[k] === undefined && t.includes(`ZZPART${k}ZZ`)) start[k] = i + 1;
    }
  });
  const pages = {};
  keys.forEach((k, i) => {
    const next = keys.slice(i + 1).map((n) => start[n]).find((v) => v !== undefined);
    if (start[k] === undefined) {
      warnings.push(`part ${k}: marker not found in the PDF text`);
      return;
    }
    pages[k] = { start: start[k], end: (next ?? total + 1) - 1 };
  });
  return { total, pages };
}

let pages = {};
await renderPdf(pages);
let loc = locate();
for (let pass = 0; pass < 4; pass++) {
  pages = loc.pages;
  await renderPdf(pages);
  const next = locate();
  const stable = JSON.stringify(next.pages) === JSON.stringify(pages);
  loc = next;
  if (stable) break;
  if (pass === 3) warnings.push("page numbers did not settle; run the builder again");
}
await browser.close();

console.log(`${OUT_PDF}: ${loc.total} pages`);
for (const [k, v] of Object.entries(loc.pages)) console.log(`  ${k}: pages ${v.start} to ${v.end}`);
for (const n of [...new Set(notes)]) console.log("NOTE:", n);
for (const w of [...new Set(warnings)]) console.warn("WARNING:", w);
