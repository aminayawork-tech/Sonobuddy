import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: { absolute: 'Privacy Policy — SonoBuddy AI' },
  description: 'SonoBuddy AI privacy policy: how we collect, use, and protect your data.',
  alternates: { canonical: 'https://www.sonobuddy.com/ai/privacy' },
};

const ACCENT = '#7c3aed';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-8">
      <h2 className="text-[15px] font-bold text-slate-900 mb-3">{title}</h2>
      <div className="space-y-3 text-[14px] text-slate-700 leading-relaxed">{children}</div>
    </section>
  );
}

export default function AiPrivacyPage() {
  return (
    <div className="min-h-screen bg-white px-5 pt-12 pb-16 max-w-2xl mx-auto">
      <Link href="/ai" className="inline-flex items-center gap-1 text-sm mb-6 hover:underline" style={{ color: ACCENT }}>
        ← SonoBuddy AI
      </Link>

      <h1 className="text-2xl font-bold mb-1" style={{ color: ACCENT }}>
        Privacy Policy
      </h1>
      <p className="text-xs text-slate-500 mb-8">Last updated: November 2026</p>

      <Section title="1. Introduction">
        SonoBuddy AI (&quot;we,&quot; &quot;us,&quot; or &quot;our&quot;) operates the SonoBuddy AI application and website at sonobuddyai.com. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our service. By using SonoBuddy AI, you agree to the terms of this policy.
      </Section>

      <Section title="2. Information We Collect">
        <b>Account information:</b> When you create an account, we collect your email address and a hashed password managed by our authentication provider (Supabase).<br /><br />
        <b>Ultrasound images:</b> Images you upload for analysis are transmitted securely to our AI processing service. We do not permanently store your uploaded images; they are processed in real time and discarded after the analysis is returned to you.<br /><br />
        <b>Usage data:</b> We collect anonymized information about how you interact with the app (pages visited, features used, scan counts) to improve our service.<br /><br />
        <b>Payment information:</b> Billing and payment data are handled entirely by Apple through In-App Purchase. We never store your credit card number or full payment details on our servers.
      </Section>

      <Section title="3. How We Use Your Information">
        We use the information we collect to:
        <ul className="mt-2 list-disc pl-5 space-y-1">
          <li>Provide, operate, and maintain the SonoBuddy AI service</li>
          <li>Process AI-guided ultrasound study walkthroughs</li>
          <li>Manage your account and subscription</li>
          <li>Send transactional emails (account creation, password reset)</li>
          <li>Monitor usage to enforce plan limits and prevent abuse</li>
          <li>Improve and develop new features based on aggregated usage patterns</li>
        </ul>
      </Section>

      <Section title="4. Medical Disclaimer">
        SonoBuddy AI is an educational study tool only. It is <strong>not a substitute for professional medical care</strong> and does not provide medical advice, diagnosis, or treatment. Always seek the advice of a licensed physician or other qualified healthcare provider with any questions regarding a medical condition. Do not use SonoBuddy AI as the basis for any medical decision.
      </Section>

      <Section title="5. Data Sharing and Third Parties">
        We do not sell your personal information. We share data only with:<br /><br />
        <b>Anthropic:</b> Ultrasound images and related prompts are sent to Anthropic&apos;s API for AI processing. Anthropic&apos;s data practices are governed by their own privacy policy.<br /><br />
        <b>Supabase:</b> Manages user authentication and profile storage. Data is encrypted at rest and in transit.<br /><br />
        <b>Apple (In-App Purchase) and Google Play Billing:</b> Handle subscription payments on iPhone and Android. Subject to their privacy policies.<br /><br />
        <b>Vercel:</b> Hosts the application and processes request logs. We also use Vercel Web Analytics to count page views and see which features are used. It doesn&apos;t use cookies, doesn&apos;t identify you, and isn&apos;t linked to your account.<br /><br />
        <b>Resend:</b> Sends account emails such as sign-up confirmation and password reset.
      </Section>

      <Section title="6. Data Retention">
        Account data is retained for as long as your account is active. If you delete your account, we will remove your personal data within 30 days, except where we are required to retain it by law (e.g., financial records). Uploaded images are not retained after analysis is complete.
      </Section>

      <Section title="7. Security">
        We implement industry-standard security measures including TLS encryption in transit, encrypted storage, and access controls. However, no method of transmission or storage is 100% secure. We encourage you not to upload images containing patient-identifying information.
      </Section>

      <Section title="8. HIPAA Notice">
        SonoBuddy AI is not a HIPAA-covered entity. Do not upload protected health information (PHI) as defined under HIPAA. If your use case requires HIPAA compliance, please contact us at <a href="mailto:hello@sonobuddy.com" className="text-[#7c3aed] underline">hello@sonobuddy.com</a> before proceeding.
      </Section>

      <Section title="9. Children's Privacy">
        SonoBuddy AI is intended for use by students and learners aged 18 and over and is not directed to individuals under 18. We do not knowingly collect personal information from children.
      </Section>

      <Section title="10. Your Rights">
        Depending on your jurisdiction, you may have the right to access, correct, or delete your personal data. To exercise any of these rights, please contact us at <a href="mailto:hello@sonobuddy.com" className="text-[#7c3aed] underline">hello@sonobuddy.com</a>.
        <span id="scan-images" className="mt-3 block scroll-mt-6">
          <strong>Scan images:</strong> images you analyze are sent to our AI provider to generate the study walkthrough and are not stored on our servers. If &ldquo;Keep scan images on this device&rdquo; is on (Account page), a redacted, reduced-size copy is saved only in the app&apos;s local storage on your device so you can view it in History. You can turn this off or remove saved images at any time, and deleting the app removes them.
        </span>
        <span id="delete-account" className="mt-3 block scroll-mt-6">
          <strong>Deleting your account:</strong> in the app, open the menu (☰) on the Home screen, tap <strong>Account</strong>, then <strong>Delete account</strong> at the bottom. This immediately and permanently deletes your account, profile, and all saved scan history. You can also email <a href="mailto:hello@sonobuddy.com" className="text-[#7c3aed] underline">hello@sonobuddy.com</a> from your account email and we will delete it within 30 days. App Store subscriptions must be canceled separately in your Apple ID settings.
        </span>
      </Section>

      <Section title="11. Changes to This Policy">
        We may update this Privacy Policy from time to time. We will notify you of significant changes by email or by displaying a notice in the app. Continued use of SonoBuddy AI after changes take effect constitutes acceptance of the revised policy.
      </Section>

      <Section title="12. Contact Us">
        Questions about this Privacy Policy? Contact us at:<br />
        <a href="mailto:hello@sonobuddy.com" className="text-[#7c3aed] underline">hello@sonobuddy.com</a>
      </Section>
    </div>
  );
}
