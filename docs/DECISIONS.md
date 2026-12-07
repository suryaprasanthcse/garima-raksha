# Garima Raksha — Decisions

One entry per decision, newest last. Each entry gives the date, who decided, what was decided, the reason and evidence with its tags (as defined in MASTER_BLUEPRINT.md), and what it changes. An entry is never edited after it is committed; a later entry supersedes it.

Entries D-002 to D-007 were made while writing the founding specifications. They are **proposed**: each becomes decided when Surya commits this file, and any of them can be rejected in review, which removes it before the first commit.

---

## D-001 — Name and scope

- **Date:** 2026-12-07
- **Decided by:** Surya Prasanth R (project brief)
- **Decision:** The project is **Garima Raksha** (*garima*, dignity; *raksha*, protection), full title "Garima Raksha: An Explainable AI System to Detect Morphed Photos and Deepfakes and Help Victims Report Image-Based Abuse". It is a mobile-first installable web app in English and Hindi that, for a suspicious photo or short video, gives (1) a verdict with calibrated confidence, (2) a heatmap of altered regions, (3) an evidence kit (PDF with the original's SHA-256, a timestamp, metadata findings, the heatmap and plain-language findings) and (4) reporting guidance (cybercrime.gov.in, helpline 1930, platform takedown routes, StopNCII.org for intimate images).
- **Non-negotiable conditions set with it:** no explicit or intimate imagery generated, collected or stored for any purpose; every dataset's licence verified, with anything unverified a blocker; uploads analysed and not stored; the tool is a screening aid, not proof; fairness and robustness for Indian faces and social-media compression planned and measured; an Indian-context, non-explicit, consented or synthetic test set becomes the AIKosh dataset.
- **Context:** Surya's project for the IndiaAI Fellowship for undergraduate students, AY 2026–27. The application deadline is 15 December 2026 [`[docs]`](https://fellowship.indiaai.gov.in/announcements?category=DEADLINE); the guidelines require the project to be in AI and, for felicitation after graduation, proof of a dataset submitted to AIKosh, the completed project report signed by the guide and the final-semester grade sheet [`[docs]`](https://fellowship.indiaai.gov.in/downloadPublicDocument/guidelines).

**What it changes**

- Defines MASTER_BLUEPRINT.md §1, §3 and §10.
- A trademark and domain check on the name before any public listing is open question Q19.

---

## D-002 — Two evidence tags added to the Setsay set

- **Date:** 2026-12-07
- **Status:** proposed
- **Decision:** Besides `[docs]`, `[code]` and `[unmeasured]`, the specifications use `[secondary]` (a linked non-official source, used only where the official source could not be read, and never the only evidence for a gate) and `[observed]` (the output of a named command run on Surya's laptop, with its date).
- **Reason:** Several official Indian government pages refused automated reading on 2026-12-07 (MeitY, India Code, NCRB), so a few facts — the DPDP Rules' exact commencement dates, details of the NCII Standard Operating Procedure — are known only from law-firm or news summaries. Tagging them `[docs]` would overstate them; dropping them would hide useful context. The hardware facts came from commands, which `[docs]` and `[code]` don't describe.

**What it changes**

- MASTER_BLUEPRINT.md header note; every `[secondary]` fact has a matching open question or spike to replace it with an official source (Q11, S7).

---

## D-003 — Agents never handle dataset images

- **Date:** 2026-12-07
- **Status:** proposed
- **Decision:** AI agent sessions (builders and verifiers) never download, open, view, describe or process dataset images, the India set or any upload. Surya does every download, the content-safety audit and any viewing. Agents work on code, specifications, manifests and reports, and on synthetic canary files made for the privacy check.
- **Reason:** The ethics rule E1 forbids explicit or intimate imagery anywhere in the project; the only reliable way to keep it out of agent context, logs and transcripts is for agents never to touch image data. It also keeps the dataset terms' "researcher" obligations with the researcher: the FaceForensics++ terms, for example, let associates have access only after agreeing to the terms [`[docs]`](https://kaldir.vc.in.tum.de/faceforensics_tos.pdf).

**What it changes**

- MASTER_BLUEPRINT.md §13.1 (roles) and ORRERY_SPEC.md §6.1.

---

## D-004 — Findings text comes from fixed templates, not a generative model

- **Date:** 2026-12-07
- **Status:** proposed
- **Decision:** The plain-language findings in the result and the evidence kit are built from a fixed, versioned set of sentence templates in English and Hindi, filled with values from the analysis. No large language model writes or rewrites findings.
- **Reason:** Each sentence in a victim's evidence kit must be traceable to a detector output, a metadata field or a quality flag; a generative model can invent facts. Templates can be reviewed once in both languages (S7) and cost nothing to run, which fits the ₹0 budget; Claude Pro includes no API credits.

**What it changes**

- COMPILER_PIPELINE.md §10; `findings_version` in every result.

---

## D-005 — Hash on the device; the app never re-encodes; the service never hashes

- **Date:** 2026-12-07
- **Status:** proposed
- **Decision:** (1) The SHA-256 printed in the evidence kit is computed in the browser over the exact bytes of the user's file. (2) The app never resizes or re-encodes a file before upload; files over the size limit are refused with an explanation. (3) The service never computes, logs or returns a hash of an upload.
- **Reason:** (1) The hash must match the file the victim holds and may hand to police. (2) Recompression destroys the JPEG traces the edit localiser uses (CAT-Net works from JPEG compression artefacts [`[docs]`](https://github.com/mjkwon2021/CAT-Net)). (3) A hash stored or logged on the server could later link the service to a specific image, which contradicts "nothing kept".

**What it changes**

- COMPILER_PIPELINE.md §3.3, §4.1, §11, §14.2; MASTER_BLUEPRINT.md §9.2.

---

## D-006 — Confidence is shown in five calibrated bands, never as a raw score

- **Date:** 2026-12-07
- **Status:** proposed
- **Decision:** The calibrated probability is shown to users as one of five labelled bands (very low, low, uncertain, high, very high chance of manipulation). The raw probability is not returned by the public service; the Orrery reads it through an evaluation-only entry point.
- **Reason:** A precise score helps someone tune a fake until it passes (red-team case RT-07); bands still convey calibrated confidence, and G4 checks that each band's observed rate falls in its range. Bands are also easier to read and translate.

**What it changes**

- COMPILER_PIPELINE.md §8.3, §11; ORRERY_SPEC.md §7.5. The two-versus-three-verdict question is separate (Q1).

---

## D-007 — The AIKosh dataset contains synthetic people only

- **Date:** 2026-12-07
- **Status:** proposed
- **Decision:** The India-context test set submitted to AIKosh contains synthetic faces of people who do not exist, synthetic or public-domain scenes, scripted non-explicit manipulations and their re-encodings. It contains no photo of a real, identifiable person, consented or not.
- **Reason:** The DPDP Act defines personal data as any data about an individual who is identifiable [`[docs]`](https://www.trai.gov.in/sites/default/files/2024-09/DPDT_11082024.pdf); AIKosh's call for datasets asks for "non-personal, anonymized, and India-specific datasets" [`[docs]`](https://aikosh.indiaai.gov.in/static/datasets_EOI.pdf). A real face is personal data. Synthetic identities also avoid consent-withdrawal problems after publication.

**What it changes**

- MASTER_BLUEPRINT.md §8.4 and G13. Whether to build a separate private set of consented real photos is Q10; it would never go to AIKosh. The generator's licence must allow redistributing its outputs (S3).

---

## D-008 — Testing data: synthetic and licensed research data; no volunteers

- **Date:** 2026-12-07
- **Status:** accepted (Surya)
- **Decision:** Garima Raksha is trained and tested on synthetic face data and on licence-cleared public research datasets. There is no volunteer programme for real photos. At most one or two consented real photos may be used, and only with ordinary non-explicit edits (attire changed, acne removed, beard added, hair colour); they stay private, are never published and never go to AIKosh. No explicit or intimate image, real or synthetic, is ever generated, collected or stored.
- **Reason:** Volunteers for real images are not available, and real faces are personal data under the DPDP Act. The detector learns manipulation traces (blend boundaries, swap seams, splicing and recompression artefacts), which non-explicit edits of the same kinds exercise.

**What it changes**

- Q10 is answered. D-007 (synthetic people only on AIKosh) stands.
- ORRERY_SPEC.md: any real-photo check is a demo sanity check of at most two images, not a measured evaluation set.

---

## D-009 — Submission prototype (M0-demo)

- **Date:** 2026-12-08
- **Status:** proposed
- **Decision:** A prototype for the nomination uses classical image forensics only (error level analysis, noise residual, JPEG/EXIF metadata checks). It needs no dataset or training, is clearly labelled 'prototype, not calibrated, screening aid only', and always shows the inconclusive band unless a metadata finding is decisive. The trained detectors (D-FACE, D-EDIT) replace it after S2–S8 and G1.
- **Placement:** The submission prototype runs entirely on the device. The browser reads the photo, computes the findings and SHA-256, and generates the PDF. The photo never leaves the phone. The prototype ships as a static Next.js export and leaves the FastAPI skeleton available for later work.

