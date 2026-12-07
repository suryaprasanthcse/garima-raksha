import { messages, type Locale } from "./site-header";

const verifiedOn = "2026-12-08";
const pib = "https://www.pib.gov.in/PressReleasePage.aspx?PRID=2295500&lang=1&reg=1";
const mha = "https://www.pib.gov.in/PressReleasePage.aspx?PRID=2287674&lang=1&reg=1";

const routes = {
  portal: {
    // [unverified] Direct portal fetch was unavailable. The exact URL is verified in MHA guidance.
    url: "https://cybercrime.gov.in/",
    source: mha,
    en: ["National Cyber Crime Reporting Portal", "File a cybercrime report. The portal has a special focus on crimes against women and children."],
    hi: ["राष्ट्रीय साइबर अपराध रिपोर्टिंग पोर्टल", "ऑनलाइन साइबर अपराध की शिकायत दर्ज करें। पोर्टल महिलाओं और बच्चों के विरुद्ध अपराधों पर विशेष ध्यान देता है।"],
  },
  helpline: {
    url: "tel:1930",
    source: mha,
    en: ["Call 1930", "Call the national helpline for help lodging an online cyber complaint."],
    hi: ["1930 पर फ़ोन करें", "ऑनलाइन साइबर शिकायत दर्ज करने में मदद के लिए राष्ट्रीय हेल्पलाइन पर फ़ोन करें।"],
  },
  stop: {
    url: "https://stopncii.org/",
    source: "https://stopncii.org/faq/",
    en: ["StopNCII.org", "If the intimate image shows you at age 18 or older, StopNCII can help on participating public platforms. It makes a file fingerprint on your device. It does not report to police or cover encrypted chats."],
    hi: ["StopNCII.org", "अगर अंतरंग तस्वीर में आप हैं और उस समय आपकी उम्र 18 साल या अधिक थी, तो StopNCII भाग लेने वाले सार्वजनिक प्लेटफ़ॉर्म पर मदद कर सकता है। फ़ाइल का डिजिटल फ़िंगरप्रिंट डिवाइस पर बनता है। यह पुलिस को शिकायत नहीं भेजता और एन्क्रिप्टेड चैट पर लागू नहीं होता।"],
  },
  youth: {
    url: "https://takeitdown.ncmec.org/",
    source: "https://takeitdown.ncmec.org/faq/",
    en: ["Take It Down", "This service can help if an intimate image of you was taken when you were under 18. Use a copy you already have on your device."],
    hi: ["Take It Down", "अगर आपकी अंतरंग तस्वीर 18 साल से कम उम्र में ली गई थी, तो यह सेवा मदद कर सकती है। अपने डिवाइस पर पहले से मौजूद कॉपी का इस्तेमाल करें।"],
  },
  platform: {
    url: "https://gac.gov.in/",
    source: pib,
    en: ["Platform Grievance Officer and GAC", "Report the post on its platform, then contact its Grievance Officer if needed. Save the post link and complaint reference. If the grievance remains unresolved, see the Grievance Appellate Committee appeal process and officer directory."],
    hi: ["प्लेटफ़ॉर्म का शिकायत अधिकारी और GAC", "पहले उसी प्लेटफ़ॉर्म पर पोस्ट की शिकायत करें। ज़रूरत होने पर उसके शिकायत अधिकारी से संपर्क करें। पोस्ट की लिंक और शिकायत नंबर रखें। मामला हल न हो तो शिकायत अपीलीय समिति की प्रक्रिया और अधिकारियों की सूची देखें।"],
  },
  whatsapp: {
    url: "https://help.whatsapp.com/requests/3211548285698839/",
    source: "https://help.whatsapp.com/requests/3211548285698839/",
    en: ["WhatsApp India Grievance Officer", "Use WhatsApp’s India grievance channel for an issue on WhatsApp."],
    hi: ["WhatsApp भारत शिकायत अधिकारी", "WhatsApp से जुड़ी समस्या के लिए उसके भारत शिकायत चैनल का इस्तेमाल करें।"],
  },
};

// [unverified] A direct Instagram India grievance page required login during review.
// The GAC's official officer directory provides the route instead.
type Mode = "all" | "intimate" | "minor";
type RouteKey = keyof typeof routes;
const routeSets: Record<Mode, RouteKey[]> = {
  all: ["portal", "helpline", "platform", "whatsapp", "stop", "youth"],
  intimate: ["stop", "portal", "helpline", "platform"],
  minor: ["portal", "helpline", "youth"],
};
const text = {
  en: {
    title: "Reporting guide", intro: "Choose the route that fits your situation. You can report without an analysis result.",
    intimate: "Use the routes below for help with an intimate image. This app does not open or analyse it.",
    minor: "Use the routes below for help if you or someone shown may be under 18.",
    source: "Source verified", legal: "Laws the government lists for deepfake cases",
    laws: "IT Act sections 66C, 66D, 66E, 67 and 67A. BNS sections 319, 336, 353 and 111. This is not legal advice.",
    official: "Government source",
  },
  hi: {
    title: "शिकायत का मार्गदर्शन", intro: "अपनी स्थिति के अनुसार सही रास्ता चुनें। शिकायत के लिए जाँच का नतीजा ज़रूरी नहीं है।",
    intimate: "अंतरंग तस्वीर के मामले में मदद के लिए नीचे दिए रास्ते अपनाएँ। ऐप वह तस्वीर नहीं खोलता और उसकी जाँच नहीं करता।",
    minor: "अगर आपकी उम्र 18 साल से कम है या तस्वीर में कोई नाबालिग हो सकता है, तो नीचे दिए रास्ते अपनाएँ।",
    source: "स्रोत सत्यापित", legal: "डीपफ़ेक के मामलों में सरकार द्वारा बताए गए कानून",
    laws: "IT अधिनियम की धाराएँ 66C, 66D, 66E, 67 और 67A। भारतीय न्याय संहिता की धाराएँ 319, 336, 353 और 111। यह कानूनी सलाह नहीं है।",
    official: "सरकारी स्रोत",
  },
};

export function Guidance({ lang, mode = "all" }: { lang: Locale; mode?: Mode }) {
  const copy = text[lang];
  return (
    <section className="guidance-content" aria-labelledby="guidance-title">
      <div className="intro">
        <h1 id="guidance-title" tabIndex={mode === "all" ? undefined : -1}>{copy.title}</h1>
        <p>{mode === "all" ? copy.intro : copy[mode]}</p>
        <p className="disclaimer">{messages[lang].disclaimer}</p>
      </div>
      <div className="route-list">
        {routeSets[mode].map((key) => {
          const route = routes[key];
          const [title, description] = route[lang];
          return (
            <article className="panel route" key={key}>
              <h2><a rel="noreferrer" href={route.url}>{title}</a></h2>
              <p>{description}</p>
              <a className="source" rel="noreferrer" href={route.source}>{copy.source} · {verifiedOn}</a>
            </article>
          );
        })}
      </div>
      {mode === "all" && (
        <details className="panel">
          <summary>{copy.legal}</summary>
          <p>{copy.laws}</p>
          <a className="source" rel="noreferrer" href={pib}>{copy.official}</a>
        </details>
      )}
    </section>
  );
}
