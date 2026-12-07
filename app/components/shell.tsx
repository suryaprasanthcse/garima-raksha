import type { ReactNode } from "react";
import { RegisterWorker } from "./register-worker";
import "../app/globals.css";

export function Shell({ children, lang }: { children: ReactNode; lang: "en" | "hi" }) {
  return (
    <html lang={lang}>
      {process.env.NODE_ENV === "production" && (
        <head>
          <meta httpEquiv="Content-Security-Policy"
            content="default-src 'self'; connect-src 'none'; form-action 'none'; object-src 'none'; base-uri 'none'; frame-src 'none'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; worker-src 'self'" />
          <meta name="referrer" content="no-referrer" />
          <link rel="icon" href="/icon-192.png" />
          <link rel="apple-touch-icon" href="/icon-192.png" />
        </head>
      )}
      <body>
        {children}
        <RegisterWorker />
      </body>
    </html>
  );
}
