import english from "../messages/en.json";
import hindi from "../messages/hi.json";

export type Locale = "en" | "hi";
export const messages = { en: english, hi: hindi };

export function SiteHeader({ lang, guide = false }: { lang: Locale; guide?: boolean }) {
  const copy = messages[lang];
  const root = lang === "en" ? "/" : "/hi/";
  return (
    <header className="site-header">
      <div className="header-inner">
        <a className="brand" href={root}>
          <span className="brand-mark" aria-hidden="true">✓</span>
          {copy.name}
        </a>
        <nav className="languages" aria-label={lang === "en" ? "Language" : "भाषा"}>
          <a href={guide ? "/guidance/" : "/"} lang="en" hrefLang="en" aria-current={lang === "en" ? "page" : undefined}>English</a>
          <a href={guide ? "/hi/guidance/" : "/hi/"} lang="hi" hrefLang="hi" aria-current={lang === "hi" ? "page" : undefined}>हिन्दी</a>
        </nav>
      </div>
    </header>
  );
}
