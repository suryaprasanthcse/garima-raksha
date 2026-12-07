import { Guidance } from "../../../../components/guidance";
import { SiteHeader } from "../../../../components/site-header";

export const metadata = { title: "शिकायत का मार्गदर्शन · गरिमा रक्षा" };

export default function HindiGuidance() {
  return <><SiteHeader lang="hi" guide /><main><Guidance lang="hi" /></main></>;
}
