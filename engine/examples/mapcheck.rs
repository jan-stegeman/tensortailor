//! Native run of the live-model functions on a fixed set of real Hugging Face
//! entries (tools/hf-fixtures.json). The WebAssembly build must give exactly
//! the same models and fits (see tools/compare.mjs).
//!
//! Needs the patched llmfit-core (tools/patch-llmfit.sh) and the "live" feature:
//!   cargo run --release --features live --example mapcheck \
//!     --config 'patch."https://github.com/AlexsJones/llmfit".llmfit-core.path="<patched>/llmfit-core"' \
//!     -- tools/hf-fixtures.json mapcheck-native.json

use serde_json::{Value, json};
use std::{env, fs};
use tensortailor_engine::{HardwareInput, catalog_json, fit_all, fit_key, live};

fn main() {
    let args: Vec<String> = env::args().collect();
    let fixtures_path = args.get(1).map_or("tools/hf-fixtures.json", String::as_str);
    let out = args.get(2).map_or("mapcheck-native.json", String::as_str);

    let fixtures: Vec<Value> =
        serde_json::from_str(&fs::read_to_string(fixtures_path).expect("read fixtures"))
            .expect("parse fixtures");

    let mut mapped = Vec::new();
    let mut models = Vec::new();
    for f in &fixtures {
        let entry = f["entry"].to_string();
        let config = f["config"].as_str();
        let base_config = f["base_config"].as_str();
        let text = live::map_hf_json(&entry, config, base_config).expect("map entry");
        let model: Value = serde_json::from_str(&text).expect("model JSON");
        println!("{}: {}", f["entry"]["id"], if model.is_null() { "not listed by llmfit" } else { "mapped" });
        // A GGUF-only repo with its base model's config.json: llmfit must read the experts from that config
        // (native and WebAssembly agreeing on a dense row would not show that the base config was ignored).
        if f["expect_moe"].as_bool() == Some(true) {
            assert!(model["is_moe"] == json!(true) && model["num_experts"].as_u64().is_some_and(|n| n > 1),
                "{} must be MoE from its base model's config: {model}", f["entry"]["id"]);
        }
        if !model.is_null() {
            models.push(model.clone());
        }
        mapped.push(json!({ "id": f["entry"]["id"], "model": model }));
    }

    let ids: Vec<Value> = fixtures.iter().map(|f| f["entry"]["id"].clone()).collect();
    let unknown: Value =
        serde_json::from_str(&live::unknown_ids_json(&Value::Array(ids).to_string()).expect("unknown ids"))
            .expect("unknown JSON");
    let size = live::set_extra_models_json(&Value::Array(models.clone()).to_string()).expect("extra models");

    // The Hugging Face pipeline tag: on the fetched row, kept by llmfit's list, and in the page's catalog, for
    // llmfit's own rows too (image-text-to-text is how the page knows a model reads images).
    let catalog: Vec<Value> = serde_json::from_str(&catalog_json()).expect("catalog JSON");
    let tag_of = |name: &Value| catalog.iter().find(|c| &c["name"] == name).map(|c| c["pipeline_tag"].clone());
    for (f, m) in fixtures.iter().zip(&mapped) {
        if f["expect_moe"].as_bool() == Some(true) {
            let want = &f["entry"]["pipeline_tag"];
            assert!(want.is_string() && &m["model"]["pipeline_tag"] == want, "{}: pipeline tag on the row", f["entry"]["id"]);
            assert_eq!(tag_of(&m["model"]["name"]).as_ref(), Some(want), "{}: pipeline tag in the catalog", f["entry"]["id"]);
        }
    }
    // Only llmfit's own rows: a fetched fixture row must not make this count pass.
    let fetched: Vec<&Value> = models.iter().map(|m| &m["name"]).collect();
    let vision = catalog
        .iter()
        .filter(|c| c["pipeline_tag"] == "image-text-to-text" && !fetched.contains(&&c["name"]))
        .count();
    println!("llmfit's own catalog rows tagged image-text-to-text: {vision}");
    assert!(vision > 0, "llmfit's own rows keep their pipeline tag in the catalog");

    let profiles: Vec<Value> =
        serde_json::from_str(&fs::read_to_string("tools/profiles.json").expect("read profiles"))
            .expect("parse profiles");
    let hw: HardwareInput =
        serde_json::from_value(profiles[0]["hardware"].clone()).expect("profile hardware");
    let fits: Vec<Value> = fit_all(&hw, None).iter().map(fit_key).collect();
    let urls: Value = serde_json::from_str(&live::update_urls_json()).expect("urls JSON");

    println!("unknown before adding: {unknown}");
    println!("list with extras: {size} models; fits for {}: {}", profiles[0]["id"], fits.len());

    // KV fields from a GGUF header (set_extra_models_and_fills_json), three cases from llmfit's own list:
    // a row without any KV fields (must be filled), a row whose heads contradict the file (must be left
    // alone), and a row that already has llmfit's precise inputs (must be left alone).
    let base = llmfit_core::ModelDatabase::embedded();
    let rows = base.get_all_models();
    let empty = rows.iter().find(|m| {
        m.num_hidden_layers.is_none() && m.head_dim.is_none() && m.num_attention_heads.is_none()
            && m.num_key_value_heads.is_none() && m.hidden_size.is_none() && !m.is_moe
    }).expect("a row without KV fields");
    let precise = rows.iter().find(|m| m.num_hidden_layers.is_some() && m.head_dim.is_some()).expect("a precise row");
    let layout = json!({ "full": 6, "linear": 24 });
    let mut fills = vec![
        json!({ "name": empty.name, "num_hidden_layers": 30, "num_attention_heads": 8, "num_key_value_heads": 2,
          "head_dim": 256, "hidden_size": 2048, "attention_layout": layout }),
        json!({ "name": precise.name, "num_hidden_layers": 7, "head_dim": 64 }),
    ];
    if let Some(clash) = rows.iter().find(|m| {
        m.num_hidden_layers.is_none() && m.num_attention_heads.is_some() && m.name != empty.name
    }) {
        fills.push(json!({ "name": clash.name, "num_hidden_layers": 40,
            "num_attention_heads": clash.num_attention_heads.unwrap_or(0) + 1, "num_key_value_heads": 8, "head_dim": 128 }));
    }
    let fills = Value::Array(fills);
    let fill_result: Value = serde_json::from_str(
        &live::set_extra_models_and_fills_json(&Value::Array(models.clone()).to_string(), &fills.to_string())
            .expect("fills"),
    )
    .expect("fill JSON");
    let fill_fits: Vec<Value> = fit_all(&hw, None).iter().map(fit_key).collect();
    println!("KV fills: {fill_result}");
    assert_eq!(fill_result["filled"], json!([empty.name]), "only the row without KV fields is filled");

    let result = json!({ "mapped": mapped, "unknown": unknown, "size": size, "fits": fits, "urls": urls,
        "fill": { "fills": fills, "result": fill_result, "fits": fill_fits } });
    fs::write(out, serde_json::to_string(&result).expect("serialize")).expect("write output");
    println!("wrote {out}");
}
