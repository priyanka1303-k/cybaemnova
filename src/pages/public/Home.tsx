import React from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '@/components/layout/PublicLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  ArrowRight, Brain, TrendingUp, FileText,
  Trophy, Building2, Users, Zap, Shield, BarChart3
} from 'lucide-react';

const HIGHLIGHTS = [
  { icon: Brain, title: 'AI Prospecting', desc: 'Auto-discover high-intent buyers with AI-powered lead scoring.' },
  { icon: TrendingUp, title: 'Sales → Delivery Flow', desc: 'Seamless handoff from deal closure to delivery assignment.' },
  { icon: FileText, title: 'Enterprise Quotations', desc: 'Professional quotations with approval workflows & versioning.' },
  { icon: Trophy, title: 'Incentives & Performance', desc: 'Leaderboards, gamification, and transparent commission tracking.' },
  { icon: Building2, title: 'Multi-tenant SaaS', desc: 'Company-wise data isolation with per-user billing.' },
];

const STATS = [
  { value: '10x', label: 'Faster Prospecting' },
  { value: '₹0', label: 'Revenue Leakage' },
  { value: '100%', label: 'Deal Visibility' },
  { value: '7 Days', label: 'Free Trial' },
];

const Home: React.FC = () => {
  return (
    <PublicLayout>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/10" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-20 pb-24 relative">
          <div className="max-w-3xl mx-auto text-center">
            <Badge variant="outline" className="mb-6 text-sm px-4 py-1.5">
              AI-Powered CRM for B2B Teams
            </Badge>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight mb-6">
              AI-Powered Sales, Prospecting &{' '}
              <span className="text-primary">Revenue Intelligence</span> Platform
            </h1>
            <p className="text-lg sm:text-xl text-muted-foreground mb-8 max-w-2xl mx-auto leading-relaxed">
              Everything your sales, delivery & leadership team needs — in one system.
              From prospect discovery to revenue collection.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button size="lg" className="text-base px-8" asChild>
                <Link to="/register">
                  Start Free 7-Day Trial <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" className="text-base px-8" asChild>
                <Link to="/auth">Login</Link>
              </Button>
            </div>
            <p className="text-sm text-muted-foreground mt-4">No credit card required • Setup in 2 minutes</p>
          </div>
        </div>
      </section>

      {/* Stats Bar */}
      <section className="border-y bg-muted/30">
        <div className="max-w-5xl mx-auto px-4 py-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            {STATS.map((s, i) => (
              <div key={i}>
                <p className="text-3xl font-bold text-primary">{s.value}</p>
                <p className="text-sm text-muted-foreground mt-1">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Key Highlights */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-20">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold mb-3">Everything You Need to Close More Deals</h2>
          <p className="text-muted-foreground max-w-xl mx-auto">
            One platform for AI prospecting, sales management, quotations, delivery, and performance tracking.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {HIGHLIGHTS.map((h, i) => (
            <Card key={i} className="hover:shadow-md transition-shadow">
              <CardContent className="pt-6">
                <div className="flex items-start gap-4">
                  <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10 shrink-0">
                    <h.icon className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold mb-1">{h.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{h.desc}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Workflow */}
      <section className="bg-muted/30 border-y">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16 text-center">
          <h2 className="text-2xl font-bold mb-3">Complete Sales-to-Revenue Pipeline</h2>
          <p className="text-muted-foreground mb-8">Every step tracked, automated, and optimized.</p>
          <div className="flex flex-wrap items-center justify-center gap-3 text-sm font-medium">
            {['Prospect', 'Lead', 'Deal', 'Quotation', 'Delivery', 'Revenue'].map((step, i, arr) => (
              <React.Fragment key={step}>
                <div className="px-4 py-2 rounded-lg bg-card border shadow-sm">{step}</div>
                {i < arr.length - 1 && <ArrowRight className="h-4 w-4 text-muted-foreground hidden sm:block" />}
              </React.Fragment>
            ))}
          </div>
        </div>
      </section>

      {/* Social Proof */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-20 text-center">
        <h2 className="text-2xl font-bold mb-3">Built For Modern B2B Teams</h2>
        <p className="text-muted-foreground max-w-xl mx-auto mb-8">
          IT Services, MSPs, Agencies, Consulting Firms & B2B Sales Teams trust Cybaem Tech CRM.
        </p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-2xl mx-auto">
          {['IT Services', 'MSPs', 'Agencies', 'B2B Sales'].map(industry => (
            <div key={industry} className="px-4 py-3 rounded-lg border bg-card text-sm font-medium">
              {industry}
            </div>
          ))}
        </div>
        <div className="mt-12">
          <Button size="lg" asChild>
            <Link to="/register">
              Get Started Free <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>
    </PublicLayout>
  );
};

export default Home;
