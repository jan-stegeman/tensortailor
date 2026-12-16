# Changelog

All notable changes to TensorTailor are written down here, newest first. Each block is one day, labelled with its date;
a day with a release names it. The commits are in backticks at the end of each line.

## [Unreleased] - 2026-12-16

- A GGUF repo whose own `config.json` does not parse (for example an LFS pointer instead of the file) now also gets
  its base model's `config.json`, as in llmfit, which reads such a file as not found. New case in
  `tools/test-base-config.json`. Looked at and left as they are: counting "any-to-any" as Vision (Hugging Face's
  any-to-any list also holds audio-only models such as `LiquidAI/LFM3-Audio-2B-GGUF`), and leaving common pipeline
  tags out of the catalog (0.73 MB of 9.1 MB; a missing tag would then mean two things).
- **A fetched model that reads images shows the Vision eye.** llmfit keeps a model's Hugging Face pipeline tag next
  to the model (`ModelDatabase::pipeline_tag`), not in it, so the catalog the page got never had it and the page's
  check for `image-text-to-text` never fired. For llmfit's own list that changed nothing (its rows with that tag
  already name vision), but a fetched row has no vision capability from llmfit's conversion, so for example
  `unsloth/Qwen4-35B-A3B-GGUF` showed no eye. Now `mapHf` gives the row its tag, the page stores it with the row and
  gives it back, llmfit's list keeps it the way its update cache does, and the catalog carries it. The CI check stops
  when the tag is lost on the way. Help (row Vision) names where the eye comes from (`4cb73c2`).
- **Fetched rows follow a change in TensorTailor's own conversion too**, not only an llmfit update: each row now
  remembers the page's conversion step (`LIVE_CONV`, now 2: base model's `config.json` and pipeline tag). After the
  page opens, rows of an older step are fetched and converted again once, in the background, the same way as after an
  llmfit update, so rows fetched earlier get their experts and Vision eye now. A row that an LM Studio model links to
  keeps its fields from your own file and only gets the pipeline tag of its Hugging Face entry. Help and README say so.
  `tools/test-base-config.json` step 3; `test-store-safety` gives its stored rows this step, so it asks Hugging Face
  nothing (`4cb73c2`). About → Privacy and the README name this request too.
- **A mixture of experts in a GGUF-only repo is one as soon as it is fetched.** For a repo with only GGUF files and no
  `config.json` of its own (for example `unsloth/Qwen4-35B-A3B-GGUF`, before one dense model), the page now also fetches
  the `config.json` of its base model, when the model card names exactly one, and gives it to llmfit's own conversion,
  the way `llmfit update` does since v1.1.23. Before, the experts came only from a GGUF header read when the model was
  opened. "Fetch new models", a pasted link, the LM Studio links and the reconversion after an llmfit update all do
  this; quant repos of one base model ask for its `config.json` once per round. Without that file (a gated base model
  and no token, no base model or several, or a busy Hugging Face: like llmfit, it then counts as not found) the header read stays as before. The engine's `mapHf` takes the base model's
  `config.json` as a third argument (`engine/tools/patch-llmfit.sh`); the CI check gets a new real case (the Qwen4
  GGUF repo with its base config) and stops when it does not come out as a mixture of experts. Help, README and About
  → Privacy say so. New test `tools/test-base-config.json` (`664bbe4`).

## [Unreleased] - 2026-12-15

- **Day log, fourth round** (note of GlyphGarage 98, an Antigravity review of its port, checked against TensorTailor's
  own rules): in an error from an unknown source, a last quote mark with a space before it now opens a quote, also
  with a space after it (`"field": ' my words`); a ")" right before < or > ends a link only when "(" opened right before
  it, so `https://alice.secret)<pass@host` keeps no host; a "<" after a link always hides the rest of the line; an
  smb://, ftp:// or other non-web link with a path hides the rest (a share name may hold a space). In every line, a
  user folder also goes after ":" or "<" and with more slashes (`path:/home/…`, `file:/Users/…`, `</home/…>`,
  `///home/…`), a share after "<", and a home or Tailscale address glued to "_" or right after "...". A send that
  fails now also lets go of the sender lease, so another open tab with a fresh door need not wait 90 seconds. New steps
  in `tools/test-daylog.json`.
- **Fetched models follow an llmfit update.** llmfit throws its update cache away when a new version converts
  models differently (v1.1.26 rounds parameter counts and reads more for GGUF-only repos), so `llmfit update` fetches
  them again. TensorTailor kept its fetched rows as an older llmfit made them. Now each fetched row remembers the
  llmfit version that converted it; after the page opens, rows of an older version (or without one) are fetched from Hugging Face once
  more and converted by this llmfit, 3 at a time, in the background. Without internet (or when Hugging Face is busy)
  the old rows stay and the next opening tries again; a repo that is gone keeps its row and is tried again the next day.
  An older page (a stick with an older build) leaves rows of a newer llmfit alone. Rows made from LM Studio's own data,
  and rows an LM Studio model links to (filled from the header of your own file), stay as they are. Rows this engine could not read ("Kept, not readable")
  are tried the same way. Help and README say so. New test `tools/test-live-refresh.json`; `test-store-safety` gives
  its stored rows this llmfit version, so it asks Hugging Face nothing. `tools/run-all-tests.ps1` no longer counts a
  passing step that prints the word FAILED (`test-daylog`) as a failure. About → Privacy and README name this request
  to Hugging Face (`53929d6`).
- **The engine follows llmfit v1.1.26** (was v1.1.22) (`a04bc18`). Since v1.1.23 llmfit converts a Hugging Face entry with its
  network fetchers passed in (`catalog_model_from_hf_with`) and keeps its list as catalog rows with a pipeline tag, so
  `engine/tools/patch-llmfit.sh` no longer splits llmfit's code: "Fetch new models" and pasted links call llmfit's own
  conversion with the `config.json` the page fetched, and the extra models are merged as catalog rows the way llmfit
  merges its update cache. Not yet passed to llmfit: a base model's `config.json` and the GGUF header (llmfit reads
  experts from that header for GGUF-only repos; the page still fills them from the header itself). The full test
  round builds with llmfit v1.1.26's catalog. The Monday catalog check no longer allows the failed test
  `hf_models_include_amazon_ergo`: llmfit fixed its scraper for it in v1.1.26 (issue #1338, closed), so a failed
  catalog test stops the run again.
- **Follows the theme of the page that opened it** (house style "Follow the theme of the page that opened you",
  2026-12-15): a link with `?theme=dark` or `?theme=light` (BootBay's Start adds it) paints the page in that theme
  from the first frame, for that visit only; your saved choice is not changed. **Light or dark** still saves as before
  and also takes `?theme=` out of the address, so a reload keeps the choice you just made. Any other value is
  ignored, and `#` links (`?theme=dark#help-memory`) still open. Help says so. New test `tools/test-theme-query.json`
  (`1f3628d`).
- **Day log, third round** (Antigravity reviews of PromptPrism 85 and 86, checked against TensorTailor's own rules):
  in an error from an unknown source, one quote now runs from the first opening quote mark to the last closing one,
  so quotes that pair the wrong way round ('querySelector' on 'Document': '#…'; 'a' in "users' …") show nothing;
  „ « » ‹ › ‚ count as quote marks, and b'…', N'…' and t'…' open a quote; a web address ends at a double quote mark,
  < or >, keeps its host only when that is a plain name, and one with a quote mark in it (or one that stops at a quote
  with more text right behind it) takes the rest of the line, as data:, blob: and mailto: links do; the user folder
  name in /home/… and /Users/… goes (the path below it stays, as on Windows), a //nas/share path is hidden like
  \\nas\share, and e-mail addresses are hidden. Regular expression and BigInt texts need no rule: TensorTailor never
  makes one from typed text. README and About → Privacy say so. New step in `tools/test-daylog.json`.

## [Unreleased] - 2026-12-14

- **Day log** for the log check of the BootBay USB disk (house style `app-logs.md`): the page keeps its own errors
  (a catch-all for script errors and unhandled promises), clicks that did not work out (a grey button, a button that
  gave an error, the same button 5 times in 3 seconds) and its main tasks (open, Load in LM Studio, Measure, fetch
  new models, download) as RUN-START / PROMISE / RUN-END / BROKEN lines, plus Copy and Save as ACTION. The lines wait
  in this browser (`tt-daylog`: 7 days, at most 400 lines, at most 60 a minute) until the BootBay helper collects
  them. Never what you type or paste, a token, the user folder, network paths or home addresses. About → Privacy
  and the README say so. When the browser's storage is full, the day log is dropped first, so your own data still
  saves. New test `tools/test-daylog.json` (with fake secrets); the test runner gets a `click` step, a real mouse
  click (a grey button gets no click event from a real click, only from code).
- **Day log to the BootBay disk**: when the page runs from the disk (`AI-Toolkit\TensorTailor\`) and the disk's
  helper runs, the page sends its waiting lines to the helper on this PC (the log door, `127.0.0.1`) at the start
  and at most once a minute; only lines the helper confirmed leave the browser. After a failed send the page reads
  the door again (a restarted helper has a new key), and with several tabs open only one sends. Cleaner lines: text
  in 'single', “curly” and `backtick` quotes is hidden too (an apostrophe inside a word is no quote), a web address
  keeps only its host and port, and an error keeps its file:line:col even when its message holds an open quote.
- **Day log, cleaner still** (note of GlyphGarage 97): a quote mark inside a web address or a file address
  (`Anna's/x.pdf`) and an apostrophe in a user folder or a network share (`O'Brien`, `James' files`) no longer let the
  rest show; a quote runs to its last closing mark (`'James' photo.png'` is one quote); a quote after a digit, and
  text between ” ” or ’ ’, is hidden too. A folder with a space deeper in a network share (`Kim Smith`) is hidden
  as well.
- **Day log, second round** (2nd note of GlyphGarage 97): a line with a backslash right before a quote mark (a
  folder that ends in `\"`, JSON text) hides everything from its first quote, so a file name after it no longer
  shows; brackets inside a web address (`Foo_(bar_(baz))/x.pdf`) no longer cut it early; with two tabs open that
  wake at the same moment, only one sends the day log (it checks the lease again 50 ms later).

## [2026.12.08] - 2026-12-08

Released as v2026.12.08 (started by hand: the Tuesday schedule had not started by 17:56 UTC+1), built from `121cf5b`
with all changes of 2026-12-04 to 2026-12-07 and the Monday catalog of 2026-12-07 (24012 models, for example
Qwen/Qwen4-35B-A3B). It is the first release with **search-index.json** as a release file (22563 models and 159 Help
parts).

Released again as v2026.12.08-2 by the weekly run on its own (scheduled for Tuesday 06:00 UTC, started by GitHub at
17:58 UTC), built from `f4d7eef` with the same catalog: the first release that opens dark.

### Changed (in v2026.12.08-2)

- The page opens in the dark theme, also when Windows is set to light, until you choose **Light or dark** (Tools ☰ or
  the key <kbd>T</kbd>); it remembers your choice, as before. The `<html>` tag carries the dark theme itself, so there
  is no light flash at the start. Help says so, as in the sister apps. Test `tools/test-theme-default.json`; the test
  runner can now play a light or dark system setting (`"colorScheme"`) (`f4d7eef`).

## [2026.12.07] - 2026-12-07

### Changed

- My models opens with one note under its heading row (the house style's opening page note): what TensorTailor knows
  about your model files, with its one button at the right (**Choose the models folder**, **Read the model files**
  or **Read again**). While the files are read it says so without a button; when reading fails the note turns amber
  with a warning triangle and **Try again**. Before, this was the first line inside the table's card, above the
  other status lines. The toast for a moved file and the "MTP (name)" tooltip now point to "the note at the top of
  My models". Help has a row for the note. Test `tools/test-components.json` (`7d2c331`).

### Fixed

- My models fits its card in a window of 1100 to about 1275 px: when the view is 980 px wide or less, the Params column moves
  to the grey line under the model's name ("qwen · 35B", as in the Models list) and the cells get less room at the
  sides, so **Show** is no longer cut off at the right. Test `tools/test-components.json` (`7d2c331`).
- A window narrower than the page (under 1100 px, or zoomed in) now scrolls sideways, so Help and the Tools menu at
  the right end of the top bar stay in reach. Before, they were cut off. Test `tools/test-components.json` (`7d2c331`).
- The Monday catalog is stored again although llmfit v1.1.22's test `hf_models_include_amazon_ergo` fails. That is
  a bug in llmfit, reported upstream (https://github.com/AlexsJones/llmfit/issues/1338): a re-upload, `ml-resources/Ergo`, gets an estimated 1663.4B
  parameters, and llmfit's merge of re-uploads gives that number to Amazon-FMR/Ergo (really 1105.6B). The 7 December
  run therefore stored nothing, so the new models of that week (for example Qwen/Qwen4-35B-A3B) were missing. The
  workflow now allows only that one test, only for llmfit v1.1.22, and says so in the run summary; every other failed
  test, or a build error, still stops the run (`121cf5b`).

## [2026.12.05] - 2026-12-05

### Added

- A mixture of experts that does not fit fully in VRAM now gets real advice in My models and in the Run tab's LM
  Studio card, instead of "Tight even at 8K: keep the context small". All layers stay on the GPU, and a new setting
  "Force MoE weights onto CPU" (LM Studio: "Number of layers for which to force MoE weights onto CPU") names how many
  layers keep their experts in system RAM. It is given for the context you work with and for a longer one, for example
  "64K with the experts of 6 of 41 layers on the CPU · 128K: 8 layers" for Qwen4-35B-A3B on an RTX 3090. Each layer
  counts as 95 % of the planner's weights divided by the number of layers (llmfit's rule). Measured in LM Studio
  0.4.30 for that model (Auto Fit off): each layer freed 0.50 GB (estimate 0.47 GB), and 6 layers at 64K loaded with
  67-77 tok/s. The layer count comes from your own file, llmfit's list or a GGUF header the Run tab read. LM Studio's
  API cannot set it, so the load window says to set it in LM Studio. The `lms load` command gets `--gpu max` for such
  a model. Help says so. Test `tools/test-moe-cpu.json` (`82088d4`).

- While "Kept for Windows" still has its start value of 1 GB, a second line under "Usable for models" says that it
  is an estimate and that Import… measures it. The page remembers where the value comes from (the estimate, measured
  by Import… with the date, or typed by you) in the saved hardware profile; an older profile with 1 GB counts as the
  estimate, any other old value as typed. Pointing at the field shows the date of the measurement. Help has its own
  row for the line. Test `tools/test-reserve.json` (`0ce3df5`).

### Changed

- The start value of "Kept for Windows" is now 2 GB instead of 1 GB: Windows, a browser and a few apps often use
  2 to 4 GB of VRAM, so 1 GB made models look like they fit when they spilled into system RAM. A saved profile that
  still had the old start value (never typed or measured) gets 2 GB; a typed or measured value stays. On a 24 GB
  card "Usable for models" is now 22.0 GB until you measure it with Import…. After **Load in LM Studio** on a PC
  with a GPU, the window now tells you to watch **Shared GPU memory** in Task Manager: when it grows, part of the
  model went to system RAM and runs much slower. Test `tools/test-reserve-default.json` (`a11dc4b`).
- Import… measures "Kept for Windows" better. With nvidia-smi it takes total minus free of every card, so the
  driver's reserved part (250 MB on an RTX 3090) counts too; nvidia-smi's "used" left it out. With more than one
  NVIDIA card, the largest one sets the VRAM per GPU. Without nvidia-smi (AMD, Intel) it reads the Windows GPU
  counter (Dedicated GPU memory in Task Manager); before, such a PC got a made-up 1 GB. When nothing can be measured,
  the import keeps the old value and says how to read it in Task Manager. The value is rounded up to 0.25 GB (it was
  rounded to the nearest). On an RTX 3090 with three screens and no model loaded it measured 3.6-4.2 GB (`0ce3df5`).
- An import no longer overwrites "Kept for Windows" with VRAM that a model uses: when LM Studio has a model loaded,
  or more than 6 GB is in use (a model of another app), the old value stays and a message says why. A change you make
  while the import asks LM Studio wins. Test step 6 of `tools/test-review2.json` now expects the old value for 10.3 GB
  in use (it expected 8, the limit) (`0ce3df5`).
- The LM Studio card no longer advises MTP for every file with MTP layers. Measured on an RTX 3090 in LM Studio
  0.4.30, MTP made a mixture of experts with experts in system RAM slower: Qwen4-35B-A3B went from 61 to 57 tok/s
  (37 % of the guesses taken), while the dense Qwen3.8-27B went from 37 to 57 tok/s. Speculative Decoding now says
  "Off" for a mixture of experts that does not fit fully in VRAM, "optional: try MTP" for one that fits fully on the
  GPU (not measured), and "MTP" for other models. "Load in LM Studio" turns MTP on only in that last case, and the
  MTP labels in My models no longer tell you to turn MTP on for a mixture of experts. Help says so. Test steps "MTP
  in the LM Studio card" and "My models MTP labels" in `tools/test-moe-cpu.json`.
- In the light theme, the green of "Runs well" and the amber of "Runs, but tight" are a little darker (`#0f763a` and `#9f5006`,
  from the shared house style of the sister apps). A status label on its light tint now has a contrast of at least
  4.5:1, the level that WCAG AA asks for, on every plain background of the page (4.64:1 on the page background; it
  was 4.40:1 there, and 4.29:1 on the darkest panel). The dark theme is unchanged (`3eec8a5`).

### Fixed

- Contrast, measured in light and dark. On the chosen row the star and the ↗ Hugging Face link were 4.0:1 on the
  row's accent tint (4.5:1 is needed); they now use the darker grey there (4.8:1 light, 5.4:1 dark). The "Winner"
  badge in Battle had dark text on a green that reached 3.3:1 at its bottom in the light theme; the green is now
  lighter at the bottom (6.7:1 or more). The labels on the chosen row (provider, size, memory, percentage) were
  measured at 4.8:1 or more and stay as they are. Test `tools/test-contrast-row.json` (`69612e0`).
- Four small screen faults. A message shown while a window is open (such as "That does not look like a Hugging
  Face token" in the token window) now shows inside that window, in front of its dark backdrop, not behind it; when
  the window closes, the message goes back to the page for the rest of its time. After
  a click or Enter on the favourite star in the detail panel, the keyboard focus stays on that star; it jumped to
  the same star in the list. The star in My models keeps the focus too, when the view is drawn again. The SHA-256
  codes (Files tab, finished downloads) and the folders in My models can be copied with the keyboard: Tab to one
  and press Enter or Space (they keep the focus when the view is drawn again). At the start the first row of the list is marked at once; it was chosen, but not marked
  until the list was drawn again. Test `tools/test-small-ui.json` (`73ad785`).
- When one part of a download failed (for example Hugging Face answered 500), the download was marked as failed
  while the other part was still being downloaded and written: the progress still counted it, and Resume or the
  next download could start while that part file was still open. Now the other part is stopped first, no new part
  starts, and the download ends as failed only when nothing reads or writes any more. Test
  `tools/test-dl-part-error.json` (`2c84e89`).
- A saved filter with a language or size that the menus do not have (from an older version or a hand-edited
  value) stopped the list at every start: the strip above the list could not find the menu item and the list stayed
  empty. A saved feature that the app does not know hid every model. Both are now dropped when the page starts;
  the other saved choices stay. Test `tools/test-prefs-guard.json` (`f5aa78c`).
- On a PC without a GPU (Number of GPUs 0), the LM Studio card in the Run tab said "0 GB VRAM", that the model
  "does not fit fully in VRAM" and to lower GPU Offload until it fits in VRAM, and Load asked LM Studio to put the
  KV cache on the GPU (`offload_kv_cache_to_gpu: true`). My models said "Tight even at 4K (8.0 GB of 0.0 GB)".
  Both now say that the model runs on the CPU from system RAM (GPU Offload 0, KV cache at normal size, the memory
  for a short context), or that it does not fit in system RAM. Load keeps the KV cache in system RAM, and its
  window says so; "Memory per context" no longer colours every number as not fitting. Help says so. Test
  `tools/test-no-gpu.json` (`97e2151`).
- With "What if I upgrade?" on, the Run tab said that all commands were for the upgraded PC, but the LM Studio
  load settings above them counted with your PC as it is now, for the file llmfit picks for the upgraded PC (for
  example Q8_0 where Q6_K is the best file now). My models showed the upgraded PC's verdict and speed, and Measure
  saved the upgraded PC's estimate next to a speed measured on your PC. The LM Studio card, its commands, "Load in
  LM Studio…" and My models (verdict, speed, best setting, Measure) now stay for your PC as it is now, with its own
  best file, because LM Studio runs on it; a note above the card says so, and a model that fits only with the
  upgrade gets no load settings and no `--gpu max`. The llama.cpp and Ollama commands stay for the upgraded PC.
  Help says so. Test `tools/test-upgrade-lms.json` (`e5f592d`).
- Quant names: a file named `…-Q4_K_XL…` was read as `Q4_K`, a quant in a folder name (such as `BF16`) won over
  the quant in the file's own name, and a quant inside another word counted too (the `Q1_0` in `TQ1_0`, the `BF16`
  in `BF16Vision`). The file name now comes first, and only a whole part of the name counts. An F32 file got the
  plan and LM Studio settings of Q4_K_M, and MXFP4 and MXFP8 files were planned as Q4_K_M and Q8_0, also in the
  Plan tab and Overview of a model such as `ibm-granite/granite-4.2-8b-mxfp4`. llmfit's planner knows all three,
  so they now keep their own plan and size (MXFP4 0.55 and MXFP8 1.06 bytes per parameter, as in llmfit). The Plan
  tab said that chats fit in VRAM for a model that runs on the CPU alone; it now counts parallel chats for a model
  on the GPU, and for a CPU+GPU model only when KV cache Q8_0 or Q4_0 brings it under 98 % of the VRAM (as
  Overview says). Help says so. Test `tools/test-quant-names.json`; the MXFP steps of `tools/test-review2.json`
  (W2) and `tools/test-review3.json` now expect MXFP4 and MXFP8 to keep their own plan (they expected Q4_K_M and
  Q8_0) (`0645786`).
- My models counted only part 1 of a model file that is split in parts (`-00001-of-00002.gguf`). So the speed of
  your file came out too high, up to twice for a file in 2 parts and more for more parts (llmfit's range is scaled
  to the size of your file), and the vision
  projector next to it was never found (LM Studio's size is the model plus the projector). It now counts all the
  parts for both. The update check still compares each file with its own size. Help says so. Test
  `tools/test-split-total.json` (`9c8b223`).
- The LM Studio card in the Run tab took the number of layers (GPU Offload) and MTP from a GGUF file on Hugging
  Face, even when your own file in LM Studio is a different upload, for example one without MTP layers. Your own
  file now wins once My models has read its header, and the card names it ("Your file in LM Studio has MTP
  layers"). A model whose own file names experts counts as a mixture of experts for the MTP advice, as in My
  models. The Load window kept the settings from when it opened; when more facts arrive before you press Load, it
  now shows the new settings with a note, and keeps the "unload the others" tick, the open JSON part and the
  keyboard focus. Help says so. Test `tools/test-run-own-file.json` (`313ea60`).
- With KV cache Q8 or Q4 chosen, a model that does not fit no longer shows a smaller "needed" next to its verdict,
  such as "22.0 GB needed > 23.0 GB available: does not fit". Its numbers stay F16 (llmfit's), and the line under
  the maths says what the smaller cache gives, also when it still does not fit. When the numbers stay F16, the
  memory bar now shows the F16 KV cache as well; before, it showed the smaller cache, so the difference appeared as
  extra "Engine + other".
- The maths line of a model that does not fit now weighs what llmfit weighs. llmfit counts a model as not fitting
  when it needs more than 98 % of its memory, so the line no longer says "22.9 GB needed > 23.0 GB". For MoE offload
  it compares the part in VRAM with the VRAM and names the experts in RAM separately, instead of "82.1 GB needed >
  23.0 GB available". A model that would fit fully in VRAM with the smaller cache, with less than 0.05 GB left over,
  now gets its line as well. Help says so. Test `tools/test-kv-quant.json`; step K1 + K11 of
  `tools/test-review3.json` now expects the part in VRAM and the experts in RAM (it expected the whole model)
  (`b143cf8`).
- For a mixture of experts that runs with MoE offload, the memory in Compare, the CSV export (memory_gb), Sort by
  Smallest and Battle's memory round counted only the part in VRAM, not the experts in system RAM. A model with 1 GB
  in VRAM and 13 GB of experts in RAM looked like the smallest model and won the memory round. They now count VRAM
  plus RAM, as the Overview tab already did. Help says so. Test `tools/test-moe-total.json` (`1b721a4`).
- The "Force MoE weights onto CPU" advice was often missing, because the page did not know the number of layers of
  a model from llmfit's list: the engine left that field out. The engine now passes it on (most models have it, most
  mixtures of experts too), so the advice also comes before the Run tab has read a GGUF header. The order of the
  sources is now: your own file, a GGUF header that the Files or Run tab read (it counts the file's own layers, such
  as an extra MTP layer), llmfit's list, and last the model's config.json on Hugging Face, which the page already
  reads for its MTP check when you open the model. A value that is not a whole number of layers is skipped. Help
  says so. Test `tools/test-moe-layers.json` (`a91f74f`).
- The labels of a selected model in the list (NEW, measured, gated, licence, MoE, live, vLLM) stay readable: the
  purple tint of the selected row made them weaker, down to 3.9:1 in the light theme and 4.0:1 in the dark theme. A
  label on a selected row now keeps a solid background under its own colour, at least 5.0:1. Test
  `tools/test-row-chips.json` (`29fdd2f`).
- A row that won't fit is no longer faded to 75%: that took its maker line to 3.5:1 and a gated label to 3.2:1. Now
  only its model name is grey; the maker, the labels and the numbers keep their full colour. Help says so
  (`65bffde`).
- A knocked-out card in Battle is no longer faded to 75%: that took "Knocked out", the quantisation line and the
  warning below 4.5:1 (3.2:1 in the light theme). Now only its model name is grey, as in the list (also in "Save as
  picture"), and all text on the card reaches at least 5.0:1. The × that removes a filter chip is no longer faded either (it was 3.3:1, now
  5.1:1). Help says so. Test step C6 + C7 in `tools/test-screen-review.json` (`c14dd07`).

## [2026.12.04] - 2026-12-04

### Added

- **search-index.json** for BootBay's search: the build writes it next to the page, with every model of the page's
  own list and every part and row of the Help. A link at the end of the page's address opens that place:
  `#m:Qwen~Qwen3-14B` opens the model, `#help-filename` opens that part of Help (a model that llmfit leaves out of
  its ranking on this PC says why). It has its own Help row. Test `tools/test-search-index.json` (`3e25191`).
- The weekly release publishes **search-index.json** next to `tensortailor.html`, after the release job checks it:
  the shared format and its limits, the version is the release tag, every link goes into the page. A release whose
  build had no index goes out without it, with a warning (`2d42804`).
- Help part **Updating the model list**: where the list comes from, the three clicks to **Fetch new models**
  (Tools ☰ → Catalog → Fetch new models), what to do when a new model does not show, and Remove fetched models. The
  README has the same steps under **Update the model list**, with a picture of the Model catalog window.
- README section **Which version do I have?**: where to find the version, what a release and a `dev build` show,
  and where to find About and licences, as in the sister apps (`2968810`).

### Changed

- A link into the page is used once: the address loses it, so a reload does not open it again and undo your own
  choices (for example a verdict tile you turned off again). A link closes About, Help or Compare, so the place it
  opens shows at once, and a Help link empties a Help search that would hide its part. The build log says how many
  models a link cannot carry (their names are too long or have a sign outside the link pattern); an index that the
  release would refuse, or a half-written one, is left out instead of stopping the release.

### Fixed

- Opening a model from elsewhere in the page (My models, Top picks, a fetched model, a link) also turns on its
  verdict tile when you had hidden it (for example "Runs well"); before, only "Won't fit" was turned on, and the
  list could say "No models match" next to the open model.
- The meaning of a k-quant name no longer seems to contradict itself ("about 4.85 bits per weight … Q4 = 4-bit"):
  when the bits per weight are above the number in the name, the Files tab and Help say why: the blocks of weights
  also store scale numbers, and in a mix (S, M, L, XL, and Q2_K) some parts stay more precise (`adb485f`).
- Help, row "Version (top left)": it names the menu item by its real label, **About and licences**, and says that any
  build other than a release (one made on a PC or by the check on every push) shows `dev build`. About and the README
  say the same; before, they said "or by a test run", but a weekly test run gets a version tag (`a33bbbd`).
- A mixture of experts fetched as a repo with only GGUF files (for example `unsloth/Qwen4-35B-A3B-GGUF`) no longer
  counts as one dense model. llmfit's conversion knows experts only from config.json, which such a repo does not
  have, so the list showed it on CPU+GPU at about 2 tok/s. When you open it, TensorTailor reads the header of one of
  its GGUF files once and counts the experts with llmfit's own formula: MoE offload at about 8–14 tok/s on an RTX
  3090, the same as the official model. The row keeps it when it is fetched again. Test `tools/test-moe-header.json`
  (`d4edfd5`).
- A model from your LM Studio that llmfit's list does not have (label **from LM Studio**, or fetched for it) is no
  longer always dense: once TensorTailor has read your models folder, it gets the experts from the header of your own
  file, with the same formula, and My models names it under the list. LM Studio's size label "8x7B" now counts as
  8 × 7B, as llmfit counts that name (it was read as 7B) (`a0ce4d8`).
- A fetched model could disappear when two updates of the list ran at the same time (for example a fetch while the
  models of LM Studio were added): it counted as "merged into llmfit's list". The updates now run one after the other
  (`d4edfd5`).

## [2026.12.02] - 2026-12-02

Released as v2026.12.02 by the weekly run on its own (scheduled for Tuesday, started by GitHub early on Wednesday),
built from `6357d55` with all changes of 2026-11-27 and the Monday catalog of 2026-11-30 (22936 models).

### Changed

- The README pictures were taken again for the release (`fcab13d`).

### Added (after the release; in the next one)

- Help part **Reading a model file name**: a numbered example (`Qwen3.8-27B-Instruct-UD-Q4_K_M.gguf`) with a card
  per part, the weight sizes of F16 and Q4_K_M for 27B (54 GB and about 16.4 GB), and the other parts you may see
  (MoE `A95B`, i-quants, F16/BF16/F32, MXFP4, `mmproj`, split parts, `-GGUF`, MTP).
- Files tab: a **?** after each file name opens a list of what the parts of that name usually mean (read from the
  name only), with a link to the Help part. It has its own Help row. Test `tools/test-filename-parts.json`.

### Fixed (after the release; in the next one)

- Weekly catalog: a short GitHub error can no longer replace our catalog by llmfit's smaller one. Only "no catalog
  release yet" starts from llmfit's catalog; any other failure to read ours stops the run (3 tries). A run by hand
  with `fresh_start` is the way out for a damaged stored catalog.
- Weekly release: a GitHub error or a damaged weekly catalog stops the run instead of using llmfit's older list.
  When the release falls back to llmfit's catalog (none, or older than 8 days), the run shows a warning, and that
  fallback alone is no reason for a new release (`5e9f314`).
- Weekly release: when a new llmfit version cannot be switched to, built or checked, the run undoes the switch and
  releases the page with the llmfit it used before, with a warning, instead of failing every week. On an llmfit
  update, our weekly catalog must also pass the new version's own catalog tests (at least one test must run, also
  in the Monday catalog run), else the release uses llmfit's own catalog of that version (`130fca1`).

### Changed (after the release; in the next one)

- The README, the release text, the "Wrong fit" issue form and the build notes no longer claim "exactly the same
  answers as llmfit". They now say what is checked: the same fit list as native llmfit for four test PCs (fit, run
  mode, quantization, memory, speed, score and usable context per model) and, for a sample of models, the same speed
  in the model details;
  the compact list, the plan and the quantization ladder are only checked to run. A weekly release with our own
  catalog compares with a native build of the same browser copy; every push compares with the original llmfit.
- The engine follows llmfit v1.1.22. llmfit's hardware description gained a list of GPUs per cluster node; for one
  PC TensorTailor leaves it empty, as llmfit's own hardware override does. From now on the Monday catalog run uses
  the v1.1.22 scraper and its catalog tests (which now also expect Amazon's three Ergo checkpoints) (`7b20338`).
- A speed of a million tokens per second or more (a tiny test model in llmfit's v1.1.22 catalog has 8.9 million)
  now shows as `6.7M–8.9M` (from 10 million without a decimal, `10M–13M`), so it fits in the Speed column. My models
  and Similar models now write their speed ranges the same way as the list (`13k–17k`, `6.7M–8.9M`).
- MXFP8, a format that llmfit v1.1.22 knows, counts like Q8_0 (about the same size) in the LM Studio settings,
  My models, "Which file fits?" and the disk space for your best models; file names and searches read it, and Help explains it next to MXFP4. Before, it
  was counted like Q4_K_M, about half the memory. The full test round builds with llmfit v1.1.22's catalog.

## [2026.11.27] - 2026-11-27

### Added

- The search box takes an Ollama link (`ollama.com/<user>/<model>:<tag>`, `ollama.com/library/<model>:<tag>`, or an
  `ollama run` / `ollama pull` line). A web page cannot read ollama.com (it sends no CORS header), so TensorTailor
  looks for the same model on Hugging Face by name, with the Ollama user's own repos of that name first.
  `hf.co/<repo>:<quant>` is checked as that Hugging Face repo (`4b212f4`).

### Changed

- For a model that reads images, every GGUF copy in the Files tab says whether it has a vision projector: in the
  GGUF source list (one request per copy, once) and in Find GGUF copies (no extra request; the copies with one come
  first). The amber note under a copy without one offers the copies that have one, with **Use**; **Use** on a copy
  that is already in the source list picks it there (`7b5bd08`).
- Before you download a model that reads images, each model file in the Files tab says **+ vision projector** (the
  projector comes along) or **text only** (this copy has none), and Download of a text-only copy first asks whether
  you want it anyway (`5a7c7c6`).
- The Vision eye was about the original model only, so a top pick could show it while none of its GGUF copies can
  read images in LM Studio. When a search on Hugging Face finds no GGUF copy with a vision projector, the eye is now
  amber with a line through it ("Vision only in the original model") in the list, the top picks and the detail panel.
  TensorTailor checks this by itself for the three top picks and for the model you open (`17e8d05`).
- That eye was hard to see: it is now a filled amber box with a thick line through the eye, with the label
  **text only** next to it (the same label as on the files in Files), and the Help has its own line for it under
  Labels and icons (`6357d55`).

### Fixed

- A quant in the search (`Q4_K_M`, `IQ4_XS`, `UD-Q4_K_XL`, `Q8_0` …) no longer hides the model. Hugging Face searches
  repo names only, and most GGUF repos hold every quant as a file, so "Qwen 3.8 27B Uncensored Q4_K_M" missed
  `orcarouter/Qwen3.8-27B-Uncensored-GGUF`. The search now leaves the quant out (the line above the list says so), and
  the detail panel marks that file with **you searched** in Which file fits? and in Files (`4b212f4`).
- The page fits a page area of 1100 px (it needed 1180 px; below that its right edge was cut off). Below 1180 px
  the side bar is 248 px and the detail panel starts at 340 px, a remembered wider panel is limited again, and the four numbers in the
  panel get a little smaller. In such a narrow panel the Files tab gives each file two lines, so a name keeps its
  quant. The verdict tiles drop the word "hidden" when the list is narrow and never run off its edge, and "Runs, but
  slower" is no longer close to being cut off in a narrow list (`f03218a`).
- A model that reads images, downloaded from a GGUF copy without a vision projector (`mmproj`), gave no sign that
  LM Studio would use it for text only. The Files tab now shows an amber note for such a copy, and the Download
  message says so (`fdd5c0b`).
- **Find GGUF copies** listed repos without any GGUF file too (Hugging Face no longer applies `library=gguf`); it now
  asks with `filter=gguf` (`7b5bd08`).
- The button **Search Hugging Face for "…"** above the list ran out of its box for a long search in a narrow window;
  it now wraps (`6357d55`).

## [2026.11.26] - 2026-11-26

Released as v2026.11.26 (started by hand, the first release made by the new release job), with a fresh catalog of
22398 models.

### Changed

- The README pictures were taken again for the release (`e98725b`).

### Fixed

- The Monday catalog run stores its catalog. The first scheduled run (2026-11-23) skipped the store step, because its
  test `inputs.publish != false` is false when a run has no inputs; so release v2026.11.24 still used the catalog of
  2026-11-18 (`2aea836`).

### Security

- The catalog workflow now has two jobs: llmfit's scraper and checks run in a job that can only read the repository,
  and the job with the write token runs none of llmfit's code. It takes the result by its artifact ID (digest checked),
  checks with the SHA-256 and the file list that it arrived unchanged, and runs Python with `-I` (`2aea836`).
- The weekly release workflow now has two jobs as well: the build, llmfit's tests and the README pictures run in a job
  that can only read the repository. The job with the write token takes the page and a git bundle of the new commits
  by their artifact IDs, checks that the page arrived unchanged and that the commits only move the llmfit tag forward
  (with `Cargo.lock` pinned to the commit GitHub names for that tag) and refresh the README pictures, and then pushes
  them (with git hooks switched off) and publishes (`3b3f7e9`).
- The release job checks the whole `Cargo.lock` of an engine update, not only the llmfit line: every crate besides
  llmfit and our own must come from crates.io with a checksum, and none may move back to an older version within its
  semver line. It asks GitHub for the llmfit commit by its tag only (never a branch of the same name), allows exactly
  one README picture commit when there is no engine update, and accepts only the four known texts for the catalog
  line of the release notes.

## [2026.11.25] - 2026-11-25

### Added

- A What's new list: this changelog, linked from the top of the README; CONTRIBUTING.md and the pull request template
  ask for a line in it with every change (`f733b79`).

## [2026.11.24] - 2026-11-24

Released as v2026.11.24, the first weekly release that started by itself.

### Changed

- The engine follows llmfit v1.1.21 (`ed4b775`).
- The README pictures were taken again for the release (`eea2a70`).

## [2026.11.23] - 2026-11-23

### Fixed

- Input fields, lists, number boxes and both search boxes now have a border you can see (a contrast of at least 3 to 1,
  WCAG 1.4.11); on focus the border takes the accent colour (`a37b470`).

## [2026.11.21] - 2026-11-21

### Changed

- The page uses British spellings: "licence" and "About and licences" for the noun, "favourite" and "maths"; "catalog"
  and "quantization" stay, as in llmfit and Hugging Face (`5b0ec2d`, `d12562b`).
- Each test run starts its own browser, with its own profile folder and a port the browser chooses itself, so two test
  runs at the same time can no longer drive each other's browser (`1230eae`).

## [2026.11.19] - 2026-11-19

### Security

- Commands copied from the Run tab can no longer run code hidden in a file, repo or model name when you paste them into
  PowerShell: an unusual name goes in single quotes, and a name that cannot be made safe gets no command (`8123e34`).

## [2026.11.18] - 2026-11-18

Released as v2026.11.18.

### Added

- Import has a **Paste from clipboard** button (`9e3dd18`).

### Changed

- The README pictures were taken again for the release (`6f4d87f`).

### Fixed

- Detect in browser recognises built-in graphics (such as Intel UHD, Iris Xe and Radeon Graphics) as having no video
  memory of their own, knows Arc laptop cards and the Linux (Mesa) names, and explains plainly when the browser hides
  the name of the graphics (`930416d`, `2f0066f`).
- The Import PowerShell line says when it has copied the hardware text (and prints it when it cannot), and a wrong paste
  shows a red message in the window and changes nothing; before, "null" caused an error and "{}" said "Hardware
  imported" (`857dde1`).

## [2026.11.15] - 2026-11-15

### Security

- Every GitHub Action in the workflows is pinned to the commit of its release, and the tests include the check that the
  repository is ready to be public (`f80fb26`).

## [2026.11.14] - 2026-11-14

Released as v2026.11.13-3 and v2026.11.14.

### Added

- Issue forms for bugs, wrong estimates, ideas and accessibility, a pull request template, CONTRIBUTING.md and
  ACCESSIBILITY.md (`f9f465c`, `325e706`, `8cc2023`, `2be736c`, `4d048f1`, `1c7f9f7`).

### Changed

- Filters respond faster, and the page asks Hugging Face less often (`f78aaf6`).
- The README pictures were taken again for the releases (`b6c72d8`, `15e9895`).

### Fixed

- The detail panel shows the same speed as the list, including llmfit's own measured or calibrated value, and filling
  in missing KV cache data is faster (`c313923`).
- One fetched model the engine cannot read no longer erases all fetched models, saved hardware is checked before it is
  used, and a full browser storage or a file that is in use is explained in plain words (`ebb0fb4`).
- Measured speeds are shown, one file is never downloaded twice at the same time, and screen readers can use the line
  that sets the width of the detail panel (`d2a3ea0`).
- The size in a list row is no longer cut off, the list fits small laptop screens (1180 to 1300 px wide), the list
  works better with the keyboard and screen readers, and search also matches the name that is shown (`beff682`).
- Remove, Check again and Download again wait for a download of the same file, measured rows use llmfit's own speed
  range, and saved data is checked after loading; these were the confirmed points of two reviews (`9caa9a5`).
- The three CodeQL alerts in the test and build helpers are fixed; the page itself is unchanged (`4521c4d`).

## [2026.11.13] - 2026-11-13

Released as v2026.11.13 and v2026.11.13-2.

### Added

- The page explains words in model names, such as abliterated, Heretic and uncensored (`a89b13f`).
- SECURITY.md, no-warranty lines, and Dependabot updates for the GitHub Actions (`239d637`).

### Changed

- The Help matches the page again: outdated rows are corrected, things on screen that had no row now have one, and the
  wording is clearer, in the README too (`61a8cbf`, `f055f5f`, `52b251d`).
- Design fixes from a deep review, and a full screen review before going public: layout, words and search, colours and
  contrast, and final polish (`4c33f9f`, `a4b59ca`, `8af4ece`, `631118f`, `53c2b36`, `d0e441e`).
- The README download text is up to date, the Battle pictures use the full width, and the pictures were taken again for
  the releases (`46325aa`, `eaacab9`, `16f09b0`).

### Fixed

- The memory bar of CPU+GPU rows is drawn to scale, with visible orange stripes (`9bb8a56`).
- A model that won't fit shows no speed, the hardware fields keep what you type, a damaged joined download is joined
  again or removed so it never stays in LM Studio's folder, and C and W do nothing when no model is chosen (`e0cb8bb`).
- The Load window asks LM Studio first and never unloads a model it did not show, "What if I upgrade?" is named where
  it changes the answer, Show finds a model the filters hide, and Battle names a tie (`81dbf44`).
- A download remembers its folder, Download again asks Hugging Face for the newest size and SHA-256, the Tools menu
  works with the arrow keys, and the build stops when llmfit's tag has moved (`962cc8d`).
- Column heads sit exactly above their columns, and nothing runs over the edge of a cell (`701a0bd`).

### Security

- In the workflows, only the steps that need the write token get it, third-party actions are pinned to a commit, and a
  release points at exactly the commit it was built from (`b6b726d`).

## [2026.11.12] - 2026-11-12

Released as v2026.11.12, v2026.11.12-2 and v2026.11.12-3.

### Added

- A "size uncertain" label for compressed repos that are not GGUF (`167bd6c`).
- The page shows its version, and release titles follow the tag (`977fe8a`).
- The weekly release takes new README pictures, waits longer for Chrome and tries the pictures twice (`197568a`,
  `3041074`).

### Changed

- Top picks starts closed, so more model rows are in view, and My models shows numbered steps and a **Try again**
  button when LM Studio is off (`b2356b5`).
- The style code was tidied up into one set of tokens (the page looks the same), the page is calmer without ALL-CAPS
  labels, and it fits a 1366 px screen (`6369007`, `916d4cd`, `14aa749`).
- The README covers downloads, Detect and Import, privacy, release dates and the Files tab, with new pictures
  (`242f76f`, `648bcde`, `3b9be12`, `68fbe41`).

### Fixed

- Fixes from a review: the KV cache maths is corrected, text is no longer clipped in a narrow list, and the page stays
  in step with LM Studio (`2543a2c`).
- The target speed comes from the route speeds, and LM Studio rows get no made-up Hugging Face links (`39acf1b`).
- My models shows the speed of your own file, and Similar finds LM Studio rows named after their repo (`85d109d`).
- The release date is that of the exact repo, not of its newest re-upload (`bdf0d9d`).
- Downloads offer Download again after a SHA-256 mismatch and check the parts first (`fb16395`).
- Memory labels keep their numbers in a narrow list and say VRAM again (`52f885e`).
- No config.json requests for GGUF-only repos, and a busy Hugging Face is tried again (`5514962`).
- Hardware Import reads the real VRAM and LM Studio's drive, and Detect keeps the CPU cores (`eb2c835`).
- The Run tab commands follow the settings card, and the Load button in the header works from any engine (`50571b6`).
- With another KV cache choice, the Overview numbers and the verdict agree (`61e705d`).
- A context of 1,048,576 shows as 1M, short names such as phi-4 match their LM Studio model, and a failed gated check
  waits 10 minutes before it is tried again (`7ba1193`).
- My models matches files by name first, keeps its links right, and Measure never loads a model (`523fb53`).
- Clearer texts for privacy, the catalog count, the upgrade lines and Llama 3.2 Vision (`9ea5fec`).

### Security

- Values from a GGUF header are always treated as data, never as HTML (`f9baf7c`).

## [2026.11.11] - 2026-11-11

### Added

- A Tools menu in the header, and a slightly larger type scale (`c63959a`).
- My models takes its best setting from llmfit's planner, as the Run tab does (`73ddd7c`).
- Run it on this PC names your own LM Studio file first (`b7981bc`).
- The exact KV cache from your GGUF headers, also for llmfit rows without layer data (`ca704df`, `653e78a`, `387d5e2`).
- The chosen model stands out in the list (`fc618f9`).
- TensorTailor asks Hugging Face whether a model is really gated; every build carries Hugging Face's list of gated
  models, and the **No token needed** filter hides them (`b4b1a9c`, `e3c6a68`).
- My models shows when a model file has a newer version on Hugging Face, groups similar models with their disk space,
  and measures the real speed next to the estimate (`ad76b6c`, `01b4003`, `4139f60`).
- A key button in the header opens the Hugging Face token window, and the Plan tab is written in plain words
  (`88ef8b8`).

### Changed

- A new design for the whole page, from the basic colours and shapes to the header, sidebar, model list, detail panel,
  My models, Battle, Downloads, the empty and loading states, the Tools menu and Help (`b5e79fa`, `ab65ec4`,
  `6fadb7e`, `ae58ec3`, `0e80120`).
- A calmer Files tab, and an Overview without a second verdict, with a short introduction to Run (`149c333`,
  `802ff18`).
- The Help has one row per label, icon and filter; the tests were repaired, with new README pictures (`6cabbc7`,
  `90372c2`, `ba50abf`).

### Removed

- llmfit's benchmark cache from localmaxxing.com is left out of the build, because its terms give no licence for the
  data (`06f352b`).

## [2026.11.10] - 2026-11-10

The first version: the design, llmfit's engine in the browser, and the page with its first tools.

### Added

- The design mock-ups, research and plan (`b8cb039`, `5e82856`, `47cdea1`, `8adf352`).
- llmfit's engine as WebAssembly, checked against the native program, with the browser's clock and randomness, and with
  RAM and GPU speed passed in instead of measured (`c50736f`, `41c0ede`, `4dd521b`, `2e1567f`, `763fd92`).
- Fast list rows, model details, the planner and the quant ladder from the engine, and a build script for the single
  page (`10ef70a`, `fbee52f`).
- The TensorTailor page, with the engine in a Web Worker (`dc82e3a`).
- Icons and filters for vision, tool use and reasoning, file sizes in MB, and Ollama's helper files hidden (`61592ad`).
- New models fetched live from Hugging Face through llmfit's own conversion, and a live check of any pasted link
  (`b2478ec`, `2ddd3de`).
- A real Download button with crash-safe resume, checked with a SHA-256 read back from disk; a vision model brings its
  vision projector along (`ee1e28f`, `55a849b`, `33b7488`, `5834b7e`).
- Hover explanations, a Help window and a Legend, and the right memory for MoE offload (`995ac13`).
- Search by publisher, a line that shows what the filters hide, and a search on Hugging Face (`254c18d`).
- MTP support from the GGUF header, config.json or the name, with MTP on or off in My models (`dc8a2f4`).
- Hover texts for every label in the list, with the licence name (`764a972`).
- LM Studio load settings for this PC in the Run tab, and a button that loads the model in LM Studio with them
  (`d9c6609`, `8b54366`).
- Arch and Params columns in My models, with LM Studio's bundled embedding model marked (`a480586`).
- My models reads the GGUF headers of your own model files, with the same favourite stars (`7a1a110`).
- Every LM Studio model shows up in Models, also the ones llmfit's list lacks (`2b8f8c4`).
- The choices on the left are kept after a reload (`b086fb1`).
- Top picks for this PC, and keyboard and screen-reader improvements (`403c2fc`, `1d0ff02`).
- The MIT licence, and third-party notices made by cargo-about at every build (`ad00e6a`).
- A weekly release that follows new llmfit tags, and a weekly model catalog made with llmfit's own scraper, which the
  release uses when it is fresh (`0818403`, `3031635`, `1b590d4`).

### Changed

- Polish from a review of the screens: contrast, scrollbars, aligned columns, clearer tiles, one clear answer in the
  detail panel, and a calmer left panel with visible active filters (`c844a34`, `054f1d7`, `9434b16`).
- A README for users first, with pictures in light and dark; neutral examples instead of personal paths; the page test
  kept in the repo and the work notes kept out of it (`7849d0a`, `5037589`, `89c1a27`, `4707100`, `8d8ce72`,
  `1d8dc02`).
- Notes on the progress and on the first weekly runs (`c8ed708`, `6dce283`, `ad2ab14`, `fdaab67`, `daa2577`).
- The GitHub Actions moved to their v7 versions on Node 24 (`f47fe07`).

### Fixed

- A GGUF repo is its own file source, and the Files tab loads the file list by itself (`1a908ab`).
- Only fetched models that llmfit analyses can be opened; the page explains the others (`f145cc2`).
- The catalog run takes out rows llmfit cannot read before its checks (`ca41cfd`).
- No config.json request for gated models without a token (`9e9f3a5`).
- A download whose rename fails no longer says plain Done, parts are joined under their real name, and an old .tt-tmp
  file is copied when the browser refuses the rename (`4dd1cd8`, `78b3a6e`).
- LM Studio quants that llmfit does not know (Q4_K_S, IQ4_XS) count as the nearest one, and your own model files match
  within a small size difference (`a84e58a`, `4284fe9`).
- Plain names in the third-party notices, and where the crate sources are (`1988bc2`).
