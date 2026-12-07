import type { ReactNode } from "react";
import { RegisterWorker } from "./register-worker";
import "../app/globals.css";

export function Shell({ children, lang }: { children: ReactNode; lang: "en" | "hi" }) {
  return (
    <html lang={lang}>
      <body>
        {children}
        <RegisterWorker />
      </body>
    </html>
  );
}
