import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '@/components/layout/PublicLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { AnimateOnScroll } from '@/components/ui/animate-on-scroll';
import {
  ArrowRight, Brain, TrendingUp, FileText, Shield, BarChart3,
  Monitor, Bell, Wrench, Clock, Users, Zap, Globe, Package,
  Cpu, ShoppingCart, Megaphone, Truck, UserCheck,
  Timer, Sparkles, Check, ChevronRight, Play, Server, Activity,
  AlertTriangle, CalendarCheck, CheckCircle, Star, Quote,
  Layers, Lock, Headphones, LayoutDashboard
} from 'lucide-react';
import { CORE_PLAN, ADDON_DEFINITIONS, calculateMonthlyTotal, YEARLY_DISCOUNT_PERCENT } from '@/lib/addonDefinitions';
import productDashboard from '@/assets/product-dashboard.png';
import productItops from '@/assets/product-itops.png';
import logoIcon from '@/assets/logo-icon.png';
import { SoftwareAppJsonLd, FaqJsonLd } from '@/components/seo/JsonLd';

const ADDON_ICONS: Record<string, React.ElementType> = {
  sales: TrendingUp, marketing: Megaphone, delivery: Truck,
  purchase: ShoppingCart, it_assets: Cpu, hr_people: UserCheck,
  time_tracker: Timer, intelligence: Brain,
};

const ADDON_COLORS: Record<string, string> = {
  sales: 'from-blue-500 to-indigo-600', marketing: 'from-pink-500 to-rose-600',
  delivery: 'from-emerald-500 to-teal-600', purchase: 'from-amber-500 to-orange-600',
  it_assets: 'from-cyan-500 to-blue-600', hr_people: 'from-violet-500 to-purple-600',
  time_tracker: 'from-lime-500 to-green-600', intelligence: 'from-fuchsia-500 to-pink-600',
};

const TESTIMONIALS = [
  { name: 'Rajesh Sharma', role: 'CTO, TechServe Solutions', quote: 'Cybaem Nova replaced 4 separate tools for us. The IT monitoring + CRM combo is exactly what MSPs need.', rating: 5 },
  { name: 'Priya Menon', role: 'Sales Director, CloudBridge', quote: 'Our sales cycle dropped by 40% after implementing the AI prospecting module. The ROI was visible in week one.', rating: 5 },
  { name: 'Amit Patel', role: 'Operations Head, InfraCore', quote: 'AMC tracking and SLA compliance used to be a nightmare. Now it runs on autopilot with zero missed renewals.', rating: 5 },
];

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
      <SoftwareAppJsonLd />
      <FaqJsonLd />
      {/* ═══════════════ 1. HERO ═══════════════ */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[hsl(234,47%,8%)] via-[hsl(234,40%,12%)] to-[hsl(262,40%,16%)] text-white">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-[-10%] left-[-5%] w-[500px] h-[500px] rounded-full bg-[hsl(234,89%,54%)] opacity-15 blur-[150px]" />
          <div className="absolute bottom-[-10%] right-[-5%] w-[400px] h-[400px] rounded-full bg-[hsl(262,83%,58%)] opacity-10 blur-[130px]" />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-16 pb-14 sm:pt-20 sm:pb-16 lg:pt-24 lg:pb-20 relative z-10">
          <div className="grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
            <div className="max-w-xl">
              <AnimateOnScroll delay={0}>
                <div className="flex items-center gap-2 mb-6 flex-wrap">
                  <Badge className="bg-white/10 text-white/90 border-white/20 backdrop-blur px-3 py-1 text-xs">
                    ✨ New: AI Intelligence Module
                  </Badge>
                  <Badge className="bg-[hsl(152,69%,40%)]/20 text-[hsl(152,69%,70%)] border-[hsl(152,69%,40%)]/30 px-3 py-1 text-xs">
                    200+ Companies
                  </Badge>
                </div>
              </AnimateOnScroll>
              <AnimateOnScroll delay={100}>
                <h1 className="text-3xl sm:text-4xl lg:text-[3.5rem] font-extrabold tracking-tight leading-[1.08] mb-5">
                  All-in-One CRM +{' '}
                  <span className="bg-gradient-to-r from-[hsl(234,89%,70%)] via-[hsl(262,83%,70%)] to-[hsl(340,75%,65%)] bg-clip-text text-transparent">
                    IT Operations
                  </span>{' '}
                  Platform
                </h1>
              </AnimateOnScroll>
              <AnimateOnScroll delay={200}>
                <p className="text-base sm:text-lg text-white/60 mb-8 leading-relaxed">
                  Manage sales, assets, IT monitoring, AMC tracking, and support in one system.
                  Modular add-ons — pay only for what your team needs.
                </p>
              </AnimateOnScroll>
              <AnimateOnScroll delay={300}>
                <div className="flex flex-wrap gap-2 mb-8">
                  {['Sales CRM', 'IT Monitoring', 'Asset Management', 'AMC & SLA', 'AI Insights'].map(f => (
                    <div key={f} className="flex items-center gap-1.5 rounded-full bg-white/[0.08] border border-white/10 px-3 py-1.5 text-xs text-white/80">
                      <CheckCircle className="h-3 w-3 text-[hsl(152,69%,50%)]" />
                      {f}
                    </div>
                  ))}
                </div>
              </AnimateOnScroll>
              <AnimateOnScroll delay={400}>
                <div className="flex flex-col sm:flex-row gap-3">
                  <Button size="lg" className="w-full sm:w-auto text-base px-8 bg-white text-[hsl(234,47%,10%)] hover:bg-white/90 font-semibold shadow-lg shadow-white/10" asChild>
                    <Link to="/register">Start Free Trial <ArrowRight className="ml-2 h-4 w-4" /></Link>
                  </Button>
                  <Button size="lg" variant="outline" className="w-full sm:w-auto text-base px-8 text-white font-semibold shadow-lg shadow-purple-500/30 border-0 hover:shadow-xl hover:shadow-purple-500/40 hover:-translate-y-0.5 transition-all duration-300" style={{ background: 'linear-gradient(135deg, #6366f1, #7c3aed)' }} asChild>
                    <Link to="/contact"><Play className="mr-2 h-4 w-4" /> Book Demo</Link>
                  </Button>
                </div>
                <p className="text-xs text-white/40 mt-4">No credit card required · 7-day free trial · Cancel anytime</p>
              </AnimateOnScroll>
            </div>

            <AnimateOnScroll animation="scale-in" delay={200}>
              <div className="relative lg:pl-4">
                <div className="relative rounded-xl overflow-hidden shadow-2xl shadow-black/40">
                  <img src={productDashboard} alt="Cybaem Nova CRM and IT Operations Dashboard showing sales pipeline, IT monitoring alerts, and AMC tracking" className="w-full h-auto rounded-xl" loading="eager" />
                  <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[hsl(234,47%,8%)]/60 to-transparent" />
                </div>
                <div className="absolute -bottom-4 left-4 sm:left-6 rounded-lg bg-card border shadow-xl px-4 py-2.5 flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-[hsl(var(--success))]/20 flex items-center justify-center">
                    <Activity className="h-4 w-4 text-[hsl(var(--success))]" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-foreground">89 Devices Online</p>
                    <p className="text-[10px] text-muted-foreground">All systems operational</p>
                  </div>
                </div>
              </div>
            </AnimateOnScroll>
          </div>
        </div>
      </section>

      {/* ═══════════════ 2. TRUST SECTION ═══════════════ */}
      <section className="border-b bg-card">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6 text-center">
            {[
              { value: '200+', label: 'Companies' },
              { value: '15K+', label: 'Users' },
              { value: '99.9%', label: 'Uptime' },
              { value: '10x', label: 'Faster Prospecting' },
              { value: '₹0', label: 'Revenue Leakage' },
              { value: '<2 min', label: 'Agent Setup' },
            ].map((s, i) => (
              <AnimateOnScroll key={s.label} delay={i * 80}>
                <p className="text-2xl font-bold text-primary">{s.value}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{s.label}</p>
              </AnimateOnScroll>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════ 3. PRODUCT OVERVIEW ═══════════════ */}
      <section className="bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
          <AnimateOnScroll className="text-center mb-14">
            <Badge variant="outline" className="mb-4">Platform Overview</Badge>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold mb-3">One Platform. Every Department.</h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              From sales pipeline to IT operations — everything your B2B team needs, connected and automated.
            </p>
          </AnimateOnScroll>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
            {[
              { icon: TrendingUp, title: 'Sales & CRM', desc: 'Full pipeline from prospect to revenue. AI scoring, quotations, proposals, and performance tracking.', color: 'bg-blue-500/10 text-blue-600' },
              { icon: Monitor, title: 'IT Operations', desc: 'Device monitoring, alerts, AMC tracking, SLA management, and remote command execution.', color: 'bg-cyan-500/10 text-cyan-600' },
              { icon: Package, title: 'Asset Management', desc: 'QR-based asset tracking, lifecycle management, and assignment workflows.', color: 'bg-amber-500/10 text-amber-600' },
              { icon: BarChart3, title: 'Billing & SaaS', desc: 'Subscription management, usage analytics, Razorpay/Stripe integration, and invoice tracking.', color: 'bg-emerald-500/10 text-emerald-600' },
              { icon: Megaphone, title: 'Marketing', desc: 'Campaign management, lead scoring, nurturing workflows, and marketing analytics.', color: 'bg-pink-500/10 text-pink-600' },
              { icon: Truck, title: 'Delivery', desc: 'Project management, sprint tracking, delivery SLA enforcement, and resource utilization.', color: 'bg-teal-500/10 text-teal-600' },
              { icon: UserCheck, title: 'HR & People', desc: 'Employee management, attendance, leave tracking, and team directory.', color: 'bg-violet-500/10 text-violet-600' },
              { icon: Brain, title: 'AI Intelligence', desc: 'AI prospecting, pricing suggestions, coaching, performance predictions, and smart insights.', color: 'bg-fuchsia-500/10 text-fuchsia-600' },
            ].map((v, i) => (
              <AnimateOnScroll key={i} delay={i * 80}>
                <Card className="group hover:shadow-lg transition-all duration-300 hover:-translate-y-1 border-border/50 h-full">
                  <CardContent className="pt-6 pb-5">
                    <div className={`w-11 h-11 rounded-xl ${v.color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                      <v.icon className="h-5 w-5" />
                    </div>
                    <h3 className="font-bold text-sm mb-1.5">{v.title}</h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">{v.desc}</p>
                  </CardContent>
                </Card>
              </AnimateOnScroll>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════ 4. MODULES (ADD-ONS) ═══════════════ */}
      <section className="bg-muted/30 border-y">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
          <AnimateOnScroll className="text-center mb-14">
            <Badge variant="outline" className="mb-4">Modular Architecture</Badge>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold mb-3">Build Your Perfect Stack</h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Start with the core CRM — add modules as your team grows. Each department gets its own toolkit.
            </p>
          </AnimateOnScroll>

          <AnimateOnScroll className="max-w-3xl mx-auto mb-10">
            <div className="rounded-2xl bg-gradient-to-r from-primary/10 via-accent/5 to-primary/10 border border-primary/20 p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center shadow-lg">
                  <img src={logoIcon} alt="Cybaem Tech" className="w-12 h-12" loading="lazy" />
                </div>
                <div>
                  <h3 className="font-bold text-lg">Core CRM</h3>
                  <p className="text-sm text-muted-foreground">{CORE_PLAN.features.length} features · Always included</p>
                </div>
              </div>
              <div className="text-center sm:text-right">
                <p className="text-3xl font-extrabold text-primary">₹{CORE_PLAN.pricePerUser.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground">per user / month</p>
              </div>
            </div>
          </AnimateOnScroll>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {ADDON_DEFINITIONS.map((addon, i) => {
              const Icon = ADDON_ICONS[addon.key] || Package;
              const gradient = ADDON_COLORS[addon.key] || 'from-gray-500 to-gray-600';
              return (
                <AnimateOnScroll key={addon.key} delay={i * 80}>
                  <Card className="group hover:shadow-lg transition-all duration-300 hover:-translate-y-1 border-border/60 h-full">
                    <CardContent className="pt-6 pb-5 text-center">
                      <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center mx-auto mb-3 shadow-lg group-hover:scale-110 transition-transform`}>
                        <Icon className="h-6 w-6 text-white" />
                      </div>
                      <h3 className="font-semibold text-sm mb-1">{addon.name}</h3>
                      <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">{addon.description}</p>
                      <p className="text-xs font-bold text-primary mt-3">₹{addon.pricePerUser}/user/mo</p>
                      {addon.trialIncluded && (
                        <Badge variant="secondary" className="text-[10px] mt-2">Free in trial</Badge>
                      )}
                    </CardContent>
                  </Card>
                </AnimateOnScroll>
              );
            })}
          </div>
        </div>
      </section>

      {/* ═══════════════ 5. IT OPERATIONS ═══════════════ */}
      <section className="bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
          <div className="grid lg:grid-cols-2 gap-10 lg:gap-12 items-center">
            <div>
              <AnimateOnScroll><Badge variant="outline" className="mb-4">IT Operations</Badge></AnimateOnScroll>
              <AnimateOnScroll delay={100}><h2 className="text-2xl sm:text-3xl font-bold mb-4">Enterprise-Grade IT Monitoring</h2></AnimateOnScroll>
              <AnimateOnScroll delay={150}>
                <p className="text-muted-foreground mb-8 leading-relaxed">
                  Monitor devices, track AMC renewals, manage SLAs, and respond to alerts — all from one dashboard.
                </p>
              </AnimateOnScroll>
              <div className="space-y-4">
                {[
                  { icon: Server, title: 'Device Monitoring', desc: 'Real-time CPU, RAM, disk metrics with one-click agent install.' },
                  { icon: Bell, title: 'Smart Alerts', desc: 'Threshold-based alerts with escalation rules and notification channels.' },
                  { icon: CalendarCheck, title: 'AMC & SLA Tracking', desc: 'Never miss a renewal — automated reminders and compliance dashboards.' },
                  { icon: AlertTriangle, title: 'Incident Management', desc: 'Ticket lifecycle from creation to resolution with SLA enforcement.' },
                ].map((f, i) => (
                  <AnimateOnScroll key={i} delay={200 + i * 100}>
                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                        <f.icon className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-sm mb-0.5">{f.title}</h4>
                        <p className="text-sm text-muted-foreground">{f.desc}</p>
                      </div>
                    </div>
                  </AnimateOnScroll>
                ))}
              </div>
              <AnimateOnScroll delay={600}>
                <Button className="mt-8 w-full sm:w-auto" asChild>
                  <Link to="/features">Explore IT Features <ArrowRight className="ml-2 h-4 w-4" /></Link>
                </Button>
              </AnimateOnScroll>
            </div>
            <AnimateOnScroll animation="scale-in">
              <div className="rounded-xl overflow-hidden shadow-2xl">
                <img src={productItops} alt="IT Operations Monitoring Dashboard with device health and SLA tracking" className="w-full h-auto" loading="lazy" />
              </div>
            </AnimateOnScroll>
          </div>
        </div>
      </section>

      {/* ═══════════════ 6. WORKFLOW ═══════════════ */}
      <section className="border-y bg-muted/30">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-14 sm:py-16 text-center">
          <AnimateOnScroll>
            <Badge variant="outline" className="mb-4">End-to-End Pipeline</Badge>
            <h2 className="text-2xl sm:text-3xl font-bold mb-3">From Lead to Revenue — Automated</h2>
            <p className="text-muted-foreground mb-10 max-w-lg mx-auto">Every step tracked, automated, and optimized with AI insights.</p>
          </AnimateOnScroll>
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
                <AnimateOnScroll delay={i * 100}>
                  <div className="flex items-center gap-2 px-4 sm:px-5 py-3 rounded-xl bg-card border shadow-sm hover:shadow-md transition-shadow">
                    <step.icon className="h-4 w-4 text-primary" />
                    <span className="text-sm font-semibold">{step.label}</span>
                  </div>
                </AnimateOnScroll>
                {i < arr.length - 1 && <ChevronRight className="h-4 w-4 text-muted-foreground hidden sm:block" />}
              </React.Fragment>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════ 7. DEMO / PRODUCT SCREENSHOTS ═══════════════ */}
      <section className="bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
          <AnimateOnScroll className="text-center mb-14">
            <Badge variant="outline" className="mb-4">See It In Action</Badge>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold mb-3">Built for Real Work</h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Not just dashboards — a complete operating system your teams actually use every day.
            </p>
          </AnimateOnScroll>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { title: 'Sales Pipeline', desc: 'AI-scored leads, deal tracking, quotation builder, and forecasting.', icon: TrendingUp, features: ['AI Lead Scoring', 'Deal Kanban', 'Proposal Builder'] },
              { title: 'IT Monitoring', desc: 'One-click agent install, real-time metrics, smart alerts, and SLA tracking.', icon: Monitor, features: ['Device Health', 'AMC Renewals', 'Remote Commands'] },
              { title: 'AI Intelligence', desc: 'Pricing suggestions, coaching, revenue predictions, and performance insights.', icon: Brain, features: ['Smart Pricing', 'Revenue Guardian', 'AI Coaching'] },
            ].map((demo, i) => (
              <AnimateOnScroll key={i} delay={i * 120}>
                <Card className="overflow-hidden border-border/50 group hover:shadow-xl transition-all duration-300 h-full">
                  <div className="h-2 bg-gradient-to-r from-primary to-accent" />
                  <CardContent className="pt-6 pb-5">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                      <demo.icon className="h-5 w-5 text-primary" />
                    </div>
                    <h3 className="font-bold mb-2">{demo.title}</h3>
                    <p className="text-sm text-muted-foreground mb-4 leading-relaxed">{demo.desc}</p>
                    <div className="space-y-2">
                      {demo.features.map(f => (
                        <div key={f} className="flex items-center gap-2 text-sm">
                          <Check className="h-3.5 w-3.5 text-[hsl(var(--success))] shrink-0" />
                          <span>{f}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </AnimateOnScroll>
            ))}
          </div>
          <div className="text-center mt-10">
            <Button size="lg" variant="outline" className="w-full sm:w-auto" asChild>
              <Link to="/product">See Full Product Tour <ArrowRight className="ml-2 h-4 w-4" /></Link>
            </Button>
          </div>
        </div>
      </section>

      {/* ═══════════════ 8. PRICING CALCULATOR ═══════════════ */}
      <section className="bg-muted/40 border-y">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
          <AnimateOnScroll className="text-center mb-12">
            <Badge variant="outline" className="mb-4">Transparent Pricing</Badge>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold mb-3">Pay Only For What You Use</h2>
            <p className="text-muted-foreground">Core CRM + pick your add-ons. Scale up or down anytime.</p>
          </AnimateOnScroll>

          <AnimateOnScroll animation="scale-in">
            <Card className="shadow-xl border-border/60">
              <CardContent className="p-5 sm:p-8">
                <div className="mb-8">
                  <div className="flex items-center justify-between mb-3">
                    <label className="text-sm font-medium">Team Size</label>
                    <span className="text-2xl font-bold text-primary">{userCount} users</span>
                  </div>
                  <Slider value={[userCount]} onValueChange={([v]) => setUserCount(v)} min={1} max={50} step={1} />
                </div>

                <div className="flex items-center justify-center gap-3 mb-8">
                  <span className={`text-sm font-medium ${!billingYearly ? 'text-foreground' : 'text-muted-foreground'}`}>Monthly</span>
                  <Switch checked={billingYearly} onCheckedChange={setBillingYearly} />
                  <span className={`text-sm font-medium ${billingYearly ? 'text-foreground' : 'text-muted-foreground'}`}>
                    Yearly <Badge variant="secondary" className="ml-1 text-xs">Save {YEARLY_DISCOUNT_PERCENT}%</Badge>
                  </span>
                </div>

                <div className="rounded-xl bg-primary/5 border border-primary/20 p-4 mb-6 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg flex items-center justify-center">
                      <img src={logoIcon} alt="Cybaem Tech" className="w-10 h-10" loading="lazy" />
                    </div>
                    <div>
                      <p className="font-semibold text-sm">Core CRM</p>
                      <p className="text-xs text-muted-foreground">Always included</p>
                    </div>
                  </div>
                  <p className="font-bold">₹{CORE_PLAN.pricePerUser.toLocaleString()}<span className="text-xs font-normal text-muted-foreground">/user/mo</span></p>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
                  {ADDON_DEFINITIONS.map((addon) => {
                    const active = selectedAddons.has(addon.key);
                    const Icon = ADDON_ICONS[addon.key] || Package;
                    return (
                      <button key={addon.key} onClick={() => toggleAddon(addon.key)}
                        className={`rounded-xl border p-3 text-left transition-all hover:scale-[1.03] active:scale-[0.97] ${active ? 'border-primary bg-primary/5 ring-1 ring-primary/30' : 'border-border hover:border-primary/40'}`}>
                        <div className="flex items-center gap-2 mb-1">
                          <Icon className={`h-4 w-4 ${active ? 'text-primary' : 'text-muted-foreground'}`} />
                          <span className="text-xs font-semibold truncate">{addon.name}</span>
                        </div>
                        <p className="text-xs font-bold text-primary">₹{addon.pricePerUser}</p>
                      </button>
                    );
                  })}
                </div>

                <div className="rounded-xl bg-gradient-to-r from-[hsl(234,89%,54%)] to-[hsl(262,83%,58%)] p-5 sm:p-6 text-white text-center">
                  <p className="text-sm text-white/70 mb-1">{billingYearly ? 'Annual' : 'Monthly'} Total</p>
                  <p className="text-3xl sm:text-4xl font-extrabold mb-1">
                    ₹{(billingYearly ? Math.round(yearlyTotal) : monthly.total).toLocaleString()}
                    <span className="text-lg font-normal text-white/70">{billingYearly ? '/yr' : '/mo'}</span>
                  </p>
                  <p className="text-sm text-white/60">
                    ₹{Math.round(billingYearly ? yearlyTotal / 12 / userCount : perUser).toLocaleString()} per user / month
                  </p>
                  <Button size="lg" className="mt-5 w-full sm:w-auto bg-white text-[hsl(234,47%,10%)] hover:bg-white/90 font-semibold" asChild>
                    <Link to="/register">Start Free Trial <ArrowRight className="ml-2 h-4 w-4" /></Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </AnimateOnScroll>
        </div>
      </section>

      {/* ═══════════════ 9. TESTIMONIALS ═══════════════ */}
      <section className="bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
          <AnimateOnScroll className="text-center mb-14">
            <Badge variant="outline" className="mb-4">Customer Stories</Badge>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold mb-3">Trusted by B2B Teams</h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              See how IT services companies, MSPs, and agencies use Cybaem Nova to grow revenue and streamline operations.
            </p>
          </AnimateOnScroll>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t, i) => (
              <AnimateOnScroll key={i} delay={i * 120}>
                <Card className="border-border/50 hover:shadow-lg transition-shadow h-full">
                  <CardContent className="pt-6 pb-5">
                    <div className="flex gap-0.5 mb-4">
                      {Array.from({ length: t.rating }).map((_, j) => (
                        <Star key={j} className="h-4 w-4 fill-amber-400 text-amber-400" />
                      ))}
                    </div>
                    <blockquote className="text-sm text-foreground leading-relaxed mb-6 min-h-[72px]">
                      "{t.quote}"
                    </blockquote>
                    <div className="flex items-center gap-3 pt-4 border-t">
                      <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary">
                        {t.name.split(' ').map(n => n[0]).join('')}
                      </div>
                      <div>
                        <p className="text-sm font-semibold">{t.name}</p>
                        <p className="text-xs text-muted-foreground">{t.role}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </AnimateOnScroll>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════ WHY CYBAEM NOVA ═══════════════ */}
      <section className="border-y bg-muted/30">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-14 sm:py-16">
          <AnimateOnScroll className="text-center mb-12">
            <h2 className="text-2xl font-bold mb-3">Why Teams Choose Cybaem Nova</h2>
          </AnimateOnScroll>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: Layers, title: 'Modular', desc: 'Buy only what you need' },
              { icon: Shield, title: 'Secure', desc: 'Tenant-isolated data' },
              { icon: Zap, title: 'Fast Setup', desc: 'Live in under 2 minutes' },
              { icon: Headphones, title: 'Support', desc: 'Priority Indian support' },
            ].map((w, i) => (
              <AnimateOnScroll key={i} delay={i * 100} className="text-center">
                <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-3">
                  <w.icon className="h-6 w-6 text-primary" />
                </div>
                <h4 className="font-semibold text-sm mb-1">{w.title}</h4>
                <p className="text-xs text-muted-foreground">{w.desc}</p>
              </AnimateOnScroll>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════ 10. FINAL CTA ═══════════════ */}
      <section className="bg-gradient-to-r from-[hsl(234,89%,54%)] to-[hsl(262,83%,58%)] relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 right-0 w-[300px] h-[300px] rounded-full bg-white/5 blur-[100px]" />
          <div className="absolute bottom-0 left-0 w-[200px] h-[200px] rounded-full bg-white/5 blur-[80px]" />
        </div>
        <AnimateOnScroll className="max-w-3xl mx-auto px-4 sm:px-6 py-16 sm:py-20 text-center text-white relative z-10">
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold mb-4">Ready to Transform Your Business?</h2>
          <p className="text-base sm:text-lg text-white/70 mb-8 leading-relaxed">
            Start your 7-day free trial — no credit card, no commitment. Full access to every module.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button size="lg" className="w-full sm:w-auto bg-white text-[hsl(234,47%,10%)] hover:bg-white/90 font-semibold text-base px-8 shadow-lg" asChild>
              <Link to="/register">Start Free Trial <ArrowRight className="ml-2 h-4 w-4" /></Link>
            </Button>
            <Button size="lg" variant="outline" className="w-full sm:w-auto text-white font-semibold text-base px-8 border-0 shadow-lg shadow-purple-500/30 hover:shadow-xl hover:shadow-purple-500/40 hover:-translate-y-0.5 transition-all duration-300" style={{ background: 'linear-gradient(135deg, #6366f1, #7c3aed)' }} asChild>
              <Link to="/contact">Book a Demo</Link>
            </Button>
          </div>
          <p className="text-xs text-white/40 mt-5">No credit card · Setup in 2 minutes · Cancel anytime</p>
        </AnimateOnScroll>
      </section>
    </PublicLayout>
  );
};

export default Home;
