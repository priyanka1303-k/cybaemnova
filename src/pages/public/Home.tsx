import React from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

import PublicLayout from '@/components/layout/PublicLayout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  ArrowRight, Sparkles, Users, Briefcase, HeadphonesIcon, Wallet, FolderKanban, MapPin,
  Bot, Zap, Shield, Globe, BarChart3, Cpu, Layers, CheckCircle2, Star, TrendingUp,
  Activity, Bell, Search, Menu as MenuIcon, ChevronRight, Mail, Twitter, Linkedin, Github,
  LineChart, PieChart, Database, Lock, Smartphone, Cloud, Rocket, Workflow,
} from 'lucide-react';
import novaDemoVideo from '@/assets/nova-demo.mp4.asset.json';


/* ============================================================
   CYBAEM NOVA — Midnight Indigo landing
   Self-contained dark hero aesthetic on a white canvas page.
   Palette: #0a0a1a / #141432 / #4f46e5 (indigo) / #22d3ee (cyan)
   ============================================================ */

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] as any } },
};

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } },
};

/* ---------- Reusable glass card ---------- */
const Glass: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className = '', children, ...p }) => (
  <div
    {...p}
    className={`relative rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl shadow-[0_8px_40px_-12px_rgba(79,70,229,0.35)] ${className}`}
  >
    {children}
  </div>
);

/* ---------- Floating particles ---------- */
const FloatingParticles: React.FC<{ count?: number }> = ({ count = 18 }) => {
  const particles = React.useMemo(
    () =>
      Array.from({ length: count }).map((_, i) => ({
        id: i,
        x: Math.random() * 100,
        y: Math.random() * 100,
        size: Math.random() * 3 + 1,
        duration: Math.random() * 8 + 6,
        delay: Math.random() * 4,
      })),
    [count]
  );
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {particles.map((p) => (
        <motion.span
          key={p.id}
          className="absolute rounded-full bg-cyan-300/60 shadow-[0_0_8px_rgba(34,211,238,0.8)]"
          style={{ left: `${p.x}%`, top: `${p.y}%`, width: p.size, height: p.size }}
          animate={{ y: [0, -30, 0], opacity: [0.2, 1, 0.2] }}
          transition={{ duration: p.duration, repeat: Infinity, delay: p.delay, ease: 'easeInOut' }}
        />
      ))}
    </div>
  );
};


/* ---------- Animated count-up ---------- */
const CountUp: React.FC<{ to: number; suffix?: string; prefix?: string; duration?: number }> = ({
  to, suffix = '', prefix = '', duration = 1.6,
}) => {
  const [v, setV] = React.useState(0);
  const ref = React.useRef<HTMLSpanElement>(null);
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const tick = (t: number) => {
        const k = Math.min(1, (t - start) / (duration * 1000));
        setV(to * (1 - Math.pow(1 - k, 3)));
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, [to, duration]);
  const display = to % 1 === 0 ? Math.round(v).toLocaleString() : v.toFixed(1);
  return <span ref={ref}>{prefix}{display}{suffix}</span>;
};


/* ---------- Rotating word ---------- */
const RotatingWord: React.FC<{ words: string[]; className?: string; interval?: number }> = ({
  words, className = '', interval = 2400,
}) => {
  const [i, setI] = React.useState(0);
  React.useEffect(() => {
    const t = setInterval(() => setI((p) => (p + 1) % words.length), interval);
    return () => clearInterval(t);
  }, [words.length, interval]);
  return (
    <span className="relative inline-block align-baseline">
      <span className="invisible whitespace-nowrap" aria-hidden>
        {words.reduce((a, b) => (a.length >= b.length ? a : b), '')}
      </span>
      <AnimatePresence mode="wait">
        <motion.span
          key={words[i]}
          initial={{ y: '0.6em', opacity: 0, rotateX: -60 }}
          animate={{ y: 0, opacity: 1, rotateX: 0 }}
          exit={{ y: '-0.6em', opacity: 0, rotateX: 60 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className={`absolute left-0 top-0 whitespace-nowrap ${className}`}
          style={{ transformOrigin: '50% 50%' }}
        >
          {words[i]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
};

/* ---------- 3D tilt card ---------- */
const TiltCard: React.FC<React.HTMLAttributes<HTMLDivElement> & { intensity?: number }> = ({
  children, className = '', intensity = 8, ...p
}) => {
  const ref = React.useRef<HTMLDivElement>(null);
  const onMove = (e: React.MouseEvent) => {
    const el = ref.current; if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(900px) rotateX(${-py * intensity}deg) rotateY(${px * intensity}deg) translateZ(0)`;
  };
  const onLeave = () => { const el = ref.current; if (el) el.style.transform = 'perspective(900px) rotateX(0) rotateY(0)'; };
  return (
    <div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      className={`transition-transform duration-200 will-change-transform ${className}`}
      {...p}
    >
      {children}
    </div>
  );
};




/* ============================================================
   HERO
   ============================================================ */
const Hero: React.FC = () => (
  <section className="relative overflow-hidden bg-[#0a0a1a] text-white pt-28 pb-24 lg:pb-32">
    {/* Aurora background — animated */}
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
      <motion.div
        className="absolute bottom-0 left-1/3 w-[500px] h-[500px] rounded-full bg-purple-600/20 blur-[140px]"
        animate={{ x: [0, 40, 0], y: [0, -50, 0], scale: [1, 1.1, 1] }}
        transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
      />
      <div
        className="absolute inset-0 opacity-[0.15]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px)',
          backgroundSize: '60px 60px',
          maskImage: 'radial-gradient(ellipse at center, black 40%, transparent 75%)',
        }}
      />
      <FloatingParticles count={22} />
    </div>


    <div className="relative max-w-7xl mx-auto px-6 lg:px-8">
      <motion.div initial="hidden" animate="show" variants={stagger} className="text-center max-w-4xl mx-auto">
        <motion.div variants={fadeUp}>
          <Badge className="bg-white/5 border border-white/10 backdrop-blur-md text-cyan-300 hover:bg-white/10 px-4 py-1.5 rounded-full">
            <Sparkles className="w-3.5 h-3.5 mr-1.5" /> AI-Powered Business Operating System
          </Badge>
        </motion.div>

        <motion.h1
          variants={fadeUp}
          className="mt-6 font-display text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight leading-[1.05]"
        >
          Transform Your Business{' '}
          <RotatingWord
            words={['Operations', 'Workflows', 'Revenue', 'Teams']}
            className="bg-gradient-to-r from-indigo-400 via-purple-400 to-cyan-400 bg-clip-text text-transparent"
          />{' '}
          with <span className="whitespace-nowrap">CYBAEM NOVA</span>
        </motion.h1>


        <motion.p variants={fadeUp} className="mt-6 text-lg lg:text-xl text-white/70 max-w-2xl mx-auto leading-relaxed">
          AI-powered SaaS platform to manage CRM, HR, IT, Finance, Projects, and Operations
          from one intelligent dashboard.
        </motion.p>

        <motion.div variants={fadeUp} className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Button
            asChild
            size="lg"
            className="bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-white border-0 shadow-[0_8px_32px_-8px_rgba(99,102,241,0.6)] h-12 px-7 rounded-xl"
          >
            <Link to="/saas-register">
              Start Free Trial <ArrowRight className="w-4 h-4" />
            </Link>
          </Button>
          <Button
            asChild
            size="lg"
            variant="outline"
            className="bg-white/5 border-white/15 text-white hover:bg-white/10 hover:text-white backdrop-blur-md h-12 px-7 rounded-xl"
          >
            <Link to="/contact">Request Demo</Link>
          </Button>
        </motion.div>

        <motion.div variants={fadeUp} className="mt-6 flex items-center justify-center gap-6 text-xs text-white/50">
          <span className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> No credit card</span>
          <span className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> 14-day trial</span>
          <span className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Cancel anytime</span>
        </motion.div>
      </motion.div>

      {/* Floating dashboard preview */}
      <motion.div
        initial={{ opacity: 0, y: 60 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        className="relative mt-20 mx-auto max-w-6xl"
      >
        <motion.div
          animate={{ y: [0, -10, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
        >
          <DashboardPreview />
        </motion.div>
        {/* floating accent badges */}
        <motion.div
          className="hidden md:flex absolute -left-6 top-24 items-center gap-2 px-3 py-2 rounded-xl bg-white/[0.06] border border-white/15 backdrop-blur-xl shadow-[0_8px_30px_-8px_rgba(34,211,238,0.5)]"
          animate={{ y: [0, -12, 0] }}
          transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut', delay: 0.6 }}
        >
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-emerald-400 to-cyan-400 flex items-center justify-center">
            <TrendingUp className="w-3.5 h-3.5 text-white" />
          </div>
          <div className="text-xs">
            <div className="font-semibold text-white">+24% MRR</div>
            <div className="text-white/50 text-[10px]">vs last quarter</div>
          </div>
        </motion.div>
        <motion.div
          className="hidden md:flex absolute -right-4 bottom-16 items-center gap-2 px-3 py-2 rounded-xl bg-white/[0.06] border border-white/15 backdrop-blur-xl shadow-[0_8px_30px_-8px_rgba(168,85,247,0.5)]"
          animate={{ y: [0, 12, 0] }}
          transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut', delay: 1.2 }}
        >
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center">
            <Bot className="w-3.5 h-3.5 text-white" />
          </div>
          <div className="text-xs">
            <div className="font-semibold text-white">AI working</div>
            <div className="text-white/50 text-[10px]">1,847 actions/hr</div>
          </div>
        </motion.div>
      </motion.div>

    </div>
  </section>
);

/* ============================================================
   DASHBOARD PREVIEW — Bento grid mockup
   ============================================================ */
const DashboardPreview: React.FC = () => (
  <Glass className="p-4 sm:p-6">
    {/* fake top bar */}
    <div className="flex items-center justify-between pb-4 border-b border-white/10">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-cyan-400 flex items-center justify-center font-bold text-sm">N</div>
        <span className="font-semibold text-sm">Nova Console</span>
      </div>
      <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs text-white/60 w-72">
        <Search className="w-3.5 h-3.5" /> Search anything…
      </div>
      <div className="flex items-center gap-2">
        <Bell className="w-4 h-4 text-white/60" />
        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-indigo-400 to-purple-500" />
      </div>
    </div>

    {/* bento */}
    <div className="grid grid-cols-12 gap-3 mt-4">
      {/* KPI row */}
      {[
        { label: 'Revenue', value: '$1.24M', delta: '+18%', grad: 'from-indigo-500 to-cyan-400', icon: TrendingUp },
        { label: 'Active Deals', value: '342', delta: '+12', grad: 'from-purple-500 to-pink-400', icon: Briefcase },
        { label: 'Tickets', value: '89', delta: '-7%', grad: 'from-cyan-500 to-emerald-400', icon: HeadphonesIcon },
        { label: 'AI Actions', value: '1.8K', delta: '+204', grad: 'from-amber-400 to-orange-500', icon: Bot },
      ].map((k) => (
        <div key={k.label} className="col-span-6 lg:col-span-3 rounded-xl bg-white/[0.03] border border-white/10 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-white/50">{k.label}</span>
            <div className={`w-7 h-7 rounded-md bg-gradient-to-br ${k.grad} flex items-center justify-center`}>
              <k.icon className="w-3.5 h-3.5 text-white" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight">{k.value}</div>
          <div className="text-[11px] text-emerald-400 mt-0.5">{k.delta} this month</div>
        </div>
      ))}

      {/* Chart card */}
      <div className="col-span-12 lg:col-span-8 rounded-xl bg-white/[0.03] border border-white/10 p-4">
        <div className="flex items-center justify-between mb-3">
          <div>
            <div className="text-sm font-semibold">Pipeline Velocity</div>
            <div className="text-xs text-white/50">Last 30 days</div>
          </div>
          <Badge className="bg-indigo-500/20 text-indigo-300 border-indigo-500/30">Live</Badge>
        </div>
        <FakeChart />
      </div>

      {/* AI Insight card */}
      <div className="col-span-12 lg:col-span-4 rounded-xl bg-gradient-to-br from-indigo-600/20 to-purple-600/20 border border-indigo-400/30 p-4">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-md bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center">
            <Sparkles className="w-3.5 h-3.5" />
          </div>
          <span className="text-sm font-semibold">Nova AI Insight</span>
        </div>
        <p className="mt-3 text-xs text-white/70 leading-relaxed">
          Deal <span className="text-cyan-300">"Acme Corp — Enterprise"</span> is 84% likely to close this week.
          Recommended action: schedule contract review.
        </p>
        <button className="mt-3 text-xs text-indigo-300 hover:text-indigo-200 flex items-center gap-1">
          Apply suggestion <ArrowRight className="w-3 h-3" />
        </button>
      </div>
    </div>
  </Glass>
);

const FakeChart: React.FC = () => {
  const bars = [42, 58, 36, 72, 64, 88, 56, 78, 92, 68, 84, 96];
  return (
    <div className="flex items-end gap-2 h-32">
      {bars.map((h, i) => (
        <motion.div
          key={i}
          className="flex-1 rounded-t-md bg-gradient-to-t from-indigo-500/40 to-cyan-400/80 origin-bottom"
          initial={{ scaleY: 0, opacity: 0.4 }}
          whileInView={{ scaleY: 1, opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }}
          style={{ height: `${h}%` }}
        />
      ))}
    </div>
  );
};


/* ============================================================
   TRUSTED BY / STATS
   ============================================================ */
const TrustedBy: React.FC = () => {
  const stats: { node: React.ReactNode; l: string }[] = [
    { node: <><CountUp to={50} />+</>, l: 'Modules' },
    { node: <><CountUp to={99.9} duration={2} />%</>, l: 'Uptime SLA' },
    { node: <><CountUp to={1847} />+</>, l: 'AI Actions/hr' },
    { node: <><CountUp to={12} />k+</>, l: 'Workflows' },
  ];
  const logos = ['ACME', 'NOVATEK', 'HELIOS', 'QUANTUM', 'NIMBUS', 'ORBITAL', 'VERTEX', 'AURORA'];
  return (
    <section className="bg-[#0a0a1a] text-white py-16 border-t border-white/5 overflow-hidden">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <p className="text-center text-xs uppercase tracking-[0.2em] text-white/40">Trusted infrastructure</p>

        <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-px bg-white/5 rounded-2xl border border-white/10 overflow-hidden">
          {stats.map((s, i) => (
            <motion.div
              key={s.l}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.08 }}
              className="bg-[#0a0a1a] p-8 text-center"
            >
              <div className="text-3xl font-bold bg-gradient-to-r from-indigo-300 to-cyan-300 bg-clip-text text-transparent tabular-nums">
                {s.node}
              </div>
              <div className="text-xs text-white/50 mt-1">{s.l}</div>
            </motion.div>
          ))}
        </div>

        {/* Logo marquee */}
        <div className="mt-10 relative">
          <div className="absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-[#0a0a1a] to-transparent z-10 pointer-events-none" />
          <div className="absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-[#0a0a1a] to-transparent z-10 pointer-events-none" />
          <motion.div
            className="flex gap-12 whitespace-nowrap"
            animate={{ x: ['0%', '-50%'] }}
            transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
          >
            {[...logos, ...logos].map((b, i) => (
              <span key={i} className="font-display font-bold tracking-[0.2em] text-sm text-white/40 hover:text-white/70 transition">{b}</span>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
};


/* ============================================================
   CORE MODULES — Bento
   ============================================================ */
const modules = [
  { icon: Users, title: 'CRM & Sales', desc: 'Pipeline, deals, AI scoring & forecasting.', stat: '+24% win rate', grad: 'from-indigo-500 to-blue-400' },
  { icon: Briefcase, title: 'HRMS', desc: 'Recruitment, attendance, payroll & engagement.', stat: '8 stage ATS', grad: 'from-purple-500 to-pink-400' },
  { icon: HeadphonesIcon, title: 'ITSM & Helpdesk', desc: 'Tickets, SLA, CMDB & change management.', stat: '99.9% SLA', grad: 'from-cyan-500 to-emerald-400' },
  { icon: Wallet, title: 'Finance & Billing', desc: 'Invoicing, quotes, payments & recurring revenue.', stat: 'Multi-currency', grad: 'from-emerald-500 to-teal-400' },
  { icon: FolderKanban, title: 'Project Management', desc: 'Agile sprints, tasks, burndown & time tracking.', stat: 'Scrum ready', grad: 'from-amber-400 to-orange-500' },
  { icon: MapPin, title: 'Visitor & Field Ops', desc: 'Visit management, GPS, signatures & offline sync.', stat: 'PWA mobile', grad: 'from-rose-500 to-fuchsia-500' },
  { icon: Bot, title: 'AI Automation', desc: 'Workflows, next-best-action & predictive insights.', stat: 'GPT-5 ready', grad: 'from-violet-500 to-indigo-500' },
];

/* ============================================================
   DEMO VIDEO
   ============================================================ */
const DemoVideo: React.FC = () => (
  <section className="relative bg-[#0a0a1a] text-white py-24 overflow-hidden border-t border-white/5">
    <div className="absolute inset-0 pointer-events-none">
      <div className="absolute top-1/3 left-0 w-[500px] h-[500px] rounded-full bg-indigo-600/25 blur-[120px]" />
      <div className="absolute bottom-0 right-0 w-[500px] h-[500px] rounded-full bg-cyan-500/20 blur-[120px]" />
    </div>

    <div className="relative max-w-6xl mx-auto px-6 lg:px-8">
      <SectionHeading
        dark
        eyebrow="See it in motion"
        title="A glimpse of Nova in action"
        subtitle="Real-time dashboards, AI insights and automated workflows — all in one intelligent platform."
      />

      <motion.div
        initial={{ opacity: 0, y: 40, scale: 0.96 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        viewport={{ once: true, margin: '-100px' }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        className="relative mt-14 mx-auto"
      >
        <div className="absolute -inset-4 rounded-3xl bg-gradient-to-br from-indigo-500/40 via-purple-500/30 to-cyan-400/40 blur-2xl opacity-60" />

        <div className="relative rounded-2xl overflow-hidden border border-white/15 bg-black shadow-[0_30px_80px_-20px_rgba(79,70,229,0.5)]">
          <div className="flex items-center gap-2 px-4 py-2.5 bg-white/[0.04] border-b border-white/10">
            <div className="flex gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-rose-400/80" />
              <div className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
            </div>
            <div className="mx-auto text-[11px] text-white/40 font-mono">app.cybaemnova.com</div>
          </div>

          <video
            src={novaDemoVideo.url}
            autoPlay
            loop
            muted
            playsInline
            className="w-full aspect-video object-cover"
          />
        </div>
      </motion.div>
    </div>
  </section>
);

const CoreModules: React.FC = () => (

  <section className="bg-white text-slate-900 py-24">
    <div className="max-w-7xl mx-auto px-6 lg:px-8">
      <SectionHeading
        eyebrow="One Platform"
        title="Every department, intelligently connected"
        subtitle="A unified suite of enterprise modules — replace 10+ tools with one AI-powered operating system."
      />

      <div className="mt-14 grid grid-cols-12 gap-4">
        {modules.map((m, i) => {
          // bento sizing pattern
          const span =
            i === 0 ? 'col-span-12 lg:col-span-6' :
            i === 1 ? 'col-span-12 sm:col-span-6 lg:col-span-3' :
            i === 2 ? 'col-span-12 sm:col-span-6 lg:col-span-3' :
            i === 6 ? 'col-span-12 lg:col-span-6' :
            'col-span-12 sm:col-span-6 lg:col-span-3';
          return (
            <motion.div
              key={m.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-80px' }}
              transition={{ duration: 0.5, delay: i * 0.05 }}
              className={`${span} group relative rounded-2xl border border-slate-200 bg-white p-6 hover:shadow-xl hover:shadow-indigo-500/10 hover:-translate-y-1 transition-all duration-300 overflow-hidden`}
            >
              <div className={`absolute -top-12 -right-12 w-40 h-40 rounded-full bg-gradient-to-br ${m.grad} opacity-10 blur-2xl group-hover:opacity-20 transition`} />
              <div className={`relative w-11 h-11 rounded-xl bg-gradient-to-br ${m.grad} flex items-center justify-center text-white shadow-lg`}>
                <m.icon className="w-5 h-5" />
              </div>
              <h3 className="relative mt-5 font-display text-lg font-bold">{m.title}</h3>
              <p className="relative mt-1.5 text-sm text-slate-600 leading-relaxed">{m.desc}</p>
              <div className="relative mt-4 flex items-center justify-between">
                <span className="text-xs font-medium text-indigo-600">{m.stat}</span>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-1 transition" />
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  </section>
);

/* ============================================================
   WORKFLOW AUTOMATION
   ============================================================ */
const Workflow1: React.FC = () => {
  const steps = [
    { label: 'Lead', icon: Sparkles },
    { label: 'Deal', icon: Briefcase },
    { label: 'Project', icon: FolderKanban },
    { label: 'HR', icon: Users },
    { label: 'Support', icon: HeadphonesIcon },
    { label: 'Finance', icon: Wallet },
    { label: 'Reports', icon: BarChart3 },
  ];
  return (
    <section className="relative bg-[#0a0a1a] text-white py-24 overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px] rounded-full bg-indigo-600/20 blur-[120px]" />
      </div>

      <div className="relative max-w-7xl mx-auto px-6 lg:px-8">
        <SectionHeading
          dark
          eyebrow="Workflow Automation"
          title="From first touch to final invoice"
          subtitle="Lifecycle automation that moves data, work, and decisions across departments without spreadsheets."
        />

        <div className="mt-16 relative">
          {/* glowing connector */}
          <div className="hidden lg:block absolute top-8 left-0 right-0 h-px bg-gradient-to-r from-transparent via-indigo-400/60 to-transparent" />
          <div className="hidden lg:block absolute top-8 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-cyan-400/30 to-transparent blur-md" />
          {/* traveling pulse */}
          <motion.div
            className="hidden lg:block absolute top-[30px] w-3 h-3 rounded-full bg-cyan-300 shadow-[0_0_18px_4px_rgba(34,211,238,0.8)]"
            animate={{ left: ['0%', '100%'] }}
            transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
          />

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-4 relative">
            {steps.map((s, i) => (
              <motion.div
                key={s.label}
                initial={{ opacity: 0, scale: 0.8 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="flex flex-col items-center gap-3"
              >
                <div className="relative">
                  <motion.div
                    className="absolute inset-0 rounded-2xl bg-indigo-500/40 blur-xl"
                    animate={{ opacity: [0.4, 0.9, 0.4], scale: [1, 1.15, 1] }}
                    transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut', delay: i * 0.25 }}
                  />
                  <motion.div
                    className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500/30 to-cyan-500/20 border border-white/15 backdrop-blur-md flex items-center justify-center"
                    whileHover={{ scale: 1.08, rotate: 3 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 18 }}
                  >
                    <s.icon className="w-6 h-6 text-cyan-300" />
                  </motion.div>
                </div>
                <span className="text-xs font-medium text-white/80">{s.label}</span>
              </motion.div>
            ))}
          </div>


          <div className="mt-12 flex justify-center">
            <Glass className="px-5 py-3 flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-xs text-white/70">AI auto-routing 1,847 actions in real-time</span>
            </Glass>
          </div>
        </div>
      </div>
    </section>
  );
};

/* ============================================================
   DASHBOARD PREVIEWS GRID
   ============================================================ */
const DashboardGrid: React.FC = () => {
  const dashes = [
    { name: 'CEO Dashboard', desc: 'Board-ready KPIs across every business unit.', tags: ['Revenue', 'Margin', 'AI Forecast'] },
    { name: 'Sales Analytics', desc: 'Pipeline velocity, win rates, rep leaderboards.', tags: ['Pipeline', 'Forecast', 'Leaderboard'] },
    { name: 'HR Dashboard', desc: 'Headcount, attrition, payroll & engagement.', tags: ['Attrition', 'Payroll', 'Engagement'] },
    { name: 'Ticketing', desc: 'SLA health, agent load, CSAT in real-time.', tags: ['SLA', 'CSAT', 'Backlog'] },
    { name: 'Finance', desc: 'AR aging, cashflow & invoice intelligence.', tags: ['AR Aging', 'Cashflow', 'DSO'] },
    { name: 'Mobile App', desc: 'Field-ready PWA for technicians & sales reps.', tags: ['Offline', 'GPS', 'Signatures'] },
  ];

  return (
    <section className="bg-slate-50 py-24">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <SectionHeading
          eyebrow="Dashboards"
          title="Role-based intelligence, drag-and-drop ready"
          subtitle="Pre-built dashboards for every role with real-time widgets, AI insight cards and notifications."
        />

        <div className="mt-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {dashes.map((d, i) => (
            <motion.div
              key={d.name}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.06 }}
              className="rounded-2xl bg-white border border-slate-200 overflow-hidden hover:shadow-2xl hover:shadow-indigo-500/10 hover:-translate-y-1 transition-all duration-300"
            >
              <div className="relative h-40 bg-gradient-to-br from-[#0a0a1a] via-[#141432] to-indigo-900 p-4 overflow-hidden">
                <div className="absolute -top-10 -right-10 w-32 h-32 rounded-full bg-cyan-500/30 blur-2xl" />
                <div className="relative flex gap-2">
                  <div className="w-2 h-2 rounded-full bg-rose-400" />
                  <div className="w-2 h-2 rounded-full bg-amber-400" />
                  <div className="w-2 h-2 rounded-full bg-emerald-400" />
                </div>
                <div className="relative mt-3 grid grid-cols-3 gap-1.5">
                  {[1, 2, 3].map((n) => (
                    <div key={n} className="h-10 rounded bg-white/10 border border-white/10" />
                  ))}
                </div>
                <div className="relative mt-2 h-12 rounded bg-gradient-to-r from-indigo-500/30 to-cyan-400/30 border border-white/10" />
              </div>
              <div className="p-5">
                <h3 className="font-display font-bold text-slate-900">{d.name}</h3>
                <p className="mt-1 text-sm text-slate-600">{d.desc}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {d.tags.map((t) => (
                    <span key={t} className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">{t}</span>
                  ))}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

/* ============================================================
   WHY NOVA
   ============================================================ */
const benefits = [
  { icon: Layers, title: 'Centralized Operations', desc: 'One source of truth across every department.' },
  { icon: Sparkles, title: 'AI-Powered Insights', desc: 'Predictive analytics, scoring and next-best-action.' },
  { icon: Shield, title: 'Enterprise Security', desc: 'RLS, RBAC, SSO, DPDP & SOC-ready audit trails.' },
  { icon: Cloud, title: 'Scalable SaaS', desc: 'Multi-tenant infra that scales with your business.' },
  { icon: Workflow, title: 'Workflow Automation', desc: 'Visual triggers, conditions and AI actions.' },
  { icon: LineChart, title: 'Real-Time Reporting', desc: 'Live dashboards across every business unit.' },
  { icon: Smartphone, title: 'Mobile Accessibility', desc: 'PWA + native-feel field apps for your team.' },
  { icon: Database, title: 'Open API', desc: 'REST + webhooks to connect anything.' },
];

const WhyNova: React.FC = () => (
  <section className="bg-white py-24">
    <div className="max-w-7xl mx-auto px-6 lg:px-8">
      <SectionHeading
        eyebrow="Why Nova"
        title="Built for enterprises that move fast"
        subtitle="Designed by operators, engineered for scale. Replace fragmented tools with one intelligent platform."
      />
      <div className="mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {benefits.map((b, i) => (
          <motion.div
            key={b.title}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.05 }}
            className="rounded-2xl border border-slate-200 bg-white p-6 hover:border-indigo-300 hover:shadow-lg transition-all"
          >
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-indigo-50 to-cyan-50 border border-indigo-100 flex items-center justify-center">
              <b.icon className="w-5 h-5 text-indigo-600" />
            </div>
            <h3 className="mt-4 font-display font-bold text-slate-900">{b.title}</h3>
            <p className="mt-1 text-sm text-slate-600">{b.desc}</p>
          </motion.div>
        ))}
      </div>
    </div>
  </section>
);

/* ============================================================
   PRICING
   ============================================================ */
const tiers = [
  {
    name: 'Starter', price: '$29', desc: 'For small teams getting started.',
    features: ['Up to 5 users', '3 core modules', 'Community support', '1GB storage', 'Email integration'],
    cta: 'Start free trial', highlight: false,
  },
  {
    name: 'Business', price: '$79', desc: 'Most popular for growing teams.',
    features: ['Up to 50 users', 'All core modules', 'Priority support', '50GB storage', 'AI Automation', 'API access', 'Custom workflows'],
    cta: 'Start free trial', highlight: true,
  },
  {
    name: 'Enterprise', price: 'Custom', desc: 'Tailored for large organizations.',
    features: ['Unlimited users', 'All modules + add-ons', 'Dedicated CSM', 'Unlimited storage', 'SSO & SAML', 'On-prem option', 'Custom AI models'],
    cta: 'Contact sales', highlight: false,
  },
];

const Pricing: React.FC = () => (
  <section className="bg-slate-50 py-24">
    <div className="max-w-7xl mx-auto px-6 lg:px-8">
      <SectionHeading
        eyebrow="Pricing"
        title="Simple, transparent pricing"
        subtitle="Start free, scale when ready. All plans include the full modular SaaS infrastructure."
      />

      <div className="mt-14 grid grid-cols-1 md:grid-cols-3 gap-6">
        {tiers.map((t, idx) => (
          <motion.div
            key={t.name}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.5, delay: idx * 0.1 }}
          >
            <TiltCard
              intensity={t.highlight ? 6 : 5}
              className={`relative rounded-3xl p-8 transition-shadow ${
                t.highlight
                  ? 'bg-gradient-to-br from-[#0a0a1a] via-[#141432] to-indigo-900 text-white shadow-2xl shadow-indigo-500/30 lg:scale-105 border border-indigo-400/30 hover:shadow-indigo-500/50'
                  : 'bg-white border border-slate-200 text-slate-900 hover:shadow-xl hover:shadow-indigo-500/10'
              }`}
            >
              {t.highlight && (
                <>
                  <motion.div
                    className="absolute inset-0 rounded-3xl pointer-events-none"
                    style={{ boxShadow: '0 0 60px rgba(99,102,241,0.4) inset' }}
                    animate={{ opacity: [0.4, 0.8, 0.4] }}
                    transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                  />
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-10">
                    <Badge className="bg-gradient-to-r from-cyan-400 to-indigo-400 text-white border-0 px-3">
                      <Star className="w-3 h-3 mr-1 fill-current" /> Recommended
                    </Badge>
                  </div>
                </>
              )}
              <h3 className="font-display text-xl font-bold relative">{t.name}</h3>
              <p className={`mt-1 text-sm relative ${t.highlight ? 'text-white/70' : 'text-slate-600'}`}>{t.desc}</p>
              <div className="mt-6 flex items-baseline gap-1 relative">
                <span className="text-4xl font-bold tracking-tight">{t.price}</span>
                {t.price !== 'Custom' && <span className={`text-sm ${t.highlight ? 'text-white/60' : 'text-slate-500'}`}>/user/mo</span>}
              </div>
              <Button
                asChild
                className={`mt-6 w-full h-11 rounded-xl relative ${
                  t.highlight
                    ? 'bg-white text-indigo-700 hover:bg-white/90'
                    : 'bg-slate-900 text-white hover:bg-slate-800'
                }`}
              >
                <Link to={t.name === 'Enterprise' ? '/contact' : '/saas-register'}>{t.cta}</Link>
              </Button>
              <ul className="mt-6 space-y-2.5 relative">
                {t.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm">
                    <CheckCircle2 className={`w-4 h-4 mt-0.5 shrink-0 ${t.highlight ? 'text-cyan-300' : 'text-emerald-500'}`} />
                    <span className={t.highlight ? 'text-white/85' : 'text-slate-700'}>{f}</span>
                  </li>
                ))}
              </ul>
            </TiltCard>
          </motion.div>
        ))}

      </div>
    </div>
  </section>
);

/* ============================================================
   TESTIMONIALS
   ============================================================ */
const testimonials = [
  { name: 'Priya Shah', role: 'COO, NovaTek Industries', quote: 'Nova replaced 11 SaaS tools. Our ops cycle time dropped 38% in the first quarter.', metric: '-38% cycle time' },
  { name: 'Daniel Cruz', role: 'VP Sales, Helios Global', quote: 'The AI Deal Coach is uncanny — our win rate jumped from 22% to 31% in 90 days.', metric: '+9pt win rate' },
  { name: 'Aisha Khan', role: 'CFO, Quantum Logistics', quote: 'Real-time AR visibility transformed cashflow. DSO down 14 days month-over-month.', metric: '-14 days DSO' },
];

const Testimonials: React.FC = () => (
  <section className="bg-white py-24">
    <div className="max-w-7xl mx-auto px-6 lg:px-8">
      <SectionHeading
        eyebrow="Customer Stories"
        title="Teams shipping faster with Nova"
        subtitle="Operators across industries are replacing fragmented stacks with one intelligent platform."
      />

      <div className="mt-14 grid grid-cols-1 md:grid-cols-3 gap-6">
        {testimonials.map((t, i) => (
          <motion.div
            key={t.name}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.08 }}
            className="rounded-2xl bg-gradient-to-br from-white to-slate-50 border border-slate-200 p-8 hover:shadow-xl hover:shadow-indigo-500/10 transition"
          >
            <div className="flex gap-0.5 text-amber-400">
              {[...Array(5)].map((_, n) => <Star key={n} className="w-4 h-4 fill-current" />)}
            </div>
            <p className="mt-4 text-slate-800 leading-relaxed">"{t.quote}"</p>
            <div className="mt-6 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-medium">
              <TrendingUp className="w-3 h-3" /> {t.metric}
            </div>
            <div className="mt-6 pt-6 border-t border-slate-200 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-400 to-purple-500" />
              <div>
                <div className="font-semibold text-sm text-slate-900">{t.name}</div>
                <div className="text-xs text-slate-500">{t.role}</div>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  </section>
);

/* ============================================================
   FINAL CTA
   ============================================================ */
const FinalCTA: React.FC = () => (
  <section className="relative bg-[#0a0a1a] text-white py-28 overflow-hidden">
    <div className="absolute inset-0 pointer-events-none">
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] rounded-full bg-indigo-600/30 blur-[120px]" />
      <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] rounded-full bg-cyan-500/25 blur-[120px]" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-purple-600/15 blur-[140px]" />
    </div>

    <div className="relative max-w-4xl mx-auto px-6 text-center">
      <motion.h2
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight"
      >
        Ready to Transform Your{' '}
        <span className="bg-gradient-to-r from-cyan-300 via-indigo-300 to-purple-300 bg-clip-text text-transparent">
          Business?
        </span>
      </motion.h2>
      <p className="mt-6 text-lg text-white/70 max-w-2xl mx-auto">
        Join thousands of teams running their entire operation on Nova. Start a free trial in seconds.
      </p>
      <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3">
        <Button asChild size="lg" className="bg-white text-indigo-700 hover:bg-white/90 h-12 px-7 rounded-xl">
          <Link to="/contact">Book Demo</Link>
        </Button>
        <Button
          asChild
          size="lg"
          className="bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-white border-0 shadow-[0_8px_32px_-8px_rgba(99,102,241,0.6)] h-12 px-7 rounded-xl"
        >
          <Link to="/saas-register">Start Free Trial <ArrowRight className="w-4 h-4" /></Link>
        </Button>
      </div>
    </div>
  </section>
);

/* ============================================================
   FOOTER (lightweight — PublicLayout's footer is preserved if any)
   ============================================================ */
const Footer: React.FC = () => (
  <footer className="bg-[#06060f] text-white/70 pt-16 pb-10 border-t border-white/5">
    <div className="max-w-7xl mx-auto px-6 lg:px-8">
      <div className="grid grid-cols-2 md:grid-cols-5 gap-8">
        <div className="col-span-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-cyan-400 flex items-center justify-center font-bold text-white">N</div>
            <span className="font-display font-bold text-white text-lg">Cybaem Nova</span>
          </div>
          <p className="mt-4 text-sm max-w-xs">The AI-powered business operating system. CRM, HR, IT, Finance & more — beautifully unified.</p>
          <div className="mt-5 flex gap-3">
            {[Twitter, Linkedin, Github, Mail].map((I, i) => (
              <a key={i} href="#" className="w-9 h-9 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 flex items-center justify-center transition">
                <I className="w-4 h-4" />
              </a>
            ))}
          </div>
        </div>

        {[
          { title: 'Product', links: ['Features', 'Pricing', 'Integrations', 'API', 'Changelog'] },
          { title: 'Solutions', links: ['CRM', 'HRMS', 'ITSM', 'Finance', 'Projects'] },
          { title: 'Company', links: ['About', 'Contact', 'Documentation', 'Privacy Policy', 'Terms'] },
        ].map((c) => (
          <div key={c.title}>
            <h4 className="text-white font-semibold text-sm">{c.title}</h4>
            <ul className="mt-3 space-y-2 text-sm">
              {c.links.map((l) => (
                <li key={l}><Link to="/contact" className="hover:text-white transition">{l}</Link></li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="mt-12 pt-6 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
        <span>© {new Date().getFullYear()} Cybaem Nova. All rights reserved.</span>
        <span className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          All systems operational
        </span>
      </div>
    </div>
  </footer>
);

/* ============================================================
   SECTION HEADING helper
   ============================================================ */
const SectionHeading: React.FC<{ eyebrow: string; title: string; subtitle?: string; dark?: boolean }> = ({ eyebrow, title, subtitle, dark }) => (
  <div className="text-center max-w-3xl mx-auto">
    <span className={`text-xs uppercase tracking-[0.2em] font-semibold ${dark ? 'text-cyan-300' : 'text-indigo-600'}`}>{eyebrow}</span>
    <h2 className={`mt-3 font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight ${dark ? 'text-white' : 'text-slate-900'}`}>{title}</h2>
    {subtitle && <p className={`mt-4 text-base lg:text-lg leading-relaxed ${dark ? 'text-white/65' : 'text-slate-600'}`}>{subtitle}</p>}
  </div>
);

/* ============================================================
   PAGE
   ============================================================ */
const Home: React.FC = () => {
  return (
    <PublicLayout>
      <Hero />
      <TrustedBy />
      <DemoVideo />
      <CoreModules />
      <Workflow1 />
      <DashboardGrid />
      <WhyNova />
      {/* Pricing section hidden */}
      <Testimonials />
      <FinalCTA />
      <Footer />
    </PublicLayout>
  );
};

export default Home;
