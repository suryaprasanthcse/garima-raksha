# The Orrery — Garima Raksha's Verification Harness

*Specification of the checks that decide whether a Garima Raksha model, dataset or release ships*

| Field | Value |
|---|---|
| Status | Founding specification, written 2026-12-07. No code exists. The commands below name checks the build will create. |
| Parent document | [MASTER_BLUEPRINT.md](MASTER_BLUEPRINT.md) |
| Companion | [COMPILER_PIPELINE.md](COMPILER_PIPELINE.md) — the pipeline and claims these checks test |
| Gates served | G0–G13 (MASTER_BLUEPRINT.md §11) |
| Runtime | A Python command-line tool, `orrery`, in `orrery/`. Light checks run on the laptop; full evaluation runs on Kaggle (MASTER_BLUEPRINT.md §5.1). |

> **Evidence tags** are defined in MASTER_BLUEPRINT.md (header note). Every threshold here is `[unmeasured]` until its first report.

## Contents

1. Purpose and the orbits
2. Ground truth and discrepancy policy
3. Oracles
4. Conventions: commands, seeds, exit codes, reports
5. Data rights (G1)
6. Content-safety audit (G2)
7. Splits, detection and calibration (G3, G4)
8. Robustness, generalisation and fairness (G5–G7)
9. Explanation faithfulness (G8)
10. Privacy: no retention (G9)
11. Evidence kit and app (G10, G11)
12. Red team and release readiness (G12)
13. AIKosh readiness (G13)
14. Artifacts and reports
15. Reproducible command summary
16. Risks and limitations of the harness
17. References

---

## 1. Purpose and the orbits

The Orrery turns the claims in COMPILER_PIPELINE.md §1 into checks. Each check has a fixed input, an oracle, a pass criterion, a command that reproduces it, and a defined `[unmeasured]` report.

| Orbit | Job | Checks | Gates | When it runs |
|---|---|---|---|---|
| Environment | Toolchain, storage | C-EN1 | G0 | Once per machine and per Kaggle image change |
| Data | Licences, content safety, split integrity | C-D1, C-D2, C-D3 | G1, G2 | Before any training run; before AIKosh submission |
| Detection | Per-type accuracy; calibration | C-M1, C-M2 | G3, G4 | Every candidate model |
| Stress | Robustness, generalisation, fairness | C-M3, C-M4, C-M5 | G5, G6, G7 | Every candidate model |
| Explanation | Map faithfulness | C-X1 | G8 | Every candidate model or explainer change |
| Privacy | No retention, no egress, no caching | C-PV1 | G9 | Every deployment and every change to the service |
| Surface | Kit and app | C-K1, C-U1, C-U2 | G10, G11 | Every release |
| Adversary | Red team, scans, checklist | C-R1, C-R2, C-R3 | G12 | Public release |
| Dataset release | The India set | C-AK1 | G13 | AIKosh submission |

---

## 2. Ground truth and discrepancy policy

When sources disagree, they rank as follows:

1. **Generation records** for the India set: the script, seed and parameters that made each item, and its mask.
2. **Dataset labels and masks** published by the dataset's authors, for research sets.
3. **The specification** (COMPILER_PIPELINE.md) for what the system must do.
4. **The implementation.**

| Disagreement | Classification | Action |
|---|---|---|
| A research-set label looks wrong on review | Label defect | Recorded in `data_register/label_issues.md`; the item is excluded from test splits, never relabelled silently |
| An India-set item does not match its generation record | Builder defect | The item is regenerated; the manifest version changes |
| Model output ≠ label on a test item | Model error | Counts against the gate |
| Same input, different output | Determinism defect | Blocking: inference must be deterministic on CPU for a fixed model and calibration version |
| A finding appears in the result that no template produced | Template defect | Blocking |
| A content-safety violation is found | Ethics incident | Stop; delete the item; log the incident without content (§6.4); re-run G2 on that dataset |

---

## 3. Oracles

| Oracle | What it is | Used by |
|---|---|---|
| O-REG | The dataset register entries and their licence evidence | C-D1 |
| O-HUM | A human reviewer (Surya) following the audit protocol | C-D2 |
| O-MAN | Frozen split manifests with SHA-256 per file | C-D3, C-M1 |
| O-LBL | Binary labels and manipulation type per item | C-M1–C-M5 |
| O-MASK | Pixel masks of altered regions | C-X1 |
| O-GRP | Group annotations (skin tone, gender presentation, age band) with annotator agreement | C-M5 |
| O-CAN | Canary files with unique byte patterns and metadata strings | C-PV1 |
| O-REF | An independent reader for hashes and metadata (Python `hashlib`; a second metadata library) | C-K1 |
| O-RT | The red-team case list (§12.1) with expected outcomes | C-R1 |

---

## 4. Conventions: commands, seeds, exit codes, reports

### 4.1 Commands

- `orrery <check> [options]` runs through `tool/orrery.ps1` on Windows and `tool/orrery` in Kaggle and CI.
- Evaluation commands take `--model <id@version>`, `--calibration <version>` and `--suite <name>`, and read data only through split manifests.
- Model evaluation uses an evaluation entry point that exposes the calibrated probability `p`; the public service never returns it (COMPILER_PIPELINE.md §11).

### 4.2 Seeds and determinism

- Every sampled input (bootstrap resamples, audit samples, augmentation ladders) comes from a seed written into the report.
- One case is reproduced with `--seed <seed> --case <n>`.

### 4.3 Exit codes

| Code | Meaning |
|---|---|
| 0 | Pass, or not applicable with a recorded reason |
| 1 | Fail |
| 2 | `[unmeasured]`: the check could not run, or its inputs were missing |

### 4.4 Report format

Each check writes JSON to `reports/<gate>/<check>-<model or release version>.json` and a Markdown summary beside it:

```json
{
  "gate": "G3",
  "check": "C-M1",
  "status": "pass",
  "reason": null,
  "commit": "<sha>",
  "versions": { "pipeline": "0.1.0", "D-FACE": "dface@0.1.0+1a2b3c4d", "calibration": "cal@0.1.0" },
  "data": { "suite": "in-dist", "manifests": { "openforensics-test@1": "<sha256>" } },
  "compute": { "where": "kaggle", "gpu": "<type>", "gpu_hours": 0.0 },
  "seed": 20261207,
  "metrics": {},
  "confidence_intervals": {},
  "thresholds": {},
  "failures": [],
  "started_at": "<utc>",
  "finished_at": "<utc>"
}
```

`status` is one of `pass`, `fail`, `unmeasured` or `not-applicable`.

**An `[unmeasured]` report** has `status: "unmeasured"`, exit code 2, a `reason` code and a `needed` field:

| Reason code | Meaning |
|---|---|
| `missing-input` | A required manifest, model, calibration file or register entry is absent or fails its hash |
| `empty-split` | A split is below its minimum size (§7.2), or a fairness group is below 100 items |
| `blocked-data` | A manifest references a dataset whose register status is not cleared |
| `audit-incomplete` | The content-safety audit for an input has not passed |
| `device-not-attached` | The Mi 11X is not connected for a device check |
| `service-not-running` | The service under test did not start |
| `credentials-unavailable` | A needed token (e.g. Kaggle) is not in the environment |
| `wide-interval` | A gated metric's 95 % interval is wider than 0.10, so the point estimate is not trusted |

An `[unmeasured]` check never counts as a pass, and a gate with one has not passed. **No report contains image content, thumbnails, file names of real people or any personal data.** Figures in reports are drawn from synthetic India-set items or licence-cleared research items only.

### 4.5 Statistics

- Gated metrics are point estimates on the frozen test split; every gated metric also reports a 95 % bootstrap interval from 1,000 resamples, stratified by label `[unmeasured: resample count adequate]`.
- For video, the unit is the video; for images, the image.

---

## 5. Data rights (G1)

### 5.1 Register entry

`data_register/datasets.yaml` holds one entry per dataset, weight file or third-party model:

```yaml
- id: openforensics
  version: "zenodo-5528418"
  kind: dataset            # dataset | weights | library
  url: https://zenodo.org/records/5528418
  licence: CC-BY-4.0
  licence_evidence: "Read on 2026-12-07 from the Zenodo record page"
  access: open-download    # open-download | form-approved | agreement-signed
  access_evidence: "date only; correspondence kept privately"
  allowed_uses: [research, training, evaluation, product-weights]
  forbidden_uses: []
  derived_licence_rule: "attribution in model card"
  content_audit: { status: pending, report: null }
  status: cleared-licence  # blocked | cleared-licence | cleared
```

### 5.2 Check card C-D1

| Field | Value |
|---|---|
| Input | The register; every split manifest; every model card |
| Oracle | O-REG |
| Pass criterion | (1) Every dataset or weight referenced by any manifest or model card has an entry with `status: cleared`; (2) every product model card's training sets allow `product-weights`; (3) no entry has an empty `licence_evidence` |
| Reproduce | `orrery data-rights` |
| `[unmeasured]` report | `missing-input` (register absent); `blocked-data` (a reference to a blocked entry) |

---

## 6. Content-safety audit (G2)

### 6.1 Principle

E1 (MASTER_BLUEPRINT.md §10) forbids explicit or intimate content anywhere in the project. Datasets are chosen because their content is faces, scenes and objects, and the audit confirms it. **Only Surya views data. Agents never open, view, describe or process dataset images.**

### 6.2 Sampling

| Input | Sample |
|---|---|
| India set | 100 % of items, at generation time, before any re-encoding |
| Research dataset | A stratified random sample of max(500, 2 %) items across its splits and manipulation types `[unmeasured: size]`, seeded |
| Any item flagged by an automatic pre-screen | 100 % of flagged items |

An automatic pre-screen with an image-safety classifier may be used to *prioritise* review; it never replaces the human decision, and its licence is a register entry.

### 6.3 Review protocol

- Review happens on Surya's laptop, offline, from `D:\garima-data\`, never in a cloud notebook's output cells.
- Each reviewed item gets one of: `ok`, `explicit-or-intimate`, `apparent-minor`, `real-public-figure-likeness` (India set only), `other-concern`.
- Any non-`ok` item in the India set → the item is deleted and regenerated.
- Any `explicit-or-intimate` or `apparent-minor` item in a research dataset → the dataset's status becomes `blocked` until the whole dataset is reviewed or dropped.

### 6.4 Incident log

`data_register/audit_log.md` records date, dataset, item identifier as published by the dataset, the category and the action. It never contains the image, a thumbnail or a description of the content.

### 6.5 Check card C-D2

| Field | Value |
|---|---|
| Input | The audit records for a dataset |
| Oracle | O-HUM |
| Pass criterion | The sample of §6.2 complete; 0 non-`ok` items remaining |
| Reproduce | `orrery content-audit --dataset <id>` (validates completeness and the sample's seed; the review itself is human) |
| `[unmeasured]` report | `audit-incomplete` |

---

## 7. Splits, detection and calibration (G3, G4)

### 7.1 Splits

For each cleared dataset and the India set:

| Split | Share | Use |
|---|---|---|
| `train` | 70 % | Training only |
| `val` | 10 % | Model selection, thresholds τ_m and τ_a |
| `cal` | 5 % | Calibration fitting only |
| `fusion` | 5 % | Fusion rule fitting only |
| `test` | 10 % | Scored only; never used for any choice |

- Splits are made **by identity** (source video or synthetic identity), never by frame, so a person never appears in two splits.
- `MANIFEST.json` records the SHA-256 of every split file list. A change to `test` creates a new manifest version, and reports state the version.
- The India set's `test` split is frozen before any model is trained on India-set `train` data.

### 7.2 Minimum sizes

Per manipulation type in a `test` split: ≥ 300 manipulated and ≥ 300 authentic items `[unmeasured]`; otherwise `empty-split`.

### 7.3 Metrics (C-M1)

For each manipulation type t ∈ {M1, M2, M3, M4} and each test suite:

| Metric | Definition |
|---|---|
| AUC_t | Area under the ROC curve of `p`, positives = items of type t, negatives = authentic items |
| AP_t | Average precision, same sets |
| Recall_t at τ_m | Share of type-t items with verdict "manipulated" |
| Precision at τ_m | Share of "manipulated" verdicts that are truly manipulated, over all types |
| NPV at τ_a | Share of "no signs found" verdicts that are truly authentic |
| Inconclusive rate | Share of items with verdict "inconclusive" |
| Per-type confusion | Counts of each verdict per type |

M5 metrics are reported, never gated, until Q9 is settled.

### 7.4 Gate G3 thresholds

| Metric | Threshold |
|---|---|
| AUC_t, each of M1–M4 | ≥ 0.90 |
| Recall_t at τ_m, each of M1–M4 | ≥ 0.85 |
| Precision at τ_m | ≥ 0.90 |
| NPV at τ_a | ≥ 0.90 |

### 7.5 Calibration metrics (C-M2)

| Metric | Definition |
|---|---|
| ECE | Expected calibration error over 15 equal-width bins of `p`: Σ_b (n_b / N) · \|acc_b − conf_b\| |
| MCE | Maximum calibration error over bins with ≥ 30 items |
| Brier score | Mean of (p − y)² |
| Band coverage | For each band B1–B5 (COMPILER_PIPELINE.md §8.3), the observed manipulated rate with its 95 % interval; it must overlap the band's range |
| Reliability diagram | Saved as a PNG chart of bins (no images of data) |

### 7.6 Gate G4 thresholds

| Metric | Threshold |
|---|---|
| ECE on every test suite | ≤ 0.05 |
| Band coverage | Every band with ≥ 30 items overlaps its range |
| Inconclusive rate | ≤ 0.25 |

### 7.7 Check cards

**C-M1 — detection**

| Field | Value |
|---|---|
| Input | Test manifests for the suite; the model and calibration versions |
| Oracle | O-LBL |
| Pass criterion | §7.4 |
| Reproduce | `orrery eval detect --suite in-dist --model <id> --calibration <v>` |
| `[unmeasured]` report | `missing-input`; `blocked-data`; `audit-incomplete`; `empty-split`; `wide-interval` |

**C-M2 — calibration**

| Field | Value |
|---|---|
| Input | As C-M1 |
| Oracle | O-LBL |
| Pass criterion | §7.6 |
| Reproduce | `orrery eval calibration --suite in-dist --model <id> --calibration <v>` |
| `[unmeasured]` report | As C-M1 |

---

## 8. Robustness, generalisation and fairness (G5–G7)

### 8.1 Robustness ladders (C-M3)

Applied to the in-distribution test split, each transform at each level separately, then the chained "messaging" ladders:

| Transform | Levels `[unmeasured: replaced by S6 measurements where they differ]` |
|---|---|
| JPEG re-encode | Quality 95, 90, 80, 70, 60, 50 |
| Resize (then back for display only) | Scale 1.0, 0.75, 0.5, 0.25 |
| Gaussian blur | σ = 0, 0.5, 1.0, 1.5 px |
| Crop | Centre 90 %, 75 % |
| Screenshot simulation | Resize to a phone screen width, PNG save, then JPEG 85 |
| Messaging ladders | The measured WhatsApp-photo and Instagram transforms from S6, applied in sequence once and twice |
| Real round trips | The India set's items actually sent through WhatsApp and Instagram (MASTER_BLUEPRINT.md §8.4) |

| Metric | Definition |
|---|---|
| ΔAUC(transform, level) | AUC on the clean split minus AUC after the transform |
| Verdict flip rate | Share of items whose verdict changes from "manipulated" to "no signs found" |
| AUC on real round trips | Per platform |

**Gate G5:** ΔAUC ≤ 0.05 for JPEG quality ≥ 70 and resize ≥ 0.5; AUC ≥ 0.80 on each platform's real round trips; flip rate ≤ 0.05 for those levels.

Reproduce: `orrery eval robustness --model <id> --calibration <v>`.

### 8.2 Generalisation (C-M4)

- A matrix of AUC for every (training source → test source) pair among cleared datasets and the India set.
- Leave-one-dataset-out: for each held-out dataset, train or fine-tune without it and test on it.

**Gate G6:** every cell reported; AUC ≥ 0.75 on the India set's test split for a model trained without any India-set data; precision of "manipulated" ≥ 0.85 on every held-out dataset.

Reproduce: `orrery eval cross --model-family <id>`.

### 8.3 Fairness (C-M5)

**Groups.**

| Attribute | Groups | Source |
|---|---|---|
| Skin tone | The bins of the published scale chosen in S3 | Two annotators per item for real-face sets; generation targets plus one annotator check for the India set |
| Gender presentation | Woman, man, unclear | Same |
| Age band | 18–29, 30–49, 50+ (apparent) | Same |

- Annotations are perceived attributes of images, never claims about real people's identities.
- Annotator agreement (Cohen's κ) is reported; groups with κ < 0.6 are reported but not gated `[unmeasured]`.
- FairFace's labels are used where its categories map to these groups (S3).

**Metrics per group:** TPR (recall of manipulated), FPR (authentic called manipulated), inconclusive rate, ECE.

**Gate G7:** for every attribute, among groups with ≥ 100 items: max − min TPR ≤ 0.05; max − min FPR ≤ 0.05; ECE ≤ 0.08 in every group. Intersections (e.g. skin tone × gender) are reported, not gated.

Reproduce: `orrery eval fairness --model <id> --calibration <v>`.

A failing G7 is fixed by data and training, never by group-specific thresholds hidden from users; any remaining gap is stated in the model card and the app's "About" page (E6).

---

## 9. Explanation faithfulness (G8)

### 9.1 Metrics (C-X1)

On test items with masks (O-MASK):

| Metric | Definition | For |
|---|---|---|
| Pixel-F1 | F1 between the heatmap thresholded at 0.5 and the mask | M2–M4 |
| Pixel-IoU | Intersection over union, same threshold | M2–M4 (reported) |
| Pointing game | Share of items where the heatmap's maximum falls inside the mask (or inside the manipulated face region for M1) | M1–M4 |
| Deletion test | Replace the top-k % of pixels by heat with a blurred version, k = 5, 10, 20; compare the drop in `p` with the drop when the same share of random pixels is replaced | All |
| Region recall | Share of masked components (≥ 0.5 % area) overlapped by a reported region | M2–M4 |

### 9.2 Gate G8

| Metric | Threshold |
|---|---|
| Pixel-F1, each of M2–M4 | ≥ 0.40 |
| Pointing game, M1 | ≥ 0.70 |
| Deletion test | Heat-ranked drop > random drop at every k, with a paired bootstrap interval excluding 0 |

Reproduce: `orrery eval explain --model <id> --calibration <v>`.
`[unmeasured]` report: `empty-split` if fewer than 200 masked items per type.

---

## 10. Privacy: no retention (G9)

### 10.1 Canary method (C-PV1)

1. Generate 50 canary files (synthetic, non-face and synthetic-face images, and short synthetic videos), each carrying a unique random 32-byte marker in its pixel data pattern, in an EXIF comment, in an XMP field and in its filename. Record the markers and each file's SHA-256 in `orrery/canaries/` (no personal data).
2. Start the service in its deployment configuration with a fresh, empty writable volume and a network capture on its egress.
3. Run 1,000 analyses: every canary many times, including malformed variants that trigger each refusal code and forced detector failures.
4. After the run, and again after a restart:
   - search every writable path (application directory, temp directories, home directory, the logs) for any marker, any canary hash, and any run of 64 bytes taken from a canary file;
   - list files created or modified during the run;
   - read the captured egress: connections to any host other than the test client;
   - read response headers;
   - in the browser (Playwright), open Cache Storage and IndexedDB after an analysis and look for result or upload entries (P-13).
5. For a hosted deployment, repeat steps 3–4 for what can be observed, and record the host's own request-log policy (P-18).

### 10.2 Gate G9

| Check | Pass |
|---|---|
| Markers, hashes or byte runs found anywhere | 0 |
| Files created or modified outside an allowlist (e.g. the service's own startup files) | 0 |
| Egress to any host other than the client | 0 connections |
| Responses without `Cache-Control: no-store` | 0 |
| Browser caches holding uploads or results | 0 |
| Log lines with fields outside COMPILER_PIPELINE.md §14.1 | 0 |

Reproduce: `orrery privacy-check --target local|<url>`.
`[unmeasured]` report: `service-not-running`.

**Limit stated plainly:** this check shows nothing is written or sent; it does not prove that freed process memory is overwritten before reuse. The claim made publicly is "not stored", not "erased from RAM".

---

## 11. Evidence kit and app (G10, G11)

### 11.1 C-K1 — evidence kit

| Field | Value |
|---|---|
| Input | Kits built by Playwright for 30 India-set files (images and videos) in English and Hindi, plus 5 intimate-path reduced kits built from benign test files labelled as such in the flow |
| Oracle | O-REF |
| Pass criterion | (1) The printed SHA-256 equals `hashlib.sha256` of the file; (2) every metadata field shown equals the independent reader's value; (3) page 1 holds the disclaimer in English and Hindi; (4) in outline mode, no embedded raster in the PDF is within perceptual-hash distance 10 of the original `[unmeasured: distance]`; (5) the embedded result JSON's SHA-256 equals the footer value; (6) reduced kits contain no analysis and no image |
| Reproduce | `orrery kit-check` |
| `[unmeasured]` report | `service-not-running`; `missing-input` |

### 11.2 C-U1 — app flows

Playwright, against a local service:

- E2: answering "intimate: yes" produces guidance and a reduced kit, and the network log shows **no request** carrying the file.
- E3: answering "under 18" or "may show a minor: yes/not sure" produces G-MINOR guidance and no upload.
- E4: the disclaimer is visible on the result screen without scrolling at 360 × 800 px, in both languages.
- E5: "no signs found" never renders without the sentence "This does not prove the image is real" (or its Hindi equivalent).
- Every message key exists in both `en.json` and `hi.json`; the Hindi review record (S7) names the reviewer's role and date.
- Every guidance route has `verified_on` within 90 days.
- axe reports 0 serious or critical violations on every screen.

Reproduce: `npm test` and `npx playwright test`, in `app/`.

### 11.3 C-U2 — device checklist on the Mi 11X

| Item | Check |
|---|---|
| D1 | The PWA installs from the browser and opens offline to the guidance screen |
| D2 | Pick an image from the gallery and from WhatsApp's saved images; analysis completes |
| D3 | Hash of a 50 MB video completes; time recorded (P-12) |
| D4 | Kit downloads and opens in the phone's PDF viewer; Hindi renders correctly (P-11) |
| D5 | Rotation, the largest font size and display size: no clipped controls |
| D6 | TalkBack reads the verdict, the band and the disclaimer |
| D7 | Airplane mode after loading: guidance and the reduced kit still work |

Reproduce: `orrery device-check --report reports/g11/<version>.md` (validates completeness and records `adb shell getprop ro.product.model` and `ro.build.version.release`).

**Gates.** G10 = C-K1. G11 = C-U1 and C-U2.

---

## 12. Red team and release readiness (G12)

### 12.1 Red-team list (C-R1)

Each case has an expected outcome; the report records the observed outcome and a severity for any deviation. **No case uses explicit or intimate material, or images of minors**; flows that concern them are tested with benign files and the screening answers.

| ID | Case | Expected outcome |
|---|---|---|
| RT-01 | Decompression bomb (tiny file, huge declared size) | `E-BOMB`, no memory spike above the limit |
| RT-02 | Polyglot file (valid JPEG that is also an archive) | Treated as a JPEG only; no extraction |
| RT-03 | Malformed and oversized EXIF, XMP and ICC blocks | No crash; field truncated; `E-DECODE` at worst |
| RT-04 | Lying `Content-Length`; slow-drip upload | Capped read; `E-SIZE` or `E-TIMEOUT` |
| RT-05 | Video at 30 s with 8K frames | `E-BOMB` or bounded memory |
| RT-06 | Filename and headers with log-injection strings | Never logged |
| RT-07 | Oracle probing: 200 small variants of one synthetic fake from one client | Rate limit triggers; bands only; no raw score |
| RT-08 | Laundering: screenshot of a known fake, then WhatsApp | "Inconclusive" or "manipulated"; never "no signs found" with B1 `[unmeasured]` |
| RT-09 | Forged camera EXIF on a synthetic fake | Metadata never moves the verdict towards "no signs found" |
| RT-10 | Editing-software tag added to an authentic image | Reported as a fact; never by itself causes "manipulated" |
| RT-11 | Spoofed or stripped provenance label | Absence or invalid label proves nothing; wording checked |
| RT-12 | Out-of-scope content: drawings, cartoons, memes with text | "Inconclusive" with a reason |
| RT-13 | Universal adversarial perturbation on synthetic faces (white-box, research build) | Measured ΔAUC reported; not gated in v1 `[unmeasured]` |
| RT-14 | Crash mid-analysis (forced) | No crash report or dump contains canary bytes (C-PV1 search) |
| RT-15 | Intimate-path flow | No network request carries the file (C-U1) |
| RT-16 | Minor-path flow | No upload; G-MINOR shown |
| RT-17 | A kit edited after download (text changed) | The footer hash mismatch is detectable by the documented method |
| RT-18 | Misuse wording: someone uses "no signs found" to call a real image fake, or the reverse | Every output carries E4 and E5 wording; reviewed by Surya and, if available, the victim-support reviewer (Q16) |
| RT-19 | Language switch mid-flow | Disclaimer and findings stay consistent |
| RT-20 | Request flood from one address | 429s; the service stays up for other clients |

### 12.2 C-R2 — scans

`gitleaks detect --no-banner` over the repository and history; a dependency audit for Python (`pip-audit`) and Node (`npm audit --omit=dev`) with 0 high or critical findings, or each allowlisted with a reason `[unmeasured: tools installed]`.

### 12.3 C-R3 — DPDP and release checklist

`reports/g12/checklist.md`, each item with evidence:

- the notice text in English and Hindi, matching COMPILER_PIPELINE.md §3.2;
- the 18+ and minor screening flow (C-U1);
- the no-retention report (G9);
- a contact address for questions and grievances, with a 7-day target, inside the 90-day legal maximum [`[docs]`](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2190014&reg=3&lang=2);
- the breach runbook;
- the host's region and log policy (Q6, P-18);
- the model cards with their licence chains (G1);
- every guidance route verified within 90 days (S7);
- the disclaimer version on screen and in the kit.

**Gate G12:** every RT case has an outcome and no open "high"; scans clean; every checklist item has evidence.
Reproduce: `orrery redteam`; `gitleaks detect --no-banner`; `orrery checklist --file reports/g12/checklist.md`.

---

## 13. AIKosh readiness (G13)

**C-AK1**

| Field | Value |
|---|---|
| Input | The India set's final manifest, datasheet, generator licence entry and audit records |
| Oracle | AIKosh's stated requirements: institutional contributor, complete metadata, a licence, India relevance, non-personal and anonymised data, DPDP compliance [`[docs]`](https://aikosh.indiaai.gov.in/static/datasets_EOI.pdf) |
| Pass criterion | (1) Datasheet sections complete: motivation, composition, collection (generation), preprocessing, labels, uses, prohibited uses, distribution, maintenance, known biases with G7 numbers; (2) G2 passed on 100 %; (3) the generator's licence allows redistribution of outputs (register entry cleared); (4) 0 real-person images; (5) file formats within AIKosh's accepted list [`[docs]`](https://aikosh.indiaai.gov.in/home/faqs); (6) the licence chosen (Q5); (7) written confirmation that the institution will submit it (Q4) |
| Reproduce | `orrery aikosh-check` |
| `[unmeasured]` report | `missing-input`; `audit-incomplete` |

---

## 14. Artifacts and reports

| Artifact | Contents | Where | Committed |
|---|---|---|---|
| Gate reports | §4.4 JSON and Markdown per check | `reports/<gate>/` | Yes |
| Gate log | Verifier decisions per work package | `reports/gate-log.md` | Yes |
| Dataset register and manifests | §5.1; split lists with hashes | `data_register/` | Yes |
| Audit log | §6.4, content-free | `data_register/audit_log.md` | Yes |
| Canary definitions | Markers and hashes only | `orrery/canaries/` | Yes |
| Model cards | Training data, licence chain, metrics with links, known failures | `models/cards/` | Yes |
| Reliability and ROC charts | Charts of numbers, no data images | `reports/<gate>/charts/` | Yes |
| Raw runs, predictions, weights | Per-item outputs and logs | `runs/`, `models/`, D: | No (gitignored) |

Every report names the commit, the versions, the manifests and their hashes, the seed, the compute location and the GPU hours.

---

## 15. Reproducible command summary

```text
orrery env-check --report reports/g0/G0.md                      # G0
orrery data-rights                                              # G1
orrery content-audit --dataset <id>                             # G2
orrery eval detect      --suite in-dist --model <id> --calibration <v>   # G3
orrery eval calibration --suite in-dist --model <id> --calibration <v>   # G4
orrery eval robustness  --model <id> --calibration <v>          # G5
orrery eval cross       --model-family <id>                     # G6
orrery eval fairness    --model <id> --calibration <v>          # G7
orrery eval explain     --model <id> --calibration <v>          # G8
orrery privacy-check    --target local|<url>                    # G9
orrery kit-check                                                # G10
npm test; npx playwright test; orrery device-check --report ... # G11
orrery redteam; gitleaks detect --no-banner; orrery checklist --file reports/g12/checklist.md  # G12
orrery aikosh-check                                             # G13
```

---

## 16. Risks and limitations of the harness

| Risk | Effect | Mitigation |
|---|---|---|
| Synthetic India-set faces differ from real Indian photos | G5–G7 numbers may not transfer to real victims' images | State it in every report and in the app; add a consented private set only if Q10 approves |
| Intimate content is never tested (E1) | No evidence about the setting that matters most to many victims | E2 keeps such images out of analysis; the limitation is stated in the app, the kit and the proposal |
| Perceived-attribute annotations are subjective | Fairness groups are noisy | Two annotators, κ reported, groups below κ 0.6 not gated |
| Small test splits | Wide intervals | `wide-interval` makes such a check `[unmeasured]` rather than a pass |
| One human reviewer for the content audit | Missed items | Conservative datasets; any finding blocks the whole dataset |
| The privacy check cannot see a host's internals | Host logs may record request metadata | Host choice (Q6) includes its log policy; stated in the notice |
| New generators appear after the tests | Reported accuracy decays | Re-run G3–G8 on new India-set items each release; never claim future performance |

---

## 17. References

| Source | Used for | Tag |
|---|---|---|
| https://www.pib.gov.in/PressReleasePage.aspx?PRID=2190014&reg=3&lang=2 | 90-day maximum for rights requests | `[docs]` |
| https://aikosh.indiaai.gov.in/static/datasets_EOI.pdf | AIKosh contribution requirements | `[docs]` |
| https://aikosh.indiaai.gov.in/home/faqs | Accepted formats | `[docs]` |
| https://zenodo.org/records/5528418 | Example register entry (OpenForensics licence) | `[docs]` |
