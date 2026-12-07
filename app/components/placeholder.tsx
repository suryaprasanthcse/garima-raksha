import Link from "next/link";

export function Placeholder({
  name,
  description,
  lang,
}: {
  name: string;
  description: string;
  lang: "en" | "hi";
}) {
  return (
    <main>
      <nav aria-label={lang === "en" ? "Language" : "भाषा"}>
        <Link href="/" lang="en" hrefLang="en" aria-current={lang === "en" ? "page" : undefined}>
          English
        </Link>
        <Link href="/hi/" lang="hi" hrefLang="hi" aria-current={lang === "hi" ? "page" : undefined}>
          हिन्दी
        </Link>
      </nav>
      <h1>{name}</h1>
      <p>{description}</p>
    </main>
  );
}
