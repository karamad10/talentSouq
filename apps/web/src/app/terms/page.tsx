import { BRAND } from "@/lib/brand";
import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, type LegalSection } from "@/components/legal-page";
import { getPreferences } from "@/lib/locale";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Review the rules, responsibilities, paid plan notes, disclaimers, and contact details for using TalentSouq."
};

const sections: LegalSection[] = [
  {
    title: "Eligibility and accounts",
    body: <p>You must be at least 16 and legally able to enter this agreement. Keep account details accurate and credentials secure. You are responsible for activity under your account and must promptly report suspected unauthorized access.</p>
  },
  {
    title: "The service",
    body: <p>TalentSouq helps seekers discover and apply for jobs and helps employers publish roles and manage applicants. We are not an employer, recruitment agency, or party to agreements between users. We do not guarantee interviews, hires, candidates, job availability, or the accuracy of user content.</p>
  },
  {
    title: "User responsibilities",
    items: [
      "Provide lawful, accurate, and non-misleading content and only upload information you have the right to use.",
      "Do not discriminate unlawfully, impersonate others, scrape the service, send spam, introduce malware, evade access controls, or use TalentSouq for fraud or illegal activity.",
      "Employers are responsible for job-posting legality, hiring decisions, and all employment-related obligations."
    ]
  },
  {
    title: "Community rules: zero tolerance",
    body: (
      <>
        <p>There is no tolerance on TalentSouq for objectionable content or abusive users. You must not post, send, or upload content that is hateful, harassing, threatening, sexually explicit, violent, defamatory, fraudulent (including fake jobs or requests for payment from candidates), or otherwise objectionable.</p>
        <p>Every post, profile, job, and conversation in the app can be reported, and any user can be blocked. A blocked user can no longer message you, and you no longer see their posts or conversations. We review every report within 24 hours. We remove content that breaks these rules and suspend or permanently remove the accounts of users who post it.</p>
      </>
    )
  },
  {
    title: "Content and privacy",
    body: <p>You retain ownership of your content and grant TalentSouq a limited, worldwide licence to host, process, reproduce, and display it only as needed to provide, secure, and improve the service. Our <Link href="/privacy">Privacy Policy</Link> explains how personal data is handled.</p>
  },
  {
    title: "Organization plans",
    body: <p>Certain employer features may require an eligible paid organization plan. Purchases and plan changes are not offered inside the mobile app. If your organization has acquired a plan through an authorized channel, its features become available when the entitlement is active. Applicable order terms control price, renewal, cancellation, taxes, and refunds.</p>
  },
  {
    title: "Moderation and termination",
    body: <p>We automatically filter abusive language from posts and messages, act on reports within 24 hours, and may review, restrict, hide, or remove content and suspend or terminate accounts that violate these Terms, create risk, or are required to be restricted by law. You may stop using the service and delete your account in the app at any time (Profile, then Delete account).</p>
  },
  {
    title: "Third-party services",
    body: <p>The service relies on providers including Supabase (hosting and sign-in), Apple and Google (optional sign-in), Resend (email), Anthropic and Voyage AI (optional AI features), Stripe (website payments), Expo, and Sentry, and may link to third-party services. Their own terms and privacy practices apply. We are not responsible for third-party services outside our control.</p>
  },
  {
    title: "Disclaimers and liability",
    body: <p>To the maximum extent permitted by law, TalentSouq is provided as is and as available without implied warranties. TalentSouq is not liable for indirect, incidental, special, consequential, or punitive loss, lost profits, lost opportunities, or user conduct. Our aggregate liability is limited to the greater of AED 500 or the fees you paid us in the 12 months before the claim. These limits do not apply where prohibited by law.</p>
  },
  {
    title: "Governing law and changes",
    body: <p>These Terms are governed by the laws of the United Arab Emirates, without regard to conflict-of-law rules, subject to mandatory consumer protections that apply where you live. We may update these Terms and will post the revised date. Material changes may also be communicated in the service.</p>
  },
  {
    title: "Contact",
    body: <p>Questions can be sent to <a href={`mailto:${BRAND.email.privacy}`}>{BRAND.email.privacy}</a>. Triovate Management Consultancies L.L.C, Dubai, United Arab Emirates.</p>
  }
];

export default async function TermsPage() {
  const { locale, theme } = await getPreferences();

  return (
    <LegalPage
      locale={locale}
      theme={theme}
      title={{ en: "Terms of Service", ar: "شروط الخدمة" }}
      updated="2026-12-08"
      summary="These Terms govern your use of TalentSouq. By creating an account or using the service, you agree to them. If you use TalentSouq for an organization, you confirm that you are authorized to bind that organization."
      sections={sections}
      related={{
        href: "/privacy",
        label: { en: "Read the Privacy Policy", ar: "اقرأ سياسة الخصوصية" },
        text: {
          en: "The Terms explain how TalentSouq can be used. The Privacy Policy explains how personal data is handled.",
          ar: "توضّح الشروط كيف يمكن استخدام TalentSouq، وتوضّح سياسة الخصوصية كيف نتعامل مع البيانات الشخصية."
        }
      }}
    />
  );
}
