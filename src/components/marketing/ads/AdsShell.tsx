import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import PlatformSwitcher from './PlatformSwitcher';
import AdsPlatformDashboard from './AdsPlatformDashboard';
import AdsCampaignList from './AdsCampaignList';
import AdsCampaignDetail from './AdsCampaignDetail';
import AdsCampaignWizardStub from './AdsCampaignWizardStub';
import AdsIntegrations from './AdsIntegrations';
import { AdPlatform, PLATFORMS } from './types';

/**
 * Renders the appropriate ads sub-page based on the URL:
 * /marketing/ads                                → default dashboard (google_ads)
 * /marketing/ads/integrations                   → integrations
 * /marketing/ads/:platform                      → platform dashboard
 * /marketing/ads/:platform/campaigns            → list
 * /marketing/ads/:platform/campaigns/new        → wizard
 * /marketing/ads/:platform/campaigns/:id        → detail
 */
const AdsShell: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const path = location.pathname.replace(/\/+$/, '');

  // /marketing/ads/integrations
  if (path === '/marketing/ads/integrations') {
    return (
      <div className="space-y-5">
        <PlatformSwitcher active={'google_ads'} />
        <AdsIntegrations />
      </div>
    );
  }

  const segments = path.replace('/marketing/ads', '').split('/').filter(Boolean);
  // [] → default; [platform] → dashboard; [platform, 'campaigns', ...]
  let platform: AdPlatform = 'google_ads';
  if (segments[0] && PLATFORMS.some((p) => p.id === segments[0])) {
    platform = segments[0] as AdPlatform;
  } else if (segments[0]) {
    // Unknown segment → redirect to default
    navigate('/marketing/ads');
    return null;
  }

  const subroute = segments[1]; // 'campaigns' | 'keywords' | etc.
  const subId = segments[2];    // campaign id | 'new'

  let content: React.ReactNode;
  if (!subroute) {
    content = <AdsPlatformDashboard platform={platform} />;
  } else if (subroute === 'campaigns' && !subId) {
    content = <AdsCampaignList platform={platform} />;
  } else if (subroute === 'campaigns' && subId === 'new') {
    content = <AdsCampaignWizardStub platform={platform} />;
  } else if (subroute === 'campaigns' && subId) {
    content = <AdsCampaignDetail platform={platform} />;
  } else {
    content = <AdsPlatformDashboard platform={platform} />;
  }

  return (
    <div className="space-y-5">
      <PlatformSwitcher active={platform} />
      {content}
    </div>
  );
};

export default AdsShell;
