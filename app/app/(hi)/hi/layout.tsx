import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Shell } from "../../../components/shell";
import messages from "../../../messages/hi.json";

export const metadata: Metadata = { title: messages.name, manifest: "/manifest.webmanifest" };
export const viewport: Viewport = { themeColor: "#f8f5ef" };

export default function Layout({ children }: { children: ReactNode }) {
  return <Shell lang="hi">{children}</Shell>;
}
