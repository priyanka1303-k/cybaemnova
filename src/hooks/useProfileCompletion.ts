import { useMemo } from 'react';
import { useUserProfile } from './useUserProfile';
import { useNotificationPreferences } from './useNotificationPreferences';

export interface ProfileCompletionField {
  key: string;
  label: string;
  weight: number;
  isComplete: boolean;
}

export interface ProfileCompletionResult {
  score: number;
  fields: ProfileCompletionField[];
  isComplete: boolean;
  missingFields: ProfileCompletionField[];
}

export const useProfileCompletion = () => {
  const { profile, isLoading: profileLoading } = useUserProfile();
  const { preferences, isLoading: prefsLoading } = useNotificationPreferences();

  const completionData = useMemo((): ProfileCompletionResult => {
    if (!profile) {
      return {
        score: 0,
        fields: [],
        isComplete: false,
        missingFields: [],
      };
    }

    const fields: ProfileCompletionField[] = [
      {
        key: 'avatar',
        label: 'Profile Photo',
        weight: 15,
        isComplete: !!profile.avatar_url,
      },
      {
        key: 'full_name',
        label: 'Full Name',
        weight: 10,
        isComplete: !!profile.full_name && profile.full_name.trim().length > 0,
      },
      {
        key: 'mobile',
        label: 'Mobile Number',
        weight: 10,
        isComplete: !!profile.mobile && profile.mobile.trim().length > 0,
      },
      {
        key: 'timezone',
        label: 'Time Zone',
        weight: 5,
        isComplete: !!profile.timezone && profile.timezone !== 'UTC',
      },
      {
        key: 'preferred_language',
        label: 'Preferred Language',
        weight: 5,
        isComplete: !!profile.preferred_language,
      },
      {
        key: 'linkedin_url',
        label: 'LinkedIn Profile',
        weight: 15,
        isComplete: !!profile.linkedin_url && profile.linkedin_url.includes('linkedin.com'),
      },
      {
        key: 'bio',
        label: 'Bio / About Me',
        weight: 10,
        isComplete: !!profile.bio && profile.bio.trim().length >= 10,
      },
      {
        key: 'password_set',
        label: 'Password Updated',
        weight: 10,
        isComplete: !!profile.password_changed_at,
      },
      {
        key: 'notifications',
        label: 'Notification Preferences',
        weight: 10,
        isComplete: preferences && preferences.length > 0,
      },
      {
        key: 'last_login',
        label: 'Last Login Recorded',
        weight: 10,
        isComplete: !!profile.last_login_at,
      },
    ];

    const totalWeight = fields.reduce((sum, f) => sum + f.weight, 0);
    const completedWeight = fields
      .filter(f => f.isComplete)
      .reduce((sum, f) => sum + f.weight, 0);

    const score = Math.round((completedWeight / totalWeight) * 100);
    const missingFields = fields.filter(f => !f.isComplete);

    return {
      score,
      fields,
      isComplete: score >= 100,
      missingFields,
    };
  }, [profile, preferences]);

  return {
    ...completionData,
    isLoading: profileLoading || prefsLoading,
    profile,
  };
};

// Hook for team/admin to view others' completion scores
export const useTeamProfileCompletion = () => {
  // This will be populated by direct queries in the TeamDirectory
  return {
    calculateScore: (user: {
      avatar_url?: string | null;
      full_name?: string;
      mobile?: string | null;
      timezone?: string | null;
      preferred_language?: string | null;
      linkedin_url?: string | null;
      bio?: string | null;
      password_changed_at?: string | null;
      last_login_at?: string | null;
    }): number => {
      let score = 0;
      if (user.avatar_url) score += 15;
      if (user.full_name?.trim()) score += 10;
      if (user.mobile?.trim()) score += 10;
      if (user.timezone && user.timezone !== 'UTC') score += 5;
      if (user.preferred_language) score += 5;
      if (user.linkedin_url?.includes('linkedin.com')) score += 15;
      if (user.bio && user.bio.trim().length >= 10) score += 10;
      if (user.password_changed_at) score += 10;
      // Notifications preferences: assume 10% if we can't check
      score += 10;
      if (user.last_login_at) score += 10;
      return score;
    },
  };
};
