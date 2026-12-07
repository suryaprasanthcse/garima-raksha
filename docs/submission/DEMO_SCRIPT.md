# Three-minute nomination walkthrough

Start the static preview from the repository root with `npm --prefix app run preview`. Open `http://127.0.0.1:3000/`. Use `tmp_uploads/synthetic-shapes.jpg` for a live demo. Recreate it with `npm --prefix app run demo:fixture`. The numbered screenshots cover the same path if presenting from slides. The demo photo is generated from geometric shapes without faces or people.

| Time | Show | Say or do |
|---|---|---|
| 0:00–0:40 | [Photo selection](screenshots/01-photo-selection.png) | Introduce Garima Raksha as a private first check. Show the screening questions and the device-only notice. Choose the synthetic photo and select **Analyse on this device**. |
| 0:40–1:25 | [Result and heatmap](screenshots/02-result-heatmap.png) | Point to **Inconclusive** and **Prototype, not calibrated**. Toggle the overlay and blank outline. Explain that edge detail and compression can create the same signals. The software tag was deliberately written into the synthetic fixture. |
| 1:25–2:05 | [Evidence PDF](screenshots/03-evidence-pdf.png) | Keep the photo inclusion box unchecked. Download the PDF and point out the original SHA-256, UTC device time, EXIF finding and blank-outline heatmap. Read the screening-aid disclaimer. |
| 2:05–2:45 | [English guidance](screenshots/04-guidance-en.png) and [Hindi guidance](screenshots/05-guidance-hi.png) | Open the portal and platform routes on screen without submitting anything. Switch to Hindi. Return to the checker, answer **Yes** to the intimacy question without selecting a file, and show that the screen offers guidance and StopNCII. |
| 2:45–3:00 | [Project summary](PROJECT_SUMMARY.pdf) | Close with the status. G0 passed. The browser demo uses classical signals. Detector training starts after the remaining spikes and data gates. |
