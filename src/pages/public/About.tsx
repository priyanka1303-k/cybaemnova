import React from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '@/components/layout/PublicLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowRight, Target, Lightbulb, Heart } from 'lucide-react';
import logoIcon from '@/assets/logo-icon.png';

const VALUES = [
  { icon: Target, title: 'Customer Obsession', desc: 'Every feature is built from real customer pain points. We listen, build, and iterate relentlessly.' },
  { icon: Lightbulb, title: 'Innovation First', desc: 'AI-powered intelligence in every workflow — not as an afterthought, but as the foundation.' },
  { icon: Heart, title: 'Simplicity', desc: 'Powerful doesn\'t mean complicated. Clean interfaces that teams actually want to use.' },
  { icon: () => <img src={logoIcon} alt="" className="h-6 w-6" />, title: 'Global Mindset', desc: 'Multi-currency, multi-country support built for teams operating across borders.' },
];

const About: React.FC = () => {
  return (
    <PublicLayout>
      {/* Hero */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 pt-16 pb-12 text-center">
        <Badge variant="outline" className="mb-4">About</Badge>
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight mb-4">
          About Cybaem Nova
        </h1>
        <p className="text-lg text-muted-foreground leading-relaxed max-w-2xl mx-auto">
          We're building the AI-powered CRM that modern B2B teams deserve.
          Born from the frustration of scattered tools, invisible pipelines, and revenue leakage.
        </p>
      </section>

      {/* Mission */}
      <section className="bg-muted/30 border-y">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-14">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div>
              <h2 className="text-2xl font-bold mb-3">Our Mission</h2>
              <p className="text-muted-foreground leading-relaxed">
                To empower every sales, delivery, and leadership team with intelligent tools that 
                eliminate busywork, surface actionable insights, and ensure no revenue opportunity is ever missed.
              </p>
            </div>
            <div>
              <h2 className="text-2xl font-bold mb-3">Our Vision</h2>
              <p className="text-muted-foreground leading-relaxed">
                A world where B2B teams spend zero time on admin tasks and 100% of their energy on 
                building client relationships and closing deals — powered by AI that works silently in the background.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <h2 className="text-2xl font-bold text-center mb-10">What Drives Us</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {VALUES.map((v, i) => (
            <Card key={i} className="text-center">
              <CardContent className="pt-6">
                <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-primary/10 mx-auto mb-4">
                  <v.icon className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold mb-2">{v.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{v.desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="bg-primary/5 border-t">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center">
          <h2 className="text-2xl font-bold mb-3">Join Teams Who Trust Cybaem Nova</h2>
          <p className="text-muted-foreground mb-6">Start your free trial and experience the difference.</p>
          <Button size="lg" asChild>
            <Link to="/register">Get Started Free <ArrowRight className="ml-2 h-4 w-4" /></Link>
          </Button>
        </div>
      </section>
    </PublicLayout>
  );
};

export default About;
