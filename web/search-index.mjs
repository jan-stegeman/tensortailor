// search-index.json: what BootBay's search finds in TensorTailor (house style components.md, "Results from
// sister apps in the search"). One item per model of the page's own list and one per Help part and Help row:
//   {"app":"TensorTailor","version":"<the version line>","items":[{"title","text","group","link"}]}
// Each link opens that place in the page (openFromHash in web/app.html): "#m:<owner>~<name>" (the "~" stands for
// the "/") or "#help-<part>". The model list comes from the engine itself (catalog(), run here in Node), so the
// index always matches the page that the same build makes.

import vm from "node:vm";

export const LINK_RE = /^#[A-Za-z0-9_\-.:~]{1,120}$/;
// BootBay cuts longer fields; keep within them so nothing is cut in the middle of a word.
const MAX = { title: 200, text: 400, group: 120 };

function cut(s, n) {
  s = String(s || "").replace(/\s+/g, " ").trim();
  return s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…";
}

// The page fills these Help icons when it opens; only "vision-off" adds a word (the label "text only").
const HELPCAP_TEXT = { "vision-off": "text only" };
// Plain text from a piece of the Help's HTML: no tags, the usual entities decoded.
function plain(html) {
  return String(html)
    .replace(/<span data-helpcap="([^"]+)"><\/span>/g, (_, k) => HELPCAP_TEXT[k] || "")
    .replace(/<[^>]*>/g, "")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
    .replace(/&nbsp;/g, " ").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&")
    .replace(/\s+/g, " ").trim();
}

// The engine's own catalog: the same models the page lists (llmfit merges re-uploads of one model).
export function engineCatalog(glue, wasm) {
  const ctx = vm.createContext({ console, TextDecoder, TextEncoder, WebAssembly, URL });
  ctx.globalThis = ctx;
  vm.runInContext(glue + "\n;globalThis.wasm_bindgen = wasm_bindgen;", ctx);
  const wb = ctx.wasm_bindgen;
  // initSync wants a plain object of its own realm: {module}.
  const arg = vm.runInContext("({})", ctx);
  arg.module = new WebAssembly.Module(wasm);
  wb.initSync(arg);
  const list = JSON.parse(wb.catalog());
  if (!Array.isArray(list) || !list.length) throw new Error("the engine returned no catalog");
  return list;
}

function modelItem(m) {
  const link = "#m:" + String(m.name).replace(/\//g, "~");
  if (!m.name || !LINK_RE.test(link) || m.name.includes("~")) return null; // a name the link cannot carry
  const ctx = m.context_length >= 1024 ? `${Math.round(m.context_length / 1024)}K context` : "";
  const params = /[1-9]/.test(m.parameter_count || "") ? `${m.parameter_count} parameters` : "";
  const caps = (m.capabilities || []).map((c) => ({ vision: "reads images", tool_use: "tool use" })[c]).filter(Boolean);
  const text = [params, m.is_moe ? "mixture of experts" : "", m.use_case, ...caps, ctx].filter(Boolean).join(" · ");
  const owner = String(m.name).split("/")[0];
  return { title: cut(m.name, MAX.title), text: cut(text, MAX.text), group: cut("Models · " + owner, MAX.group), link };
}

// Every Help heading (h3 with an id) and every row (dt + dd) under it, read from web/app.html's dlgHelp.
export function helpItems(template) {
  const start = template.indexOf('<dialog id="dlgHelp"');
  const end = template.indexOf("</dialog>", start);
  if (start < 0 || end < 0) throw new Error("no Help dialog (dlgHelp) in web/app.html");
  const body = template.slice(start, end);
  const items = [];
  let part = null;
  const re = /<h3([^>]*)>([\s\S]*?)<\/h3>|<dt[^>]*>([\s\S]*?)<\/dt>\s*<dd[^>]*>([\s\S]*?)<\/dd>/g;
  for (let m; (m = re.exec(body)); ) {
    if (m[2] !== undefined) {
      const id = (/\bid="([^"]+)"/.exec(m[1]) || [])[1];
      // The page opens only "#help-<part>" links (openFromHash), and the release checks the same.
      if (!id || !/^help-./.test(id) || !LINK_RE.test("#" + id)) throw new Error(`Help heading "${plain(m[2])}" has no id "help-<part>" that a link can carry`);
      part = { id, title: plain(m[2]) };
      items.push({ title: cut(part.title, MAX.title), text: "A part of the TensorTailor Help.", group: "Help", link: "#" + id });
    } else if (part) {
      items.push({ title: cut(plain(m[3]), MAX.title), text: cut(plain(m[4]), MAX.text), group: cut("Help · " + part.title, MAX.group), link: "#" + part.id });
    }
  }
  return items.filter((i) => i.title);
}

export function makeSearchIndex({ glue, wasm, template, version }) {
  const catalog = engineCatalog(glue, wasm);
  // A name that a link cannot carry is left out on purpose (the build log says how many; tools/test-search-index
  // uses the same rule).
  const models = catalog.map(modelItem).filter(Boolean);
  const items = [...helpItems(template), ...models];
  if (items.length > 50000) throw new Error(`${items.length} items; BootBay reads at most 50,000`);
  const json = JSON.stringify({ app: "TensorTailor", version, items });
  if (Buffer.byteLength(json) > 8e6) throw new Error(`${(Buffer.byteLength(json) / 1e6).toFixed(1)} MB; BootBay reads at most 8 MB`);
  return { json, models: models.length, help: items.length - models.length, left: catalog.length - models.length };
}
