import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import PublicLayout from '@/components/layout/PublicLayout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  ArrowRight, CheckCircle2, Sparkles, Brain, FileText,
  ClipboardCheck, MessageSquare, Trophy, Zap, Shield, Plug, TrendingUp,
} from 'lucide-react';

const FEATURE_GROUPS = [
  { category: 'Sales & CRM', icon: TrendingUp, grad: 'from-indigo-500 to-blue-400',
    features: ['Lead & deal management with pipeline view', 'Calling tracker with timer & logging', 'Assignment control & ownership tracking', 'Client data continuity across deals', 'Search, filter, sort at module level'] },
  { category: 'AI & Intelligence', icon: Brain, grad: 'from-purple-500 to-pink-400',
    features: ['AI prospect discovery & enrichment', 'Buying intent signal detection', 'AI pricing recommendations', 'Deal win probability scoring', 'AI-generated sales insights & coaching'] },
  { category: 'Quotations & Billing', icon: FileText, grad: 'from-cyan-500 to-emerald-400',
    features: ['Professional quotation builder', 'Approval workflows & SLA tracking', 'Quotation versioning & comparison', 'Client acceptance (Approve/Reject)', 'External invoice status tracking', 'Proforma invoice generation'] },
  { category: 'Operations & Delivery', icon: ClipboardCheck, grad: 'from-emerald-500 to-teal-400',
    features: ['Delivery assignment before payment', 'SLA & escalation management', 'Support ticket management', 'ITIL severity & RCA workflows', 'CSAT / NPS survey triggers'] },
  { category: 'Communication', icon: MessageSquare, grad: 'from-amber-400 to-orange-500',
    features: ['Internal real-time chat', 'Entity-based conversations', 'WhatsApp integration & follow-ups', 'Click-to-call with logging', 'Email composer & templates'] },
  { category: 'Performance & Incentives', icon: Trophy, grad: 'from-rose-500 to-fuchsia-500',
    features: ['Individual & team incentive tracking', 'Commission automation', 'Leaderboards & gamification', 'Quarterly / yearly incentive plans', 'Transparency dashboards'] },
  { category: 'Automation & Workflows', icon: Zap, grad: 'from-violet-500 to-indigo-500',
    features: ['Rule-based automation engine', 'SLA breach alerts', 'Revenue leakage detection', 'Quotation approval SLA', 'Escalation workflows'] },
  { category: 'Security & Enterprise', icon: Shield, grad: 'from-slate-600 to-slate-800',
    features: ['Multi-tenant data isolation', 'Role-based access control', 'Audit logs & compliance', 'Backup & restore', 'Data anonymization & demo reset'] },
  { category: 'Integrations', icon: Plug, grad: 'from-blue-500 to-cyan-400',
    features: ['Email (SMTP, Gmail, Outlook)', 'Zoho Books / QuickBooks sync', 'Razorpay, Stripe, PayPal payments', 'Google Ads & Meta lead forms', 'Chrome extension for prospecting'] },
];

const Features: React.FC = () => {
  return (
    <PublicLayout>
      {/* HERO */}
      <section className="relative overflow-hidden bg-[#0a0a1a] text-white pt-28 pb-24">
        <div className="absolute inset-0 pointer-events-none">
          <motion.div
            className="absolute -top-40 -left-40 w-[600px] h-[600px] rounded-full bg-indigo-600/30 blur-[120px]"
            animate={{ x: [0, 60, 0], y: [0, 40, 0], scale: [1, 1.15, 1] }}
            transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.div
            className="absolute top-20 right-0 w-[500px] h-[500px] rounded-full bg-cyan-500/20 blur-[120px]"
            animate={{ x: [0, -50, 0], y: [0, 60, 0], scale: [1, 1.2, 1] }}
            transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
          />
          <div className="absolute inset-0 opacity-[0.12]"
            style={{
              backgroundImage: 'linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px)',
              backgroundSize: '60px 60px',
              maskImage: 'radial-gradient(ellipse at center, black 40%, transparent 75%)',
            }}
          />
        </div>

        <div className="relative max-w-4xl mx-auto px-6 text-center">
          <Badge className="bg-white/5 border border-white/10 backdrop-blur-md text-cyan-300 px-4 py-1.5 rounded-full">
            <Sparkles className="w-3.5 h-3.5 mr-1.5" /> Features
          </Badge>
          <h1 className="mt-6 font-display text-5xl sm:text-6xl font-bold tracking-tight leading-[1.05]">
            Powerful features for{' '}
            <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-cyan-400 bg-clip-text text-transparent">
              every team
            </span>
          </h1>
          <p className="mt-6 text-lg text-white/70 max-w-2xl mx-auto leading-relaxed">
            From AI prospecting to revenue collection — discover everything Cybaem Nova does for your business.
          </p>
        </div>
      </section>

      {/* FEATURE BENTO */}
      <section className="bg-white py-24">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-12 gap-4">
            {FEATURE_GROUPS.map((g, i) => {
              const span =
                i === 0 ? 'col-span-12 lg:col-span-6' :
                i === 1 ? 'col-span-12 sm:col-span-6 lg:col-span-3' :
                i === 2 ? 'col-span-12 sm:col-span-6 lg:col-span-3' :
                i === 6 ? 'col-span-12 lg:col-span-6' :
                'col-span-12 sm:col-span-6 lg:col-span-3';
              return (
                <motion.div
                  key={g.category}
                  initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }}
                  transition={{ delay: i * 0.04 }}
                  className={`${span} group relative rounded-2xl border border-slate-200 bg-white p-6 hover:shadow-xl hover:shadow-indigo-500/10 hover:-translate-y-1 transition-all overflow-hidden`}
                >
                  <div className={`absolute -top-12 -right-12 w-40 h-40 rounded-full bg-gradient-to-br ${g.grad} opacity-10 blur-2xl group-hover:opacity-20 transition`} />
                  <div className={`relative w-11 h-11 rounded-xl bg-gradient-to-br ${g.grad} flex items-center justify-center text-white shadow-lg`}>
                    <g.icon className="w-5 h-5" />
                  </div>
                  <h3 className="relative mt-5 font-display text-lg font-bold text-slate-900">{g.category}</h3>
                  <ul className="relative mt-3 space-y-2">
                    {g.features.map((f) => (
                      <li key={f} className="flex items-start gap-2 text-sm text-slate-600">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative bg-[#0a0a1a] text-white py-24 overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/4 w-[500px] h-[500px] rounded-full bg-indigo-600/30 blur-[120px]" />
          <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] rounded-full bg-cyan-500/25 blur-[120px]" />
        </div>
        <div className="relative max-w-3xl mx-auto px-6 text-center">
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
            See all features{' '}
            <span className="bg-gradient-to-r from-cyan-300 to-indigo-300 bg-clip-text text-transparent">in action</span>
          </h2>
          <p className="mt-4 text-white/70">Book a personalized walkthrough and explore the full platform.</p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            <Button asChild size="lg" className="bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-white h-12 px-7 rounded-xl shadow-[0_8px_32px_-8px_rgba(99,102,241,0.6)]">
              <Link to="/contact">Book a Demo <ArrowRight className="ml-2 h-4 w-4" /></Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="bg-white/5 border-white/15 text-white hover:bg-white/10 hover:text-white backdrop-blur-md h-12 px-7 rounded-xl">
              <Link to="/contact">Talk to Sales</Link>
            </Button>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

export default Features;
