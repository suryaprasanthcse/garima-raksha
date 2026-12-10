# Garima Raksha: An Explainable AI System to Detect Morphed Photos and Deepfakes and Help Victims Report Image-Based Abuse

**Applicant:** Surya Prasanth R, final-year B.Sc. AI & ML, Nandha Arts and Science College (Autonomous), Erode · **Project guide:** Dr. K. R. Ananth, M.C.A., M.Phil., Ph.D., Associate Professor and Head, Department of Artificial Intelligence · IndiaAI Fellowship (UG), AY 2026–27

Prototype: https://garima-raksha.netlify.app · Source: https://github.com/suryaprasanthcse/garima-raksha

**Problem.** Morphed photos and deepfakes are used to harass and threaten people. India registered 86,420 cyber-crime cases in 2023 (NCRB); in November 2025 MeitY issued a procedure to curb non-consensual intimate imagery, including morphed images, and in February 2026 the IT Rules were amended to cover deepfakes. A person who finds a fake image of themselves still has to work out, often alone, whether it is fake, how to keep proof and where to report it. The best-known research datasets are built from YouTube and celebrity videos, while images in India often reach people through WhatsApp or Instagram, which can recompress them.

**Objectives.** I will build Garima Raksha (*dignity–protection*), a free mobile web app in English and Hindi that, for a suspicious photo or short video, gives: (1) a verdict with calibrated confidence; (2) a heatmap of the regions that look altered; (3) an evidence kit — a PDF with the file's SHA-256 hash, time, metadata findings, the heatmap and plain-language findings; and (4) step-by-step reporting guidance: cybercrime.gov.in, helpline 1930, platform grievance routes, and StopNCII.org for intimate images.

**Method.** I will fine-tune CNN models on licence-cleared public research datasets: one detects face swaps, one locates spliced, copied or removed regions. I will add metadata checks, combine and calibrate the scores so a stated confidence matches real error rates, and explain results with Grad-CAM and the localiser's maps. A verification harness will measure accuracy per manipulation type, calibration, robustness to WhatsApp and Instagram recompression, fairness across skin tones and genders, and whether heatmaps overlap the truly edited areas. I will train on free Kaggle GPUs; the project needs no paid service.

**Dataset (AIKosh).** I will create an India-context test set of synthetic faces of people who do not exist, with documented, non-explicit edits and real WhatsApp and Instagram re-encodings, balanced across skin tones. Because it contains no real person, it is non-personal, as AIKosh requires. I will submit it to AIKosh through my institution, with a full datasheet.

**Ethics.** I will never generate, collect or store explicit or intimate images, real or fake, for any purpose, including testing. Uploads are analysed in memory and never stored; only the user's own downloaded kit keeps a copy. The app is for adults; images that may involve a minor are not analysed, and the user is directed to the national portal and 1930. Every result states that it is a screening aid, not proof, and that final judgement rests with cybercrime officials and courts. The design follows the DPDP Act, 2023 and its Rules. Every dataset is used only after its licence is verified.

**Expected outcomes.** A working, installable app in English and Hindi; open, reproducible reports of accuracy, robustness and fairness; a non-personal India-context dataset on AIKosh; and a final project report signed by my guide.

**Social impact.** Victims, and those who help them, get a private first check, a record they can hand to police or a platform, and the right reporting route in their language — at no cost, and with nothing stored.

**Timeline (after approval).** Months 1–2: dataset licences, synthetic-set pilot, baseline detectors. Months 3–4: calibration, robustness and fairness tests, app prototype; progress report endorsed by my guide (tranche 2). Months 5–6: full dataset and AIKosh submission, public demo, final report.
