// Saves a fixed set of real Hugging Face model entries (plus config.json) to
// tools/hf-fixtures.json. The CI check maps them with llmfit's own conversion
// natively and in WebAssembly; both must give the same models and fits.
// Public data only, no token. Run again only to refresh the test set.
//
// Usage (from engine/): node tools/fetch-hf-fixtures.mjs

import { writeFileSync } from "node:fs";

// The same expand[] fields llmfit's updater asks for (update.rs HF_LIST_EXPAND).
const EXPAND = ["pipeline_tag", "tags", "author", "createdAt", "safetensors", "gguf", "cardData"];
const q = EXPAND.map((f) => `expand[]=${f}`).join("&");

// One list call, to keep a list-shaped entry in the set.
const lists = [["text-generation", "downloads", 1]];
// Fixed cases: catalog models, MoE models, a vision model, an any-to-any and a
// text-to-speech model, a GGUF repo, a gated model (config.json needs a token),
// an embedding model llmfit rejects, and a GGUF-only MoE repo without a
// config.json of its own (llmfit reads its base model's config.json instead).
const single = ["Qwen/Qwen3-14B", "Qwen/Qwen3-30B-A3B", "LiquidAI/LFM3-1.7B", "baidu/ERNIE-5.5-Flash-Base",
  "NousResearch/Arete-27B", "google/gemma-4-E4B-it", "moonshotai/Kimi-K3.1-Pro", "LiquidAI/LFM3-Omni-2B",
  "ConwayResearch/Underdog-Woof", "unsloth/Qwen3-14B-GGUF", "meta-llama/Llama-3.1-8B-Instruct", "BAAI/bge-m3",
  "unsloth/Qwen4-35B-A3B-GGUF"];
// These must come out as MoE (examples/mapcheck.rs checks it).
const MOE_FROM_BASE = new Set(["unsloth/Qwen4-35B-A3B-GGUF"]);

const getJson = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
};
const getConfig = async (id) => {
  const res = await fetch(`https://huggingface.co/${id}/resolve/main/config.json`);
  return res.ok ? res.text() : null;
};

const entries = [];
for (const [pipeline, sort, limit] of lists) {
  entries.push(...(await getJson(`https://huggingface.co/api/models?pipeline_tag=${pipeline}&sort=${sort}&limit=${limit}&${q}`)));
}
for (const id of single) entries.push(await getJson(`https://huggingface.co/api/models/${id}?${q}`));

const seen = new Set();
const out = [];
for (const e of entries) {
  if (seen.has(e.id)) continue;
  seen.add(e.id);
  const keep = { id: e.id };
  for (const f of ["author", "pipeline_tag", "tags", "createdAt", "safetensors", "gguf"]) if (e[f] !== undefined) keep[f] = e[f];
  // Of the model card, llmfit reads only base_model.
  if (e.cardData && e.cardData.base_model !== undefined) keep.cardData = { base_model: e.cardData.base_model };
  const config = await getConfig(e.id);
  // config.json stays the exact text Hugging Face sent (what the page gets too).
  const fixture = { entry: keep, config };
  // llmfit's order for a GGUF repo without a config.json: the config.json of its single base model.
  const bases = [].concat(keep.cardData?.base_model ?? []);
  if (config === null && keep.gguf && bases.length === 1 && typeof bases[0] === "string" && bases[0]) {
    const baseConfig = await getConfig(bases[0]);
    if (baseConfig !== null) fixture.base_config = baseConfig;
  }
  if (MOE_FROM_BASE.has(e.id)) fixture.expect_moe = true;
  out.push(fixture);
  console.log(`${e.id}: pipeline ${e.pipeline_tag ?? "-"}, config ${config === null ? "none" : "yes"}${fixture.base_config ? ", base model config" : ""}`);
}
writeFileSync(new URL("./hf-fixtures.json", import.meta.url), JSON.stringify(out, null, 1) + "\n");
console.log(`wrote tools/hf-fixtures.json: ${out.length} entries`);
