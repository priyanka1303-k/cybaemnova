import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { X } from 'lucide-react';

interface ReportFiltersProps {
  filters: Record<string, string>;
  onChange: (filters: Record<string, string>) => void;
}

const ReportFilters: React.FC<ReportFiltersProps> = ({ filters, onChange }) => {
  const set = (key: string, value: string) => onChange({ ...filters, [key]: value });
  const reset = () => onChange({
    dateRange: '30d', startDate: '', endDate: '', userId: '', industry: '',
    country: '', pipeline: '', stage: '', dealValueMin: '', dealValueMax: '',
    clientId: '', projectId: '', planType: '', role: '', projectCategory: '',
  });

  return (
    <Card className="border-dashed">
      <CardContent className="pt-4 pb-3">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold text-foreground">Report Filters</span>
          <Button variant="ghost" size="sm" className="h-6 text-xs text-muted-foreground" onClick={reset}>
            <X className="h-3 w-3 mr-1" /> Reset All
          </Button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
          <div>
            <Label className="text-[10px] text-muted-foreground mb-1 block">Date Range</Label>
            <Select value={filters.dateRange} onValueChange={v => set('dateRange', v)}>
              <SelectTrigger className="h-7 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="7d">Last 7 Days</SelectItem>
                <SelectItem value="30d">Last 30 Days</SelectItem>
                <SelectItem value="90d">Last 90 Days</SelectItem>
                <SelectItem value="mtd">Month to Date</SelectItem>
                <SelectItem value="qtd">Quarter to Date</SelectItem>
                <SelectItem value="ytd">Year to Date</SelectItem>
                <SelectItem value="custom">Custom Range</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {filters.dateRange === 'custom' && (
            <>
              <div>
                <Label className="text-[10px] text-muted-foreground mb-1 block">Start Date</Label>
                <Input type="date" className="h-7 text-xs" value={filters.startDate} onChange={e => set('startDate', e.target.value)} />
              </div>
              <div>
                <Label className="text-[10px] text-muted-foreground mb-1 block">End Date</Label>
                <Input type="date" className="h-7 text-xs" value={filters.endDate} onChange={e => set('endDate', e.target.value)} />
              </div>
            </>
          )}
          <div>
            <Label className="text-[10px] text-muted-foreground mb-1 block">Industry</Label>
            <Select value={filters.industry} onValueChange={v => set('industry', v)}>
              <SelectTrigger className="h-7 text-xs"><SelectValue placeholder="All" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Industries</SelectItem>
                <SelectItem value="technology">Technology</SelectItem>
                <SelectItem value="finance">Finance</SelectItem>
                <SelectItem value="healthcare">Healthcare</SelectItem>
                <SelectItem value="retail">Retail</SelectItem>
                <SelectItem value="manufacturing">Manufacturing</SelectItem>
                <SelectItem value="devops">DevOps</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-[10px] text-muted-foreground mb-1 block">Country</Label>
            <Select value={filters.country} onValueChange={v => set('country', v)}>
              <SelectTrigger className="h-7 text-xs"><SelectValue placeholder="All" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Countries</SelectItem>
                <SelectItem value="IN">India</SelectItem>
                <SelectItem value="US">United States</SelectItem>
                <SelectItem value="UK">United Kingdom</SelectItem>
                <SelectItem value="AE">UAE</SelectItem>
                <SelectItem value="SG">Singapore</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-[10px] text-muted-foreground mb-1 block">Stage</Label>
            <Select value={filters.stage} onValueChange={v => set('stage', v)}>
              <SelectTrigger className="h-7 text-xs"><SelectValue placeholder="All" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Stages</SelectItem>
                <SelectItem value="prospecting">Prospecting</SelectItem>
                <SelectItem value="qualification">Qualification</SelectItem>
                <SelectItem value="proposal">Proposal</SelectItem>
                <SelectItem value="negotiation">Negotiation</SelectItem>
                <SelectItem value="closed_won">Closed Won</SelectItem>
                <SelectItem value="closed_lost">Closed Lost</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-[10px] text-muted-foreground mb-1 block">Project Category</Label>
            <Select value={filters.projectCategory} onValueChange={v => set('projectCategory', v)}>
              <SelectTrigger className="h-7 text-xs"><SelectValue placeholder="All" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Categories</SelectItem>
                <SelectItem value="website">Website</SelectItem>
                <SelectItem value="product">Product</SelectItem>
                <SelectItem value="general">General</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-[10px] text-muted-foreground mb-1 block">Plan Type</Label>
            <Select value={filters.planType} onValueChange={v => set('planType', v)}>
              <SelectTrigger className="h-7 text-xs"><SelectValue placeholder="All" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Plans</SelectItem>
                <SelectItem value="starter">Starter</SelectItem>
                <SelectItem value="growth">Growth</SelectItem>
                <SelectItem value="enterprise">Enterprise</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-[10px] text-muted-foreground mb-1 block">Min Deal Value</Label>
            <Input placeholder="₹0" className="h-7 text-xs" value={filters.dealValueMin} onChange={e => set('dealValueMin', e.target.value)} />
          </div>
          <div>
            <Label className="text-[10px] text-muted-foreground mb-1 block">Max Deal Value</Label>
            <Input placeholder="Any" className="h-7 text-xs" value={filters.dealValueMax} onChange={e => set('dealValueMax', e.target.value)} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default ReportFilters;
