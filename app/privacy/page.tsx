import type { Metadata } from "next";
import { PrivacyContent } from "./PrivacyContent";

export const metadata: Metadata = {
  title: "Privacy & gegevens",
  description:
    "Hoe Top 2000 Checker omgaat met je streamingbibliotheek, tokens en sessiegegevens.",
};

export default function PrivacyPage() {
  return <PrivacyContent />;
}
