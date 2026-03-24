import React from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '@/components/layout/PublicLayout';
import LegalPdfDownload from '@/components/legal/LegalPdfDownload';

const RefundPolicy: React.FC = () => {
  return (
    <PublicLayout>
      <article className="max-w-3xl mx-auto px-4 sm:px-6 pt-12 pb-20">
        <div className="flex items-start justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-2">Refund & Cancellation Policy</h1>
            <p className="text-sm text-muted-foreground">Effective Date: 24 March 2026 · Version 1.0</p>
          </div>
          <LegalPdfDownload title="Refund & Cancellation Policy" />
        </div>

        <div id="legal-content" className="prose prose-slate dark:prose-invert max-w-none space-y-6">
          <section className="space-y-3">
            <h2 className="text-xl font-semibold">1. Subscription Billing</h2>
            <p>Cybaem Nova operates on a subscription-based billing model:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>Subscriptions are billed in advance on a monthly or annual basis.</li>
              <li>Billing begins at the end of your free trial period (if applicable).</li>
              <li>All prices are displayed in the currency applicable to your region (INR for India).</li>
              <li>Applicable taxes (GST) will be added to the subscription price.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">2. Free Trial</h2>
            <ul className="list-disc pl-6 space-y-1">
              <li>New users receive a 7-day free trial with full access to all features.</li>
              <li>No credit card is required to start a trial.</li>
              <li>If you do not subscribe before the trial ends, your account will be moved to a limited free tier.</li>
              <li>Trial periods cannot be extended or restarted.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">3. Cancellation Policy</h2>
            <ul className="list-disc pl-6 space-y-1">
              <li>You may cancel your subscription at any time from your account settings.</li>
              <li>Cancellation takes effect at the end of the current billing cycle.</li>
              <li>You will retain access to all features until the end of your paid period.</li>
              <li>After cancellation, your data will be retained for 30 days, after which it will be permanently deleted (unless you request earlier deletion).</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">4. Refund Policy</h2>
            <p>Our refund policy is as follows:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li><strong>Annual Plans:</strong> A pro-rata refund may be issued if cancellation is requested within the first 14 days of the billing cycle, provided less than 10% of the subscription period has been used.</li>
              <li><strong>Monthly Plans:</strong> No refunds are provided for partial months of service.</li>
              <li><strong>Downgrade:</strong> If you downgrade your plan, the change takes effect at the next billing cycle. No refund is issued for the current cycle.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">5. Refund Exceptions</h2>
            <p>Refunds will <strong>not</strong> be provided in the following cases:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>Account terminated due to violation of Terms of Service.</li>
              <li>Service disruptions caused by third-party integrations or user misconfiguration.</li>
              <li>Failure to cancel before the next billing cycle renewal.</li>
              <li>Add-on services or one-time purchases (e.g., custom integrations, training).</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">6. How to Request a Refund</h2>
            <p>To request a refund:</p>
            <ol className="list-decimal pl-6 space-y-1">
              <li>Email <strong>billing@cybaemtech.com</strong> with your account email and reason for refund.</li>
              <li>Our team will review your request within 5 business days.</li>
              <li>Approved refunds will be processed to the original payment method within 7–10 business days.</li>
            </ol>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">7. Plan Changes</h2>
            <ul className="list-disc pl-6 space-y-1">
              <li><strong>Upgrades:</strong> Take effect immediately. You will be charged the prorated difference for the remainder of the billing cycle.</li>
              <li><strong>Downgrades:</strong> Take effect at the start of the next billing cycle.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">8. Contact</h2>
            <p>For billing inquiries or refund requests:</p>
            <div className="bg-muted/50 rounded-lg p-4 space-y-1 not-prose">
              <p className="font-semibold text-sm">Billing Support</p>
              <p className="text-sm text-muted-foreground">Email: billing@cybaemtech.com</p>
              <p className="text-sm text-muted-foreground">Response Time: Within 2 business days</p>
            </div>
            <p className="text-sm text-muted-foreground">Also see our <Link to="/terms-of-service" className="text-primary underline">Terms of Service</Link> for complete service terms.</p>
          </section>
        </div>
      </article>
    </PublicLayout>
  );
};

export default RefundPolicy;
