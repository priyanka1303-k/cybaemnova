// Simulated prospect discovery engine
// Generates realistic B2B prospects with IT intent signals
// In production, replace with real API calls to data providers

import type { DiscoveredProspect } from './discoveryStorage';

const COMPANY_PREFIXES = [
  'Tech', 'Cloud', 'Data', 'Net', 'Digi', 'Info', 'Cyber', 'Smart', 'Core', 'Flex',
  'Global', 'Prime', 'Next', 'Alpha', 'Nova', 'Vertex', 'Apex', 'Quantum', 'Pulse', 'Nexus',
];

const COMPANY_SUFFIXES = [
  'Solutions', 'Systems', 'Technologies', 'Innovations', 'Services', 'Dynamics',
  'Labs', 'Works', 'Logic', 'Bridge', 'Hub', 'Wave', 'Stack', 'Soft', 'Corp',
];

const INDUSTRIES = [
  'IT Services', 'Healthcare', 'FinTech', 'E-Commerce', 'Manufacturing',
  'Education', 'Real Estate', 'Logistics', 'Retail', 'Media & Entertainment',
  'BFSI', 'Pharma', 'Automotive', 'Telecom', 'Energy',
];

const CITIES = [
  'Mumbai', 'Bangalore', 'Delhi', 'Hyderabad', 'Chennai', 'Pune', 'Kolkata',
  'Ahmedabad', 'Jaipur', 'Lucknow', 'Noida', 'Gurugram', 'Kochi', 'Indore',
];

const FIRST_NAMES = [
  'Rajesh', 'Priya', 'Amit', 'Sneha', 'Vikram', 'Ananya', 'Suresh', 'Kavita',
  'Arjun', 'Meera', 'Rahul', 'Deepa', 'Anil', 'Pooja', 'Sanjay', 'Neha',
];

const LAST_NAMES = [
  'Sharma', 'Patel', 'Kumar', 'Singh', 'Gupta', 'Reddy', 'Nair', 'Joshi',
  'Verma', 'Mehta', 'Shah', 'Das', 'Iyer', 'Rao', 'Mishra', 'Agarwal',
];

const SIGNAL_TYPES = [
  'Hiring Cloud Engineers',
  'Posted DevOps vacancy',
  'Seeking Cybersecurity Analyst',
  'Job posting: Data Engineer',
  'LinkedIn: CTO role open',
  'Funding round announced',
  'Expansion to new office',
  'Website mentions cloud migration',
  'Job posting: IT Manager',
  'Seeking SaaS solutions',
  'Posted: Infrastructure upgrade RFP',
  'Tech blog: Digital transformation plan',
  'Hired new VP of Engineering',
  'AWS/Azure partnership announced',
  'Compliance certification in progress',
];

const EMPLOYEE_RANGES = ['10-25', '25-50', '50-100', '100-250', '250-500', '500-1000'];

function randomPick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generateId(): string {
  return `disc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

function generateCompanyName(): string {
  return `${randomPick(COMPANY_PREFIXES)}${randomPick(COMPANY_SUFFIXES)}`;
}

function generateEmail(firstName: string, lastName: string, company: string): string {
  const domain = company.toLowerCase().replace(/\s+/g, '') + '.com';
  return `${firstName.toLowerCase()}.${lastName.toLowerCase()}@${domain}`;
}

function generatePhone(): string {
  return `+91${randomInt(70000, 99999)}${randomInt(10000, 99999)}`;
}

function classifyLead(score: number): 'hot' | 'warm' | 'cold' {
  if (score >= 70) return 'hot';
  if (score >= 40) return 'warm';
  return 'cold';
}

function intentFromScore(score: number): 'low' | 'medium' | 'high' {
  if (score >= 70) return 'high';
  if (score >= 40) return 'medium';
  return 'low';
}

export function generateProspects(count: number): DiscoveredProspect[] {
  const prospects: DiscoveredProspect[] = [];
  const now = new Date().toISOString();

  for (let i = 0; i < count; i++) {
    const firstName = randomPick(FIRST_NAMES);
    const lastName = randomPick(LAST_NAMES);
    const companyName = generateCompanyName();
    const score = randomInt(20, 95);
    const signalCount = randomInt(1, 4);
    const signals: string[] = [];
    for (let s = 0; s < signalCount; s++) {
      const signal = randomPick(SIGNAL_TYPES);
      if (!signals.includes(signal)) signals.push(signal);
    }

    prospects.push({
      id: generateId(),
      company_name: companyName,
      primary_contact_name: `${firstName} ${lastName}`,
      primary_contact_email: generateEmail(firstName, lastName, companyName),
      primary_contact_phone: generatePhone(),
      website: `https://www.${companyName.toLowerCase().replace(/\s+/g, '')}.com`,
      industry: randomPick(INDUSTRIES),
      country: 'India',
      city: randomPick(CITIES),
      employee_count: randomPick(EMPLOYEE_RANGES),
      lead_score: score,
      lead_classification: classifyLead(score),
      intent_level: intentFromScore(score),
      status: 'new',
      source: 'AI Auto Discovery',
      discovery_signals: signals,
      ai_research_summary: `${companyName} is a ${randomPick(EMPLOYEE_RANGES)} employee company in ${randomPick(INDUSTRIES)}. Detected ${signals.length} intent signal(s): ${signals.join(', ')}. Potential fit for IT services engagement.`,
      discovered_at: now,
      updated_at: now,
    });
  }

  return prospects;
}
