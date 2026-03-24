import React from 'react';
import PublicLayout from '@/components/layout/PublicLayout';

const TermsOfService: React.FC = () => {
  return (
    <PublicLayout>
      <article className="max-w-3xl mx-auto px-4 sm:px-6 pt-12 pb-20 prose prose-slate dark:prose-invert">
        <h1 className="text-3xl font-bold mb-2">Terms of Service</h1>
        <p className="text-sm text-muted-foreground mb-8">Effective Date: 24 March 2026 · Version 1.0</p>

        <section className="space-y-4">
          <h2 className="text-xl font-semibold">1. Acceptance of Terms</h2>
          <p>By accessing or using Cybaem Nova ("Platform"), you agree to be bound by these Terms of Service. If you do not agree, you may not use the Platform.</p>

          <h2 className="text-xl font-semibold">2. Description of Service</h2>
          <p>Cybaem Nova is an AI-powered business management platform that provides CRM, IT monitoring, asset management, and related services to businesses ("Services").</p>

          <h2 className="text-xl font-semibold">3. User Accounts</h2>
          <ul className="list-disc pl-6 space-y-1">
            <li>You must provide accurate and complete registration information.</li>
            <li>You are responsible for maintaining the confidentiality of your account credentials.</li>
            <li>You must notify us immediately of any unauthorized use of your account.</li>
            <li>One person or entity may not maintain more than one account.</li>
          </ul>

          <h2 className="text-xl font-semibold">4. Acceptable Use</h2>
          <p>You agree not to:</p>
          <ul className="list-disc pl-6 space-y-1">
            <li>Use the Platform for any unlawful purpose.</li>
            <li>Attempt to gain unauthorized access to any part of the Platform.</li>
            <li>Interfere with or disrupt the Platform's infrastructure.</li>
            <li>Upload malicious code, viruses, or harmful data.</li>
            <li>Resell, sublicense, or redistribute the Platform without authorization.</li>
          </ul>

          <h2 className="text-xl font-semibold">5. Intellectual Property</h2>
          <p>All content, features, and functionality of the Platform are owned by Cybaem Tech and are protected by international copyright, trademark, and other intellectual property laws.</p>

          <h2 className="text-xl font-semibold">6. Data & Privacy</h2>
          <p>Your use of the Platform is also governed by our <a href="/privacy-policy" className="text-primary underline">Privacy Policy</a>. We process personal data in compliance with the Digital Personal Data Protection Act, 2023 (India).</p>

          <h2 className="text-xl font-semibold">7. Payment Terms</h2>
          <ul className="list-disc pl-6 space-y-1">
            <li>Subscription fees are billed in advance on a monthly or annual basis.</li>
            <li>All fees are non-refundable unless otherwise stated.</li>
            <li>We reserve the right to change pricing with 30 days' notice.</li>
          </ul>

          <h2 className="text-xl font-semibold">8. Service Availability</h2>
          <p>We strive for 99.9% uptime but do not guarantee uninterrupted service. Scheduled maintenance windows will be communicated in advance.</p>

          <h2 className="text-xl font-semibold">9. Limitation of Liability</h2>
          <p>To the maximum extent permitted by law, Cybaem Tech shall not be liable for any indirect, incidental, special, consequential, or punitive damages arising from your use of the Platform.</p>

          <h2 className="text-xl font-semibold">10. Termination</h2>
          <p>We may suspend or terminate your access at any time for violation of these terms. Upon termination, your right to use the Platform ceases immediately. You may export your data within 30 days of termination.</p>

          <h2 className="text-xl font-semibold">11. Governing Law</h2>
          <p>These Terms shall be governed by and construed in accordance with the laws of India. Any disputes shall be subject to the exclusive jurisdiction of the courts in Hyderabad, Telangana.</p>

          <h2 className="text-xl font-semibold">12. Changes to Terms</h2>
          <p>We reserve the right to modify these terms at any time. Users will be notified of material changes and required to re-accept updated terms before continued use.</p>

          <h2 className="text-xl font-semibold">13. Contact Us</h2>
          <p>For questions about these Terms, contact us at:</p>
          <p className="font-medium">contact@cybaemtech.com</p>
        </section>
      </article>
    </PublicLayout>
  );
};

export default TermsOfService;
