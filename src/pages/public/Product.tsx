import React from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '@/components/layout/PublicLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  ArrowRight, Eye, Puzzle, Zap, DollarSign, CheckCircle2,
  Brain, BarChart3, Users, FileText, Shield
} from 'lucide-react';

const PROBLEMS = [
  { icon: Eye, title: 'No Visibility', desc: 'Sales, delivery, and leadership work in silos with zero real-time visibility.' },
  { icon: Puzzle, title: 'Scattered Tools', desc: 'Spreadsheets, WhatsApp groups, and email chains instead of one system.' },
  { icon: Zap, title: 'Slow Sales Cycles', desc: 'Manual prospecting, follow-ups, and quotation delays kill deals.' },
  { icon: DollarSign, title: 'Revenue Leakage', desc: 'Missed invoices, untracked payments, and no accountability on collections.' },
];

const SECTIONS = [
  { icon: Brain, title: 'AI-First Intelligence', items: ['Auto prospect discovery with buying intent', 'AI-powered pricing & proposal recommendations', 'Deal win probability scoring', 'Smart lead scoring (Hot/Warm/Cold)'] },
  { icon: BarChart3, title: 'Full Pipeline Visibility', items: ['Prospect → Lead → Deal → Revenue tracking', 'Real-time dashboards for every role', 'SLA tracking & breach alerts', 'Performance leaderboards'] },
  { icon: Users, title: 'Team Collaboration', items: ['Role-based access (Sales, Delivery, Admin)', 'Assignment control & ownership tracking', 'Internal chat with entity context', 'Task & activity management'] },
  { icon: FileText, title: 'Professional Quotations', items: ['Template-based quotation builder', 'Approval workflows & versioning', 'Client acceptance portal', 'PDF generation & sharing'] },
  { icon: Shield, title: 'Enterprise Security', items: ['Multi-tenant data isolation', 'Audit logs & permission control', 'Backup & restore capabilities', 'Data anonymization support'] },
];

const Product: React.FC = () => {
  return (
    <PublicLayout>
      {/* Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-16 pb-12 text-center">
        <Badge variant="outline" className="mb-4">Product</Badge>
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight mb-4">
          What is Cybaem Tech CRM?
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-6 leading-relaxed">
          An AI-powered, multi-tenant CRM built for IT services, MSPs, agencies, and B2B sales teams.
          One system to manage your entire revenue cycle — from prospect discovery to payment collection.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button size="lg" asChild>
            <Link to="/register">Start Free Trial <ArrowRight className="ml-2 h-4 w-4" /></Link>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <Link to="/features">Explore Features</Link>
          </Button>
        </div>
      </section>

      {/* Who it's for */}
      <section className="bg-muted/30 border-y">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
          <h2 className="text-2xl font-bold text-center mb-6">Built For</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {['SMEs & Startups', 'IT Service Companies', 'Managed Service Providers', 'Consulting & Agencies'].map(item => (
              <Card key={item}>
                <CardContent className="pt-4 pb-4 text-center">
                  <p className="font-medium text-sm">{item}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Problems Solved */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <h2 className="text-2xl font-bold text-center mb-3">Core Problems We Solve</h2>
        <p className="text-muted-foreground text-center mb-10 max-w-xl mx-auto">
          Most B2B teams struggle with these critical challenges. Cybaem Tech CRM eliminates them.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
          {PROBLEMS.map((p, i) => (
            <Card key={i} className="border-destructive/20">
              <CardContent className="pt-5">
                <div className="flex items-start gap-3">
                  <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-destructive/10 shrink-0">
                    <p.icon className="h-5 w-5 text-destructive" />
                  </div>
                  <div>
                    <h3 className="font-semibold mb-1">{p.title}</h3>
                    <p className="text-sm text-muted-foreground">{p.desc}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Workflow */}
      <section className="bg-muted/30 border-y">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-14 text-center">
          <h2 className="text-2xl font-bold mb-3">End-to-End Revenue Workflow</h2>
          <p className="text-muted-foreground mb-8">Every step connected, tracked, and optimized.</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {['Prospect', 'Lead', 'Deal', 'Quotation', 'Delivery', 'Revenue'].map((step, i, arr) => (
              <React.Fragment key={step}>
                <div className="px-5 py-3 rounded-lg bg-card border shadow-sm font-medium">{step}</div>
                {i < arr.length - 1 && <ArrowRight className="h-4 w-4 text-muted-foreground hidden sm:block" />}
              </React.Fragment>
            ))}
          </div>
        </div>
      </section>

      {/* Capability Sections */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <h2 className="text-2xl font-bold text-center mb-10">Platform Capabilities</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {SECTIONS.map((s, i) => (
            <Card key={i} className="hover:shadow-md transition-shadow">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-primary/10">
                    <s.icon className="h-5 w-5 text-primary" />
                  </div>
                  <h3 className="font-semibold">{s.title}</h3>
                </div>
                <ul className="space-y-2">
                  {s.items.map((item, j) => (
                    <li key={j} className="flex items-start gap-2 text-sm text-muted-foreground">
                      <CheckCircle2 className="h-4 w-4 text-[hsl(var(--success))] shrink-0 mt-0.5" />
                      <span>{item}</span>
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
          <h2 className="text-2xl font-bold mb-3">Ready to Transform Your Sales?</h2>
          <p className="text-muted-foreground mb-6">Start your 7-day free trial. No credit card required.</p>
          <Button size="lg" asChild>
            <Link to="/register">Get Started Free <ArrowRight className="ml-2 h-4 w-4" /></Link>
          </Button>
        </div>
      </section>
    </PublicLayout>
  );
};

export default Product;
