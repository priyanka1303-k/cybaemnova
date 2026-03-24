import React, { useState, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Camera, Trash2, Save, Loader2, Linkedin, ExternalLink, Check, X } from 'lucide-react';
import { useUserProfile, TIMEZONES, LANGUAGES, validateLinkedInUrl } from '@/hooks/useUserProfile';
import { format } from 'date-fns';
import ProfileCompletionCard from './ProfileCompletionCard';

const ProfileOverview = () => {
  const {
    profile,
    userRole,
    branchInfo,
    teamInfo,
    isLoading,
    updateProfile,
    uploadAvatar,
    removeAvatar,
  } = useUserProfile();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [formData, setFormData] = useState({
    display_name: '',
    mobile: '',
    timezone: '',
    preferred_language: '',
    linkedin_url: '',
    bio: '',
  });
  const [isEditing, setIsEditing] = useState(false);
  const [linkedInError, setLinkedInError] = useState('');
  const [initialized, setInitialized] = useState(false);

  // Initialize form data only once when profile first loads (not during editing)
  React.useEffect(() => {
    if (profile && !initialized) {
      setFormData({
        display_name: profile.display_name || '',
        mobile: profile.mobile || '',
        timezone: profile.timezone || 'UTC',
        preferred_language: profile.preferred_language || 'en',
        linkedin_url: profile.linkedin_url || '',
        bio: profile.bio || '',
      });
      setInitialized(true);
    }
  }, [profile, initialized]);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    
    if (field === 'linkedin_url') {
      if (value && !validateLinkedInUrl(value)) {
        setLinkedInError('Invalid LinkedIn URL format');
      } else {
        setLinkedInError('');
      }
    }
  };

  const handleSave = async () => {
    if (linkedInError) return;
    
    await updateProfile.mutateAsync(formData);
    setIsEditing(false);
  };

  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await uploadAvatar.mutateAsync(file);
    }
  };

  const handleRemoveAvatar = async () => {
    await removeAvatar.mutateAsync();
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!profile) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-muted-foreground">
          Unable to load profile
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Profile Completion Score */}
      <ProfileCompletionCard variant="full" />

      <div className="grid gap-6 md:grid-cols-3">
      {/* Profile Card */}
      <Card className="md:col-span-1">
        <CardHeader className="text-center">
          <div className="flex flex-col items-center gap-4">
            <div className="relative">
              <Avatar className="h-24 w-24">
                <AvatarImage src={profile.avatar_url || undefined} />
                <AvatarFallback className="text-2xl bg-primary text-primary-foreground">
                  {getInitials(profile.display_name || profile.full_name)}
                </AvatarFallback>
              </Avatar>
              <button
                onClick={handleAvatarClick}
                className="absolute bottom-0 right-0 rounded-full bg-primary p-2 text-primary-foreground shadow-lg hover:bg-primary/90 transition-colors"
                disabled={uploadAvatar.isPending}
              >
                {uploadAvatar.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Camera className="h-4 w-4" />
                )}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/gif,image/webp"
                className="hidden"
                onChange={handleFileChange}
              />
            </div>
            {profile.avatar_url && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleRemoveAvatar}
                disabled={removeAvatar.isPending}
                className="text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="h-4 w-4 mr-1" />
                Remove Photo
              </Button>
            )}
          </div>
          <CardTitle className="mt-2">
            {profile.display_name || profile.full_name}
          </CardTitle>
          <CardDescription>{profile.email}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Separator />
          
          {/* Read-only info */}
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Role</span>
              <Badge variant="secondary" className="capitalize">
                {userRole?.replace('_', ' ') || 'User'}
              </Badge>
            </div>
            
            {branchInfo?.name && (
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Branch</span>
                <span className="text-sm font-medium">{branchInfo.name}</span>
              </div>
            )}
            
            {teamInfo?.name && (
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Team</span>
                <span className="text-sm font-medium">{teamInfo.name}</span>
              </div>
            )}
            
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Status</span>
              <Badge variant={profile.is_active ? 'default' : 'destructive'}>
                {profile.is_active ? 'Active' : 'Inactive'}
              </Badge>
            </div>
            
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Member Since</span>
              <span className="text-sm">{format(new Date(profile.created_at), 'MMM yyyy')}</span>
            </div>
          </div>

          {profile.linkedin_url && (
            <>
              <Separator />
              <a
                href={profile.linkedin_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-sm text-primary hover:underline"
              >
                <Linkedin className="h-4 w-4" />
                LinkedIn Profile
                <ExternalLink className="h-3 w-3" />
              </a>
            </>
          )}
        </CardContent>
      </Card>

      {/* Editable Fields */}
      <Card className="md:col-span-2">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Personal Information</CardTitle>
            <CardDescription>Update your personal details</CardDescription>
          </div>
          {!isEditing ? (
            <Button onClick={() => setIsEditing(true)}>Edit Profile</Button>
          ) : (
            <div className="flex gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setIsEditing(false);
                  if (profile) {
                    setFormData({
                      display_name: profile.display_name || '',
                      mobile: profile.mobile || '',
                      timezone: profile.timezone || 'UTC',
                      preferred_language: profile.preferred_language || 'en',
                      linkedin_url: profile.linkedin_url || '',
                      bio: profile.bio || '',
                    });
                  }
                  setLinkedInError('');
                }}
              >
                <X className="h-4 w-4 mr-1" />
                Cancel
              </Button>
              <Button
                onClick={handleSave}
                disabled={updateProfile.isPending || !!linkedInError}
              >
                {updateProfile.isPending ? (
                  <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                ) : (
                  <Check className="h-4 w-4 mr-1" />
                )}
                Save
              </Button>
            </div>
          )}
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="display_name">Display Name</Label>
              <Input
                id="display_name"
                value={formData.display_name}
                onChange={(e) => handleInputChange('display_name', e.target.value)}
                disabled={!isEditing}
                placeholder="How you want to be called"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="mobile">Mobile Number</Label>
              <Input
                id="mobile"
                value={formData.mobile}
                onChange={(e) => handleInputChange('mobile', e.target.value)}
                disabled={!isEditing}
                placeholder="+91 XXXXXXXXXX"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="timezone">Time Zone</Label>
              <Select
                value={formData.timezone}
                onValueChange={(value) => handleInputChange('timezone', value)}
                disabled={!isEditing}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select timezone" />
                </SelectTrigger>
                <SelectContent>
                  {TIMEZONES.map((tz) => (
                    <SelectItem key={tz.value} value={tz.value}>
                      {tz.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="language">Preferred Language</Label>
              <Select
                value={formData.preferred_language}
                onValueChange={(value) => handleInputChange('preferred_language', value)}
                disabled={!isEditing}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select language" />
                </SelectTrigger>
                <SelectContent>
                  {LANGUAGES.map((lang) => (
                    <SelectItem key={lang.value} value={lang.value}>
                      {lang.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="linkedin_url">LinkedIn Profile URL</Label>
            <div className="relative">
              <Linkedin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="linkedin_url"
                value={formData.linkedin_url}
                onChange={(e) => handleInputChange('linkedin_url', e.target.value)}
                disabled={!isEditing}
                placeholder="https://linkedin.com/in/username"
                className="pl-10"
              />
            </div>
            {linkedInError && (
              <p className="text-sm text-destructive">{linkedInError}</p>
            )}
            <p className="text-xs text-muted-foreground">
              Format: https://linkedin.com/in/your-username
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="bio">About Me</Label>
            <Textarea
              id="bio"
              value={formData.bio}
              onChange={(e) => handleInputChange('bio', e.target.value)}
              disabled={!isEditing}
              placeholder="A short bio about yourself..."
              rows={4}
              maxLength={500}
            />
            <p className="text-xs text-muted-foreground text-right">
              {formData.bio.length}/500 characters
            </p>
          </div>
        </CardContent>
      </Card>
      </div>
    </div>
  );
};

export default ProfileOverview;
