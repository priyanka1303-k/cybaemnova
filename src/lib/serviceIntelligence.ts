// Cybaem Tech Service Intelligence Mapping
// Maps intent signals to services and sales pitches

export interface ServiceRecommendation {
  service: string;
  category: 'india' | 'global';
  pitch: string;
  matchScore: number;
}

export interface SignalServiceMapping {
  signalType: string;
  signalKeywords: string[];
  services: ServiceRecommendation[];
}

// Cybaem Tech Services Catalog
export const CYBAEM_SERVICES = {
  india: [
    { id: 'it_infra', name: 'IT Infrastructure Management', shortName: 'IT Infra' },
    { id: 'managed_it', name: 'Managed IT Services', shortName: 'Managed IT' },
    { id: 'amc', name: 'AMC / Support Contracts', shortName: 'AMC' },
    { id: 'cloud', name: 'Cloud Services', shortName: 'Cloud' },
    { id: 'cybersecurity', name: 'Cybersecurity', shortName: 'Security' },
    { id: 'website', name: 'Website Development', shortName: 'Web Dev' },
    { id: 'digital_marketing', name: 'Digital Marketing', shortName: 'Digital Mktg' },
  ],
  global: [
    { id: 'staff_aug', name: 'IT Staff Augmentation', shortName: 'Staff Aug' },
    { id: 'msp', name: 'Managed Service Provider (MSP)', shortName: 'MSP' },
    { id: 'software_dev', name: 'Software Development', shortName: 'Software' },
    { id: 'cloud_devops', name: 'Cloud & DevOps Services', shortName: 'DevOps' },
  ],
};

// Signal to Service Mapping with AI Pitches
export const SIGNAL_SERVICE_MAP: SignalServiceMapping[] = [
  {
    signalType: 'cloud_devops',
    signalKeywords: ['devops', 'cloud engineer', 'aws', 'azure', 'kubernetes', 'docker', 'terraform', 'infrastructure'],
    services: [
      {
        service: 'Cloud Services',
        category: 'india',
        pitch: 'We help companies scale cloud infra without hiring full-time DevOps engineers.',
        matchScore: 95,
      },
      {
        service: 'Cloud & DevOps Services',
        category: 'global',
        pitch: 'Get enterprise-grade DevOps support at a fraction of in-house costs.',
        matchScore: 90,
      },
      {
        service: 'IT Staff Augmentation',
        category: 'global',
        pitch: 'Access certified cloud engineers on-demand for your scaling needs.',
        matchScore: 75,
      },
    ],
  },
  {
    signalType: 'it_manager_hiring',
    signalKeywords: ['it manager', 'it support', 'helpdesk', 'system administrator', 'network admin', 'it coordinator'],
    services: [
      {
        service: 'Managed IT Services',
        category: 'india',
        pitch: 'Reduce IT overhead and stabilize operations with managed IT support.',
        matchScore: 95,
      },
      {
        service: 'AMC / Support Contracts',
        category: 'india',
        pitch: 'Predictable IT costs with comprehensive annual maintenance coverage.',
        matchScore: 85,
      },
      {
        service: 'Managed Service Provider (MSP)',
        category: 'global',
        pitch: 'Complete IT operations management so you can focus on your business.',
        matchScore: 80,
      },
    ],
  },
  {
    signalType: 'cybersecurity',
    signalKeywords: ['security', 'cybersecurity', 'soc', 'compliance', 'gdpr', 'iso 27001', 'penetration testing', 'security analyst'],
    services: [
      {
        service: 'Cybersecurity',
        category: 'india',
        pitch: 'Secure your infrastructure faster than building an internal security team.',
        matchScore: 95,
      },
      {
        service: 'Managed IT Services',
        category: 'india',
        pitch: 'Comprehensive security monitoring as part of managed IT operations.',
        matchScore: 70,
      },
    ],
  },
  {
    signalType: 'funding',
    signalKeywords: ['funding', 'raised', 'series a', 'series b', 'investment', 'seed round', 'venture capital'],
    services: [
      {
        service: 'Cloud Services',
        category: 'india',
        pitch: 'Support rapid growth without infrastructure bottlenecks.',
        matchScore: 90,
      },
      {
        service: 'IT Infrastructure Management',
        category: 'india',
        pitch: 'Scale your IT foundation to match your business ambitions.',
        matchScore: 85,
      },
      {
        service: 'IT Staff Augmentation',
        category: 'global',
        pitch: 'Quickly scale your tech team post-funding without long hiring cycles.',
        matchScore: 80,
      },
    ],
  },
  {
    signalType: 'tech_migration',
    signalKeywords: ['migration', 'upgrade', 'modernization', 'legacy', 'transformation', 'new platform'],
    services: [
      {
        service: 'Cloud Services',
        category: 'india',
        pitch: 'Ensure smooth migration with zero downtime.',
        matchScore: 95,
      },
      {
        service: 'Cloud & DevOps Services',
        category: 'global',
        pitch: 'Expert-led cloud migrations with proven methodologies.',
        matchScore: 90,
      },
      {
        service: 'Software Development',
        category: 'global',
        pitch: 'Modernize legacy applications while preserving business logic.',
        matchScore: 75,
      },
    ],
  },
  {
    signalType: 'hiring',
    signalKeywords: ['hiring', 'multiple openings', 'team expansion', 'rapid growth', 'new positions'],
    services: [
      {
        service: 'Managed IT Services',
        category: 'india',
        pitch: 'Centralized IT control as your team grows.',
        matchScore: 85,
      },
      {
        service: 'IT Infrastructure Management',
        category: 'india',
        pitch: 'Scalable infrastructure to support workforce expansion.',
        matchScore: 80,
      },
    ],
  },
  {
    signalType: 'office_expansion',
    signalKeywords: ['new office', 'expansion', 'branch', 'location', 'new headquarters', 'remote'],
    services: [
      {
        service: 'IT Infrastructure Management',
        category: 'india',
        pitch: 'End-to-end IT setup for new locations, ready from day one.',
        matchScore: 95,
      },
      {
        service: 'Managed IT Services',
        category: 'india',
        pitch: 'Unified IT support across all your locations.',
        matchScore: 85,
      },
    ],
  },
  {
    signalType: 'tech_adoption',
    signalKeywords: ['microsoft 365', 'google workspace', 'salesforce', 'hubspot', 'erp', 'crm implementation'],
    services: [
      {
        service: 'IT Infrastructure Management',
        category: 'india',
        pitch: 'Seamless integration of new platforms with your existing IT ecosystem.',
        matchScore: 85,
      },
      {
        service: 'Cloud Services',
        category: 'india',
        pitch: 'Optimize your cloud stack for maximum ROI.',
        matchScore: 80,
      },
    ],
  },
  {
    signalType: 'website_changes',
    signalKeywords: ['website redesign', 'new website', 'ecommerce', 'digital presence', 'online store'],
    services: [
      {
        service: 'Website Development',
        category: 'india',
        pitch: 'Modern, conversion-focused websites that drive business results.',
        matchScore: 95,
      },
      {
        service: 'Digital Marketing',
        category: 'india',
        pitch: 'Maximize your online presence with integrated digital strategy.',
        matchScore: 75,
      },
    ],
  },
  {
    signalType: 'software_needs',
    signalKeywords: ['software development', 'custom app', 'mobile app', 'saas', 'product development'],
    services: [
      {
        service: 'Software Development',
        category: 'global',
        pitch: 'Turn your product vision into reality with experienced development teams.',
        matchScore: 95,
      },
      {
        service: 'IT Staff Augmentation',
        category: 'global',
        pitch: 'Augment your dev team with specialized talent on-demand.',
        matchScore: 80,
      },
    ],
  },
];

// Get service recommendations based on detected signals
export function getServiceRecommendations(
  signals: Array<{ signal_type?: string; signal_category?: string; signal_title?: string; signal_detail?: string }>
): ServiceRecommendation[] {
  const recommendations: Map<string, ServiceRecommendation> = new Map();

  signals.forEach(signal => {
    const signalText = [
      signal.signal_type,
      signal.signal_category,
      signal.signal_title,
      signal.signal_detail,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    SIGNAL_SERVICE_MAP.forEach(mapping => {
      // Check if any keywords match
      const hasMatch = mapping.signalKeywords.some(keyword =>
        signalText.includes(keyword.toLowerCase())
      );

      // Also check signal_type direct match
      const typeMatch = signal.signal_type?.toLowerCase() === mapping.signalType.toLowerCase();

      if (hasMatch || typeMatch) {
        mapping.services.forEach(service => {
          const key = `${service.service}-${service.category}`;
          const existing = recommendations.get(key);
          
          // Keep higher score or add new
          if (!existing || existing.matchScore < service.matchScore) {
            recommendations.set(key, service);
          }
        });
      }
    });
  });

  // Sort by match score
  return Array.from(recommendations.values())
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 5); // Top 5 recommendations
}

// Generate AI pitch based on company context and signals
export function generateContextualPitch(
  companyName: string,
  signals: Array<{ signal_type?: string; signal_title?: string }>,
  topService: ServiceRecommendation
): string {
  const signalContext = signals.slice(0, 2).map(s => s.signal_title).filter(Boolean).join(' & ');
  
  if (signalContext) {
    return `Based on ${signalContext}, ${companyName} could benefit from our ${topService.service}. ${topService.pitch}`;
  }
  
  return `${companyName} matches our ${topService.service} offering. ${topService.pitch}`;
}

// Outcome types for HOT lead tracking
export const HOT_LEAD_OUTCOMES = [
  { value: 'connected_interested', label: 'Connected – Interested', color: 'green', nextAction: 'schedule_demo' },
  { value: 'connected_not_interested', label: 'Connected – Not Interested', color: 'slate', nextAction: null },
  { value: 'not_reachable', label: 'Not Reachable', color: 'amber', nextAction: 'retry_call' },
  { value: 'callback_scheduled', label: 'Callback Scheduled', color: 'blue', nextAction: 'create_task' },
  { value: 'converted', label: 'Converted to Lead', color: 'emerald', nextAction: 'convert' },
  { value: 'skipped', label: 'Skipped', color: 'red', nextAction: 'require_reason' },
] as const;

export type HotLeadOutcome = typeof HOT_LEAD_OUTCOMES[number]['value'];
