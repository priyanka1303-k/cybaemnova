import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import PublicLayout from '@/components/layout/PublicLayout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowRight, Target, Lightbulb, Heart, Globe, Sparkles, Users, Shield } from 'lucide-react';

const VALUES = [
  { icon: Target, title: 'Customer Obsession', desc: 'Every feature is built from real customer pain. We listen, build and iterate relentlessly.', grad: 'from-indigo-500 to-blue-400' },
  { icon: Lightbulb, title: 'Innovation First', desc: 'AI-powered intelligence in every workflow — foundation, not afterthought.', grad: 'from-purple-500 to-pink-400' },
  { icon: Heart, title: 'Simplicity', desc: "Powerful doesn't mean complicated. Clean interfaces teams actually want to use.", grad: 'from-cyan-500 to-emerald-400' },
  { icon: Globe, title: 'Global Mindset', desc: 'Multi-currency, multi-country support built for teams operating across borders.', grad: 'from-amber-400 to-orange-500' },
];

const STATS = [
  { v: '50+', l: 'Integrated modules' },
  { v: '99.9%', l: 'Uptime SLA' },
  { v: '24/7', l: 'AI automation' },
  { v: '∞', l: 'Scale with you' },
];

const About: React.FC = () => {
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
            className="absolute bottom-0 right-0 w-[500px] h-[500px] rounded-full bg-cyan-500/20 blur-[120px]"
            animate={{ x: [0, -40, 0], y: [0, 40, 0], scale: [1, 1.2, 1] }}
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
          <Badge className="bg-white/5 border border-white/10 backdrop-blur-md text-cyan-300 hover:bg-white/10 px-4 py-1.5 rounded-full">
            <Sparkles className="w-3.5 h-3.5 mr-1.5" /> About Cybaem Nova
          </Badge>
          <h1 className="mt-6 font-display text-5xl sm:text-6xl font-bold tracking-tight leading-[1.05]">
            Building the AI{' '}
            <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-cyan-400 bg-clip-text text-transparent">
              operating system
            </span>{' '}
            for modern teams
          </h1>
          <p className="mt-6 text-lg text-white/70 max-w-2xl mx-auto leading-relaxed">
            Born from the frustration of scattered tools, invisible pipelines and revenue leakage — we're
            replacing 10+ disconnected apps with one intelligent platform.
          </p>
        </div>

        {/* Stats strip */}
        <div className="relative mt-16 max-w-5xl mx-auto px-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-white/5 rounded-2xl border border-white/10 overflow-hidden">
            {STATS.map((s) => (
              <div key={s.l} className="bg-[#0a0a1a] p-6 text-center">
                <div className="text-3xl font-bold bg-gradient-to-r from-indigo-300 to-cyan-300 bg-clip-text text-transparent">{s.v}</div>
                <div className="text-xs text-white/50 mt-1">{s.l}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* MISSION / VISION BENTO */}
      <section className="bg-white py-24">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <span className="text-xs uppercase tracking-[0.2em] font-semibold text-indigo-600">Purpose</span>
            <h2 className="mt-3 font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
              Why we exist
            </h2>
          </div>

          <div className="grid grid-cols-12 gap-4">
            <motion.div
              initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
              className="col-span-12 lg:col-span-7 relative rounded-2xl border border-slate-200 bg-gradient-to-br from-indigo-50 via-white to-cyan-50 p-8 overflow-hidden"
            >
              <div className="absolute -top-12 -right-12 w-48 h-48 rounded-full bg-gradient-to-br from-indigo-500 to-cyan-400 opacity-10 blur-2xl" />
              <Target className="w-8 h-8 text-indigo-600" />
              <h3 className="mt-5 font-display text-2xl font-bold text-slate-900">Our Mission</h3>
              <p className="mt-3 text-slate-600 leading-relaxed">
                To empower every sales, delivery and leadership team with intelligent tools that eliminate busywork,
                surface actionable insights and ensure no revenue opportunity is ever missed.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.1 }}
              className="col-span-12 lg:col-span-5 relative rounded-2xl border border-indigo-400/30 bg-gradient-to-br from-[#0a0a1a] via-[#141432] to-indigo-900 text-white p-8 overflow-hidden"
            >
              <div className="absolute -top-12 -right-12 w-48 h-48 rounded-full bg-cyan-400/20 blur-2xl" />
              <Lightbulb className="w-8 h-8 text-cyan-300" />
              <h3 className="mt-5 font-display text-2xl font-bold">Our Vision</h3>
              <p className="mt-3 text-white/70 leading-relaxed">
                A world where B2B teams spend zero time on admin and 100% of energy on building client relationships
                — powered by AI that works silently in the background.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.15 }}
              className="col-span-12 sm:col-span-6 lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-6"
            >
              <Users className="w-7 h-7 text-indigo-600" />
              <h4 className="mt-4 font-display font-bold text-slate-900">Built by operators</h4>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                Our team has lived the chaos of fragmented stacks. Every line of code is an answer to a real problem.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.2 }}
              className="col-span-12 sm:col-span-6 lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-6"
            >
              <Shield className="w-7 h-7 text-indigo-600" />
              <h4 className="mt-4 font-display font-bold text-slate-900">Enterprise-grade trust</h4>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                RLS, RBAC, SSO and DPDP-compliant audit trails — security as a foundation, not a feature.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.25 }}
              className="col-span-12 lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-6"
            >
              <Sparkles className="w-7 h-7 text-indigo-600" />
              <h4 className="mt-4 font-display font-bold text-slate-900">AI-native, not bolted on</h4>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                Intelligence baked into every workflow — scoring, forecasting, next-best-action, automation.
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* VALUES */}
      <section className="bg-slate-50 py-24">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <span className="text-xs uppercase tracking-[0.2em] font-semibold text-indigo-600">What drives us</span>
            <h2 className="mt-3 font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">Our values</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {VALUES.map((v, i) => (
              <motion.div
                key={v.title}
                initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
                transition={{ delay: i * 0.06 }}
                className="group relative rounded-2xl border border-slate-200 bg-white p-6 hover:shadow-xl hover:shadow-indigo-500/10 hover:-translate-y-1 transition-all overflow-hidden"
              >
                <div className={`absolute -top-12 -right-12 w-40 h-40 rounded-full bg-gradient-to-br ${v.grad} opacity-10 blur-2xl group-hover:opacity-20 transition`} />
                <div className={`relative w-11 h-11 rounded-xl bg-gradient-to-br ${v.grad} flex items-center justify-center text-white shadow-lg`}>
                  <v.icon className="w-5 h-5" />
                </div>
                <h3 className="relative mt-5 font-display text-lg font-bold text-slate-900">{v.title}</h3>
                <p className="relative mt-1.5 text-sm text-slate-600 leading-relaxed">{v.desc}</p>
              </motion.div>
            ))}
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
            Join teams who trust{' '}
            <span className="bg-gradient-to-r from-cyan-300 to-indigo-300 bg-clip-text text-transparent">Cybaem Nova</span>
          </h2>
          <p className="mt-4 text-white/70">Book a 30-minute walkthrough and see Nova for your team.</p>
          <Button asChild size="lg" className="mt-8 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-white h-12 px-7 rounded-xl shadow-[0_8px_32px_-8px_rgba(99,102,241,0.6)]">
            <Link to="/contact">Book a Demo <ArrowRight className="ml-2 h-4 w-4" /></Link>
          </Button>
        </div>
      </section>
    </PublicLayout>
  );
};

export default About;
