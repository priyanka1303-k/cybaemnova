import React from 'react';

const softwareAppSchema = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "name": "Cybaem Nova",
  "applicationCategory": "BusinessApplication",
  "operatingSystem": "Web",
  "description": "AI-powered CRM and IT operations platform for sales, asset management, AMC tracking, and SLA compliance.",
  "url": "https://cybaemnova.com",
  "offers": {
    "@type": "AggregateOffer",
    "priceCurrency": "INR",
    "lowPrice": "0",
    "highPrice": "4999",
    "offerCount": "3"
  },
  "aggregateRating": {
    "@type": "AggregateRating",
    "ratingValue": "4.8",
    "reviewCount": "200"
  }
};

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": [
    {
      "@type": "Question",
      "name": "What is Cybaem Nova?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Cybaem Nova is an AI-powered business operating system that combines CRM, IT operations, asset management, AMC tracking, and SLA compliance in one modular platform."
      }
    },
    {
      "@type": "Question",
      "name": "How does modular pricing work?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "You start with a base plan and add only the modules your team needs — Sales, Marketing, IT & Assets, HR, and more. Pay per user, per month."
      }
    },
    {
      "@type": "Question",
      "name": "Is there a free trial?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Yes, Cybaem Nova offers a 7-day free trial with full access to all modules. No credit card required."
      }
    },
    {
      "@type": "Question",
      "name": "Can Cybaem Nova replace multiple tools?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Yes. Cybaem Nova replaces separate CRM, IT monitoring, asset management, and helpdesk tools with one unified platform."
      }
    }
  ]
};

export const SoftwareAppJsonLd: React.FC = () => (
  <script
    type="application/ld+json"
    dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareAppSchema) }}
  />
);

export const FaqJsonLd: React.FC = () => (
  <script
    type="application/ld+json"
    dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
  />
);
