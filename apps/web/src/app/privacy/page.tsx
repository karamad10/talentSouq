import { BRAND } from "@/lib/brand";
import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "@/components/legal-page";
import { getPreferences } from "@/lib/locale";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Learn what personal data TalentSouq collects, how it is used, and the choices available to job seekers and employers."
};

const sections: LegalSection[] = [
  {
    title: "Data we collect",
    items: [
      "Account and contact information, including name, email address, optional phone number, role, and authentication records.",
      "Profile and recruitment content, including photos, company details, CVs, job posts, applications, cover letters, skills, and messages.",
      "Subscription records, including Stripe customer identifiers, plan, status, and billing cycle. TalentSouq does not receive or store full payment-card details.",
      "Technical data needed to operate and secure the service, including push tokens, app interactions, crash reports, diagnostics, and security logs."
    ]
  },
  {
    title: "How we use data",
    items: [
      "Provide accounts, profiles, job discovery, applications, messaging, notifications, and employer features.",
      "Authenticate users, prevent abuse, secure the service, provide support, and diagnose reliability issues.",
      "Process employer subscriptions, maintain plan entitlements, comply with law, and enforce our Terms.",
      "We send job match emails based on your profile and job preferences. You can switch them off or change how often they arrive in the app or with the unsubscribe link in any of these emails. We record whether these emails are opened and which jobs are clicked, to improve the matches."
    ]
  },
  {
    title: "When data is shared",
    body: <p>Recruitment content is shared with other users only as the service requires—for example, an employer can see information a seeker submits with an application, and seekers can see published employer and job information. We use Supabase for authentication, database, and file storage; Resend for email; Stripe for payment processing; Expo for push delivery; and Sentry for crash diagnostics. When you use our AI features (such as CV import, CV Match, TalentAI, and job matching), the CV, profile, and job text involved is sent to Anthropic, which reads and summarises it, and to Voyage AI, which turns it into data used to match people with jobs. Both are based in the United States and process this data only to provide these features to us. We do not sell personal data or share it for third-party advertising.</p>
  },
  {
    title: "Legal bases and international transfers",
    body: <p>Depending on where you live, we process data to perform our contract with you, pursue legitimate interests such as security and service improvement, comply with legal obligations, and act on consent where required. Service providers may process data outside your country. Where applicable, we use contractual and other safeguards required for international transfers.</p>
  },
  {
    title: "Retention and security",
    body: <p>We retain information while your account is active and as needed for the purposes above. After deletion, limited records may be retained where legally required or necessary to resolve disputes and prevent fraud. We use access controls, encryption in transit, row-level database policies, and other reasonable safeguards, but no system can guarantee absolute security.</p>
  },
  {
    title: "Your choices and rights",
    body: <p>You can update profile information and notification preferences in the app. You can delete your account from Profile → Account → Delete account. Depending on your location, you may also request access, correction, deletion, restriction, portability, or object to processing, and may complain to your local data-protection authority.</p>
  },
  {
    title: "Children",
    body: <p>TalentSouq is not intended for children under 16. We do not knowingly collect personal data from children under 16.</p>
  },
  {
    title: "Changes and contact",
    body: <p>We may update this policy and will post the revised date here. Questions or privacy requests can be sent to <a href={`mailto:${BRAND.email.privacy}`}>{BRAND.email.privacy}</a>. The responsible entity is Triovate Management Consultancies L.L.C, Dubai, United Arab Emirates.</p>
  }
];

export default async function PrivacyPage() {
  const { locale, theme } = await getPreferences();

  return (
    <LegalPage
      locale={locale}
      theme={theme}
      title={{ en: "Privacy Policy", ar: "سياسة الخصوصية" }}
      updated="2026-12-16"
      summary="Triovate Management Consultancies L.L.C operates the TalentSouq recruitment platform for job seekers and employers. This policy explains what data we collect, why we use it, and the choices available to you."
      sections={sections}
      related={{
        href: "/terms",
        label: { en: "Read the Terms of Service", ar: "اقرأ شروط الخدمة" },
        text: {
          en: "The Privacy Policy explains how data is handled. The Terms explain the rules for using TalentSouq.",
          ar: "توضّح سياسة الخصوصية كيف نتعامل مع البيانات، وتوضّح الشروط قواعد استخدام TalentSouq."
        }
      }}
    />
  );
}
