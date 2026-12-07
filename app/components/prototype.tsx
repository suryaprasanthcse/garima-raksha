"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { analysePhoto, paintMap, type Analysis } from "../lib/forensics/analyse";
import { findingLines } from "../lib/forensics/findings";
import { ImageError } from "../lib/forensics/headers";
import { downloadEvidence } from "../lib/kit/pdf";
import { Guidance } from "./guidance";
import { messages, SiteHeader, type Locale } from "./site-header";

type Answer = "" | "yes" | "no" | "unsure";
type Choice = Exclude<Answer, "">;
type Copy = typeof messages.en;

function Question({ id, title, choices, answer, text, onChange }: {
  id: string;
  title: string;
  choices: readonly Choice[];
  answer: Answer;
  text: Copy;
  onChange: (value: Choice) => void;
}) {
  return (
    <fieldset className="question">
      <legend>{title}</legend>
      <div className="choices">
        {choices.map((choice) => (
          <label className="choice" key={choice}>
            <input type="radio" name={id} checked={answer === choice} onChange={() => onChange(choice)} />
            <span>{text[choice]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Heatmap({ result, includePhoto, label }: {
  result: Analysis;
  includePhoto: boolean;
  label: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (element) element.getContext("2d")?.drawImage(paintMap(result, includePhoto), 0, 0);
  }, [result, includePhoto]);
  return (
    <canvas ref={ref} className="heatmap" role="img" aria-label={label}
      width={result.preview.width} height={result.preview.height} />
  );
}

function ResultPanel({ result, lang, reset }: { result: Analysis; lang: Locale; reset: () => void }) {
  const copy = messages[lang];
  const [overlay, setOverlay] = useState(true);
  const [includePhoto, setIncludePhoto] = useState(false);
  const [status, setStatus] = useState<"idle" | "working" | "error">("idle");
  const resultHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => resultHeading.current?.focus(), []);

  async function download() {
    setStatus("working");
    try {
      await downloadEvidence(result, includePhoto, lang);
      setStatus("idle");
    } catch {
      setStatus("error");
    }
  }

  return (
    <>
      <section className="result-hero" aria-labelledby="result-title">
        <p className="status-tag">{copy.prototype}</p>
        <h1 tabIndex={-1} ref={resultHeading} id="result-title">{copy.inconclusive}</h1>
        <p className="band">{copy.band}</p>
        <p>{copy.resultHelp}</p>
        <p className="disclaimer">{copy.disclaimer}</p>
      </section>
      <section className="panel">
        <div className="panel-heading">
          <h2>{copy.heatmap}</h2>
          <div className="view-toggle" aria-label={copy.heatmap}>
            <button type="button" aria-pressed={overlay} onClick={() => setOverlay(true)}>{copy.overlay}</button>
            <button type="button" aria-pressed={!overlay} onClick={() => setOverlay(false)}>{copy.outline}</button>
          </div>
        </div>
        <Heatmap result={result} includePhoto={overlay} label={copy.mapAlt} />
        <p className="hint">{copy.mapHelp}</p>
      </section>
      <section className="panel">
        <h2>{copy.findings}</h2>
        <ul>{findingLines(result, copy).map((finding) => <li key={finding}>{finding}</li>)}</ul>
        <p className="hint">{copy.metadataCaveat}</p>
      </section>
      <section className="panel">
        <h2>{copy.evidence}</h2>
        <p>{copy.evidenceHelp}</p>
        <dl className="checksum">
          <dt>{copy.fileHash}</dt>
          <dd><code>{result.checksum}</code></dd>
        </dl>
        <label className="checkbox">
          <input type="checkbox" checked={includePhoto} onChange={(event) => setIncludePhoto(event.target.checked)} />
          <span>{copy.includePhoto}</span>
        </label>
        <button type="button" className="primary" onClick={download} disabled={status === "working"}>
          {status === "working" ? copy.pdfWorking : copy.download}
        </button>
        {status === "error" && <p className="error" role="alert">{copy.pdfError}</p>}
      </section>
      <div className="end-actions">
        <button className="secondary" type="button" onClick={reset}>{copy.another}</button>
        <a href={lang === "en" ? "/guidance/" : "/hi/guidance/"}>{copy.guidance}</a>
      </div>
    </>
  );
}

export function Prototype({ lang }: { lang: Locale }) {
  const copy = messages[lang];
  const [age, setAge] = useState<Answer>("");
  const [minor, setMinor] = useState<Answer>("");
  const [intimate, setIntimate] = useState<Answer>("");
  const [agreement, setAgreement] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<Analysis | null>(null);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const guide = lang === "en" ? "/guidance/" : "/hi/guidance/";
  const mode = age === "no" || minor === "yes" || minor === "unsure"
    ? "minor" : intimate === "yes" || intimate === "unsure" ? "intimate" : null;
  const eligible = age === "yes" && minor === "no" && intimate === "no";
  useEffect(() => {
    if (mode) document.getElementById("guidance-title")?.focus();
  }, [mode]);

  function reset() {
    setAge("");
    setMinor("");
    setIntimate("");
    setAgreement(false);
    setFile(null);
    setResult(null);
    setError("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!eligible || !agreement || !file || working) return;
    setWorking(true);
    setError("");
    try {
      setResult(await analysePhoto(file));
      setFile(null);
    } catch (problem) {
      setError(copy.errors[problem instanceof ImageError ? problem.code : "E-DECODE"]);
    } finally {
      setWorking(false);
    }
  }

  return (
    <>
      <SiteHeader lang={lang} />
      <main>
        {result ? <ResultPanel result={result} lang={lang} reset={reset} /> : mode ? (
          <>
            <Guidance lang={lang} mode={mode} />
            <button className="secondary" type="button" onClick={reset}>{copy.another}</button>
          </>
        ) : (
          <>
            <div className="intro">
              <p className="status-tag">{copy.prototype}</p>
              <h1>{copy.checkPhoto}</h1>
              <p>{copy.intro}</p>
              <p className="disclaimer">{copy.disclaimer}</p>
            </div>
            <form className="panel" onSubmit={submit} aria-busy={working}>
              <h2>{copy.before}</h2>
              <fieldset className="screening" disabled={working}>
                <Question id="age" title={copy.age} choices={["yes", "no"]} answer={age} text={copy} onChange={setAge} />
                <Question id="minor" title={copy.minor} choices={["yes", "no", "unsure"]} answer={minor} text={copy} onChange={setMinor} />
                <Question id="intimate" title={copy.intimate} choices={["yes", "no", "unsure"]} answer={intimate} text={copy} onChange={setIntimate} />
                {eligible && (
                  <>
                    <label className="file-picker">
                      <strong>{copy.choose}</strong>
                      <span className="hint">{copy.limits}</span>
                      <input type="file" accept="image/jpeg,image/png,image/webp"
                        onChange={(event) => { setFile(event.target.files?.[0] ?? null); setError(""); }} />
                    </label>
                    <label className="checkbox">
                      <input type="checkbox" checked={agreement} onChange={(event) => setAgreement(event.target.checked)} />
                      <span>{copy.consent}</span>
                    </label>
                  </>
                )}
              </fieldset>
              <button className="primary" type="submit" disabled={!eligible || !file || !agreement || working}>
                {working ? copy.working : copy.analyse}
              </button>
              {error && <p className="error" role="alert">{error}</p>}
            </form>
            <div className="end-actions">
              <p className="hint">{copy.supportOnly}</p>
              <a href={guide}>{copy.guidance}</a>
            </div>
          </>
        )}
      </main>
    </>
  );
}
