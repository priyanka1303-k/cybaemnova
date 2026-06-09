import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import PublicLayout from '@/components/layout/PublicLayout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  ArrowRight, Eye, Puzzle, Zap, DollarSign, CheckCircle2, Sparkles,
  Brain, BarChart3, Users, FileText, Shield,
} from 'lucide-react';

const PROBLEMS = [
  { icon: Eye, title: 'No Visibility', desc: 'Sales, delivery and leadership work in silos with zero real-time visibility.' },
  { icon: Puzzle, title: 'Scattered Tools', desc: 'Spreadsheets, WhatsApp groups and email chains instead of one system.' },
  { icon: Zap, title: 'Slow Sales Cycles', desc: 'Manual prospecting, follow-ups and quotation delays kill deals.' },
  { icon: DollarSign, title: 'Revenue Leakage', desc: 'Missed invoices, untracked payments and no accountability on collections.' },
];

const SECTIONS = [
  { icon: Brain, title: 'AI-First Intelligence', grad: 'from-indigo-500 to-blue-400', items: ['Auto prospect discovery with buying intent', 'AI-powered pricing & proposal recommendations', 'Deal win probability scoring', 'Smart lead scoring (Hot/Warm/Cold)'] },
  { icon: BarChart3, title: 'Full Pipeline Visibility', grad: 'from-purple-500 to-pink-400', items: ['Prospect → Lead → Deal → Revenue tracking', 'Real-time dashboards for every role', 'SLA tracking & breach alerts', 'Performance leaderboards'] },
  { icon: Users, title: 'Team Collaboration', grad: 'from-cyan-500 to-emerald-400', items: ['Role-based access (Sales, Delivery, Admin)', 'Assignment control & ownership', 'Internal chat with entity context', 'Task & activity management'] },
  { icon: FileText, title: 'Professional Quotations', grad: 'from-emerald-500 to-teal-400', items: ['Template-based quotation builder', 'Approval workflows & versioning', 'Client acceptance portal', 'PDF generation & sharing'] },
  { icon: Shield, title: 'Enterprise Security', grad: 'from-amber-400 to-orange-500', items: ['Multi-tenant data isolation', 'Audit logs & permission control', 'Backup & restore capabilities', 'Data anonymization support'] },
  { icon: Sparkles, title: 'Workflow Automation', grad: 'from-violet-500 to-indigo-500', items: ['Visual trigger → condition → action', 'AI-driven next-best-action', 'SLA escalations & reminders', 'Bulk operations & macros'] },
];

const Product: React.FC = () => {
  return (
    <PublicLayout>
      {/* HERO */}
      <section className="relative overflow-hidden bg-[#0a0a1a] text-white pt-28 pb-24">
        <div className="absolute inset-0 pointer-events-none">
          <motion.div
            className="absolute -top-32 left-1/4 w-[500px] h-[500px] rounded-full bg-indigo-600/30 blur-[120px]"
            animate={{ x: [0, 60, 0], scale: [1, 1.15, 1] }}
            transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.div
            className="absolute bottom-0 right-0 w-[500px] h-[500px] rounded-full bg-cyan-500/20 blur-[120px]"
            animate={{ x: [0, -40, 0], scale: [1, 1.2, 1] }}
            transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
          />
        </div>

        <div className="relative max-w-4xl mx-auto px-6 text-center">
          <Badge className="bg-white/5 border border-white/10 backdrop-blur-md text-cyan-300 px-4 py-1.5 rounded-full">
            <Sparkles className="w-3.5 h-3.5 mr-1.5" /> Product
          </Badge>
          <h1 className="mt-6 font-display text-5xl sm:text-6xl font-bold tracking-tight leading-[1.05]">
            What is{' '}
            <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-cyan-400 bg-clip-text text-transparent">
              Cybaem Nova?
            </span>
          </h1>
          <p className="mt-6 text-lg text-white/70 max-w-2xl mx-auto leading-relaxed">
            An AI-powered, multi-tenant CRM built for IT services, MSPs, agencies and B2B sales teams.
            One system to manage your entire revenue cycle — from prospect to payment.
          </p>
          <div className="mt-10 flex flex-col sm:flex-row gap-3 justify-center">
            <Button asChild size="lg" className="bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-white h-12 px-7 rounded-xl shadow-[0_8px_32px_-8px_rgba(99,102,241,0.6)]">
              <Link to="/contact">Book a Demo <ArrowRight className="ml-2 h-4 w-4" /></Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="bg-white/5 border-white/15 text-white hover:bg-white/10 hover:text-white backdrop-blur-md h-12 px-7 rounded-xl">
              <Link to="/features">Explore Features</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* BUILT FOR */}
      <section className="bg-white py-20">
        <div className="max-w-5xl mx-auto px-6">
          <div className="text-center mb-10">
            <span className="text-xs uppercase tracking-[0.2em] font-semibold text-indigo-600">Built for</span>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-900">Teams that move fast</h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {['SMEs & Startups', 'IT Service Companies', 'Managed Service Providers', 'Consulting & Agencies'].map((item) => (
              <div key={item} className="rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-slate-50 p-6 text-center hover:border-indigo-300 hover:shadow-lg transition">
                <p className="font-semibold text-slate-900 text-sm">{item}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PROBLEMS */}
      <section className="bg-slate-50 py-24">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs uppercase tracking-[0.2em] font-semibold text-indigo-600">Problems we solve</span>
            <h2 className="mt-3 font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
              The chaos most B2B teams accept
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-4xl mx-auto">
            {PROBLEMS.map((p, i) => (
              <motion.div
                key={p.title}
                initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
                className="group relative rounded-2xl border border-slate-200 bg-white p-6 hover:border-rose-300 hover:shadow-xl transition overflow-hidden"
              >
                <div className="absolute -top-12 -right-12 w-40 h-40 rounded-full bg-rose-500 opacity-5 group-hover:opacity-10 blur-2xl transition" />
                <div className="relative flex items-start gap-4">
                  <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-rose-500 to-orange-500 flex items-center justify-center text-white shadow-lg shrink-0">
                    <p.icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-slate-900">{p.title}</h3>
                    <p className="mt-1.5 text-sm text-slate-600">{p.desc}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* WORKFLOW */}
      <section className="relative bg-[#0a0a1a] text-white py-24 overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px] rounded-full bg-indigo-600/20 blur-[120px]" />
        </div>
        <div className="relative max-w-6xl mx-auto px-6 text-center">
          <span className="text-xs uppercase tracking-[0.2em] font-semibold text-cyan-300">Lifecycle</span>
          <h2 className="mt-3 font-display text-3xl sm:text-4xl font-bold tracking-tight">
            End-to-end revenue workflow
          </h2>
          <p className="mt-4 text-white/65 max-w-xl mx-auto">Every step connected, tracked and optimized.</p>

          <div className="mt-14 flex flex-wrap items-center justify-center gap-3">
            {['Prospect', 'Lead', 'Deal', 'Quotation', 'Delivery', 'Revenue'].map((step, i, arr) => (
              <React.Fragment key={step}>
                <motion.div
                  initial={{ opacity: 0, scale: 0.85 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }}
                  transition={{ delay: i * 0.08 }}
                  className="px-5 py-3 rounded-xl bg-white/[0.05] border border-white/15 backdrop-blur-md font-semibold text-sm shadow-[0_8px_30px_-12px_rgba(99,102,241,0.5)]"
                >
                  {step}
                </motion.div>
                {i < arr.length - 1 && <ArrowRight className="w-4 h-4 text-cyan-300/60 hidden sm:block" />}
              </React.Fragment>
            ))}
          </div>
        </div>
      </section>

      {/* CAPABILITIES BENTO */}
      <section className="bg-white py-24">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs uppercase tracking-[0.2em] font-semibold text-indigo-600">Capabilities</span>
            <h2 className="mt-3 font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
              Everything you need in one platform
            </h2>
          </div>
          <div className="grid grid-cols-12 gap-4">
            {SECTIONS.map((s, i) => {
              const span =
                i === 0 ? 'col-span-12 lg:col-span-6' :
                i === 5 ? 'col-span-12 lg:col-span-6' :
                'col-span-12 sm:col-span-6 lg:col-span-3';
              return (
                <motion.div
                  key={s.title}
                  initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
                  transition={{ delay: i * 0.05 }}
                  className={`${span} group relative rounded-2xl border border-slate-200 bg-white p-6 hover:shadow-xl hover:shadow-indigo-500/10 hover:-translate-y-1 transition-all overflow-hidden`}
                >
                  <div className={`absolute -top-12 -right-12 w-40 h-40 rounded-full bg-gradient-to-br ${s.grad} opacity-10 blur-2xl group-hover:opacity-20 transition`} />
                  <div className={`relative w-11 h-11 rounded-xl bg-gradient-to-br ${s.grad} flex items-center justify-center text-white shadow-lg`}>
                    <s.icon className="w-5 h-5" />
                  </div>
                  <h3 className="relative mt-5 font-display text-lg font-bold text-slate-900">{s.title}</h3>
                  <ul className="relative mt-3 space-y-2">
                    {s.items.map((item) => (
                      <li key={item} className="flex items-start gap-2 text-sm text-slate-600">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{item}</span>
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
            Ready to transform your{' '}
            <span className="bg-gradient-to-r from-cyan-300 to-indigo-300 bg-clip-text text-transparent">sales?</span>
          </h2>
          <p className="mt-4 text-white/70">Get a 30-minute personalized walkthrough.</p>
          <Button asChild size="lg" className="mt-8 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-white h-12 px-7 rounded-xl shadow-[0_8px_32px_-8px_rgba(99,102,241,0.6)]">
            <Link to="/contact">Book a Demo <ArrowRight className="ml-2 h-4 w-4" /></Link>
          </Button>
        </div>
      </section>
    </PublicLayout>
  );
};

export default Product;
