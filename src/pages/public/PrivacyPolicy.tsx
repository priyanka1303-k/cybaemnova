import React from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '@/components/layout/PublicLayout';
import LegalPdfDownload from '@/components/legal/LegalPdfDownload';

const PrivacyPolicy: React.FC = () => {
  return (
    <PublicLayout>
      <article className="max-w-3xl mx-auto px-4 sm:px-6 pt-12 pb-20">
        <div className="flex items-start justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-2">Privacy Policy</h1>
            <p className="text-sm text-muted-foreground">Effective Date: 24 March 2026 · Version 1.0</p>
          </div>
          <LegalPdfDownload title="Privacy Policy" />
        </div>

        <div id="legal-content" className="prose prose-slate dark:prose-invert max-w-none space-y-6">
          <section className="space-y-3">
            <h2 className="text-xl font-semibold">1. Introduction</h2>
            <p>Cybaem Tech ("we", "our", "us"), acting as a <strong>Data Fiduciary</strong> under the Digital Personal Data Protection Act, 2023 (India), is committed to protecting your personal data. This Privacy Policy explains how we collect, use, store, and protect your information when you use Cybaem Nova ("Platform").</p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">2. Lawful Purpose of Data Processing</h2>
            <p>We process your personal data only for the following lawful purposes as defined under the DPDP Act:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>Providing and maintaining our Platform services (CRM, IT monitoring, asset management).</li>
              <li>Authenticating your identity and managing your account.</li>
              <li>Fulfilling contractual obligations for subscriptions and services.</li>
              <li>Complying with applicable laws and regulatory requirements.</li>
              <li>Preventing fraud, unauthorized access, and security incidents.</li>
              <li>Improving service quality based on aggregated, anonymized usage patterns.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">3. Data We Collect</h2>
            <ul className="list-disc pl-6 space-y-1">
              <li><strong>Identity Data:</strong> Name, email address, phone number, job title, company name.</li>
              <li><strong>Account Data:</strong> Login credentials, role, preferences, consent records.</li>
              <li><strong>Usage Data:</strong> Pages visited, features used, session duration, interaction logs.</li>
              <li><strong>Device Data:</strong> Browser type, OS, IP address, device identifiers, user agent.</li>
              <li><strong>Business Data:</strong> CRM records, leads, client information, deals, and proposals you input.</li>
              <li><strong>Communication Data:</strong> Support tickets, feedback, and correspondence.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">4. Explicit Consent Mechanism</h2>
            <p>In compliance with the DPDP Act, we obtain your explicit, informed consent before processing personal data:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li><strong>First Login Consent:</strong> A mandatory consent popup is displayed on your first login, requiring acceptance of Terms of Service, Privacy Policy, and DPDP Act data processing statement.</li>
              <li><strong>Granular Cookie Consent:</strong> A cookie consent banner allows you to selectively accept or reject categories of cookies (Essential, Analytics, Marketing).</li>
              <li><strong>Version-Tracked Consent:</strong> Each consent is logged with a version number. If policies are updated, you will be prompted to re-consent before continued access.</li>
              <li><strong>Withdrawal of Consent:</strong> You may withdraw consent at any time through your Privacy Dashboard without affecting the lawfulness of prior processing.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">5. Data Fiduciary Responsibilities</h2>
            <p>As the Data Fiduciary under the DPDP Act, Cybaem Tech undertakes the following obligations:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>Process personal data only for the purposes communicated to the Data Principal (you).</li>
              <li>Ensure accuracy and completeness of personal data.</li>
              <li>Implement reasonable security safeguards to protect data.</li>
              <li>Delete personal data when the purpose for which it was collected is fulfilled, unless retention is required by law.</li>
              <li>Appoint a Data Protection Officer to address inquiries and grievances.</li>
              <li>Comply with the directions of the Data Protection Board of India.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">6. Data Principal Rights</h2>
            <p>As a <strong>Data Principal</strong> under the DPDP Act, you have the following rights:</p>
            <ul className="list-disc pl-6 space-y-2">
              <li><strong>Right to Access:</strong> Request a summary of your personal data being processed and the processing activities. You can view this via your Privacy Dashboard.</li>
              <li><strong>Right to Correction:</strong> Request correction of inaccurate or misleading personal data, and completion of incomplete data.</li>
              <li><strong>Right to Erasure:</strong> Request deletion of your personal data when it is no longer necessary for the stated purpose. Deletion is completed within 90 days.</li>
              <li><strong>Right to Data Portability:</strong> Export your data in machine-readable format (JSON/CSV) through the Data Export feature.</li>
              <li><strong>Right to Withdraw Consent:</strong> Revoke previously given consent at any time. Withdrawal does not affect the lawfulness of processing done prior to withdrawal.</li>
              <li><strong>Right to Grievance Redressal:</strong> Lodge a grievance with our Grievance Officer regarding any data processing concerns.</li>
              <li><strong>Right to Nominate:</strong> Nominate any person to exercise your rights in the event of your death or incapacity, as per the DPDP Act.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">7. Data Breach Notification</h2>
            <p>In the event of a personal data breach, Cybaem Tech will:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>Notify the <strong>Data Protection Board of India</strong> within 72 hours of becoming aware of the breach.</li>
              <li>Notify all affected Data Principals (users) without unreasonable delay.</li>
              <li>Provide details including the nature of the breach, data affected, potential consequences, and remedial measures taken.</li>
              <li>Maintain an internal breach register for audit and compliance purposes.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">8. Cross-Border Data Transfer</h2>
            <p>Your personal data is primarily stored and processed in India. In the event of cross-border data transfer:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>Data will only be transferred to countries or territories notified as permissible by the Central Government of India under the DPDP Act.</li>
              <li>Adequate safeguards including contractual clauses and data processing agreements will be in place.</li>
              <li>No transfer will be made to restricted jurisdictions as notified by the Government.</li>
              <li>You will be informed of any cross-border transfer and its purpose.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">9. Data Retention Policy</h2>
            <ul className="list-disc pl-6 space-y-1">
              <li><strong>Active Account Data:</strong> Retained for the duration of your active subscription.</li>
              <li><strong>Audit Logs:</strong> Retained for 2 years for compliance and security purposes.</li>
              <li><strong>Consent Records:</strong> Retained for the period required by law (minimum 5 years).</li>
              <li><strong>Post-Deletion:</strong> Upon account deletion, personal data is anonymized or permanently deleted within 90 days.</li>
              <li><strong>Legal Holds:</strong> Data subject to legal proceedings or regulatory investigation may be retained beyond standard periods.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">10. Data Security</h2>
            <ul className="list-disc pl-6 space-y-1">
              <li>All data encrypted in transit (TLS 1.3) and at rest (AES-256).</li>
              <li>Role-based access controls (RBAC) limit data access to authorized personnel.</li>
              <li>Multi-tenant data isolation ensures complete separation of organizational data.</li>
              <li>Regular security audits, penetration testing, and vulnerability assessments.</li>
              <li>SOC2 and ISO 27001 readiness monitoring.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">11. Cookies</h2>
            <p>We use cookies to enhance your experience. You can manage cookie preferences through our Cookie Consent Banner. For full details, see our <Link to="/cookie-policy" className="text-primary underline">Cookie Policy</Link>.</p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">12. Third-Party Services</h2>
            <p>We may use third-party services for analytics, payment processing, and communication. These providers are contractually bound as Data Processors to protect your data and process it only as instructed by us.</p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">13. Children's Privacy</h2>
            <p>The Platform is not intended for use by individuals under 18 years of age. We do not knowingly collect data from minors. If we discover that data has been collected from a minor without verifiable parental consent, it will be deleted immediately.</p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">14. Changes to This Policy</h2>
            <p>We may update this Privacy Policy periodically. Material changes will increment the consent version, triggering a mandatory re-consent requirement for all users before continued access.</p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">15. Grievance Redressal</h2>
            <p>If you have any concerns about how your data is being handled, you may contact our designated Grievance Officer:</p>
            <div className="bg-muted/50 rounded-lg p-4 space-y-1 not-prose">
              <p className="font-semibold text-sm">Grievance Officer</p>
              <p className="text-sm text-muted-foreground">Email: grievance@cybaemtech.com</p>
              <p className="text-sm text-muted-foreground">Response Time: Within 30 days of receipt</p>
            </div>
            <p className="text-sm text-muted-foreground">If you are not satisfied with our response, you may file a complaint with the <strong>Data Protection Board of India</strong> as established under the DPDP Act, 2023.</p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">16. Data Protection Officer</h2>
            <div className="bg-muted/50 rounded-lg p-4 space-y-1 not-prose">
              <p className="font-semibold text-sm">Data Protection Officer (DPO)</p>
              <p className="text-sm text-muted-foreground">Email: dpo@cybaemtech.com</p>
              <p className="text-sm text-muted-foreground">Cybaem Tech Pvt. Ltd., Hyderabad, Telangana, India</p>
            </div>
          </section>
        </div>
      </article>
    </PublicLayout>
  );
};

export default PrivacyPolicy;
