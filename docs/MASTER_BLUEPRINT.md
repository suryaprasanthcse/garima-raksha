# Garima Raksha — Master Blueprint

*An explainable AI system to detect morphed photos and deepfakes and help victims report image-based abuse. Garima means dignity; Raksha means protection.*

| Field | Value |
|---|---|
| Status | Founding specification, written 2026-12-07. No application code exists. This document contains no executable code; the commands it names are checks the build will create. |
| Full title | Garima Raksha: An Explainable AI System to Detect Morphed Photos and Deepfakes and Help Victims Report Image-Based Abuse |
| Owner | Surya Prasanth R — final-year B.Sc. AI & ML student; sole builder and sole committer; every product, ethics and data decision |
| Funding context | IndiaAI Fellowship for undergraduate students, AY 2026–27 (IndiaAI Mission, MeitY). Application deadline 15 December 2026 [`[docs]`](https://fellowship.indiaai.gov.in/announcements?category=DEADLINE) |
| Companion specifications | [COMPILER_PIPELINE.md](COMPILER_PIPELINE.md) — upload → verdict, heatmap, evidence kit and report guidance · [ORRERY_SPEC.md](ORRERY_SPEC.md) — the verification harness · [DECISIONS.md](DECISIONS.md) · [PROPOSAL_ONE_PAGE.md](PROPOSAL_ONE_PAGE.md) |
| Platform targets | A mobile-first, installable web app (PWA) in English and Hindi; an inference service in Python; model training on free cloud GPUs. Hosting is chosen in S4 (Q6). |

> **Evidence tags.** `[docs]` — stated in an official source (government, the dataset's or library's own page, or the provider's own documentation), read on 2026-12-07; every `[docs]` tag links to its page, and §20 lists them all. `[secondary]` — stated by a news outlet, law firm or other non-official source, linked; used only where the official source could not be read, never as the only evidence for a gate. `[observed]` — the output of a command run on Surya's laptop on 2026-12-07; the command is named. `[code]` — observed by reading source code; there is none yet, and the spikes will add some. `[unmeasured]` — a target, estimate, hypothesis or behaviour not yet measured or verified in this project. Untagged statements are design decisions of this project; a decision that belongs to Surya and is not yet made is marked *proposed* and points to its open question (§19).

## Contents

1. Summary
2. Problem statement
3. Scope and non-goals
4. Users
5. Operating constraints
6. Architecture
7. Data model
8. Datasets and licences
9. Privacy and law
10. Ethics
11. Verification gates G0–G13
12. Spikes S1–S8
13. Build plan
14. Milestones mapped to the fellowship
15. Risk register
16. Planned repository layout
17. Demo script
18. What Garima Raksha will not claim
19. Open questions
20. References

---

## 1. Summary

Garima Raksha has one surface, one service, one harness and three rules.

1. **The app** (a PWA, English and Hindi) lets a person check a suspicious photo or short video. They get a verdict with a calibrated confidence, a heatmap of the regions that look altered, an evidence kit they can download, and step-by-step reporting guidance (COMPILER_PIPELINE.md §3, §11–13).
2. **The analysis service** runs the forensic pipeline in memory: validation, decoding, face detection, a face-manipulation detector, an image-editing localiser, metadata and provenance checks, score fusion with calibration, and explanation (COMPILER_PIPELINE.md §4–10). It keeps nothing after it answers.
3. **The Orrery** decides whether a model or release ships: accuracy per manipulation type, calibration, robustness to social-media compression, fairness across skin tone and gender, cross-dataset generalisation, explanation faithfulness, a no-retention privacy check and a red-team list (ORRERY_SPEC.md).
4. **The India-context test set** — synthetic, non-explicit, Indian-context faces with documented manipulations and real social-media re-encodings — is the dataset Surya submits to AIKosh for the fellowship's felicitation (§8.4).

**The three rules.**

- **Screening aid, not proof.** Every verdict, every screen and every page of the evidence kit says the result is a screening aid and that the final judgement rests with cybercrime officials and courts (§10, E4).
- **Nothing kept.** An upload is analysed in memory and discarded. Only the user's own download of their evidence kit leaves a copy, on their device (§9).
- **No explicit or intimate imagery in the project, ever.** Nothing explicit or intimate, real or fake, is generated, collected or stored for any purpose, including testing (§10, E1).

Analysis lifecycle:

| State | Meaning | Where the image is |
|---|---|---|
| Selected | The user picked a file; the app computes its SHA-256 on the device | The user's device only |
| Consented | The user read the notice and chose "Analyse" | The user's device only |
| In analysis | The file is sent over HTTPS and processed in memory | The service's memory, for the request only |
| Answered | The result (verdict, confidence band, heatmap, findings) is returned and the request's memory is released | The user's device only |
| Kit built | The user chose "Download evidence kit"; the PDF is assembled on the device | The user's device only |

---

## 2. Problem statement

### 2.1 What is known

- India registered 86,420 cyber-crime cases in 2023, up from 65,893 in 2022 and 52,974 in 2021, according to NCRB's *Crime in India* as quoted by the Ministry of Home Affairs in Parliament [`[docs]`](https://pib.gov.in/PressReleasePage.aspx?PRID=2241336). That figure covers all cyber crime; how many cases involve morphed or synthetic images is not given there `[unmeasured]` (Q15).
- The government describes the National Cyber Crime Reporting Portal (cybercrime.gov.in) as having a special focus on cyber crimes against women and children, says deepfakes are reportable there, and runs the 1930 helpline [`[docs]`](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2295500&reg=1&lang=1).
- In February 2026 the government amended the IT Rules, 2021 to address synthetically generated information, including deepfakes. The amendment explicitly covers non-consensual intimate imagery and impersonation, requires labelling and traceable metadata for permitted AI-generated content, and cuts the grievance timeline for sensitive matters such as nudity and impersonation from 24 hours to 2 hours [`[docs]`](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2295500&reg=1&lang=1).
- MeitY released a Standard Operating Procedure on 11 November 2025 to curtail non-consensual intimate imagery (NCII), with guidance for victims, platforms and police, covering intimate or morphed images shared without consent [`[docs]`](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2295500&reg=1&lang=1). Press coverage reports a 24-hour removal window and hash-matching against re-uploads [`[secondary]`](https://www.scconline.com/blog/post/2025/11/12/meity-non-consensual-intimate-imagery-sop-24-hour-takedown-policy-scctimes/); the SoP's own text is S7.
- IndiaAI's Safe & Trusted AI pillar already funds deepfake-detection work, including Saakshya (IIT Jodhpur and IIT Madras) and AI Vishleshak [`[docs]`](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2295500&reg=1&lang=1). Garima Raksha does not compete with research-grade detectors; its contribution is victim-facing (§2.3).

### 2.2 The gap a victim faces

- A person who finds a morphed photo of themselves must decide, often alone and quickly, whether it is fake, how to prove it, and where to report it `[unmeasured]`.
- Most published detectors are trained and tested on Western, celebrity or news-anchor faces and on lightly compressed media `[unmeasured]`. Images that reach a victim in India have usually been re-encoded by WhatsApp or Instagram `[unmeasured]`, which degrades the traces detectors rely on `[unmeasured]` (S6, G5).
- Reporting routes are scattered: the national portal and 1930, each platform's grievance officer, the Grievance Appellate Committee at gac.gov.in [`[docs]`](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2295500&reg=1&lang=1), and StopNCII.org for intimate images of adults [`[docs]`](https://stopncii.org/faq/).
- A victim who keeps no record of the original file, its hash, its metadata and the date may find it harder to report `[unmeasured]`.

### 2.3 What Garima Raksha must prove

With reports rather than claims:

- a detector whose accuracy, calibration and robustness are measured per manipulation type, including after real WhatsApp and Instagram re-encoding;
- a fairness report across skin tone and gender on Indian-context faces;
- explanations whose heatmaps overlap the true altered regions, measured against ground-truth masks;
- an evidence kit and reporting guidance a victim can use, in English and Hindi;
- a privacy design in which uploads are verifiably not retained;
- a documented, non-personal, India-specific test set accepted on AIKosh.

---

## 3. Scope and non-goals

**In scope (v1)**

- Still images: JPEG, PNG and WebP, up to 15 MB and 40 megapixels `[unmeasured: limits checked in S4]`.
- Short videos: MP4 and WebM, up to 30 seconds and 50 MB `[unmeasured]`, analysed as sampled frames (COMPILER_PIPELINE.md §5.3).
- Manipulation types: (M1) face swap and face reenactment; (M2) splicing (pasting content from another image); (M3) copy-move; (M4) object removal and inpainting, including diffusion-based inpainting of non-intimate content; (M5) whole-image AI generation — detected only as a **flag**, not a verdict, until G3 passes for it (Q9).
- Outputs: a verdict with a calibrated confidence band, a heatmap, plain-language findings, an evidence-kit PDF and reporting guidance.
- English and Hindi interface and findings.
- An installable PWA that works on a mid-range Android phone over a mobile connection.
- The India-context synthetic test set (§8.4) and its AIKosh submission through Surya's institution (Q4).

**Out of scope (v1)**

- Any explicit or intimate image or video, real or fake, in any dataset, test, demo or screenshot (E1).
- Analysing images the user says are intimate, or images of anyone who may be under 18 — both go straight to reporting guidance without analysis (*proposed*, Q2; §10, E2–E3).
- Audio deepfakes and voice cloning.
- Identifying the person who made or shared an image, or the tool used to make it.
- Searching the internet for copies of an image.
- Submitting a report on the user's behalf. The app gives routes and prepares the kit; the user reports.
- User accounts, history, or any server-side storage of uploads or results.
- Legal advice. The app names official routes and the laws the government itself lists (COMPILER_PIPELINE.md §13), and says it is not legal advice.
- Languages other than English and Hindi.
- A native mobile app.

---

## 4. Users

| User | Goal | Can do | Never sees or gets |
|---|---|---|---|
| Person affected (18+) | Find out if an image of them is likely manipulated, keep a record, report it | Analyse a photo or video; read findings; download a kit; follow guidance | Any other user's data; a "proof" claim |
| Helper (friend, family member, counsellor) acting at the affected person's request | Help someone else check and report | The same, with a notice that the person depicted should agree (Q3) | — |
| Person who may be under 18, or whose image may show someone under 18 | Get help | Reporting guidance only: the national portal, 1930, and Take It Down for under-18 images [`[docs]`](https://stopncii.org/faq/) | Analysis (E3) |
| Cybercrime official, platform grievance officer | Read a kit a victim shared | Read the PDF and verify the hash against the file | A tool claiming to replace their judgement |
| Fellowship reviewer, project guide | Assess progress | Read gate reports, the progress report and the demo | Any real person's image |
| Operator (Surya) | Run the service | Deploy, read content-free metrics, run the Orrery | Any upload, any result, any hash of an upload |

---

## 5. Operating constraints

### 5.1 Machine, money and time

| Area | Constraint | Consequence in this plan |
|---|---|---|
| Laptop GPU | NVIDIA GeForce GTX 1650 with 4096 MiB, driver 617.14, compute capability 7.5; also Intel Iris Xe graphics `[observed]` (`nvidia-smi --query-gpu=name,memory.total,driver_version,compute_cap`, `Get-CimInstance Win32_VideoController`) | Local work is inference, small fine-tunes and the Orrery on subsets. Full training runs on Kaggle. Whether current PyTorch CUDA wheels run on this card is checked in G0 `[unmeasured]` |
| Laptop CPU and memory | Intel Core i5-11320H, 4 cores, 8 threads; 23.8 GB RAM `[observed]` (`Get-CimInstance Win32_Processor`, `Win32_ComputerSystem`) | CPU inference latency is measured in S4 |
| Python | Python 3.14.7 is the default interpreter; the CUDA compiler `nvcc` is not installed `[observed]` (`python --version`; `nvcc --version` not found) | Current PyTorch on PyPI is 2.15.0, released 28 October 2026, requiring Python 3.11 or later [`[docs]`](https://pypi.org/project/torch/). Which Python versions its Windows CUDA wheels support is checked in S1 `[unmeasured]`; the project uses a dedicated virtual environment, version chosen in S1 |
| Disk | C: (internal NVMe) has 32.6 GB free; D: is a 932 GB Seagate USB drive, exFAT, with 112.2 GB free `[observed]` (`Get-PSDrive`, `Win32_DiskDrive`, `Win32_LogicalDisk`) | §5.2 |
| Free GPU: Kaggle | A single P100 or two T4 GPUs; 12-hour sessions for CPU and GPU notebooks; a weekly GPU quota of 30 hours, sometimes more depending on demand [`[docs]`](https://www.kaggle.com/docs/efficient-gpu-usage) [`[docs]`](https://www.kaggle.com/docs/notebooks). GPU memory, disk and output limits `[unmeasured]` (S1) | All training and the full Orrery runs. Each run fits a 12-hour session or checkpoints; the weekly quota is budgeted per work package (§13.4) |
| Free GPU: Colab | Colab does not publish its limits, which vary over time; notebooks run for at most 12 hours; GPU types vary [`[docs]`](https://research.google.com/colaboratory/faq.html) | A fallback only; never on the critical path |
| Hosting | Hugging Face Spaces: CPU Basic (2 vCPU, 16 GB RAM) is free, but Gradio and Docker Spaces need a paid plan on personal accounts [`[docs]`](https://huggingface.co/pricing) [`[docs]`](https://huggingface.co/docs/hub/spaces-overview). Vercel Hobby is free, with functions capped at 300 s and 2 GB [`[docs]`](https://vercel.com/docs/plans/hobby) [`[docs]`](https://vercel.com/docs/limits); whether its terms allow this project `[unmeasured]` | Hosting is decided in S4 (Q6). The laptop serves the demo until then |
| Money | ₹0 by default. Claude Pro gives no API credits; the project calls no paid API | No paid service, no payment method on any account. Fellowship funds, if awarded, are planned in Q14 |
| Calendar | Today is Monday 7 Dec 2026. The fellowship application closes 15 Dec 2026 [`[docs]`](https://fellowship.indiaai.gov.in/announcements?category=DEADLINE). Wed 9 Dec 2026, 20:30–22:00 IST is blocked for another demo | §14.1 |
| Phone | Mi 11X, Android 13 (MIUI 14), for PWA and WhatsApp re-encoding tests | S6, G11 |
| Claims | Never claim results, users or affiliations that don't exist; every number in a public text links to the report that produced it | §17, §18 |
| Commits | Surya commits as sole author; AI assistance is disclosed in the README | Agents never commit or push |

### 5.2 Where data lives

| Item | Location | Why |
|---|---|---|
| Source code, docs, gate reports | `C:\myspace\hacckathons\garima-raksha` (git) | Small; on the fast drive |
| Python environment and package caches | C: | Speed; budget below |
| Raw research datasets (only those cleared in §8) | `D:\garima-data\raw\<dataset>\` | Too large for C:; exFAT has no file permissions `[observed]`, so the folder holds research data only, never anything personal |
| Prepared subsets (face crops, masks, splits) | `D:\garima-data\prepared\` | Re-created by script; never committed |
| Model weights | `D:\garima-data\models\`; the one in use copied to `C:\...\garima-raksha\models\` (gitignored) | Only the serving copy needs speed |
| Kaggle copies of datasets | Private Kaggle datasets, only where the dataset's terms allow a copy on a third-party service (§8.2, G1) | FF++ terms let a researcher share access only with associates who first agree to the terms [`[docs]`](https://kaldir.vc.in.tum.de/faceforensics_tos.pdf); whether a private Kaggle copy is allowed is Q8 |
| The India-context test set | `D:\garima-data\india-set\` while built; published only through AIKosh (§8.4) | — |
| Uploads | Never written to any disk | §9 |

C: budget, all `[unmeasured]` until G0:

| Item | Estimate |
|---|---|
| Python environment with PyTorch, CUDA runtime and vision libraries | 6–8 GB |
| Node and frontend dependencies | about 1 GB |
| Serving weights | under 2 GB |
| Headroom kept free | at least 15 GB |

---

## 6. Architecture

### 6.1 Components

| ID | Component | Responsibility | Runs in | Specification |
|---|---|---|---|---|
| C1 | App | Consent, file pick, on-device SHA-256, upload, result view, heatmap view, guidance, evidence-kit build, language switch | Browser (Next.js with React and TypeScript, as a PWA) | §4; COMPILER_PIPELINE.md §3, §11–13 |
| C2 | Gateway | Request limits, content-type and size checks, rate limits held in memory only, request IDs, no-store headers | FastAPI (Python) | COMPILER_PIPELINE.md §4 |
| C3 | Decoder | Safe decoding of images and sampled video frames, normalisation, EXIF extraction before normalisation | Analysis service | COMPILER_PIPELINE.md §5 |
| C4 | Face finder | Face detection and alignment | Analysis service | COMPILER_PIPELINE.md §6; S2 |
| C5 | Face-manipulation detector (D-FACE) | Face swap and reenactment score per face, with a class-activation map | Analysis service | COMPILER_PIPELINE.md §7.1 |
| C6 | Edit localiser (D-EDIT) | Image-level score and a pixel map for splicing, copy-move and inpainting | Analysis service | COMPILER_PIPELINE.md §7.2 |
| C7 | Signal checks (D-SIG) | Error-level analysis, noise residual, JPEG history, metadata and provenance findings; supporting evidence only, never a verdict on their own | Analysis service | COMPILER_PIPELINE.md §7.3–7.4 |
| C8 | Fusion and calibration | Combine detector scores, calibrate, apply the verdict policy | Analysis service | COMPILER_PIPELINE.md §8 |
| C9 | Explainer | Heatmap, region list and plain-language findings in English and Hindi | Analysis service and app | COMPILER_PIPELINE.md §9–10 |
| C10 | Kit builder | The evidence-kit PDF, built on the device from the result and the user's own file | Browser | COMPILER_PIPELINE.md §12 |
| C11 | Guidance | Reporting routes, chosen by the user's answers, in English and Hindi | Browser, static content | COMPILER_PIPELINE.md §13 |
| C12 | Training | Data preparation, training and export scripts | Kaggle notebooks; laptop for small runs | §13 |
| C13 | Orrery | Verification harness | Laptop and Kaggle | ORRERY_SPEC.md |
| C14 | India-set builder | Synthetic faces, scripted manipulations, re-encoding, datasheet | Laptop, Kaggle and the Mi 11X | §8.4 |

### 6.2 Stack recommendation

| Layer | Recommendation | Evidence and reason |
|---|---|---|
| App | Next.js with React and TypeScript, exported as static files where possible, installable as a PWA | Surya's planned stack. Static output can be served by any free static host; whether Vercel Hobby's terms fit is Q6 `[unmeasured]` |
| Analysis service | Python FastAPI with PyTorch for inference | Every candidate detector in §7 of COMPILER_PIPELINE.md is published in Python with PyTorch or TensorFlow [`[docs]`](https://github.com/mjkwon2021/CAT-Net) [`[docs]`](https://github.com/SCLBD/DeepfakeBench) [`[docs]`](https://github.com/jacobgil/pytorch-grad-cam) |
| Inference placement | **Server-side in memory by default; on-device inference for the face detector, hashing and EXIF; full on-device inference considered in S4** | On-device analysis would mean the image never leaves the phone, which is the strongest privacy position, especially for anyone who uploads an intimate image despite E2 `[unmeasured: feasibility, model size, phone latency]`. S4 measures it; Q6 decides |
| Models | Fine-tuned CNNs (EfficientNet family) for faces; an edit localiser chosen by licence and G3 (CAT-Net v2 is the leading candidate because its code is now Apache 2.0 and its weights CC BY 4.0 [`[docs]`](https://github.com/mjkwon2021/CAT-Net)); a ViT only if G3 shows it pays for its cost on CPU | Licences in §8.3; CPU latency in S4 |
| Explanations | Grad-CAM for classifiers, the localiser's own map for edits, ELA and noise residuals shown as supporting signals | `pytorch-grad-cam` is MIT-licensed and supports CNNs and ViTs [`[docs]`](https://github.com/jacobgil/pytorch-grad-cam). Faithfulness is measured, not assumed (G8) |
| Training | Kaggle notebooks | §5.1 |

### 6.3 Diagram

```text
 APP (PWA, browser)                                        ANALYSIS SERVICE (FastAPI, in memory)
 +--------------------------------------------+           +--------------------------------------------------+
 | consent -> pick file -> SHA-256 (WebCrypto) |  HTTPS    | gateway: size/type/rate checks, request id        |
 | "is it intimate? anyone under 18?" (§10)    |---------->|  -> decode + EXIF (before normalising)            |
 |   yes -> guidance only, nothing uploaded    |  file +   |  -> faces (detector, alignment)                   |
 |   no  -> upload                             |  options  |  -> D-FACE per face | D-EDIT whole image | D-SIG  |
 |                                             |           |  -> fusion -> calibration -> verdict policy       |
 | result: verdict, band, heatmap, findings    |<----------|  -> explanation: heatmap, regions, findings       |
 | kit: PDF built on device (hash, EXIF, map)  |  JSON +   |  -> response; buffers released; nothing written   |
 | guidance: portal, 1930, platforms, StopNCII |  PNG map  +--------------------------------------------------+
 +--------------------------------------------+                logs: request id, timings, codes - no image data

 TRAINING (Kaggle) -- weights --> serving copy       ORRERY (laptop/Kaggle) -- reports/ --> gates G0-G13
 INDIA-SET BUILDER (synthetic faces, scripted edits, WhatsApp/Instagram round trips) --> test set --> AIKosh
```

### 6.4 Data flows

**F1 — analyse.** Pick → hash on the device → screening questions → consent → upload → pipeline → result. The service writes nothing to disk and logs no image data (COMPILER_PIPELINE.md §14).

**F2 — evidence kit.** The app assembles the PDF from the user's own file, the on-device hash, the returned findings and the heatmap. The service never sees the kit.

**F3 — guidance only.** If the user says the image is intimate or may show someone under 18, nothing is uploaded; the app goes straight to guidance (*proposed*, Q2).

**F4 — train.** Cleared datasets → prepared splits → Kaggle training → exported weights with a model card → Orrery → gate reports → `DECISIONS.md` entry → serving copy.

**F5 — India set.** Synthetic identities → scripted non-explicit manipulations → re-encoding (simulated and real round trips) → labels and masks → content-safety audit (G2) → datasheet → AIKosh via the institution (G13).

### 6.5 Failure handling

| Condition | App | Service |
|---|---|---|
| File too large, wrong type, corrupt, or decoding fails | Explains why; nothing uploaded where the check can run on the device | Rejects with a code; nothing kept |
| No face found | Says so; edit analysis still runs | D-FACE skipped and recorded in the result |
| A detector fails or times out | Shows a partial result, clearly marked; the verdict becomes "inconclusive" | Partial result with the failing stage's code |
| Service unreachable or asleep | Offers guidance and an on-device hash-and-EXIF kit without a verdict | — |
| Rate limit reached | Asks the user to wait | HTTP 429 from in-memory counters |
| Video longer than the limit | Asks for a shorter clip or analyses the first 30 s, with the user's choice `[unmeasured]` | — |
| Result is out of distribution (e.g. heavily compressed, tiny face) | The verdict is "inconclusive", with the reason | Quality flags from COMPILER_PIPELINE.md §5.4 |

---

## 7. Data model

### 7.1 Principles

1. **No upload store.** There is no table, bucket or folder for uploads, results or hashes of uploads. The service holds them in memory for the length of one request.
2. **Content-free logs.** Logs carry a request ID, stage timings, sizes rounded to the nearest megabyte, outcome codes and model versions. They never carry pixels, filenames, EXIF values, hashes, IP addresses or user text (COMPILER_PIPELINE.md §14).
3. **Versioned everything else.** Models, calibration files, prompts for findings text, datasets and splits carry versions and SHA-256 hashes, and every result names them.
4. **Licences travel with data.** Every dataset record carries its licence, its access evidence and the uses it allows (§8).

### 7.2 Runtime records (in memory only)

| Record | Fields | Lifetime |
|---|---|---|
| `AnalysisRequest` | request ID, media kind, declared options (language, analysis profile), byte length | One request |
| `DecodedMedia` | normalised pixel arrays, EXIF and container metadata, quality flags | One request |
| `DetectorOutput` | detector ID and version, raw score, map, latency, status code | One request |
| `AnalysisResult` | verdict, calibrated probability, confidence band, per-type scores, heatmap PNG, region list, findings (English and Hindi), metadata findings, model and calibration versions, disclaimer version | Returned to the app; then released |

Schemas are in COMPILER_PIPELINE.md §11.

### 7.3 Records on the user's device

| Record | Where | Kept until |
|---|---|---|
| The original file | The user's own storage; the app only reads it | The user decides |
| SHA-256 of the original | App memory; printed in the kit | The page is closed |
| The evidence kit PDF | The user's downloads | The user decides |
| Language preference | Browser local storage | The user clears it |

### 7.4 Project records (in git or on D:)

| Record | Where | Contents |
|---|---|---|
| Dataset register | `data_register/datasets.yaml` (committed) | Per dataset: name, version, URL, licence, access route, evidence of approval (date, not the email itself), allowed uses, content-safety audit status (§8) |
| Split manifests | `data_register/splits/<dataset>/<version>.json` (committed) | File identifiers and SHA-256 per split; no pixels |
| Model cards | `models/cards/<model>-<version>.md` (committed) | Training data, licence chain, metrics with report links, known failures |
| Gate reports | `reports/<gate>/` (committed) | ORRERY_SPEC.md §4 |
| Raw data, weights, runs | D: and Kaggle (never committed) | §5.2 |

---

## 8. Datasets and licences

### 8.1 Rule

A dataset may be used only when its register entry has: the licence or terms text read from the official source, the access route completed by Surya in person, the allowed uses written down, and a passed content-safety audit (G1, G2). **Anything unverified is a blocker.** Status below is as read on 2026-12-07.

### 8.2 Register (initial)

| Dataset | What it holds | Access | Terms found | Status |
|---|---|---|---|---|
| FaceForensics++ | 1,000 original sequences manipulated with Deepfakes, Face2Face, FaceSwap, NeuralTextures and FaceShifter, with masks; includes Google's DeepFake Detection set [`[docs]`](https://github.com/ondyari/FaceForensics) | Google Form; a download script is sent on approval [`[docs]`](https://github.com/ondyari/FaceForensics) | "Only for non-commercial research and educational purposes"; associates may get access only after agreeing to the terms; TUM may end access at any time [`[docs]`](https://kaldir.vc.in.tum.de/faceforensics_tos.pdf) | **Blocked** until approval. Use in a free public tool is Q8 |
| Celeb-DF v2 | 590 real celebrity videos, 300 more real YouTube videos, 5,639 deepfakes [`[docs]`](https://github.com/yuezunli/celeb-deepfakeforensics) | Google or Tencent form [`[docs]`](https://github.com/yuezunli/celeb-deepfakeforensics) | The "Terms to Use Celeb-DF" sit behind the form and were not read `[unmeasured]` | **Blocked** |
| DFDC (Meta) | Up to 124,000 videos with eight face-manipulation methods; actors were paid and consented [`[docs]`](https://ai.meta.com/datasets/dfdc/) | Needs an AWS account and access keys [`[docs]`](https://ai.meta.com/datasets/dfdc/) | No licence named on the page read `[unmeasured]` | **Blocked**; would also need an account (Surya's decision) |
| DeeperForensics-1.0 | 60,000 videos (48,475 source and 11,000 manipulated), about 284 GB [`[docs]`](https://github.com/EndlessSora/DeeperForensics-1.0) | Terms PDF, then a Google Form [`[docs]`](https://github.com/EndlessSora/DeeperForensics-1.0) | Non-commercial research only, per the README; the terms PDF was not read `[unmeasured]` | **Blocked**; also too large for D: |
| WildDeepfake | 7,314 face sequences from 707 internet deepfake videos [`[docs]`](https://github.com/OpenTAI/wild-deepfake) | Agreement form; academic email verified [`[docs]`](https://github.com/OpenTAI/wild-deepfake) | "Strictly for research purposes" [`[docs]`](https://github.com/OpenTAI/wild-deepfake) | **Blocked** until the form's terms are read |
| OpenForensics | Multi-face forgery detection and segmentation; 56.4 GB in train, validation and test archives [`[docs]`](https://zenodo.org/records/5528418) | Open download [`[docs]`](https://zenodo.org/records/5528418) | Creative Commons Attribution 4.0 [`[docs]`](https://zenodo.org/records/5528418) | **Cleared for licence**, pending the G2 content audit and a disk plan (56.4 GB) |
| CASIA v2.0 | 12,614 images (7,491 authentic, 5,123 tampered by splicing and copy-move); corrected masks exist [`[docs]`](https://github.com/namtpham/casia2groundtruth) [`[docs]`](https://github.com/SunnyHaze/CASIA2.0-Corrected-Groundtruth) | Original host gone; images via a Drive link or by emailing the mask author [`[docs]`](https://github.com/namtpham/casia2groundtruth) | No licence stated on either repository `[unmeasured]` | **Blocked** (Q8) |
| Columbia Uncompressed Splicing | 183 authentic and 180 spliced TIFF/BMP images from four cameras, with edge masks, about 800 MB [`[docs]`](https://www.ee.columbia.edu/ln/dvmm/downloads/authsplcuncmp/) | Request form; the page asks users to cite the ICME 2006 paper [`[docs]`](https://www.ee.columbia.edu/ln/dvmm/downloads/authsplcuncmp/) | The form's terms were not read `[unmeasured]` | **Blocked** until the form is read |
| DEFACTO | About 19k copy-move, 105k splicing, 25k removal and 40k face-morphing images built on MS-COCO [`[docs]`](https://defactodataset.github.io/) | Google Form [`[docs]`](https://defactodataset.github.io/) | No dataset licence; points to MS-COCO terms [`[docs]`](https://defactodataset.github.io/) | **Blocked** until the terms are clarified |
| IMD2020, DF40 | Real-world and many-method manipulations | Pages unreachable on 2026-12-07 `[unmeasured]` | — | **Blocked** |
| FairFace | Face images labelled with race, gender and age [`[docs]`](https://github.com/joojs/fairface) | Google Drive links [`[docs]`](https://github.com/joojs/fairface) | CC BY 4.0 [`[docs]`](https://github.com/joojs/fairface) | **Cleared for licence**, for fairness analysis and as a real-face source, pending G2. Whether its categories include an "Indian" group is checked in S3 `[unmeasured]` |
| FFHQ | 70,000 aligned Flickr faces, 89.1 GB at full size [`[docs]`](https://github.com/NVlabs/ffhq-dataset) | Script or Drive [`[docs]`](https://github.com/NVlabs/ffhq-dataset) | CC BY-NC-SA 4.0 for the dataset; individual images carry their own Flickr licences [`[docs]`](https://github.com/NVlabs/ffhq-dataset) | **Cleared for non-commercial use**, pending G2; derivatives must carry the same licence, so nothing derived from FFHQ goes into the AIKosh set |

### 8.3 Model and code licences

| Component | Licence found | Use in this project |
|---|---|---|
| CAT-Net (JPEG-artefact edit localiser) | Code relicensed to Apache 2.0 and weights and datasets to CC BY 4.0 in a 2026-08-05 README update [`[docs]`](https://github.com/mjkwon2021/CAT-Net) | Leading D-EDIT candidate. The LICENSE file and the licences of the images behind its training data are re-read in S5 `[unmeasured]` |
| TruFor | For "informational and nonprofit purposes" only [`[docs]`](https://github.com/grip-unina/TruFor) | Research comparator in the Orrery; in the product only if Q8 allows |
| Noiseprint | Same GRIP licence [`[docs]`](https://github.com/grip-unina/noiseprint) | Research comparator only |
| ManTra-Net | Academic or non-commercial use only; TensorFlow 1.8 [`[docs]`](https://github.com/ISICV/ManTraNet) | Not used |
| IML-ViT | MIT; trained on CASIA v2 [`[docs]`](https://github.com/SunnyHaze/IML-ViT) | Candidate; its weights inherit the CASIA question (Q8) |
| IMDL-BenCo | CC BY 4.0 [`[docs]`](https://github.com/scu-zjz/IMDLBenCo) | Benchmark code for D-EDIT experiments |
| Self-Blended Images (SBI) | Code and model free for research; commercial use needs an agreement [`[docs]`](https://github.com/mapooon/SelfBlendedImages) | Method reference; the face detector is trained by this project's own code |
| DeepfakeBench | CC BY-NC 4.0 [`[docs]`](https://github.com/SCLBD/DeepfakeBench) | Baselines and preprocessing reference in the Orrery |
| UnivFD (CLIP linear probe) | MIT [`[docs]`](https://github.com/WisconsinAIVision/UniversalFakeDetect) | M5 flag candidate; CLIP ViT-L/14 cost on CPU measured in S4 |
| pytorch-grad-cam | MIT [`[docs]`](https://github.com/jacobgil/pytorch-grad-cam) | Explanations |
| InsightFace pretrained models | Non-commercial research only [`[docs]`](https://github.com/deepinsight/insightface) | Not used in the product |
| MediaPipe Face Detector (BlazeFace) | Licence not stated on the task page `[unmeasured]` [`[docs]`](https://developers.google.com/edge/mediapipe/solutions/vision/face_detector) | Candidate; S2 |

### 8.4 The India-context test set (the AIKosh dataset)

**Why synthetic.** The DPDP Act defines personal data as "any data about an individual who is identifiable" [`[docs]`](https://www.trai.gov.in/sites/default/files/2024-09/DPDT_11082024.pdf). AIKosh's call for datasets asks for "non-personal, anonymized, and India-specific datasets" [`[docs]`](https://aikosh.indiaai.gov.in/static/datasets_EOI.pdf), and its privacy policy recommends uploading data "non-personal in nature" [`[docs]`](https://aikosh.indiaai.gov.in/home/privacy-policy). A photo of a real, identifiable person is personal data. So the AIKosh set contains **only synthetic faces of people who do not exist**, plus non-face scenes, never a real person.

**Contents (v1 targets, all `[unmeasured]`).**

| Part | Content | Labels |
|---|---|---|
| Identities | About 500 synthetic adult faces, balanced across perceived skin tone (a published scale chosen in S3), gender presentation and age band; no one who appears under 18 | Generator, seed, prompt or latent ID, attribute annotations with annotator agreement |
| Manipulations | For each identity, non-explicit edits: face swap between two synthetic identities, splicing of objects, copy-move, background or clothing-colour inpainting, whole-image generation | Type M1–M5, binary mask, tool and parameters |
| Indian-context scenes | Synthetic or public-domain scenes (markets, classrooms, homes) with spliced or removed objects | Same |
| Re-encodings | Every item after simulated JPEG and resize ladders, and after real round trips through WhatsApp and Instagram on Surya's own phone and accounts (S6) | Platform, date, app version, file size, resolution, EXIF present or stripped |

**Rules.**

- The generator's licence must allow redistribution of its outputs (S3). Nothing derived from FFHQ or any non-commercial set (CC BY-NC-SA requires the same licence on derivatives [`[docs]`](https://github.com/NVlabs/ffhq-dataset)).
- A face that looks like a real public figure is removed (G2 check).
- No nudity, no suggestive content, no one who appears to be a minor (G2).
- The datasheet records generation, labelling, known biases, intended uses and prohibited uses (e.g. training a face-swap generator).
- **Submission route.** AIKosh accepts datasets only from institutional entities; "individual submissions are not permitted" [`[docs]`](https://aikosh.indiaai.gov.in/static/datasets_EOI.pdf). Contributors must belong to a registered organisation whose admin, and then the platform admin, approves each upload [`[docs]`](https://aikosh.indiaai.gov.in/home/faqs). So the set is submitted through Surya's college or university as a registered AIKosh organisation (Q4).
- Accepted formats include JPEG, PNG, MP4 and CSV [`[docs]`](https://aikosh.indiaai.gov.in/home/faqs); AIKosh offers a drop-down of common licences [`[docs]`](https://aikosh.indiaai.gov.in/home/terms-n-conditions). The licence is Q5; size limits `[unmeasured]`.
- Consented photos of real people, if Surya ever collects any (Q10), stay in a private evaluation set and never go to AIKosh.

---

## 9. Privacy and law

### 9.1 The DPDP framework as it applies here

| Provision | What it says | What Garima Raksha does |
|---|---|---|
| Personal data | "Any data about an individual who is identifiable by or in relation to such data"; a child is an individual under 18 [`[docs]`](https://www.trai.gov.in/sites/default/files/2024-09/DPDT_11082024.pdf) | Treats every upload as personal data of the person depicted and of the uploader |
| No special category | The Act has no "sensitive personal data" category (the word does not occur in the text) `[observed]` (text search of the Act [`[docs]`](https://www.trai.gov.in/sites/default/files/2024-09/DPDT_11082024.pdf)) | The project applies stricter rules to intimate imagery anyway (§10) |
| Consent | "Free, specific, informed, unconditional and unambiguous with a clear affirmative action", limited to what the purpose needs (s. 6(1)) [`[docs]`](https://www.trai.gov.in/sites/default/files/2024-09/DPDT_11082024.pdf) | A standalone notice and an "Analyse" button that is the affirmative action; one purpose (analysis); no other use |
| Notice | The Rules require standalone, clear and simple consent notices that explain the specific purpose [`[docs]`](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2190014&reg=3&lang=2) | The notice screen (COMPILER_PIPELINE.md §3.2), in English and Hindi; s. 5 lets notices be given in Eighth Schedule languages [`[docs]`](https://www.trai.gov.in/sites/default/files/2024-09/DPDT_11082024.pdf) |
| Security | Reasonable security safeguards to prevent a personal data breach (s. 8(5)) [`[docs]`](https://www.trai.gov.in/sites/default/files/2024-09/DPDT_11082024.pdf); the Schedule's largest penalty, up to ₹250 crore, is listed first `[unmeasured: row-to-section mapping not confirmed]` | HTTPS only; no storage; memory released per request; dependency and secret scans (G9, G12) |
| Breach | Intimation to the Board and each affected person (s. 8(6)) [`[docs]`](https://www.trai.gov.in/sites/default/files/2024-09/DPDT_11082024.pdf) | A breach runbook (WP14); with nothing stored, the main breach risk is the live service, tested in G9 |
| Erasure | Erase personal data once the specified purpose is no longer served, unless a law requires retention (s. 8(7)) [`[docs]`](https://www.trai.gov.in/sites/default/files/2024-09/DPDT_11082024.pdf) | Erased at the end of the request by design |
| Children | Verifiable parental consent before processing a child's data; no tracking or behavioural monitoring of children (s. 9) [`[docs]`](https://www.trai.gov.in/sites/default/files/2024-09/DPDT_11082024.pdf) | 18+ confirmation; anything that may show a minor is not analysed (E3) |
| Rights | Access, correction, update, erasure and nomination; requests answered within 90 days at most [`[docs]`](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2190014&reg=3&lang=2) | No data is kept, so there is nothing to access; a contact address answers questions within 7 days |
| Cross-border | Transfers may be restricted to countries the government notifies (s. 16) [`[docs]`](https://www.trai.gov.in/sites/default/files/2024-09/DPDT_11082024.pdf) | The analysis service runs in India where possible; the host's region is part of Q6 `[unmeasured]` |
| Research exemption | Processing "necessary for research, archiving or statistical purposes" is exempt only if no decision is taken about a specific person and prescribed standards are followed (s. 17(2)(b)) [`[docs]`](https://www.trai.gov.in/sites/default/files/2024-09/DPDT_11082024.pdf) | **Not relied on** for the product. It may apply to dataset work; Q12 |
| Exclusions | The Act does not apply to data processed by an individual for a personal or domestic purpose, or to data the person made public (s. 3(c)) [`[docs]`](https://www.trai.gov.in/sites/default/files/2024-09/DPDT_11082024.pdf) | Not relied on: the service is a Data Fiduciary for what it processes |
| Commencement | Rules notified November 2025 with an 18-month phased timeline [`[docs]`](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2190014&reg=3&lang=2); most obligations reported to apply from 13 May 2027 [`[secondary]`](https://www.taxmann.com/post/blog/analysis-indias-dpdp-act-and-rules/) | Built to the full obligations from the first public version; exact dates from the Gazette are Q11 |

### 9.2 Privacy by design

- **Minimise.** The upload is the only personal data collected. No account, no name, no phone number, no location.
- **Hash on the device.** The SHA-256 in the kit is computed in the browser from the exact bytes the user holds, so the kit's hash matches the user's file. The app never re-encodes or resizes a file before upload (COMPILER_PIPELINE.md §3.3), and the intimate-image path computes the hash without uploading anything.
- **No server-side hash.** The service never computes, logs or returns a hash of the upload, so nothing on the server can later be matched to an image.
- **Memory only.** The service decodes into memory, never writes temporary files, and drops references at the end of the request; framework settings that spool large uploads to disk are disabled or the request is refused (COMPILER_PIPELINE.md §4.3, G9).
- **No third parties.** The service calls no external API with image data; the app loads no third-party scripts, analytics or fonts at runtime (G9).
- **Headers.** `Cache-Control: no-store` on every API response; the app's service worker never caches upload or result responses (G9).
- **Kit on the device.** The evidence kit is built in the browser and never uploaded.
- **Logs.** Content-free (§7.1).

### 9.3 Other law the product points to

The government's own list of provisions that address deepfakes includes IT Act sections 66C (identity theft), 66D (impersonation), 66E (privacy violation) and 67 and 67A (obscene or sexually explicit content), and Bharatiya Nyaya Sanhita sections 319, 336, 353 and 111 [`[docs]`](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2295500&reg=1&lang=1). The guidance shows these as "laws the government lists for deepfake cases", with the source, and says it is not legal advice (Q13). Whether the evidence kit supports the electronic-evidence certificate under the Bharatiya Sakshya Adhiniyam, 2023 is `[unmeasured]` (Q13).

---

## 10. Ethics

### 10.1 Rules

| ID | Rule | Enforced by |
|---|---|---|
| E1 | **No explicit or intimate imagery, ever.** The project never generates, collects, stores, downloads or views explicit or intimate images or videos, real or synthetic, for training, testing, demos or screenshots. Datasets are chosen because their content is faces, scenes and objects; every dataset and the India set pass a content-safety audit (G2). Any item found to breach E1 is deleted at once and the event is logged without the content | G1, G2; dataset register; WP03 |
| E2 | **Intimate uploads are not analysed** (*proposed*, Q2). Before upload, the app asks whether the image shows nudity or intimate content. If yes, nothing is uploaded; the app gives guidance (StopNCII for adults, the national portal, 1930) and an on-device kit with hash and metadata only. Reason: the detectors are never tested on such content (E1), so a verdict would be unvalidated, and uploading it would add a copy in transit | App flow; G11 |
| E3 | **No analysis involving minors.** The app requires an 18+ confirmation. If the user says the image may show someone under 18, nothing is uploaded; the app points to the national portal, 1930 and Take It Down [`[docs]`](https://stopncii.org/faq/) | App flow; G11 |
| E4 | **Screening aid, not proof.** Every verdict, the result screen, the kit's first page and the guidance say so in English and Hindi, and say that final judgement rests with cybercrime officials and courts | G10, G11 |
| E5 | **Honest uncertainty.** The verdict uses calibrated probabilities and an "inconclusive" band (*proposed*, Q1); confidence is shown as a band, not a raw score; "likely authentic" is worded as "no signs of manipulation found by these detectors", never "this image is real" | G4; COMPILER_PIPELINE.md §8.4 |
| E6 | **Fairness measured and disclosed.** G7 reports results per skin-tone, gender and age group; a known gap is stated in the app and model card rather than hidden | G7 |
| E7 | **Consent of the person depicted.** The notice asks the uploader to analyse only images of themselves, or with the depicted person's agreement (Q3) | App notice |
| E8 | **No identification.** The system never tries to identify the person in an image or the creator of a manipulation | Scope §3 |
| E9 | **Misuse resistance.** Coarse confidence bands, rate limits and no batch API make it harder to use the service as an oracle to tune fakes until they pass (red-team list, ORRERY_SPEC.md §12) | G12 |
| E10 | **Victim-centred language.** Findings never blame or judge; guidance is written with and reviewed by someone with victim-support experience if one can be found (Q16) | WP11 review |

### 10.2 Ethics gates

G1 (data rights), G2 (content safety), G7 (fairness), G9 (privacy), G11 (E2–E5 in the app) and G12 (red team) all block release. A failing ethics gate cannot be waived by a better accuracy number.

---

## 11. Verification gates G0–G13

All thresholds are targets `[unmeasured]` until their first report. ORRERY_SPEC.md §4 defines commands, exit codes and the `[unmeasured]` report format.

| Gate | What it checks | Pass criterion | Command or check | Required for |
|---|---|---|---|---|
| G0 | Toolchain and storage | (1) A PyTorch build sees the GTX 1650 with CUDA and runs a forward pass of the D-FACE backbone at batch 1; (2) a Kaggle notebook runs the same on GPU; (3) the D: layout of §5.2 exists and C: keeps ≥ 15 GB free; (4) the app skeleton builds | `orrery env-check --report reports/g0/G0.md` | Everything |
| G1 | Data rights | Every dataset, weight file and library in use has a register entry with licence text, access evidence and allowed uses; 0 entries marked blocked are referenced by any split or model card | `orrery data-rights` | Any training run; every release |
| G2 | Content safety | 100 % of the India set and a stratified sample of every research dataset reviewed by a human under the audit protocol (ORRERY_SPEC.md §6); 0 explicit, intimate or apparently-minor items remain | `orrery content-audit --dataset <name>` | Any training run; AIKosh submission |
| G3 | Detection performance per manipulation type | On each held-out test split: per type M1–M4, AUC ≥ 0.90 and recall ≥ 0.85 at the operating threshold; precision of "likely manipulated" ≥ 0.90; M5 reported only | `orrery eval detect --suite in-dist` | Model release |
| G4 | Calibration | ECE ≤ 0.05 (15 bins) after calibration on each test split; the "inconclusive" band holds ≤ 25 % of items | `orrery eval calibration` | Model release |
| G5 | Robustness | AUC drop ≤ 0.05 for JPEG quality ≥ 70 and resize ≥ 0.5×; AUC ≥ 0.80 on real WhatsApp and Instagram round trips (India set) | `orrery eval robustness` | Model release |
| G6 | Generalisation | Cross-dataset AUC reported for every train→test pair; AUC ≥ 0.75 on the India set when trained without it; no "likely manipulated" precision below 0.85 on any held-out dataset | `orrery eval cross` | Model release |
| G7 | Fairness | Across skin-tone groups and gender groups with ≥ 100 items: the gap in recall and in false-positive rate between best and worst group ≤ 0.05; ECE ≤ 0.08 in every group | `orrery eval fairness` | Model release |
| G8 | Explanation faithfulness | On items with masks: pixel-F1 of the thresholded heatmap ≥ 0.40 for M2–M4; pointing-game hit rate ≥ 0.70 for M1; deletion test shows the score falls faster when removing top-ranked regions than random regions | `orrery eval explain` | Model release |
| G9 | Privacy: no retention | During and after 1,000 analyses: 0 new files in any writable path; 0 occurrences of test-image bytes, EXIF values or hashes in logs, temp folders or core dumps; 0 outbound connections other than to the app; `no-store` on every response; the service worker caches no result | `orrery privacy-check` | Every deployment |
| G10 | Evidence kit | The kit's hash equals `sha256sum` of the file; every EXIF field shown matches an independent reader; the disclaimer is on page 1 in both languages; the PDF holds no hidden copy of the image unless the user opted in (Q7) | `orrery kit-check` | Every release |
| G11 | App | E2–E5 flows pass end to end; English and Hindi strings complete; axe reports 0 serious or critical issues; the PWA installs on the Mi 11X; result view usable at 360 px width | `npm test`; `npx playwright test`; device checklist | Every release |
| G12 | Red team and readiness | Every red-team case in ORRERY_SPEC.md §12 has a recorded outcome and no open "high"; secret and dependency scans clean; the DPDP checklist has evidence for every item | `orrery redteam`; `gitleaks detect --no-banner`; `orrery checklist` | Public release |
| G13 | AIKosh readiness | The India set's datasheet is complete; G2 passed on 100 %; the generator licence allows redistribution; no real person; the institution has accepted to submit it | `orrery aikosh-check` | AIKosh submission |

**Gate policy.**

- A gate with any `[unmeasured]` check has not passed (ORRERY_SPEC.md §4.4).
- Changing a threshold is a spec change recorded in `DECISIONS.md` with its reason, never in the same change as the model or code it would let through.
- Ethics gates (G1, G2, G7, G9, G11, G12) cannot be traded off against accuracy.
- Numbers quoted in the proposal, the progress report or any README come only from gate reports.

---

## 12. Spikes S1–S8

Each spike writes `reports/spikes/S<n>.md`; its findings replace `[unmeasured]` tags with measurements or verified facts.

| Spike | Unknown | Method | Exit criterion | Time box | Fallback |
|---|---|---|---|---|---|
| S1 | Does the toolchain work on this laptop and on Kaggle? | Create a virtual environment; install the current PyTorch CUDA wheel for Windows using the official selector; check `torch.cuda.is_available()` and run EfficientNet-B4 at batch 1 on the GTX 1650; repeat on a Kaggle P100 and T4×2; record VRAM use, Kaggle GPU memory, disk and output limits | G0 items 1–2 pass; limits recorded with dates | 3 h | CPU-only local work; all GPU work on Kaggle |
| S2 | Which face detector can the product use? | Read the licences of MediaPipe BlazeFace and at least two others; measure recall on FairFace and India-set samples at small face sizes; measure latency on CPU and in the browser | A detector with a verified permissive licence and recall ≥ 0.98 on faces ≥ 64 px `[unmeasured: threshold]` | 3 h | A detector trained by this project on a cleared dataset |
| S3 | How to generate the synthetic identities | Compare candidate generators on (a) a licence that allows redistributing outputs, (b) runs within Kaggle's limits, (c) diversity across skin tone and gender, (d) no minors, (e) no likeness to real public figures; choose a skin-tone scale with a published licence; check FairFace's categories | A generator and a scale with verified licences, and 50 sample identities passing G2 | 4 h | Non-face scenes only for v1 of the AIKosh set, faces in v2 |
| S4 | Where inference runs, and how fast | Export D-FACE and D-EDIT candidates to ONNX; measure latency and memory on the laptop CPU, on a free CPU host if one is found, and in the browser (WebAssembly or WebGPU) on the Mi 11X; read the terms and region of each free host | A recommendation table for Q6 with p50 and p95 latency per option | 4 h | Demo on the laptop; app works in guidance-and-kit mode without a verdict |
| S5 | Can the edit localiser run here? | Port CAT-Net v2 inference to current PyTorch; run it and TruFor on 50 Columbia-free, licence-cleared samples (OpenForensics, India-set pilots); record VRAM, latency, and map quality; re-read CAT-Net's LICENSE file and training-data licences | CAT-Net or another permissively licensed localiser runs at p95 ≤ 10 s on CPU at 1024 px `[unmeasured]` | 4 h | An EfficientNet classifier with Grad-CAM for edits, with weaker maps |
| S6 | What social platforms do to images | On Surya's phone and own accounts, send 30 synthetic India-set images through WhatsApp (as photo and as document) and post to a private Instagram account, then save them; record resolution, file size, JPEG quality estimate and EXIF | A measured re-encoding table that sets the G5 ladders | 2 h | Simulated ladders only, with that limitation stated |
| S7 | Are the reporting routes current? | Open every official page named in COMPILER_PIPELINE.md §13 (national portal, NCII SoP text, platforms' grievance and reporting pages, StopNCII, Take It Down, GAC); record URL, date and what it says; get a Hindi review of the guidance text | Every route verified with a date, or removed | 3 h | Show only the national portal, 1930 and StopNCII, which are verified |
| S8 | Dataset access | Surya submits the request forms for FaceForensics++, Celeb-DF, Columbia and any others Surya chooses; records the terms each form shows; asks the owners Q8 | Each dataset in §8.2 moves to cleared or stays blocked with a reason | Elapsed time depends on the owners | Train on cleared sets only (OpenForensics, FairFace, the India set) and state the limitation |

---

## 13. Build plan

### 13.1 Roles

| Role | Who | Responsibilities | May not |
|---|---|---|---|
| Builder | An AI coding agent session per work package, on its own branch or worktree | Implement the package against the cited spec sections; write its tests; report what it verified | Change gate thresholds or these specs; touch datasets or the India set; commit or push; mark its own package done |
| Verifier | A separate agent session that did not build the package | Review the diff against the spec and its evidence tags; run the gate subset; accept or reject with reasons | Edit builder branches |
| Human lead | Surya | Every decision, every dataset request and download, the content-safety audit, `DECISIONS.md`, every commit | — |
| Project guide | Surya's faculty guide (Q17) | Endorses the application, the tranche-2 progress report and the final report, as the guidelines require [`[docs]`](https://fellowship.indiaai.gov.in/downloadPublicDocument/guidelines) | — |

No session both builds and verifies the same package. **Agents never handle dataset images**: downloads, audits and any viewing of data are done by Surya.

### 13.2 Work packages

| WP | Scope | Depends on | Spec | Exit gate |
|---|---|---|---|---|
| WP01 | Repository skeleton; Python environment; app skeleton; CI with lint, tests and secret scan | S1 | §6, §16 | G0 |
| WP02 | Dataset register, licence evidence, split manifests, `data-rights` check | S8 | §8 | G1 |
| WP03 | Content-safety audit tool and protocol (human review queue, sampling, deletion log) | WP02 | ORRERY_SPEC.md §6 | G2 on cleared sets |
| WP04 | Decoder, validation, EXIF and provenance reader, quality flags | WP01 | COMPILER_PIPELINE.md §4–5, §7.4 | Unit and fuzz tests |
| WP05 | Face finder | S2, WP04 | COMPILER_PIPELINE.md §6 | Recall check from S2 |
| WP06 | D-FACE training and export (Kaggle) | WP03, WP05 | COMPILER_PIPELINE.md §7.1 | G3 (M1) |
| WP07 | D-EDIT port, fine-tune and export | S5, WP03 | COMPILER_PIPELINE.md §7.2 | G3 (M2–M4) |
| WP08 | D-SIG signals and metadata findings | WP04 | COMPILER_PIPELINE.md §7.3–7.4 | Unit tests; G8 contribution |
| WP09 | Fusion, calibration, verdict policy | WP06, WP07 | COMPILER_PIPELINE.md §8 | G4 |
| WP10 | Explainer and findings text (English, Hindi) | WP09 | COMPILER_PIPELINE.md §9–10 | G8 |
| WP11 | App: consent, screening questions, upload, result, guidance, kit builder, PWA, i18n | WP01, S7 | COMPILER_PIPELINE.md §3, §11–13 | G10, G11 |
| WP12 | India-set builder and datasheet | S3, S6, WP03 | §8.4 | G2, G13 |
| WP13 | The Orrery: eval suites, robustness ladders, fairness, explanation, privacy and kit checks | WP06–WP10 | ORRERY_SPEC.md | G3–G10 runs |
| WP14 | Privacy notice, DPDP checklist, breach runbook, red team | WP11 | §9–10 | G9, G12 |
| WP15 | Hosting and deployment per Q6 | S4, WP11 | §6 | G9 on the live service |
| WP16 | Reports: tranche-2 progress report, final project report, model cards, AIKosh datasheet | All | §14 | Guide sign-off |

### 13.3 Verifier protocol

1. Check the diff against the cited spec sections, including evidence tags in any documentation it changes.
2. Run the package's gate subset and attach the reports.
3. Reject on any failing or `[unmeasured]` check, on any unexplained deviation, and on any data access by an agent.
4. Record the decision in `reports/gate-log.md`.

### 13.4 Compute budget

Kaggle's weekly GPU quota (30 hours, sometimes more [`[docs]`](https://www.kaggle.com/docs/efficient-gpu-usage)) is planned per package: WP06 up to 20 h per week, WP07 up to 15 h, Orrery runs up to 10 h, spread across weeks `[unmeasured]`. Every run records its GPU hours in its report.

---

## 14. Milestones mapped to the fellowship

### 14.1 Before the deadline (7–15 Dec 2026)

| Date | Task | Owner |
|---|---|---|
| Mon 7 Dec | These specifications; review | Surya |
| Tue 8 Dec | Finalise the one-page proposal; confirm eligibility evidence: CGPA ≥ 7.0 or 70 % up to the last completed semester and three AI or data courses before the final year [`[docs]`](https://fellowship.indiaai.gov.in/downloadPublicDocument/guidelines) | Surya |
| Tue 8 – Thu 10 Dec | Ask the guide and the head of department or institution for the endorsement letter on letterhead, using Annexure 1 of the guidelines [`[docs]`](https://fellowship.indiaai.gov.in/downloadPublicDocument/guidelines); ask whether the institution will register on AIKosh (Q4) | Surya |
| Wed 9 Dec, 20:30–22:00 IST | **Blocked** (another demo) | — |
| Thu 10 – Fri 11 Dec | Scan all semester mark sheets, AI course certificates if needed, the bank passbook or cancelled cheque, and a passport photo [`[docs]`](https://fellowship.indiaai.gov.in/downloadPublicDocument/guidelines) | Surya |
| By Sat 12 Dec | Submit on the portal, leaving three days' margin. After submission the applicant cannot reopen the application; only the guide can revert it for corrections, and reversion does not extend the deadline [`[docs]`](https://fellowship.indiaai.gov.in/downloadPublicDocument/guidelines) | Surya |
| 15 Dec | Last date [`[docs]`](https://fellowship.indiaai.gov.in/announcements?category=DEADLINE) | — |

Evaluation is "first-cum-first serve" with normally 10 fellows per institute per year [`[docs]`](https://fellowship.indiaai.gov.in/downloadPublicDocument/guidelines), so submitting early matters.

### 14.2 After the deadline

| Milestone | Fellowship link | Ships | Gates | Evidence |
|---|---|---|---|---|
| M0 Proposal | Application | One-page proposal; these specs | — | Portal submission receipt |
| M1 Foundations | Tranche 1 (₹50,000 on meeting eligibility [`[docs]`](https://fellowship.indiaai.gov.in/downloadPublicDocument/guidelines)) | Toolchain, data register, spike reports, dataset requests sent | G0, G1 (initial), S1–S8 done or fallbacks chosen | `reports/g0/`, `reports/spikes/` |
| M2 Baseline | Tranche 2 (₹50,000 on the last semester's grade sheet with CGPA ≥ 7.0 and a progress report endorsed by the guide [`[docs]`](https://fellowship.indiaai.gov.in/downloadPublicDocument/guidelines)) | D-FACE and D-EDIT baselines; calibration; India-set pilot (100 identities); app prototype | G1, G2, G3, G4 on cleared data | Progress report built only from gate reports (WP16) |
| M3 Release candidate | — | Full India set; robustness, fairness and explanation results; public demo per Q6 | G0–G12 | Release notes linking every report |
| M4 AIKosh | Felicitation item (a) | The India set submitted through the institution | G13 | AIKosh submission proof |
| M5 Felicitation | After graduation: AIKosh proof, the completed project report signed by the guide, and the final-semester grade sheet; a conference paper is optional [`[docs]`](https://fellowship.indiaai.gov.in/downloadPublicDocument/guidelines) | Final project report | All gates on the final model | The three documents |

When tranche 2 can be claimed (which semester's grade sheet) and Surya's graduation date are Q18.

---

## 15. Risk register

Likelihoods are estimates `[unmeasured]`.

| Id | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| R1 | Dataset owners do not approve access, or approve too late | High | High | S8 early; cleared sets (OpenForensics, FairFace) and the India set as the fallback training base; state the limitation |
| R2 | A dataset's terms do not allow models trained on it to serve a free public tool | Medium | High | Q8 asked of the owners in writing; product weights trained only on sets that allow it; research weights kept apart |
| R3 | Explicit content slips into a dataset | Low | High | Dataset choice; G2 audit; deletion protocol; agents never view data |
| R4 | The detector fails on real WhatsApp and Instagram images | High | High | S6, G5; augmentation with measured ladders; "inconclusive" for low-quality inputs |
| R5 | Unequal performance across skin tones | Medium | High | G7; balanced India set; disclosed gaps |
| R6 | Detectors miss new generators (diffusion "nudify" tools) | High | High | M5 is a flag only; proxy tests with non-explicit diffusion inpainting; the app never says "authentic"; guidance works without a verdict |
| R7 | A wrong "likely authentic" harms a victim, or a wrong "manipulated" is used to deny real evidence | Medium | High | Calibration, inconclusive band, precision targets, E4 wording on every output |
| R8 | The service is used to tune fakes until they pass | Medium | Medium | Bands not scores, rate limits, no batch API (E9); red team |
| R9 | An intimate image is uploaded despite E2 | Medium | High | No storage; memory-only; on-device option (S4); notice before upload |
| R10 | AIKosh will not accept an individual's dataset, or the institution does not register | High | High | Q4 raised now; the institution's agreement sought before M4; the guidelines require only proof of submission |
| R11 | No free host fits the terms, region or latency | Medium | Medium | S4; laptop demo; guidance-and-kit mode without a verdict |
| R12 | Kaggle quota or session limits slow training | Medium | Medium | Small backbones; checkpoints; budget per week (§13.4) |
| R13 | The 4 GB laptop GPU or C: space blocks local work | Medium | Low | Kaggle for training; data on D:; headroom rule |
| R14 | A licence turns out to be non-commercial after use | Medium | Medium | G1 before any training; model cards carry the licence chain |
| R15 | The kit is mistaken for legal proof | Medium | High | E4 on page 1; wording reviewed (S7) |
| R16 | Guidance goes out of date (rules changed in 2026 [`[docs]`](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2295500&reg=1&lang=1)) | High | Medium | Every route carries its verification date; S7 re-run before each release |
| R17 | Grades fall below the tranche-2 threshold. The threshold is CGPA 7.0 or 70 %, as in the guidelines; the "minimum 80%" portal wording was checked and the HoD confirmed 70 % on 2026-12-07. Surya meets it | Low | High | Keep the last-semester grade at or above 70 %; keep the HoD confirmation on record |
| R18 | Time pulled away (final-year exams, other demos) | High | Medium | Milestones by gates; the cut list |

**Cut list,** in order, if a milestone slips:

1. Video (images only).
2. M5 whole-image generation flag.
3. Instagram round trips (WhatsApp only).
4. Hosting (laptop demo).
5. Hindi findings text beyond the fixed templates (keep Hindi interface and disclaimers).

---

## 16. Planned repository layout

Only `.gitignore` and `docs/` exist today.

| Path | Contents |
|---|---|
| `app/` | Next.js PWA: `app/`, `components/`, `lib/kit/` (PDF builder), `lib/hash/`, `messages/en.json`, `messages/hi.json`, `tests/`, `e2e/` |
| `service/` | FastAPI analysis service: `gateway/`, `decode/`, `faces/`, `detectors/face/`, `detectors/edit/`, `signals/`, `fusion/`, `explain/`, `tests/` |
| `training/` | Kaggle notebooks and scripts; no data |
| `india_set/` | Generation and manipulation scripts, datasheet template; no images |
| `data_register/` | `datasets.yaml`, split manifests, licence evidence notes |
| `models/cards/` | Model cards (committed); weights are gitignored |
| `orrery/` | The verification harness (Python command-line tool) |
| `reports/` | Gate and spike reports, committed |
| `docs/` | These specifications, `DECISIONS.md`, runbooks, the privacy notice |
| `.github/workflows/` | CI |

---

## 17. Demo script (target ≤ 3:00)

All images on screen are synthetic India-set items or licence-cleared research images; none show a real private person.

| Time | Screen | Action | Narration (summary) | Evidence shown |
|---|---|---|---|---|
| 0:00–0:20 | Phone, PWA | Open the app in Hindi; read the notice | A screening aid, nothing kept | Notice screen |
| 0:20–0:50 | Phone | Pick a synthetic face-swap image that went through WhatsApp; analyse | Works on re-encoded images | Verdict, band, heatmap |
| 0:50–1:15 | Phone | Tap a region; read the findings | Why the system thinks so | Region list, findings |
| 1:15–1:40 | Phone | Download the kit; open it; check the hash on a laptop | The kit matches the file | PDF page 1 with disclaimer; `sha256sum` |
| 1:40–2:00 | Phone | Answer "intimate: yes" on another file | Guidance only; nothing uploaded | Network panel empty |
| 2:00–2:40 | Reports | G3, G5, G7 and G9 summaries | Measured, with commands | Report files |
| 2:40–3:00 | Datasheet | The India set and its AIKosh status | What stays after the project | Datasheet |

**Demo rules.** Only measured numbers, each from a report. Say "synthetic" whenever a synthetic face is on screen. Cut a segment rather than mock it.

---

## 18. What Garima Raksha will not claim

- That an image is real or fake. Only "signs of manipulation found" or "not found by these detectors", with a confidence band.
- Accuracy on intimate images, which are never tested (E1).
- Accuracy on any group or platform not in a gate report.
- Legal validity of the evidence kit.
- Any user numbers, partnerships or endorsements that do not exist.

---

## 19. Open questions

1. **Q1 — Verdict bands.** You asked for two verdicts (likely manipulated / likely authentic). I propose a third, "inconclusive", for scores between two thresholds and for low-quality inputs, because a wrong verdict hurts a victim either way (R7). Accept, or keep two? **Answered 2026-12-07:** Three bands: likely manipulated / inconclusive / likely authentic.
2. **Q2 — Intimate images.** Should the app refuse to analyse images the user says are intimate, and give guidance plus an on-device kit instead (E2, proposed)? Or analyse them server-side in memory with an "untested on this content" warning? Or analyse only on-device if S4 shows it works? **Answered 2026-12-07:** Refuse analysis of images the user says are intimate; give guidance plus StopNCII and the on-device kit only (E2).
3. **Q3 — Third-party images.** May a helper analyse an image of someone else? If yes, what does the notice require of them? **Answered 2026-12-07:** Yes. The notice asks the helper to analyse only with the person's permission or to help them report.
4. **Q4 — AIKosh route.** AIKosh accepts datasets only from institutions [`[docs]`](https://aikosh.indiaai.gov.in/static/datasets_EOI.pdf). Will your college or university register as an AIKosh organisation and submit the set with you as contributor? Who there should you ask?
5. **Q5 — Dataset licence.** Which licence for the India set (e.g. CC BY 4.0, which allows any use with attribution, or CC BY-NC 4.0)? AIKosh offers a drop-down [`[docs]`](https://aikosh.indiaai.gov.in/home/terms-n-conditions). **Answered 2026-12-07:** Decide after S3, since the generator's licence limits it; provisionally CC BY-NC 4.0.
6. **Q6 — Hosting and inference placement.** After S4: server-side on a free host (which one, which region), on-device, or a laptop demo only? Hugging Face Docker Spaces need a paid plan for personal accounts [`[docs]`](https://huggingface.co/docs/hub/spaces-overview). **Answered 2026-12-07:** A laptop demo until S4; choose hosting after S4.
7. **Q7 — Image in the kit.** By default the kit holds the hash, metadata, findings and a heatmap drawn on a blank outline, not the photo itself (so a shared kit does not spread the image). Should the user be able to opt in to an overlay on the photo? **Answered 2026-12-07:** Default: heatmap on a blank outline; the user may choose to include the photo.
8. **Q8 — Licences that need the owners.** (a) May models trained on FaceForensics++ ("non-commercial research and educational purposes" [`[docs]`](https://kaldir.vc.in.tum.de/faceforensics_tos.pdf)) serve a free public tool? (b) May you keep private copies on Kaggle? (c) What licence covers CASIA v2.0? Do you want to email the owners, and from which address? **Answered 2026-12-07:** Yes. Claude drafts the emails; Surya sends them.
9. **Q9 — Whole-image AI generation (M5).** Keep it as a flag only in v1, or drop it from v1? **Answered 2026-12-07:** Flag only in v1.
10. **Q10 — Consented real photos.** Do you want a private evaluation set of consented photos of real people (friends, volunteers)? It would need written consent, storage rules and deletion dates; it could never go to AIKosh. Or synthetic only? **Answered 2026-12-07:** No volunteer programme. At most 1–2 consented real photos with ordinary edits (attire, acne removal, beard, hair colour), private, never published and never sent to AIKosh (D-008).
11. **Q11 — DPDP dates.** Confirm the commencement dates of each Rule from the Gazette (reported: 13 Nov 2025 publication, most obligations from 13 May 2027 [`[secondary]`](https://www.taxmann.com/post/blog/analysis-indias-dpdp-act-and-rules/)). Do you want to consult your institution's legal or ethics office?
12. **Q12 — Ethics approval.** Does your institution require ethics-committee approval for this project or for the India set? If so, it comes before M1.
13. **Q13 — Laws and evidence wording.** Should the guidance list the IT Act and BNS sections the government names [`[docs]`](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2295500&reg=1&lang=1), or only the routes? And do you want a lawyer or legal-aid clinic to review the kit wording, including its status under the Bharatiya Sakshya Adhiniyam? **Answered 2026-12-07:** Yes: the government-named sections with links, as information, not legal advice.
14. **Q14 — Use of fellowship funds.** If awarded, what would you spend on (none is needed for the plan as written)? Any paid hosting or compute is your decision.
15. **Q15 — Problem evidence.** NCRB's breakdown of image-based abuse (e.g. IT Act s. 67A cases, cyber crime against women) was not read; do you want me to read the NCRB tables from a browser before the proposal is final, or keep the proposal to the verified totals?
16. **Q16 — Victim-support reviewer.** Is there a counsellor, NGO or women's cell at your institution who could review the guidance and wording?
17. **Q17 — Guide.** Who is your project guide, and who are the two alternative guides the endorsement form asks for [`[docs]`](https://fellowship.indiaai.gov.in/downloadPublicDocument/guidelines)?
18. **Q18 — Settled 2026-12-07.** The B.Sc. AI & ML is a 3-year programme; graduation is expected around April–May 2027, so tranche 2 uses the latest completed semester's grade sheet. The minimum is CGPA 7.0 or 70 %, as in the guidelines [`[docs]`](https://fellowship.indiaai.gov.in/downloadPublicDocument/guidelines); Surya's Head of Department confirmed 70 % (not the "minimum 80%" portal wording). Surya meets the threshold.
19. **Q19 — Name check.** Do you want a trademark and domain check on "Garima Raksha" before public use, as for Setsay?
20. **Q20 — Video in v1.** Keep short video in v1, or images only until M3? **Answered 2026-12-07:** Images only until M3.

---

## 20. References

| Source | Used for | Tag |
|---|---|---|
| https://fellowship.indiaai.gov.in/downloadPublicDocument/guidelines | UG eligibility, tranches, felicitation, mandatory documents, endorsement form, 10 per institute, first-come basis (identical file to the copy at govtschemes.in, SHA-256 compared `[observed]`) | `[docs]` |
| https://fellowship.indiaai.gov.in/announcements?category=DEADLINE | Deadline extended to 15 Dec 2026 | `[docs]` |
| http://fellowship.indiaai.gov.in/login | Portal eligibility text; tranche-2 wording that conflicts with the guidelines | `[docs]` |
| https://aikosh.indiaai.gov.in/static/datasets_EOI.pdf | Institutional contributors only; non-personal, anonymised, India-specific data; DPDP compliance | `[docs]` |
| https://aikosh.indiaai.gov.in/home/faqs | Contributor approval, formats, versions | `[docs]` |
| https://aikosh.indiaai.gov.in/home/terms-n-conditions | Licence drop-down; ownership | `[docs]` |
| https://aikosh.indiaai.gov.in/home/privacy-policy | Non-personal data recommended | `[docs]` |
| https://www.trai.gov.in/sites/default/files/2024-09/DPDT_11082024.pdf | DPDP Act, 2023 text (Gazette copy hosted by TRAI) | `[docs]` |
| https://www.pib.gov.in/PressReleasePage.aspx?PRID=2190014&reg=3&lang=2 | DPDP Rules notified; 18-month phase-in; notices; breaches; children; 90-day rights | `[docs]` |
| https://www.taxmann.com/post/blog/analysis-indias-dpdp-act-and-rules/ | Rule commencement dates | `[secondary]` |
| https://www.pib.gov.in/PressReleasePage.aspx?PRID=2295500&reg=1&lang=1 | Deepfake laws; IT Rules amendment of 10 Feb 2026; timelines; NCII SoP; NCRP; 1930; GAC; IndiaAI deepfake projects | `[docs]` |
| https://pib.gov.in/PressReleasePage.aspx?PRID=2241336 | NCRB cyber-crime totals 2021–2023; NCRP; 1930 | `[docs]` |
| https://www.scconline.com/blog/post/2025/11/12/meity-non-consensual-intimate-imagery-sop-24-hour-takedown-policy-scctimes/ | NCII SoP details | `[secondary]` |
| https://stopncii.org/faq/ and https://stopncii.org/how-it-works/ | Eligibility, on-device hashing, deepfakes included, under-18 route | `[docs]` |
| https://www.kaggle.com/docs/notebooks and https://www.kaggle.com/docs/efficient-gpu-usage | Kaggle GPUs, sessions, weekly quota | `[docs]` |
| https://research.google.com/colaboratory/faq.html | Colab limits | `[docs]` |
| https://huggingface.co/pricing and https://huggingface.co/docs/hub/spaces-overview | Spaces hardware; paid plan for Docker Spaces | `[docs]` |
| https://vercel.com/docs/plans/hobby and https://vercel.com/docs/limits | Hobby plan limits | `[docs]` |
| https://pypi.org/project/torch/ | PyTorch version and Python requirement | `[docs]` |
| Dataset pages in §8.2 | Contents, access, terms | `[docs]` |
| Method repositories in §8.3 | Licences | `[docs]` |
