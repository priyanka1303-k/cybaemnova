import React from 'react';
import MyVisits from '@/pages/itsm/MyVisits';

// Generic /my-visits route — same workflow as the ITSM field engineer "My Visits",
// exposed for sales and other internal users who need to track their assigned visits.
const MyVisitsPage: React.FC = () => <MyVisits />;

export default MyVisitsPage;
