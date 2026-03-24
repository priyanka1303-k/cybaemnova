import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '@/components/layout/PublicLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import {
  ArrowRight, Brain, TrendingUp, FileText, Shield, BarChart3,
  Monitor, Bell, Wrench, Clock, Users, Zap, Globe, Package,
  HeartPulse, Cpu, ShoppingCart, Megaphone, Truck, UserCheck,
  Timer, Sparkles, Check, ChevronRight, Play, Server, Activity,
  AlertTriangle, CalendarCheck, ArrowDownRight, CheckCircle
} from 'lucide-react';
import { CORE_PLAN, ADDON_DEFINITIONS, calculateMonthlyTotal, YEARLY_DISCOUNT_PERCENT } from '@/lib/addonDefinitions';
import productDashboard from '@/assets/product-dashboard.png';

const ADDON_ICONS: Record<string, React.ElementType> = {
  sales: TrendingUp,
  marketing: Megaphone,
  delivery: Truck,
  purchase: ShoppingCart,
  it_assets: Cpu,
  hr_people: UserCheck,
  time_tracker: Timer,
  intelligence: Brain,
};

const ADDON_COLORS: Record<string, string> = {
  sales: 'from-blue-500 to-indigo-600',
  marketing: 'from-pink-500 to-rose-600',
  delivery: 'from-emerald-500 to-teal-600',
  purchase: 'from-amber-500 to-orange-600',
  it_assets: 'from-cyan-500 to-blue-600',
  hr_people: 'from-violet-500 to-purple-600',
  time_tracker: 'from-lime-500 to-green-600',
  intelligence: 'from-fuchsia-500 to-pink-600',
};

const Home: React.FC = () => {
  const [selectedAddons, setSelectedAddons] = useState<Set<string>>(new Set(['sales', 'it_assets']));
  const [userCount, setUserCount] = useState(5);
  const [billingYearly, setBillingYearly] = useState(false);

  const toggleAddon = (key: string) => {
    const next = new Set(selectedAddons);
    if (next.has(key)) next.delete(key); else next.add(key);
    setSelectedAddons(next);
  };

  const monthly = calculateMonthlyTotal(Array.from(selectedAddons), userCount);
  const perUser = monthly.total / userCount;
  const yearlyTotal = monthly.total * 12 * (1 - YEARLY_DISCOUNT_PERCENT / 100);

  return (
    <PublicLayout>
      {/* ─── HERO ─── */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[hsl(234,47%,8%)] via-[hsl(234,40%,12%)] to-[hsl(262,40%,16%)] text-white">
        {/* Ambient glow */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-[-10%] left-[-5%] w-[500px] h-[500px] rounded-full bg-[hsl(234,89%,54%)] opacity-15 blur-[150px]" />
          <div className="absolute bottom-[-10%] right-[-5%] w-[400px] h-[400px] rounded-full bg-[hsl(262,83%,58%)] opacity-10 blur-[130px]" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-[hsl(234,60%,40%)] opacity-5 blur-[200px]" />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-20 pb-16 lg:pt-24 lg:pb-20 relative z-10">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            {/* Left — Copy */}
            <div className="max-w-xl">
              <div className="flex items-center gap-2 mb-6">
                <Badge className="bg-white/10 text-white/90 border-white/20 backdrop-blur px-3 py-1 text-xs font-medium">
                  ✨ New: AI Intelligence Module
                </Badge>
                <Badge className="bg-[hsl(152,69%,40%)]/20 text-[hsl(152,69%,70%)] border-[hsl(152,69%,40%)]/30 px-3 py-1 text-xs font-medium">
                  200+ Companies
                </Badge>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight leading-[1.08] mb-5">
                All-in-One CRM +{' '}
                <span className="bg-gradient-to-r from-[hsl(234,89%,70%)] via-[hsl(262,83%,70%)] to-[hsl(340,75%,65%)] bg-clip-text text-transparent">
                  IT Operations
                </span>{' '}
                Platform
              </h1>

              <p className="text-lg text-white/60 mb-8 leading-relaxed">
                Manage sales, assets, monitoring, and support in one system.
                Modular add-ons — pay only for what your team needs.
              </p>

              {/* Feature pills */}
              <div className="flex flex-wrap gap-2 mb-8">
                {['Sales CRM', 'IT Monitoring', 'Asset Management', 'AMC & SLA', 'AI Insights'].map(f => (
                  <div key={f} className="flex items-center gap-1.5 rounded-full bg-white/8 border border-white/10 px-3 py-1.5 text-xs text-white/80">
                    <CheckCircle className="h-3 w-3 text-[hsl(152,69%,50%)]" />
                    {f}
                  </div>
                ))}
              </div>

              {/* CTAs */}
              <div className="flex flex-col sm:flex-row gap-3">
                <Button size="lg" className="text-base px-8 bg-white text-[hsl(234,47%,10%)] hover:bg-white/90 font-semibold shadow-lg shadow-white/10" asChild>
                  <Link to="/register">
                    Start Free Trial <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button size="lg" variant="outline" className="text-base px-8 border-white/20 text-white hover:bg-white/10 backdrop-blur" asChild>
                  <Link to="/contact">
                    <Play className="mr-2 h-4 w-4" /> Book Demo
                  </Link>
                </Button>
              </div>
              <p className="text-xs text-white/40 mt-4">No credit card required · 7-day free trial · Cancel anytime</p>

              {/* Trust stats */}
              <div className="grid grid-cols-3 gap-6 mt-10 pt-8 border-t border-white/10">
                {[
                  { value: '10x', label: 'Faster Prospecting' },
                  { value: '99.9%', label: 'Uptime SLA' },
                  { value: '< 2 min', label: 'Agent Setup' },
                ].map(s => (
                  <div key={s.label}>
                    <p className="text-2xl font-bold bg-gradient-to-r from-white to-white/70 bg-clip-text text-transparent">{s.value}</p>
                    <p className="text-xs text-white/40 mt-0.5">{s.label}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Right — Product screenshot */}
            <div className="relative lg:pl-4">
              <div className="relative rounded-xl overflow-hidden shadow-2xl shadow-black/40">
                <img
                  src={productDashboard}
                  alt="Cybaem Nova Dashboard — CRM and IT Operations Platform"
                  className="w-full h-auto rounded-xl"
                  loading="eager"
                />
                {/* Subtle overlay glow at bottom */}
                <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[hsl(234,47%,8%)]/60 to-transparent" />
              </div>
              {/* Floating badge */}
              <div className="absolute -bottom-4 left-6 rounded-lg bg-card border shadow-xl px-4 py-2.5 flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-[hsl(var(--success))]/20 flex items-center justify-center">
                  <Activity className="h-4 w-4 text-[hsl(var(--success))]" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-foreground">89 Devices Online</p>
                  <p className="text-[10px] text-muted-foreground">All systems operational</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── VALUE PROPS ─── */}
      <section className="border-b bg-card">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              { icon: TrendingUp, title: 'Sales & CRM', desc: 'Full pipeline from lead to revenue with AI scoring.' },
              { icon: Monitor, title: 'IT Operations', desc: 'Device monitoring, alerts, AMC tracking, and SLA management.' },
              { icon: Wrench, title: 'Service & AMC', desc: 'AMC renewals, service tickets, and preventive maintenance.' },
              { icon: Truck, title: 'Delivery', desc: 'Project delivery, task tracking, and resource utilization.' },
            ].map((v, i) => (
              <div key={i} className="text-center">
                <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
                  <v.icon className="h-7 w-7 text-primary" />
                </div>
                <h3 className="font-bold text-foreground mb-1.5">{v.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{v.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── MODULES ─── */}
      <section className="bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-20">
          <div className="text-center mb-14">
            <Badge variant="outline" className="mb-4">Modular Architecture</Badge>
            <h2 className="text-3xl sm:text-4xl font-bold mb-3">Build Your Perfect Stack</h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Start with the core CRM — add modules as your team grows. Each department gets its own toolkit.
            </p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {ADDON_DEFINITIONS.map((addon) => {
              const Icon = ADDON_ICONS[addon.key] || Package;
              const gradient = ADDON_COLORS[addon.key] || 'from-gray-500 to-gray-600';
              return (
                <Card key={addon.key} className="group hover:shadow-lg transition-all duration-300 hover:-translate-y-1 border-border/60">
                  <CardContent className="pt-6 pb-5 text-center">
                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center mx-auto mb-3 shadow-lg group-hover:scale-110 transition-transform`}>
                      <Icon className="h-6 w-6 text-white" />
                    </div>
                    <h3 className="font-semibold text-sm mb-1">{addon.name}</h3>
                    <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">{addon.description}</p>
                    <p className="text-xs font-bold text-primary mt-3">₹{addon.pricePerUser}/user/mo</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* ─── PRICING CALCULATOR ─── */}
      <section className="bg-muted/40 border-y">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-20">
          <div className="text-center mb-12">
            <Badge variant="outline" className="mb-4">Transparent Pricing</Badge>
            <h2 className="text-3xl sm:text-4xl font-bold mb-3">Pay Only For What You Use</h2>
            <p className="text-muted-foreground">Core CRM + pick your add-ons. Scale up or down anytime.</p>
          </div>

          <Card className="shadow-xl border-border/60">
            <CardContent className="p-8">
              {/* User slider */}
              <div className="mb-8">
                <div className="flex items-center justify-between mb-3">
                  <label className="text-sm font-medium">Team Size</label>
                  <span className="text-2xl font-bold text-primary">{userCount} users</span>
                </div>
                <Slider value={[userCount]} onValueChange={([v]) => setUserCount(v)} min={1} max={50} step={1} />
              </div>

              {/* Billing toggle */}
              <div className="flex items-center justify-center gap-3 mb-8">
                <span className={`text-sm font-medium ${!billingYearly ? 'text-foreground' : 'text-muted-foreground'}`}>Monthly</span>
                <Switch checked={billingYearly} onCheckedChange={setBillingYearly} />
                <span className={`text-sm font-medium ${billingYearly ? 'text-foreground' : 'text-muted-foreground'}`}>
                  Yearly <Badge variant="secondary" className="ml-1 text-xs">Save {YEARLY_DISCOUNT_PERCENT}%</Badge>
                </span>
              </div>

              {/* Core always included */}
              <div className="rounded-xl bg-primary/5 border border-primary/20 p-4 mb-6 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
                    <Globe className="h-5 w-5 text-primary-foreground" />
                  </div>
                  <div>
                    <p className="font-semibold text-sm">Core CRM</p>
                    <p className="text-xs text-muted-foreground">Always included</p>
                  </div>
                </div>
                <p className="font-bold">₹{CORE_PLAN.pricePerUser.toLocaleString()}<span className="text-xs font-normal text-muted-foreground">/user/mo</span></p>
              </div>

              {/* Add-on toggles */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
                {ADDON_DEFINITIONS.map((addon) => {
                  const active = selectedAddons.has(addon.key);
                  const Icon = ADDON_ICONS[addon.key] || Package;
                  return (
                    <button
                      key={addon.key}
                      onClick={() => toggleAddon(addon.key)}
                      className={`rounded-xl border p-3 text-left transition-all ${
                        active
                          ? 'border-primary bg-primary/5 ring-1 ring-primary/30'
                          : 'border-border hover:border-primary/40'
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <Icon className={`h-4 w-4 ${active ? 'text-primary' : 'text-muted-foreground'}`} />
                        <span className="text-xs font-semibold truncate">{addon.name}</span>
                      </div>
                      <p className="text-xs font-bold text-primary">₹{addon.pricePerUser}</p>
                    </button>
                  );
                })}
              </div>

              {/* Total */}
              <div className="rounded-xl bg-gradient-to-r from-[hsl(234,89%,54%)] to-[hsl(262,83%,58%)] p-6 text-white text-center">
                <p className="text-sm text-white/70 mb-1">
                  {billingYearly ? 'Annual' : 'Monthly'} Total
                </p>
                <p className="text-4xl font-extrabold mb-1">
                  ₹{(billingYearly ? Math.round(yearlyTotal) : monthly.total).toLocaleString()}
                  <span className="text-lg font-normal text-white/70">{billingYearly ? '/yr' : '/mo'}</span>
                </p>
                <p className="text-sm text-white/60">
                  ₹{Math.round(billingYearly ? yearlyTotal / 12 / userCount : perUser).toLocaleString()} per user / month
                </p>
                <Button size="lg" className="mt-5 bg-white text-[hsl(234,47%,10%)] hover:bg-white/90 font-semibold" asChild>
                  <Link to="/register">Start Free Trial <ArrowRight className="ml-2 h-4 w-4" /></Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* ─── IT OPERATIONS ─── */}
      <section className="bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-20">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <Badge variant="outline" className="mb-4">IT Operations</Badge>
              <h2 className="text-3xl font-bold mb-4">Enterprise-Grade IT Monitoring</h2>
              <p className="text-muted-foreground mb-8 leading-relaxed">
                Monitor devices, track AMC renewals, manage SLAs, and respond to alerts — all from one dashboard.
              </p>
              <div className="space-y-4">
                {[
                  { icon: Server, title: 'Device Monitoring', desc: 'Real-time CPU, RAM, disk metrics with one-click agent install.' },
                  { icon: Bell, title: 'Smart Alerts', desc: 'Threshold-based alerts with escalation rules and notification channels.' },
                  { icon: CalendarCheck, title: 'AMC & SLA Tracking', desc: 'Never miss a renewal — automated reminders and compliance dashboards.' },
                  { icon: AlertTriangle, title: 'Incident Management', desc: 'Ticket lifecycle from creation to resolution with SLA enforcement.' },
                ].map((f, i) => (
                  <div key={i} className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <f.icon className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-sm mb-0.5">{f.title}</h4>
                      <p className="text-sm text-muted-foreground">{f.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            {/* IT Dashboard Preview */}
            <div className="rounded-xl border bg-card p-6 shadow-lg">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold text-sm">Device Health</h4>
                  <Badge className="bg-[hsl(var(--success))] text-[hsl(var(--success-foreground))]">All Systems Normal</Badge>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: 'Online', value: '89', total: '/92', color: 'text-emerald-600' },
                    { label: 'Alerts', value: '3', total: ' active', color: 'text-amber-600' },
                    { label: 'AMC Due', value: '7', total: ' this month', color: 'text-blue-600' },
                  ].map((m, i) => (
                    <div key={i} className="rounded-lg bg-muted/50 p-3 text-center">
                      <p className={`text-2xl font-bold ${m.color}`}>{m.value}<span className="text-xs font-normal text-muted-foreground">{m.total}</span></p>
                      <p className="text-xs text-muted-foreground mt-0.5">{m.label}</p>
                    </div>
                  ))}
                </div>
                <div className="space-y-2">
                  {['web-srv-01', 'db-primary', 'app-node-03'].map((device, i) => (
                    <div key={i} className="flex items-center justify-between rounded-lg border p-3">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-emerald-500" />
                        <span className="text-sm font-medium font-mono">{device}</span>
                      </div>
                      <div className="flex gap-4 text-xs text-muted-foreground">
                        <span>CPU {Math.floor(20 + Math.random() * 40)}%</span>
                        <span>RAM {Math.floor(40 + Math.random() * 30)}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── WORKFLOW ─── */}
      <section className="border-y bg-muted/30">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16 text-center">
          <Badge variant="outline" className="mb-4">End-to-End Pipeline</Badge>
          <h2 className="text-2xl sm:text-3xl font-bold mb-3">From Lead to Revenue — Automated</h2>
          <p className="text-muted-foreground mb-10 max-w-lg mx-auto">Every step tracked, automated, and optimized with AI insights.</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {[
              { label: 'Lead', icon: Users },
              { label: 'Deal', icon: TrendingUp },
              { label: 'Quotation', icon: FileText },
              { label: 'Service', icon: Wrench },
              { label: 'Delivery', icon: Truck },
              { label: 'Billing', icon: BarChart3 },
            ].map((step, i, arr) => (
              <React.Fragment key={step.label}>
                <div className="flex items-center gap-2 px-5 py-3 rounded-xl bg-card border shadow-sm">
                  <step.icon className="h-4 w-4 text-primary" />
                  <span className="text-sm font-semibold">{step.label}</span>
                </div>
                {i < arr.length - 1 && <ChevronRight className="h-4 w-4 text-muted-foreground hidden sm:block" />}
              </React.Fragment>
            ))}
          </div>
        </div>
      </section>

      {/* ─── SOCIAL PROOF ─── */}
      <section className="bg-background">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16 text-center">
          <h2 className="text-2xl font-bold mb-8">Built For Modern B2B Teams</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-3xl mx-auto mb-12">
            {[
              { label: 'IT Services', count: '50+' },
              { label: 'MSPs', count: '40+' },
              { label: 'Agencies', count: '30+' },
              { label: 'B2B SaaS', count: '80+' },
            ].map((seg) => (
              <div key={seg.label} className="rounded-xl border bg-card p-4">
                <p className="text-2xl font-bold text-primary">{seg.count}</p>
                <p className="text-sm text-muted-foreground">{seg.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── FINAL CTA ─── */}
      <section className="bg-gradient-to-r from-[hsl(234,89%,54%)] to-[hsl(262,83%,58%)]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center text-white">
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">Ready to Transform Your Business?</h2>
          <p className="text-lg text-white/70 mb-8">
            Start your 7-day free trial — no credit card, no commitment. Full access to every module.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button size="lg" className="bg-white text-[hsl(234,47%,10%)] hover:bg-white/90 font-semibold text-base px-8" asChild>
              <Link to="/register">Start Free Trial <ArrowRight className="ml-2 h-4 w-4" /></Link>
            </Button>
            <Button size="lg" variant="outline" className="border-white/30 text-white hover:bg-white/10 text-base px-8" asChild>
              <Link to="/contact">Book a Demo</Link>
            </Button>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

export default Home;
