#!/usr/bin/env bash
# Makes a browser-ready copy of llmfit-core for the WebAssembly build.
#
# 1. Clock: llmfit-core reads the clock in exactly one place on the fit path:
#    fit.rs current_year_month() (the "recent model" bonus). std::time::SystemTime
#    has no clock on wasm32-unknown-unknown and panics there. web_time is the same
#    std type on native and reads JavaScript's Date in the browser.
# 2. Live models ("Fetch new models" and pasted links in the page): the browser
#    fetches the Hugging Face data itself, so it calls llmfit's own conversion
#    (update.rs catalog_model_from_hf_with, which takes its fetchers as arguments)
#    through small public functions (marked "TensorTailor patch"):
#      update::tt_update_urls       llmfit's own Hub list URLs
#      update::tt_map_hf_json       llmfit's own conversion of one Hub entry
#                                   (its config.json, or its base model's)
#      ModelDatabase::embedded_with_extra  embedded list + extra models, merged
#                                   the way ModelDatabase::new() merges the cache
#      ModelDatabase::tt_models_mut  the rows, so the engine can fill KV fields
#                                   a row lacks from a real GGUF header
#      models::tt_canonical_slug    llmfit's "same model" key
#    No llmfit logic is changed or copied.
#
# The native golden run uses the original, unpatched llmfit-core, so
# tools/compare.mjs proves this copy gives the same fit answers. llmfit's own
# unit tests run on this copy too (see the build action).
#
# Usage (from engine/): bash tools/patch-llmfit.sh <target-dir>
set -euo pipefail

DEST="${1:?target dir}"
TAG=$(grep -oP 'tag = "\K[^"]+' Cargo.toml)

rm -rf "$DEST"
git clone --quiet --depth 1 --branch "$TAG" https://github.com/AlexsJones/llmfit "$DEST"

# The clone must be the commit that Cargo.lock names: if upstream moved the tag, the engine would change
# without any change in this repo.
WANT=$(grep -oP "llmfit\?tag=$TAG#\K[0-9a-f]{40}" Cargo.lock)
GOT=$(git -C "$DEST" rev-parse HEAD)
if [ "$WANT" != "$GOT" ]; then echo "::error::llmfit $TAG is commit $GOT now, but Cargo.lock says $WANT (did the tag move?)"; exit 1; fi

FIT="$DEST/llmfit-core/src/fit.rs"
CARGO="$DEST/llmfit-core/Cargo.toml"

sed -i 's/std::time::SystemTime::now()/web_time::SystemTime::now()/g; s/std::time::UNIX_EPOCH/web_time::UNIX_EPOCH/g' "$FIT"
sed -i '0,/^\[dependencies\]$/s//[dependencies]\nweb-time = "1"/' "$CARGO"

# Stop if llmfit changed and the patch no longer applies the way we expect.
test "$(grep -c 'web_time::SystemTime::now()' "$FIT")" -eq 1
test "$(grep -c 'std::time::SystemTime' "$FIT")" -eq 0
grep -q '^web-time = "1"$' "$CARGO"

python3 - "$DEST/llmfit-core/src" <<'PY'
import pathlib
import sys

src = pathlib.Path(sys.argv[1])

# --- update.rs: llmfit's conversion with the browser's config ---------------
# Since llmfit v1.1.23 the conversion takes its network fetchers as arguments
# (catalog_model_from_hf_with), so nothing in llmfit is split or moved.
up = src / "update.rs"
text = up.read_text()
for needle in ("fn catalog_model_from_hf_with(\n    hf: HfApiModel,\n    fetch_config: impl FnMut(&str) -> Option<HfConfig>,\n"
               "    fetch_header: impl FnOnce(&str) -> Option<crate::gguf_header::ExpertCounts>,\n) -> Option<CatalogModel> {\n",
               "fn hf_list_url(pipeline: &str, sort: &str, limit: usize) -> String {\n",
               "fn pipeline_query_limit(limit: usize, pipeline: &str) -> usize {\n"):
    if text.count(needle) != 1:
        sys.exit("llmfit changed: the update.rs patch no longer applies (" + needle.strip().splitlines()[0] + ")")
text += """
// ── TensorTailor patch (browser build) ──────────────────────────────────────
// The browser fetches the Hub list and the config.json files itself. These functions give
// it llmfit's own URLs and llmfit's own conversion, without network code.

/// llmfit's Hub list URLs for an update with these limits: the same pipelines,
/// sorts, per-pipeline limits and expand[] fields as `update_model_cache`.
pub fn tt_update_urls(trending_limit: usize, downloads_limit: usize) -> Vec<String> {
    let mut urls = Vec::new();
    for (sort, limit) in [("trendingScore", trending_limit), ("downloads", downloads_limit)] {
        if limit == 0 {
            continue;
        }
        for pipeline in ACCEPTED_PIPELINES {
            urls.push(hf_list_url(pipeline, sort, pipeline_query_limit(limit, pipeline)));
        }
    }
    urls
}

/// llmfit's conversion of one Hub model entry plus the text of its config.json
/// and, for a GGUF repo without one, the config.json of its single base model
/// (llmfit asks for it only then). A config that does not parse counts as
/// missing, like a failed fetch. The GGUF header counts as not found (the page
/// fills experts from a GGUF header itself). shortcut: no GGUF header yet; add
/// it when the page should read it for llmfit's own last-resort MoE path.
/// Gives the model and its Hugging Face pipeline tag (llmfit keeps both).
pub fn tt_map_hf_json(
    entry_json: &str,
    config_json: Option<&str>,
    base_config_json: Option<&str>,
) -> Result<Option<(LlmModel, Option<String>)>, String> {
    let hf: HfApiModel = serde_json::from_str(entry_json)
        .map_err(|e| format!("not a Hugging Face model entry: {e}"))?;
    let id = hf.id.clone();
    let mut cfg = config_json.and_then(|c| serde_json::from_str::<HfConfig>(c).ok());
    let mut base = base_config_json.and_then(|c| serde_json::from_str::<HfConfig>(c).ok());
    let model = catalog_model_from_hf_with(hf, |repo| if repo == id { cfg.take() } else { base.take() }, |_| None);
    Ok(model.map(|c| (c.model, c.pipeline_tag)))
}
"""
up.write_text(text)

# --- models.rs: a database with extra models, merged like the update cache ----
mo = src / "models.rs"
text = mo.read_text()
for needle in ("fn load_embedded() -> Vec<CatalogModel> {", "fn from_catalog(entries: Vec<CatalogModel>) -> Self {",
               "pub(crate) fn canonical_slug(name: &str) -> String {",
               "        for cached in crate::update::load_catalog_cache() {\n            if !existing_keys.contains(&cached.canonical_slug()) {\n                models.push(cached);\n            }\n        }\n"):
    if text.count(needle) != 1:
        sys.exit("llmfit changed: the ModelDatabase patch no longer applies (" + needle.strip().splitlines()[0] + ")")
text += """
// ── TensorTailor patch (browser build) ──────────────────────────────────────
impl ModelDatabase {
    /// The embedded list plus extra models (fetched from Hugging Face by the
    /// page), merged exactly the way `new()` merges the `llmfit update` cache:
    /// an extra model is added only when its canonical slug is new. (new() also
    /// reads a custom_models.json file; a browser has none.) Each extra model
    /// comes with its pipeline tag, as in llmfit's update cache.
    pub fn embedded_with_extra(extra: Vec<(LlmModel, Option<String>)>) -> Self {
        let mut models = load_embedded();
        let existing_keys: std::collections::HashSet<String> =
            models.iter().map(CatalogModel::canonical_slug).collect();
        for (cached, pipeline_tag) in extra {
            if !existing_keys.contains(&canonical_slug(&cached.name)) {
                models.push(CatalogModel { model: cached, pipeline_tag });
            }
        }
        Self::from_catalog(models)
    }

    /// The rows themselves, so TensorTailor can fill KV cache fields that a row
    /// lacks from a real GGUF header (see the engine's set_extra_models_and_fills_json).
    pub fn tt_models_mut(&mut self) -> &mut Vec<LlmModel> {
        &mut self.models
    }
}

/// llmfit's "same model" key (lower case, no org, same separators).
pub fn tt_canonical_slug(name: &str) -> String {
    canonical_slug(name)
}
"""
mo.write_text(text)
print("TensorTailor live-model patch applied")
PY

# 3. Data: no localmaxxing.com benchmark cache (their terms give no data license).
bash "$(dirname "$0")/strip-benchmark-cache.sh" "$DEST"

echo "Patched llmfit-core $TAG in $DEST"
