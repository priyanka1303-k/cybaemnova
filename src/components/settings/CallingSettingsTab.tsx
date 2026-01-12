import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Save, Phone, MessageSquare, Brain, Target } from 'lucide-react';
import { useCallingAutomation } from '@/hooks/useCallingAutomation';
import { useOrganizationSettings } from '@/hooks/useOrganizationSettings';

export const CallingSettingsTab: React.FC = () => {
  const { 
    telephonyConfig, 
    whatsappAutomation, 
    aiPredictionConfig,
    updateTelephonyConfig,
    updateWhatsAppConfig,
    updateAIPredictionConfig,
  } = useCallingAutomation();
  const { callingConfig, updateSetting, isLoading } = useOrganizationSettings();

  // Telephony state
  const [telephonyEnabled, setTelephonyEnabled] = useState(false);
  const [provider, setProvider] = useState('generic');
  const [apiKey, setApiKey] = useState('');
  const [apiSecret, setApiSecret] = useState('');
  const [callerId, setCallerId] = useState('');

  // WhatsApp state
  const [whatsappEnabled, setWhatsappEnabled] = useState(false);
  const [autoFollowup, setAutoFollowup] = useState(false);
  const [followupDelay, setFollowupDelay] = useState(30);

  // AI state
  const [aiEnabled, setAiEnabled] = useState(false);
  const [showBeforeSave, setShowBeforeSave] = useState(true);

  // Targets state
  const [dailyTarget, setDailyTarget] = useState(50);
  const [sameDayEditOnly, setSameDayEditOnly] = useState(true);

  // Sync state from props
  useEffect(() => {
    setTelephonyEnabled(telephonyConfig.enabled);
    setProvider(telephonyConfig.provider);
    setApiKey(telephonyConfig.api_key || '');
    setApiSecret(telephonyConfig.api_secret || '');
    setCallerId(telephonyConfig.caller_id || '');
    
    setWhatsappEnabled(whatsappAutomation.enabled);
    setAutoFollowup(whatsappAutomation.auto_followup_interested);
    setFollowupDelay(whatsappAutomation.followup_delay_seconds);
    
    setAiEnabled(aiPredictionConfig.enabled);
    setShowBeforeSave(aiPredictionConfig.show_before_save);
    
    setDailyTarget(callingConfig.daily_target);
    setSameDayEditOnly(callingConfig.same_day_edit_only);
  }, [telephonyConfig, whatsappAutomation, aiPredictionConfig, callingConfig]);

  const handleSaveTelephony = () => {
    updateTelephonyConfig.mutate({
      enabled: telephonyEnabled,
      provider,
      api_key: apiKey || null,
      api_secret: apiSecret || null,
      caller_id: callerId || null,
    });
  };

  const handleSaveWhatsApp = () => {
    updateWhatsAppConfig.mutate({
      enabled: whatsappEnabled,
      auto_followup_interested: autoFollowup,
      followup_delay_seconds: followupDelay,
    });
  };

  const handleSaveAI = () => {
    updateAIPredictionConfig.mutate({
      enabled: aiEnabled,
      show_before_save: showBeforeSave,
    });
  };

  const handleSaveTargets = () => {
    updateSetting.mutate({
      key: 'calling_config',
      value: {
        daily_target: dailyTarget,
        same_day_edit_only: sameDayEditOnly,
      },
    });
  };

  if (isLoading) {
    return (
      <div className="flex justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      {/* Telephony Configuration */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Phone className="h-5 w-5" />
            Cloud Telephony
          </CardTitle>
          <CardDescription>
            Configure click-to-call with Exotel, Twilio, or Knowlarity
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <Label htmlFor="telephony-enabled">Enable Telephony</Label>
            <Switch
              id="telephony-enabled"
              checked={telephonyEnabled}
              onCheckedChange={setTelephonyEnabled}
            />
          </div>

          {telephonyEnabled && (
            <>
              <div className="space-y-2">
                <Label htmlFor="provider">Provider</Label>
                <Select value={provider} onValueChange={setProvider}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="generic">Generic API</SelectItem>
                    <SelectItem value="exotel">Exotel</SelectItem>
                    <SelectItem value="twilio">Twilio</SelectItem>
                    <SelectItem value="knowlarity">Knowlarity</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="api-key">API Key</Label>
                <Input
                  id="api-key"
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="Enter API Key"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="api-secret">API Secret</Label>
                <Input
                  id="api-secret"
                  type="password"
                  value={apiSecret}
                  onChange={(e) => setApiSecret(e.target.value)}
                  placeholder="Enter API Secret"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="caller-id">Caller ID</Label>
                <Input
                  id="caller-id"
                  value={callerId}
                  onChange={(e) => setCallerId(e.target.value)}
                  placeholder="e.g., +919876543210"
                />
              </div>
            </>
          )}

          <Button 
            onClick={handleSaveTelephony} 
            disabled={updateTelephonyConfig.isPending}
            className="w-full"
          >
            {updateTelephonyConfig.isPending ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            Save Telephony Settings
          </Button>
        </CardContent>
      </Card>

      {/* WhatsApp Automation */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            WhatsApp Automation
          </CardTitle>
          <CardDescription>
            Automatic follow-up messages for interested calls
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <Label htmlFor="whatsapp-enabled">Enable WhatsApp Automation</Label>
            <Switch
              id="whatsapp-enabled"
              checked={whatsappEnabled}
              onCheckedChange={setWhatsappEnabled}
            />
          </div>

          {whatsappEnabled && (
            <>
              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="auto-followup">Auto Follow-up on Interested</Label>
                  <p className="text-xs text-muted-foreground">
                    Send WhatsApp when call outcome is "Interested"
                  </p>
                </div>
                <Switch
                  id="auto-followup"
                  checked={autoFollowup}
                  onCheckedChange={setAutoFollowup}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="followup-delay">Delay Before Send (seconds)</Label>
                <Input
                  id="followup-delay"
                  type="number"
                  value={followupDelay}
                  onChange={(e) => setFollowupDelay(parseInt(e.target.value) || 30)}
                  min={0}
                  max={300}
                />
              </div>
            </>
          )}

          <Button 
            onClick={handleSaveWhatsApp} 
            disabled={updateWhatsAppConfig.isPending}
            className="w-full"
          >
            {updateWhatsAppConfig.isPending ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            Save WhatsApp Settings
          </Button>
        </CardContent>
      </Card>

      {/* AI Prediction */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5" />
            AI Call Prediction
          </CardTitle>
          <CardDescription>
            AI-powered outcome predictions based on call signals
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <Label htmlFor="ai-enabled">Enable AI Prediction</Label>
            <Switch
              id="ai-enabled"
              checked={aiEnabled}
              onCheckedChange={setAiEnabled}
            />
          </div>

          {aiEnabled && (
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="show-before-save">Show Before Save</Label>
                <p className="text-xs text-muted-foreground">
                  Display prediction before saving call outcome
                </p>
              </div>
              <Switch
                id="show-before-save"
                checked={showBeforeSave}
                onCheckedChange={setShowBeforeSave}
              />
            </div>
          )}

          <Button 
            onClick={handleSaveAI} 
            disabled={updateAIPredictionConfig.isPending}
            className="w-full"
          >
            {updateAIPredictionConfig.isPending ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            Save AI Settings
          </Button>
        </CardContent>
      </Card>

      {/* Daily Targets */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            Daily Calling Targets
          </CardTitle>
          <CardDescription>
            Configure daily call targets for sales executives
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="daily-target">Daily Call Target</Label>
            <Input
              id="daily-target"
              type="number"
              value={dailyTarget}
              onChange={(e) => setDailyTarget(parseInt(e.target.value) || 50)}
              min={1}
              max={500}
            />
            <p className="text-xs text-muted-foreground">
              Number of calls each sales executive should make daily
            </p>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="same-day-edit">Same Day Edit Only</Label>
              <p className="text-xs text-muted-foreground">
                Sales can only edit their calls on the same day
              </p>
            </div>
            <Switch
              id="same-day-edit"
              checked={sameDayEditOnly}
              onCheckedChange={setSameDayEditOnly}
            />
          </div>

          <Button 
            onClick={handleSaveTargets} 
            disabled={updateSetting.isPending}
            className="w-full"
          >
            {updateSetting.isPending ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            Save Target Settings
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};