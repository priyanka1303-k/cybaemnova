import React from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '@/components/layout/PublicLayout';
import LegalPdfDownload from '@/components/legal/LegalPdfDownload';

const CookiePolicy: React.FC = () => {
  return (
    <PublicLayout>
      <article className="max-w-3xl mx-auto px-4 sm:px-6 pt-12 pb-20">
        <div className="flex items-start justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-2">Cookie Policy</h1>
            <p className="text-sm text-muted-foreground">Effective Date: 24 March 2026 · Version 1.0</p>
          </div>
          <LegalPdfDownload title="Cookie Policy" />
        </div>

        <div id="legal-content" className="prose prose-slate dark:prose-invert max-w-none space-y-6">
          <section className="space-y-3">
            <h2 className="text-xl font-semibold">1. What Are Cookies?</h2>
            <p>Cookies are small text files stored on your device when you visit a website. They help websites remember your preferences, understand how you interact with the site, and improve your overall experience.</p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">2. Types of Cookies We Use</h2>

            <h3 className="text-lg font-medium">a) Essential Cookies (Always Active)</h3>
            <p>These cookies are necessary for the Platform to function and cannot be disabled. They include:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>Authentication and session management cookies.</li>
              <li>Security cookies (CSRF protection, fraud prevention).</li>
              <li>Cookie consent preference storage.</li>
              <li>Load balancing and infrastructure cookies.</li>
            </ul>

            <h3 className="text-lg font-medium">b) Analytics Cookies (Optional)</h3>
            <p>These cookies help us understand how visitors interact with the Platform:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>Page views, session duration, bounce rate.</li>
              <li>Feature usage and navigation patterns.</li>
              <li>Error tracking and performance monitoring.</li>
              <li>Provider: Google Analytics (GA4).</li>
            </ul>

            <h3 className="text-lg font-medium">c) Marketing Cookies (Optional)</h3>
            <p>These cookies are used for advertising and retargeting purposes:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>Tracking ad campaign effectiveness.</li>
              <li>Retargeting visitors with relevant advertisements.</li>
              <li>Providers: Google Ads, Meta (Facebook) Pixel.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">3. How We Use Cookies</h2>
            <ul className="list-disc pl-6 space-y-1">
              <li>To keep you signed in during your session.</li>
              <li>To remember your language and display preferences.</li>
              <li>To analyze traffic patterns and improve the Platform.</li>
              <li>To measure the effectiveness of marketing campaigns.</li>
              <li>To provide personalized content and recommendations.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">4. Third-Party Cookies</h2>
            <p>We may use cookies set by third-party services:</p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse not-prose">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 pr-4 font-semibold">Provider</th>
                    <th className="text-left py-2 pr-4 font-semibold">Purpose</th>
                    <th className="text-left py-2 font-semibold">Category</th>
                  </tr>
                </thead>
                <tbody className="text-muted-foreground">
                  <tr className="border-b"><td className="py-2 pr-4">Google Analytics</td><td className="py-2 pr-4">Usage analytics</td><td className="py-2">Analytics</td></tr>
                  <tr className="border-b"><td className="py-2 pr-4">Google Ads</td><td className="py-2 pr-4">Ad conversion tracking</td><td className="py-2">Marketing</td></tr>
                  <tr className="border-b"><td className="py-2 pr-4">Meta (Facebook)</td><td className="py-2 pr-4">Retargeting ads</td><td className="py-2">Marketing</td></tr>
                  <tr><td className="py-2 pr-4">Microsoft Clarity</td><td className="py-2 pr-4">Heatmaps & behavior</td><td className="py-2">Analytics</td></tr>
                </tbody>
              </table>
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">5. Managing Your Cookie Preferences</h2>
            <p>You can manage cookies in several ways:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li><strong>Cookie Consent Banner:</strong> When you first visit our site, a banner allows you to accept or reject optional cookies by category.</li>
              <li><strong>Privacy Dashboard:</strong> Logged-in users can update cookie preferences at any time from their Privacy Dashboard.</li>
              <li><strong>Browser Settings:</strong> Most browsers allow you to block or delete cookies. Note that blocking essential cookies may affect Platform functionality.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">6. Cookie Retention</h2>
            <ul className="list-disc pl-6 space-y-1">
              <li><strong>Session Cookies:</strong> Deleted when you close your browser.</li>
              <li><strong>Persistent Cookies:</strong> Remain for a set period (typically 30 days to 2 years) or until manually deleted.</li>
              <li><strong>Consent Cookies:</strong> Stored for 1 year to remember your preferences.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">7. Updates to This Policy</h2>
            <p>We may update this Cookie Policy from time to time. Changes will be reflected on this page with an updated effective date.</p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">8. Contact Us</h2>
            <p>For questions about our use of cookies, contact us at:</p>
            <p className="font-medium">privacy@cybaemtech.com</p>
            <p className="text-sm text-muted-foreground">Also see our <Link to="/privacy-policy" className="text-primary underline">Privacy Policy</Link> for comprehensive data protection information.</p>
          </section>
        </div>
      </article>
    </PublicLayout>
  );
};

export default CookiePolicy;
