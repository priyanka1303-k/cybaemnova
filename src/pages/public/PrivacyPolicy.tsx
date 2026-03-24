import React from 'react';
import PublicLayout from '@/components/layout/PublicLayout';

const PrivacyPolicy: React.FC = () => {
  return (
    <PublicLayout>
      <article className="max-w-3xl mx-auto px-4 sm:px-6 pt-12 pb-20 prose prose-slate dark:prose-invert">
        <h1 className="text-3xl font-bold mb-2">Privacy Policy</h1>
        <p className="text-sm text-muted-foreground mb-8">Effective Date: 24 March 2026 · Version 1.0</p>

        <section className="space-y-4">
          <h2 className="text-xl font-semibold">1. Introduction</h2>
          <p>Cybaem Tech ("we", "our", "us") is committed to protecting your personal data. This Privacy Policy explains how we collect, use, store, and protect your information when you use Cybaem Nova.</p>

          <h2 className="text-xl font-semibold">2. Data We Collect</h2>
          <p>We collect the following categories of personal data:</p>
          <ul className="list-disc pl-6 space-y-1">
            <li><strong>Identity Data:</strong> Name, email address, phone number, job title.</li>
            <li><strong>Account Data:</strong> Login credentials, role, preferences.</li>
            <li><strong>Usage Data:</strong> Pages visited, features used, session duration.</li>
            <li><strong>Device Data:</strong> Browser type, OS, IP address, device identifiers.</li>
            <li><strong>Business Data:</strong> CRM records, leads, client information you input.</li>
          </ul>

          <h2 className="text-xl font-semibold">3. How We Use Your Data</h2>
          <ul className="list-disc pl-6 space-y-1">
            <li>To provide and maintain our Services.</li>
            <li>To authenticate your identity and manage your account.</li>
            <li>To improve and personalize the Platform experience.</li>
            <li>To send service-related communications.</li>
            <li>To comply with legal obligations.</li>
            <li>To detect and prevent fraud or security incidents.</li>
          </ul>

          <h2 className="text-xl font-semibold">4. DPDP Act Compliance</h2>
          <p>In accordance with the Digital Personal Data Protection Act, 2023 (India):</p>
          <ul className="list-disc pl-6 space-y-1">
            <li>We process personal data only with your explicit consent.</li>
            <li>Data is collected only for specified, lawful purposes.</li>
            <li>You have the right to access, correct, and erase your personal data.</li>
            <li>You may withdraw consent at any time.</li>
            <li>Data breach notifications will be provided within 72 hours.</li>
            <li>No cross-border data transfer without adequate safeguards.</li>
          </ul>

          <h2 className="text-xl font-semibold">5. Your Rights</h2>
          <p>As a data principal under the DPDP Act, you have the right to:</p>
          <ul className="list-disc pl-6 space-y-1">
            <li><strong>Access:</strong> Request a copy of your personal data.</li>
            <li><strong>Correction:</strong> Request correction of inaccurate data.</li>
            <li><strong>Erasure:</strong> Request deletion of your personal data.</li>
            <li><strong>Portability:</strong> Export your data in machine-readable format.</li>
            <li><strong>Withdraw Consent:</strong> Revoke previously given consent.</li>
          </ul>

          <h2 className="text-xl font-semibold">6. Data Retention</h2>
          <p>We retain personal data only as long as necessary for the purposes described in this policy. Audit logs are retained for 2 years. Upon account deletion, personal data is anonymized or deleted within 90 days.</p>

          <h2 className="text-xl font-semibold">7. Data Security</h2>
          <ul className="list-disc pl-6 space-y-1">
            <li>All data is encrypted in transit (TLS 1.3) and at rest (AES-256).</li>
            <li>Role-based access controls limit data access.</li>
            <li>Multi-tenant data isolation ensures your data is separated.</li>
            <li>Regular security audits and vulnerability assessments.</li>
          </ul>

          <h2 className="text-xl font-semibold">8. Cookies</h2>
          <p>We use cookies to enhance your experience. You can manage cookie preferences through our Cookie Consent Banner. For details, see our cookie settings in the application.</p>

          <h2 className="text-xl font-semibold">9. Third-Party Services</h2>
          <p>We may use third-party services for analytics, payment processing, and communication. These providers are contractually bound to protect your data and process it only as instructed.</p>

          <h2 className="text-xl font-semibold">10. Children's Privacy</h2>
          <p>The Platform is not intended for use by individuals under 18 years of age. We do not knowingly collect data from minors.</p>

          <h2 className="text-xl font-semibold">11. Changes to This Policy</h2>
          <p>We may update this Privacy Policy periodically. Material changes will trigger a re-consent requirement. The version number and effective date will be updated accordingly.</p>

          <h2 className="text-xl font-semibold">12. Data Protection Officer</h2>
          <p>For any privacy-related inquiries or to exercise your data rights, contact our Data Protection Officer:</p>
          <p className="font-medium">dpo@cybaemtech.com</p>

          <h2 className="text-xl font-semibold">13. Grievance Redressal</h2>
          <p>If you have concerns about how your data is handled, you may contact our Grievance Officer at contact@cybaemtech.com. We will respond within 30 days.</p>
        </section>
      </article>
    </PublicLayout>
  );
};

export default PrivacyPolicy;
