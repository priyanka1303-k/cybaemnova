import React from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '@/components/layout/PublicLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  ArrowRight, CheckCircle2, Phone, UserCheck, Brain, BarChart3,
  FileText, ClipboardCheck, Headphones, Zap, MessageSquare,
  Trophy, Shield, Plug, TrendingUp
} from 'lucide-react';

const FEATURE_GROUPS = [
  {
    category: 'Sales & CRM',
    icon: TrendingUp,
    features: [
      'Lead & deal management with pipeline view',
      'Calling tracker with timer & logging',
      'Assignment control & ownership tracking',
      'Client data continuity across deals',
      'Search, filter, sort at module level',
    ],
  },
  {
    category: 'AI & Intelligence',
    icon: Brain,
    features: [
      'AI prospect discovery & enrichment',
      'Buying intent signal detection',
      'AI pricing recommendations',
      'Deal win probability scoring',
      'AI-generated sales insights & coaching',
    ],
  },
  {
    category: 'Quotations & Billing',
    icon: FileText,
    features: [
      'Professional quotation builder',
      'Approval workflows & SLA tracking',
      'Quotation versioning & comparison',
      'Client acceptance (Approve/Reject)',
      'External invoice status tracking',
      'Proforma invoice generation',
    ],
  },
  {
    category: 'Operations & Delivery',
    icon: ClipboardCheck,
    features: [
      'Delivery assignment before payment',
      'SLA & escalation management',
      'Support ticket management',
      'ITIL severity & RCA workflows',
      'CSAT / NPS survey triggers',
    ],
  },
  {
    category: 'Communication',
    icon: MessageSquare,
    features: [
      'Internal real-time chat',
      'Entity-based conversations',
      'WhatsApp integration & follow-ups',
      'Click-to-call with logging',
      'Email composer & templates',
    ],
  },
  {
    category: 'Performance & Incentives',
    icon: Trophy,
    features: [
      'Individual & team incentive tracking',
      'Commission automation',
      'Leaderboards & gamification',
      'Quarterly / yearly incentive plans',
      'Transparency dashboards',
    ],
  },
  {
    category: 'Automation & Workflows',
    icon: Zap,
    features: [
      'Rule-based automation engine',
      'SLA breach alerts',
      'Revenue leakage detection',
      'Quotation approval SLA',
      'Escalation workflows',
    ],
  },
  {
    category: 'Security & Enterprise',
    icon: Shield,
    features: [
      'Multi-tenant data isolation',
      'Role-based access control',
      'Audit logs & compliance',
      'Backup & restore',
      'Data anonymization & demo reset',
    ],
  },
  {
    category: 'Integrations',
    icon: Plug,
    features: [
      'Email (SMTP, Gmail, Outlook)',
      'Zoho Books / QuickBooks sync',
      'Razorpay, Stripe, PayPal payments',
      'Google Ads & Meta lead forms',
      'Chrome extension for prospecting',
    ],
  },
];

const Features: React.FC = () => {
  return (
    <PublicLayout>
      {/* Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-16 pb-12 text-center">
        <Badge variant="outline" className="mb-4">Features</Badge>
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight mb-4">
          Powerful Features for Every Team
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
          From AI prospecting to revenue collection — discover everything Cybaem Tech CRM can do for your business.
        </p>
      </section>

      {/* Feature Groups */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURE_GROUPS.map((group, i) => (
            <Card key={i} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-primary/10">
                    <group.icon className="h-5 w-5 text-primary" />
                  </div>
                  <CardTitle className="text-base">{group.category}</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <ul className="space-y-2.5">
                  {group.features.map((f, j) => (
                    <li key={j} className="flex items-start gap-2 text-sm text-muted-foreground">
                      <CheckCircle2 className="h-4 w-4 text-[hsl(var(--success))] shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="bg-primary/5 border-t">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center">
          <h2 className="text-2xl font-bold mb-3">See All Features in Action</h2>
          <p className="text-muted-foreground mb-6">Start your 7-day free trial and explore the full platform.</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button size="lg" asChild>
              <Link to="/register">Start Free Trial <ArrowRight className="ml-2 h-4 w-4" /></Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link to="/pricing">View Pricing</Link>
            </Button>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

export default Features;
