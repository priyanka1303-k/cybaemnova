export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      access_control_audit: {
        Row: {
          action_type: string
          change_reason: string | null
          changed_by: string
          created_at: string | null
          entity_id: string | null
          entity_type: string
          id: string
          ip_address: string | null
          new_values: Json | null
          old_values: Json | null
          tenant_id: string | null
        }
        Insert: {
          action_type: string
          change_reason?: string | null
          changed_by: string
          created_at?: string | null
          entity_id?: string | null
          entity_type: string
          id?: string
          ip_address?: string | null
          new_values?: Json | null
          old_values?: Json | null
          tenant_id?: string | null
        }
        Update: {
          action_type?: string
          change_reason?: string | null
          changed_by?: string
          created_at?: string | null
          entity_id?: string | null
          entity_type?: string
          id?: string
          ip_address?: string | null
          new_values?: Json | null
          old_values?: Json | null
          tenant_id?: string | null
        }
        Relationships: []
      }
      access_lockdown_config: {
        Row: {
          auto_lock_on_violations: boolean
          created_at: string
          id: string
          is_locked: boolean
          lock_reason: string | null
          locked_at: string | null
          locked_by: string | null
          tenant_id: string
          updated_at: string
          violation_threshold: number
        }
        Insert: {
          auto_lock_on_violations?: boolean
          created_at?: string
          id?: string
          is_locked?: boolean
          lock_reason?: string | null
          locked_at?: string | null
          locked_by?: string | null
          tenant_id: string
          updated_at?: string
          violation_threshold?: number
        }
        Update: {
          auto_lock_on_violations?: boolean
          created_at?: string
          id?: string
          is_locked?: boolean
          lock_reason?: string | null
          locked_at?: string | null
          locked_by?: string | null
          tenant_id?: string
          updated_at?: string
          violation_threshold?: number
        }
        Relationships: []
      }
      access_violation_logs: {
        Row: {
          attempted_action: string
          created_at: string
          details: string | null
          id: string
          ip_address: string | null
          module_key: string | null
          resource_id: string | null
          resource_type: string | null
          tenant_id: string
          user_agent: string | null
          user_id: string
          violation_type: string
        }
        Insert: {
          attempted_action: string
          created_at?: string
          details?: string | null
          id?: string
          ip_address?: string | null
          module_key?: string | null
          resource_id?: string | null
          resource_type?: string | null
          tenant_id: string
          user_agent?: string | null
          user_id: string
          violation_type?: string
        }
        Update: {
          attempted_action?: string
          created_at?: string
          details?: string | null
          id?: string
          ip_address?: string | null
          module_key?: string | null
          resource_id?: string | null
          resource_type?: string | null
          tenant_id?: string
          user_agent?: string | null
          user_id?: string
          violation_type?: string
        }
        Relationships: []
      }
      account_health: {
        Row: {
          client_id: string | null
          created_at: string | null
          health_score: number | null
          id: string
          last_reviewed: string | null
          risk_level: string | null
          tenant_id: string
        }
        Insert: {
          client_id?: string | null
          created_at?: string | null
          health_score?: number | null
          id?: string
          last_reviewed?: string | null
          risk_level?: string | null
          tenant_id: string
        }
        Update: {
          client_id?: string | null
          created_at?: string | null
          health_score?: number | null
          id?: string
          last_reviewed?: string | null
          risk_level?: string | null
          tenant_id?: string
        }
        Relationships: []
      }
      active_sessions: {
        Row: {
          device_info: Json | null
          expires_at: string | null
          id: string
          ip_address: string | null
          is_active: boolean
          last_active_at: string
          location: string | null
          session_token: string
          started_at: string
          tenant_id: string | null
          terminated_at: string | null
          terminated_by: string | null
          termination_reason: string | null
          user_agent: string | null
          user_id: string
        }
        Insert: {
          device_info?: Json | null
          expires_at?: string | null
          id?: string
          ip_address?: string | null
          is_active?: boolean
          last_active_at?: string
          location?: string | null
          session_token: string
          started_at?: string
          tenant_id?: string | null
          terminated_at?: string | null
          terminated_by?: string | null
          termination_reason?: string | null
          user_agent?: string | null
          user_id: string
        }
        Update: {
          device_info?: Json | null
          expires_at?: string | null
          id?: string
          ip_address?: string | null
          is_active?: boolean
          last_active_at?: string
          location?: string | null
          session_token?: string
          started_at?: string
          tenant_id?: string | null
          terminated_at?: string | null
          terminated_by?: string | null
          termination_reason?: string | null
          user_agent?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "active_sessions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      activity_logs: {
        Row: {
          action_type: string
          created_at: string | null
          entity_id: string
          entity_type: string
          id: string
          ip_address: string | null
          new_data: Json | null
          old_data: Json | null
          performed_by: string
          tenant_id: string
          user_agent: string | null
        }
        Insert: {
          action_type: string
          created_at?: string | null
          entity_id: string
          entity_type: string
          id?: string
          ip_address?: string | null
          new_data?: Json | null
          old_data?: Json | null
          performed_by: string
          tenant_id: string
          user_agent?: string | null
        }
        Update: {
          action_type?: string
          created_at?: string | null
          entity_id?: string
          entity_type?: string
          id?: string
          ip_address?: string | null
          new_data?: Json | null
          old_data?: Json | null
          performed_by?: string
          tenant_id?: string
          user_agent?: string | null
        }
        Relationships: []
      }
      addons_master: {
        Row: {
          addon_key: string
          addon_name: string
          category: string
          created_at: string
          currency: string
          description: string | null
          display_order: number
          features: Json
          icon: string | null
          id: string
          is_active: boolean
          module_keys: string[]
          price_per_user: number
          sidebar_groups: string[]
          trial_included: boolean
          updated_at: string
        }
        Insert: {
          addon_key: string
          addon_name: string
          category?: string
          created_at?: string
          currency?: string
          description?: string | null
          display_order?: number
          features?: Json
          icon?: string | null
          id?: string
          is_active?: boolean
          module_keys?: string[]
          price_per_user?: number
          sidebar_groups?: string[]
          trial_included?: boolean
          updated_at?: string
        }
        Update: {
          addon_key?: string
          addon_name?: string
          category?: string
          created_at?: string
          currency?: string
          description?: string | null
          display_order?: number
          features?: Json
          icon?: string | null
          id?: string
          is_active?: boolean
          module_keys?: string[]
          price_per_user?: number
          sidebar_groups?: string[]
          trial_included?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      affiliate_payouts: {
        Row: {
          affiliate_id: string
          amount: number
          approved_at: string | null
          approved_by: string | null
          created_at: string | null
          currency: string | null
          id: string
          paid_at: string | null
          payout_details: Json | null
          payout_method: string | null
          rejection_reason: string | null
          requested_at: string | null
          status: string
          transaction_reference: string | null
        }
        Insert: {
          affiliate_id: string
          amount: number
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string | null
          currency?: string | null
          id?: string
          paid_at?: string | null
          payout_details?: Json | null
          payout_method?: string | null
          rejection_reason?: string | null
          requested_at?: string | null
          status?: string
          transaction_reference?: string | null
        }
        Update: {
          affiliate_id?: string
          amount?: number
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string | null
          currency?: string | null
          id?: string
          paid_at?: string | null
          payout_details?: Json | null
          payout_method?: string | null
          rejection_reason?: string | null
          requested_at?: string | null
          status?: string
          transaction_reference?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "affiliate_payouts_affiliate_id_fkey"
            columns: ["affiliate_id"]
            isOneToOne: false
            referencedRelation: "affiliates"
            referencedColumns: ["id"]
          },
        ]
      }
      affiliates: {
        Row: {
          affiliate_code: string
          approved_at: string | null
          approved_by: string | null
          commission_currency: string | null
          commission_rate: number
          commission_type: string
          created_at: string | null
          email: string
          fraud_score: number | null
          id: string
          name: string
          notes: string | null
          phone: string | null
          referral_link: string
          status: string
          total_clicks: number | null
          total_conversions: number | null
          total_earnings: number | null
          total_paid: number | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          affiliate_code: string
          approved_at?: string | null
          approved_by?: string | null
          commission_currency?: string | null
          commission_rate?: number
          commission_type?: string
          created_at?: string | null
          email: string
          fraud_score?: number | null
          id?: string
          name: string
          notes?: string | null
          phone?: string | null
          referral_link: string
          status?: string
          total_clicks?: number | null
          total_conversions?: number | null
          total_earnings?: number | null
          total_paid?: number | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          affiliate_code?: string
          approved_at?: string | null
          approved_by?: string | null
          commission_currency?: string | null
          commission_rate?: number
          commission_type?: string
          created_at?: string | null
          email?: string
          fraud_score?: number | null
          id?: string
          name?: string
          notes?: string | null
          phone?: string | null
          referral_link?: string
          status?: string
          total_clicks?: number | null
          total_conversions?: number | null
          total_earnings?: number | null
          total_paid?: number | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "affiliates_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "affiliates_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_installations: {
        Row: {
          agent_version: string | null
          auto_update_enabled: boolean | null
          config_path: string | null
          created_at: string | null
          device_id: string
          hostname: string | null
          id: string
          install_method: string | null
          last_heartbeat_at: string | null
          last_update_check_at: string | null
          mac_address: string | null
          os_name: string | null
          os_version: string | null
          status: string | null
          tenant_id: string
          updated_at: string | null
        }
        Insert: {
          agent_version?: string | null
          auto_update_enabled?: boolean | null
          config_path?: string | null
          created_at?: string | null
          device_id: string
          hostname?: string | null
          id?: string
          install_method?: string | null
          last_heartbeat_at?: string | null
          last_update_check_at?: string | null
          mac_address?: string | null
          os_name?: string | null
          os_version?: string | null
          status?: string | null
          tenant_id: string
          updated_at?: string | null
        }
        Update: {
          agent_version?: string | null
          auto_update_enabled?: boolean | null
          config_path?: string | null
          created_at?: string | null
          device_id?: string
          hostname?: string | null
          id?: string
          install_method?: string | null
          last_heartbeat_at?: string | null
          last_update_check_at?: string | null
          mac_address?: string | null
          os_name?: string | null
          os_version?: string | null
          status?: string | null
          tenant_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "agent_installations_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: true
            referencedRelation: "monitored_devices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_installations_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_versions: {
        Row: {
          changelog: string | null
          created_at: string | null
          download_url_linux: string | null
          download_url_windows: string | null
          id: string
          is_latest: boolean | null
          min_required_version: string | null
          platform: string
          updated_at: string | null
          version: string
        }
        Insert: {
          changelog?: string | null
          created_at?: string | null
          download_url_linux?: string | null
          download_url_windows?: string | null
          id?: string
          is_latest?: boolean | null
          min_required_version?: string | null
          platform?: string
          updated_at?: string | null
          version: string
        }
        Update: {
          changelog?: string | null
          created_at?: string | null
          download_url_linux?: string | null
          download_url_windows?: string | null
          id?: string
          is_latest?: boolean | null
          min_required_version?: string | null
          platform?: string
          updated_at?: string | null
          version?: string
        }
        Relationships: []
      }
      ai_access_audit: {
        Row: {
          action_type: string
          actor_id: string | null
          created_at: string | null
          id: string
          new_values: Json | null
          old_values: Json | null
          reason: string | null
          target_id: string | null
          target_role_key: string | null
          target_type: string
          tenant_id: string | null
        }
        Insert: {
          action_type: string
          actor_id?: string | null
          created_at?: string | null
          id?: string
          new_values?: Json | null
          old_values?: Json | null
          reason?: string | null
          target_id?: string | null
          target_role_key?: string | null
          target_type: string
          tenant_id?: string | null
        }
        Update: {
          action_type?: string
          actor_id?: string | null
          created_at?: string | null
          id?: string
          new_values?: Json | null
          old_values?: Json | null
          reason?: string | null
          target_id?: string | null
          target_role_key?: string | null
          target_type?: string
          tenant_id?: string | null
        }
        Relationships: []
      }
      ai_action_log: {
        Row: {
          action_type: string
          created_at: string
          id: string
          insight_id: string | null
          metadata: Json | null
          original_recommendation: Json | null
          override_reason: string | null
          tenant_id: string | null
          user_action: string | null
          user_id: string
        }
        Insert: {
          action_type: string
          created_at?: string
          id?: string
          insight_id?: string | null
          metadata?: Json | null
          original_recommendation?: Json | null
          override_reason?: string | null
          tenant_id?: string | null
          user_action?: string | null
          user_id: string
        }
        Update: {
          action_type?: string
          created_at?: string
          id?: string
          insight_id?: string | null
          metadata?: Json | null
          original_recommendation?: Json | null
          override_reason?: string | null
          tenant_id?: string | null
          user_action?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_action_log_insight_id_fkey"
            columns: ["insight_id"]
            isOneToOne: false
            referencedRelation: "ai_insights"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_capabilities_master: {
        Row: {
          capability_key: string
          capability_name: string
          category: string
          created_at: string | null
          description: string | null
          display_order: number | null
          id: string
          is_active: boolean | null
          required_plan: string
        }
        Insert: {
          capability_key: string
          capability_name: string
          category?: string
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          required_plan?: string
        }
        Update: {
          capability_key?: string
          capability_name?: string
          category?: string
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          required_plan?: string
        }
        Relationships: []
      }
      ai_capability_usage_logs: {
        Row: {
          capability_key: string
          created_at: string | null
          entity_id: string | null
          entity_type: string | null
          id: string
          request_payload: Json | null
          response_summary: string | null
          status: string | null
          tenant_id: string
          tokens_used: number | null
          user_id: string
        }
        Insert: {
          capability_key: string
          created_at?: string | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          request_payload?: Json | null
          response_summary?: string | null
          status?: string | null
          tenant_id: string
          tokens_used?: number | null
          user_id: string
        }
        Update: {
          capability_key?: string
          created_at?: string | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          request_payload?: Json | null
          response_summary?: string | null
          status?: string | null
          tenant_id?: string
          tokens_used?: number | null
          user_id?: string
        }
        Relationships: []
      }
      ai_coaching_suggestions: {
        Row: {
          created_at: string
          expires_at: string
          generated_at: string
          id: string
          suggestions: Json
          tenant_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          expires_at?: string
          generated_at?: string
          id?: string
          suggestions?: Json
          tenant_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          generated_at?: string
          id?: string
          suggestions?: Json
          tenant_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_configuration: {
        Row: {
          confidence_threshold: number | null
          created_at: string
          description: string | null
          feature_key: string
          feature_name: string
          id: string
          is_enabled: boolean | null
          settings: Json | null
          tenant_id: string | null
          updated_at: string
          visible_to_roles: Database["public"]["Enums"]["app_role"][] | null
        }
        Insert: {
          confidence_threshold?: number | null
          created_at?: string
          description?: string | null
          feature_key: string
          feature_name: string
          id?: string
          is_enabled?: boolean | null
          settings?: Json | null
          tenant_id?: string | null
          updated_at?: string
          visible_to_roles?: Database["public"]["Enums"]["app_role"][] | null
        }
        Update: {
          confidence_threshold?: number | null
          created_at?: string
          description?: string | null
          feature_key?: string
          feature_name?: string
          id?: string
          is_enabled?: boolean | null
          settings?: Json | null
          tenant_id?: string | null
          updated_at?: string
          visible_to_roles?: Database["public"]["Enums"]["app_role"][] | null
        }
        Relationships: []
      }
      ai_credit_usage: {
        Row: {
          action_type: string
          created_at: string
          credits_used: number
          id: string
          metadata: Json | null
          tenant_id: string
          user_id: string
        }
        Insert: {
          action_type: string
          created_at?: string
          credits_used?: number
          id?: string
          metadata?: Json | null
          tenant_id: string
          user_id: string
        }
        Update: {
          action_type?: string
          created_at?: string
          credits_used?: number
          id?: string
          metadata?: Json | null
          tenant_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_credit_usage_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_email_suggestions: {
        Row: {
          context_summary: string | null
          created_at: string
          email_id: string | null
          id: string
          lead_id: string | null
          prospect_id: string | null
          status: string | null
          suggestions: Json
          tenant_id: string | null
          tone: string | null
          used_suggestion_index: number | null
          user_id: string
        }
        Insert: {
          context_summary?: string | null
          created_at?: string
          email_id?: string | null
          id?: string
          lead_id?: string | null
          prospect_id?: string | null
          status?: string | null
          suggestions?: Json
          tenant_id?: string | null
          tone?: string | null
          used_suggestion_index?: number | null
          user_id: string
        }
        Update: {
          context_summary?: string | null
          created_at?: string
          email_id?: string | null
          id?: string
          lead_id?: string | null
          prospect_id?: string | null
          status?: string | null
          suggestions?: Json
          tenant_id?: string | null
          tone?: string | null
          used_suggestion_index?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_email_suggestions_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_email_suggestions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_form_abandonments: {
        Row: {
          abandoned_at: string | null
          created_at: string | null
          fields_filled: Json | null
          form_id: string
          form_name: string | null
          id: string
          page_url: string | null
          prospect_id: string | null
          recovered: boolean | null
          recovery_attempted: boolean | null
          recovery_email_sent_at: string | null
          tenant_id: string | null
        }
        Insert: {
          abandoned_at?: string | null
          created_at?: string | null
          fields_filled?: Json | null
          form_id: string
          form_name?: string | null
          id?: string
          page_url?: string | null
          prospect_id?: string | null
          recovered?: boolean | null
          recovery_attempted?: boolean | null
          recovery_email_sent_at?: string | null
          tenant_id?: string | null
        }
        Update: {
          abandoned_at?: string | null
          created_at?: string | null
          fields_filled?: Json | null
          form_id?: string
          form_name?: string | null
          id?: string
          page_url?: string | null
          prospect_id?: string | null
          recovered?: boolean | null
          recovery_attempted?: boolean | null
          recovery_email_sent_at?: string | null
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_form_abandonments_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "ai_prospects"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_global_settings: {
        Row: {
          ai_enabled: boolean | null
          created_at: string | null
          default_daily_limit: number | null
          default_monthly_credits: number | null
          hot_lead_priority_multiplier: number | null
          id: string
          log_all_ai_requests: boolean | null
          require_approval_for_ai: boolean | null
          tenant_id: string | null
          updated_at: string | null
        }
        Insert: {
          ai_enabled?: boolean | null
          created_at?: string | null
          default_daily_limit?: number | null
          default_monthly_credits?: number | null
          hot_lead_priority_multiplier?: number | null
          id?: string
          log_all_ai_requests?: boolean | null
          require_approval_for_ai?: boolean | null
          tenant_id?: string | null
          updated_at?: string | null
        }
        Update: {
          ai_enabled?: boolean | null
          created_at?: string | null
          default_daily_limit?: number | null
          default_monthly_credits?: number | null
          hot_lead_priority_multiplier?: number | null
          id?: string
          log_all_ai_requests?: boolean | null
          require_approval_for_ai?: boolean | null
          tenant_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      ai_incentive_suggestions: {
        Row: {
          applied_at: string | null
          applied_by: string | null
          confidence_score: number | null
          created_at: string | null
          current_config: Json | null
          expires_at: string | null
          id: string
          input_signals: Json | null
          reasoning: string | null
          rejection_reason: string | null
          status: string | null
          suggested_config: Json | null
          suggestion_type: string
          target_entity_id: string | null
          target_entity_type: string | null
          tenant_id: string | null
          updated_at: string | null
        }
        Insert: {
          applied_at?: string | null
          applied_by?: string | null
          confidence_score?: number | null
          created_at?: string | null
          current_config?: Json | null
          expires_at?: string | null
          id?: string
          input_signals?: Json | null
          reasoning?: string | null
          rejection_reason?: string | null
          status?: string | null
          suggested_config?: Json | null
          suggestion_type: string
          target_entity_id?: string | null
          target_entity_type?: string | null
          tenant_id?: string | null
          updated_at?: string | null
        }
        Update: {
          applied_at?: string | null
          applied_by?: string | null
          confidence_score?: number | null
          created_at?: string | null
          current_config?: Json | null
          expires_at?: string | null
          id?: string
          input_signals?: Json | null
          reasoning?: string | null
          rejection_reason?: string | null
          status?: string | null
          suggested_config?: Json | null
          suggestion_type?: string
          target_entity_id?: string | null
          target_entity_type?: string | null
          tenant_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      ai_insights: {
        Row: {
          action_taken: string | null
          actioned_at: string | null
          actioned_by: string | null
          confidence_score: number | null
          created_at: string
          details: Json | null
          expires_at: string | null
          id: string
          insight_type: Database["public"]["Enums"]["ai_insight_type"]
          priority: string | null
          recommendations: Json | null
          status: Database["public"]["Enums"]["ai_insight_status"] | null
          summary: string
          target_entity_id: string | null
          target_entity_type: string | null
          tenant_id: string | null
          title: string
          updated_at: string
          viewed_at: string | null
          viewed_by: string | null
        }
        Insert: {
          action_taken?: string | null
          actioned_at?: string | null
          actioned_by?: string | null
          confidence_score?: number | null
          created_at?: string
          details?: Json | null
          expires_at?: string | null
          id?: string
          insight_type: Database["public"]["Enums"]["ai_insight_type"]
          priority?: string | null
          recommendations?: Json | null
          status?: Database["public"]["Enums"]["ai_insight_status"] | null
          summary: string
          target_entity_id?: string | null
          target_entity_type?: string | null
          tenant_id?: string | null
          title: string
          updated_at?: string
          viewed_at?: string | null
          viewed_by?: string | null
        }
        Update: {
          action_taken?: string | null
          actioned_at?: string | null
          actioned_by?: string | null
          confidence_score?: number | null
          created_at?: string
          details?: Json | null
          expires_at?: string | null
          id?: string
          insight_type?: Database["public"]["Enums"]["ai_insight_type"]
          priority?: string | null
          recommendations?: Json | null
          status?: Database["public"]["Enums"]["ai_insight_status"] | null
          summary?: string
          target_entity_id?: string | null
          target_entity_type?: string | null
          tenant_id?: string | null
          title?: string
          updated_at?: string
          viewed_at?: string | null
          viewed_by?: string | null
        }
        Relationships: []
      }
      ai_outreach_sequences: {
        Row: {
          created_at: string | null
          created_by: string | null
          description: string | null
          id: string
          is_active: boolean | null
          sequence_name: string
          sequence_type: string | null
          steps: Json
          tenant_id: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          sequence_name: string
          sequence_type?: string | null
          steps?: Json
          tenant_id?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          sequence_name?: string
          sequence_type?: string | null
          steps?: Json
          tenant_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      ai_override_logs: {
        Row: {
          ai_recommendation: Json
          created_at: string
          entity_id: string
          entity_type: string
          id: string
          override_reason: string | null
          tenant_id: string | null
          user_action: string
          user_id: string
        }
        Insert: {
          ai_recommendation: Json
          created_at?: string
          entity_id: string
          entity_type: string
          id?: string
          override_reason?: string | null
          tenant_id?: string | null
          user_action: string
          user_id: string
        }
        Update: {
          ai_recommendation?: Json
          created_at?: string
          entity_id?: string
          entity_type?: string
          id?: string
          override_reason?: string | null
          tenant_id?: string | null
          user_action?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_performance_bonus: {
        Row: {
          ai_score: number | null
          bonus_amount: number | null
          calculation_reason: string | null
          churn_prevention_score: number | null
          created_at: string | null
          id: string
          payout_status: string | null
          period_end: string | null
          period_start: string | null
          sales_cycle_reduction: number | null
          tenant_id: string
          updated_at: string | null
          upsell_success_rate: number | null
          user_id: string
          win_rate_improvement: number | null
        }
        Insert: {
          ai_score?: number | null
          bonus_amount?: number | null
          calculation_reason?: string | null
          churn_prevention_score?: number | null
          created_at?: string | null
          id?: string
          payout_status?: string | null
          period_end?: string | null
          period_start?: string | null
          sales_cycle_reduction?: number | null
          tenant_id: string
          updated_at?: string | null
          upsell_success_rate?: number | null
          user_id: string
          win_rate_improvement?: number | null
        }
        Update: {
          ai_score?: number | null
          bonus_amount?: number | null
          calculation_reason?: string | null
          churn_prevention_score?: number | null
          created_at?: string | null
          id?: string
          payout_status?: string | null
          period_end?: string | null
          period_start?: string | null
          sales_cycle_reduction?: number | null
          tenant_id?: string
          updated_at?: string | null
          upsell_success_rate?: number | null
          user_id?: string
          win_rate_improvement?: number | null
        }
        Relationships: []
      }
      ai_performance_predictions: {
        Row: {
          created_at: string
          expires_at: string
          generated_at: string
          id: string
          prediction_type: string
          predictions: Json
          tenant_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          expires_at?: string
          generated_at?: string
          id?: string
          prediction_type: string
          predictions?: Json
          tenant_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          generated_at?: string
          id?: string
          prediction_type?: string
          predictions?: Json
          tenant_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_pricing_history: {
        Row: {
          client_country: string | null
          client_industry: string | null
          created_at: string | null
          currency: string | null
          deal_size: string | null
          deal_won: boolean | null
          discount_applied_percent: number | null
          final_deal_price: number | null
          id: string
          quoted_price: number
          service_id: string
          service_name: string
          tenant_id: string | null
        }
        Insert: {
          client_country?: string | null
          client_industry?: string | null
          created_at?: string | null
          currency?: string | null
          deal_size?: string | null
          deal_won?: boolean | null
          discount_applied_percent?: number | null
          final_deal_price?: number | null
          id?: string
          quoted_price: number
          service_id: string
          service_name: string
          tenant_id?: string | null
        }
        Update: {
          client_country?: string | null
          client_industry?: string | null
          created_at?: string | null
          currency?: string | null
          deal_size?: string | null
          deal_won?: boolean | null
          discount_applied_percent?: number | null
          final_deal_price?: number | null
          id?: string
          quoted_price?: number
          service_id?: string
          service_name?: string
          tenant_id?: string | null
        }
        Relationships: []
      }
      ai_pricing_suggestions: {
        Row: {
          avg_historical_price: number | null
          client_country: string | null
          client_industry: string | null
          confidence_percent: number | null
          created_at: string | null
          currency: string | null
          deal_size: string | null
          id: string
          margin_target_percent: number | null
          price_ideal: number
          price_max: number
          price_min: number
          pricing_risk_level: string | null
          quotation_id: string | null
          reasoning: string | null
          recommended_price: number
          service_id: string
          service_name: string
          similar_deals_count: number | null
          tenant_id: string | null
          updated_at: string | null
          user_accepted_suggestion: boolean | null
          user_entered_price: number | null
          win_rate_at_price: number | null
        }
        Insert: {
          avg_historical_price?: number | null
          client_country?: string | null
          client_industry?: string | null
          confidence_percent?: number | null
          created_at?: string | null
          currency?: string | null
          deal_size?: string | null
          id?: string
          margin_target_percent?: number | null
          price_ideal: number
          price_max: number
          price_min: number
          pricing_risk_level?: string | null
          quotation_id?: string | null
          reasoning?: string | null
          recommended_price: number
          service_id: string
          service_name: string
          similar_deals_count?: number | null
          tenant_id?: string | null
          updated_at?: string | null
          user_accepted_suggestion?: boolean | null
          user_entered_price?: number | null
          win_rate_at_price?: number | null
        }
        Update: {
          avg_historical_price?: number | null
          client_country?: string | null
          client_industry?: string | null
          confidence_percent?: number | null
          created_at?: string | null
          currency?: string | null
          deal_size?: string | null
          id?: string
          margin_target_percent?: number | null
          price_ideal?: number
          price_max?: number
          price_min?: number
          pricing_risk_level?: string | null
          quotation_id?: string | null
          reasoning?: string | null
          recommended_price?: number
          service_id?: string
          service_name?: string
          similar_deals_count?: number | null
          tenant_id?: string | null
          updated_at?: string | null
          user_accepted_suggestion?: boolean | null
          user_entered_price?: number | null
          win_rate_at_price?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_pricing_suggestions_quotation_id_fkey"
            columns: ["quotation_id"]
            isOneToOne: false
            referencedRelation: "quotations"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_prospect_api_configs: {
        Row: {
          api_key_configured: boolean | null
          created_at: string | null
          credits_used_month: number | null
          credits_used_today: number | null
          daily_limit: number | null
          id: string
          is_enabled: boolean | null
          last_error: string | null
          last_used_at: string | null
          monthly_limit: number | null
          provider: string
          settings: Json | null
          tenant_id: string | null
          updated_at: string | null
        }
        Insert: {
          api_key_configured?: boolean | null
          created_at?: string | null
          credits_used_month?: number | null
          credits_used_today?: number | null
          daily_limit?: number | null
          id?: string
          is_enabled?: boolean | null
          last_error?: string | null
          last_used_at?: string | null
          monthly_limit?: number | null
          provider: string
          settings?: Json | null
          tenant_id?: string | null
          updated_at?: string | null
        }
        Update: {
          api_key_configured?: boolean | null
          created_at?: string | null
          credits_used_month?: number | null
          credits_used_today?: number | null
          daily_limit?: number | null
          id?: string
          is_enabled?: boolean | null
          last_error?: string | null
          last_used_at?: string | null
          monthly_limit?: number | null
          provider?: string
          settings?: Json | null
          tenant_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      ai_prospect_conversion_logs: {
        Row: {
          conversion_status: string
          converted_by: string | null
          created_at: string | null
          duplicate_lead_id: string | null
          error_code: string | null
          error_message: string | null
          field_mappings: Json | null
          id: string
          lead_id: string | null
          prospect_id: string
          tenant_id: string | null
        }
        Insert: {
          conversion_status: string
          converted_by?: string | null
          created_at?: string | null
          duplicate_lead_id?: string | null
          error_code?: string | null
          error_message?: string | null
          field_mappings?: Json | null
          id?: string
          lead_id?: string | null
          prospect_id: string
          tenant_id?: string | null
        }
        Update: {
          conversion_status?: string
          converted_by?: string | null
          created_at?: string | null
          duplicate_lead_id?: string | null
          error_code?: string | null
          error_message?: string | null
          field_mappings?: Json | null
          id?: string
          lead_id?: string | null
          prospect_id?: string
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_prospect_conversion_logs_converted_by_fkey"
            columns: ["converted_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "ai_prospect_conversion_logs_converted_by_fkey"
            columns: ["converted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_prospect_conversion_logs_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_prospect_conversion_logs_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "ai_prospects"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_prospect_decision_makers: {
        Row: {
          created_at: string | null
          email: string | null
          email_confidence: string | null
          email_pattern_used: string | null
          full_name: string
          id: string
          is_decision_maker: boolean | null
          linkedin_url: string | null
          phone: string | null
          prospect_id: string
          role_category: string | null
          role_title: string
          source: string | null
          tenant_id: string | null
          updated_at: string | null
          verified_at: string | null
        }
        Insert: {
          created_at?: string | null
          email?: string | null
          email_confidence?: string | null
          email_pattern_used?: string | null
          full_name: string
          id?: string
          is_decision_maker?: boolean | null
          linkedin_url?: string | null
          phone?: string | null
          prospect_id: string
          role_category?: string | null
          role_title: string
          source?: string | null
          tenant_id?: string | null
          updated_at?: string | null
          verified_at?: string | null
        }
        Update: {
          created_at?: string | null
          email?: string | null
          email_confidence?: string | null
          email_pattern_used?: string | null
          full_name?: string
          id?: string
          is_decision_maker?: boolean | null
          linkedin_url?: string | null
          phone?: string | null
          prospect_id?: string
          role_category?: string | null
          role_title?: string
          source?: string | null
          tenant_id?: string | null
          updated_at?: string | null
          verified_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_prospect_decision_makers_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "ai_prospects"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_prospect_enrichment_logs: {
        Row: {
          completed_at: string | null
          created_at: string | null
          enrichment_source: string
          enrichment_type: string
          error_message: string | null
          fields_updated: Json | null
          id: string
          new_values: Json | null
          old_values: Json | null
          prospect_id: string
          request_payload: Json | null
          response_payload: Json | null
          retry_count: number | null
          started_at: string | null
          status: Database["public"]["Enums"]["enrichment_status"] | null
          tenant_id: string | null
        }
        Insert: {
          completed_at?: string | null
          created_at?: string | null
          enrichment_source: string
          enrichment_type: string
          error_message?: string | null
          fields_updated?: Json | null
          id?: string
          new_values?: Json | null
          old_values?: Json | null
          prospect_id: string
          request_payload?: Json | null
          response_payload?: Json | null
          retry_count?: number | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["enrichment_status"] | null
          tenant_id?: string | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string | null
          enrichment_source?: string
          enrichment_type?: string
          error_message?: string | null
          fields_updated?: Json | null
          id?: string
          new_values?: Json | null
          old_values?: Json | null
          prospect_id?: string
          request_payload?: Json | null
          response_payload?: Json | null
          retry_count?: number | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["enrichment_status"] | null
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_prospect_enrichment_logs_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "ai_prospects"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_prospect_events: {
        Row: {
          created_at: string | null
          event_date: string | null
          event_description: string | null
          event_source: string | null
          event_title: string
          event_type: string
          event_url: string | null
          id: string
          prospect_id: string
          raw_data: Json | null
          score_impact: number | null
          tenant_id: string | null
        }
        Insert: {
          created_at?: string | null
          event_date?: string | null
          event_description?: string | null
          event_source?: string | null
          event_title: string
          event_type: string
          event_url?: string | null
          id?: string
          prospect_id: string
          raw_data?: Json | null
          score_impact?: number | null
          tenant_id?: string | null
        }
        Update: {
          created_at?: string | null
          event_date?: string | null
          event_description?: string | null
          event_source?: string | null
          event_title?: string
          event_type?: string
          event_url?: string | null
          id?: string
          prospect_id?: string
          raw_data?: Json | null
          score_impact?: number | null
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_prospect_events_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "ai_prospects"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_prospect_intent_signals: {
        Row: {
          confidence_score: number | null
          created_at: string | null
          detected_at: string | null
          expires_at: string | null
          id: string
          is_active: boolean | null
          prospect_id: string
          raw_data: Json | null
          signal_description: string | null
          signal_source: string | null
          signal_title: string
          signal_type: Database["public"]["Enums"]["intent_type"]
          signal_url: string | null
          strength: number | null
          tenant_id: string | null
        }
        Insert: {
          confidence_score?: number | null
          created_at?: string | null
          detected_at?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean | null
          prospect_id: string
          raw_data?: Json | null
          signal_description?: string | null
          signal_source?: string | null
          signal_title: string
          signal_type: Database["public"]["Enums"]["intent_type"]
          signal_url?: string | null
          strength?: number | null
          tenant_id?: string | null
        }
        Update: {
          confidence_score?: number | null
          created_at?: string | null
          detected_at?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean | null
          prospect_id?: string
          raw_data?: Json | null
          signal_description?: string | null
          signal_source?: string | null
          signal_title?: string
          signal_type?: Database["public"]["Enums"]["intent_type"]
          signal_url?: string | null
          strength?: number | null
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_prospect_intent_signals_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "ai_prospects"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_prospect_it_signals: {
        Row: {
          created_at: string | null
          detected_at: string | null
          expires_at: string | null
          id: string
          is_active: boolean | null
          job_title: string | null
          points_awarded: number | null
          prospect_id: string
          raw_data: Json | null
          signal_category: string
          signal_detail: string | null
          signal_title: string
          source_platform: string | null
          source_url: string | null
          tech_stack_detected: Json | null
          tenant_id: string | null
        }
        Insert: {
          created_at?: string | null
          detected_at?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean | null
          job_title?: string | null
          points_awarded?: number | null
          prospect_id: string
          raw_data?: Json | null
          signal_category: string
          signal_detail?: string | null
          signal_title: string
          source_platform?: string | null
          source_url?: string | null
          tech_stack_detected?: Json | null
          tenant_id?: string | null
        }
        Update: {
          created_at?: string | null
          detected_at?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean | null
          job_title?: string | null
          points_awarded?: number | null
          prospect_id?: string
          raw_data?: Json | null
          signal_category?: string
          signal_detail?: string | null
          signal_title?: string
          source_platform?: string | null
          source_url?: string | null
          tech_stack_detected?: Json | null
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_prospect_it_signals_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "ai_prospects"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_prospect_job_changes: {
        Row: {
          change_type: string | null
          created_at: string | null
          detected_at: string | null
          id: string
          is_decision_maker: boolean | null
          is_processed: boolean | null
          new_company: string
          new_role: string
          person_linkedin_url: string | null
          person_name: string
          previous_company: string | null
          previous_role: string | null
          prospect_id: string | null
          score_impact: number | null
          signal_source: string | null
          tenant_id: string | null
        }
        Insert: {
          change_type?: string | null
          created_at?: string | null
          detected_at?: string | null
          id?: string
          is_decision_maker?: boolean | null
          is_processed?: boolean | null
          new_company: string
          new_role: string
          person_linkedin_url?: string | null
          person_name: string
          previous_company?: string | null
          previous_role?: string | null
          prospect_id?: string | null
          score_impact?: number | null
          signal_source?: string | null
          tenant_id?: string | null
        }
        Update: {
          change_type?: string | null
          created_at?: string | null
          detected_at?: string | null
          id?: string
          is_decision_maker?: boolean | null
          is_processed?: boolean | null
          new_company?: string
          new_role?: string
          person_linkedin_url?: string | null
          person_name?: string
          previous_company?: string | null
          previous_role?: string | null
          prospect_id?: string | null
          score_impact?: number | null
          signal_source?: string | null
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_prospect_job_changes_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "ai_prospects"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_prospect_lookalikes: {
        Row: {
          created_at: string | null
          expires_at: string | null
          id: string
          is_active: boolean | null
          matching_factors: Json | null
          similarity_reasons: Json | null
          similarity_score: number
          source_client_id: string | null
          source_prospect_id: string | null
          target_prospect_id: string | null
          tenant_id: string | null
        }
        Insert: {
          created_at?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean | null
          matching_factors?: Json | null
          similarity_reasons?: Json | null
          similarity_score: number
          source_client_id?: string | null
          source_prospect_id?: string | null
          target_prospect_id?: string | null
          tenant_id?: string | null
        }
        Update: {
          created_at?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean | null
          matching_factors?: Json | null
          similarity_reasons?: Json | null
          similarity_score?: number
          source_client_id?: string | null
          source_prospect_id?: string | null
          target_prospect_id?: string | null
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_prospect_lookalikes_source_client_id_fkey"
            columns: ["source_client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_prospect_lookalikes_source_client_id_fkey"
            columns: ["source_client_id"]
            isOneToOne: false
            referencedRelation: "v_client_lifetime_value"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "ai_prospect_lookalikes_source_prospect_id_fkey"
            columns: ["source_prospect_id"]
            isOneToOne: false
            referencedRelation: "ai_prospects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_prospect_lookalikes_target_prospect_id_fkey"
            columns: ["target_prospect_id"]
            isOneToOne: false
            referencedRelation: "ai_prospects"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_prospect_outreach: {
        Row: {
          ai_generated_content: Json | null
          ai_personalization_used: boolean | null
          channel: string
          created_at: string | null
          created_by: string | null
          delivery_status_details: Json | null
          external_message_id: string | null
          id: string
          message_content: string
          opened_at: string | null
          outreach_type: string
          prospect_id: string
          replied_at: string | null
          scheduled_at: string | null
          sent_at: string | null
          sequence_step: number | null
          status: string | null
          subject: string | null
          tenant_id: string | null
          updated_at: string | null
        }
        Insert: {
          ai_generated_content?: Json | null
          ai_personalization_used?: boolean | null
          channel: string
          created_at?: string | null
          created_by?: string | null
          delivery_status_details?: Json | null
          external_message_id?: string | null
          id?: string
          message_content: string
          opened_at?: string | null
          outreach_type: string
          prospect_id: string
          replied_at?: string | null
          scheduled_at?: string | null
          sent_at?: string | null
          sequence_step?: number | null
          status?: string | null
          subject?: string | null
          tenant_id?: string | null
          updated_at?: string | null
        }
        Update: {
          ai_generated_content?: Json | null
          ai_personalization_used?: boolean | null
          channel?: string
          created_at?: string | null
          created_by?: string | null
          delivery_status_details?: Json | null
          external_message_id?: string | null
          id?: string
          message_content?: string
          opened_at?: string | null
          outreach_type?: string
          prospect_id?: string
          replied_at?: string | null
          scheduled_at?: string | null
          sent_at?: string | null
          sequence_step?: number | null
          status?: string | null
          subject?: string | null
          tenant_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_prospect_outreach_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "ai_prospect_outreach_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_prospect_outreach_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "ai_prospects"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_prospect_saved_filters: {
        Row: {
          created_at: string | null
          created_by: string | null
          description: string | null
          filter_config: Json
          filter_name: string
          id: string
          is_default: boolean | null
          is_shared: boolean | null
          last_used_at: string | null
          tenant_id: string | null
          updated_at: string | null
          usage_count: number | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          filter_config?: Json
          filter_name: string
          id?: string
          is_default?: boolean | null
          is_shared?: boolean | null
          last_used_at?: string | null
          tenant_id?: string | null
          updated_at?: string | null
          usage_count?: number | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          filter_config?: Json
          filter_name?: string
          id?: string
          is_default?: boolean | null
          is_shared?: boolean | null
          last_used_at?: string | null
          tenant_id?: string | null
          updated_at?: string | null
          usage_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_prospect_saved_filters_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "ai_prospect_saved_filters_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_prospect_score_history: {
        Row: {
          budget_likelihood: number | null
          calculated_at: string | null
          confidence_percent: number | null
          engagement_score: number | null
          firmographic_score: number | null
          id: string
          intent_score: number | null
          overall_score: number
          prospect_id: string
          score_breakdown: Json | null
          score_reason: string | null
          tenant_id: string | null
          urgency_score: number | null
        }
        Insert: {
          budget_likelihood?: number | null
          calculated_at?: string | null
          confidence_percent?: number | null
          engagement_score?: number | null
          firmographic_score?: number | null
          id?: string
          intent_score?: number | null
          overall_score: number
          prospect_id: string
          score_breakdown?: Json | null
          score_reason?: string | null
          tenant_id?: string | null
          urgency_score?: number | null
        }
        Update: {
          budget_likelihood?: number | null
          calculated_at?: string | null
          confidence_percent?: number | null
          engagement_score?: number | null
          firmographic_score?: number | null
          id?: string
          intent_score?: number | null
          overall_score?: number
          prospect_id?: string
          score_breakdown?: Json | null
          score_reason?: string | null
          tenant_id?: string | null
          urgency_score?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_prospect_score_history_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "ai_prospects"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_prospect_search_history: {
        Row: {
          ai_explanation: string | null
          created_at: string | null
          id: string
          natural_query: string
          parsed_filters: Json
          result_count: number | null
          tenant_id: string | null
          user_id: string | null
        }
        Insert: {
          ai_explanation?: string | null
          created_at?: string | null
          id?: string
          natural_query: string
          parsed_filters?: Json
          result_count?: number | null
          tenant_id?: string | null
          user_id?: string | null
        }
        Update: {
          ai_explanation?: string | null
          created_at?: string | null
          id?: string
          natural_query?: string
          parsed_filters?: Json
          result_count?: number | null
          tenant_id?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      ai_prospect_segments: {
        Row: {
          created_at: string | null
          created_by: string | null
          description: string | null
          filter_criteria: Json
          id: string
          is_shared: boolean | null
          last_calculated_at: string | null
          prospect_count: number | null
          segment_name: string
          tenant_id: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          filter_criteria?: Json
          id?: string
          is_shared?: boolean | null
          last_calculated_at?: string | null
          prospect_count?: number | null
          segment_name: string
          tenant_id?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          filter_criteria?: Json
          id?: string
          is_shared?: boolean | null
          last_calculated_at?: string | null
          prospect_count?: number | null
          segment_name?: string
          tenant_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_prospect_segments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "ai_prospect_segments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_prospects: {
        Row: {
          address: string | null
          ai_business_challenges: Json | null
          ai_email_template: string | null
          ai_growth_focus_areas: Json | null
          ai_it_needs_summary: string | null
          ai_likely_service_needs: Json | null
          ai_personalized_opener: string | null
          ai_recommended_services: Json | null
          ai_research_summary: string | null
          ai_sales_talking_points: Json | null
          ai_whatsapp_template: string | null
          assigned_at: string | null
          assigned_to: string | null
          budget_likelihood: number | null
          business_keywords: Json | null
          call_immediately: boolean | null
          city: string | null
          company_name: string
          company_type: string | null
          conversion_probability: number | null
          converted_at: string | null
          converted_lead_id: string | null
          country: string | null
          created_at: string | null
          created_by: string | null
          data_freshness_score: number | null
          data_source:
            | Database["public"]["Enums"]["prospect_data_source"]
            | null
          decision_maker_roles: Json | null
          deleted_at: string | null
          deleted_by: string | null
          detected_cloud_platform: string | null
          detected_cms: string | null
          domain: string | null
          duplicate_of_id: string | null
          employee_growth_rate: number | null
          employee_size_label: string | null
          employee_size_max: number | null
          employee_size_min: number | null
          enrichment_status: string | null
          firmographic_score: number | null
          founding_year: number | null
          has_security_concern: boolean | null
          hot_reason: string | null
          id: string
          industry: string | null
          intent_level: Database["public"]["Enums"]["intent_level"] | null
          intent_strength_score: number | null
          is_duplicate: boolean | null
          is_outsourcing_friendly: boolean | null
          is_verified: boolean | null
          last_activity_at: string | null
          last_enriched_at: string | null
          last_research_at: string | null
          lead_classification:
            | Database["public"]["Enums"]["lead_classification"]
            | null
          lead_score: number | null
          lookalike_source_id: string | null
          marketing_lead_id: string | null
          next_refresh_at: string | null
          primary_contact_email: string | null
          primary_contact_linkedin: string | null
          primary_contact_name: string | null
          primary_contact_phone: string | null
          primary_contact_title: string | null
          priority_rank: number | null
          revenue_range_label: string | null
          revenue_range_max: number | null
          revenue_range_min: number | null
          score_confidence: number | null
          social_presence: Json | null
          source_details: string | null
          status: Database["public"]["Enums"]["ai_prospect_status"] | null
          sub_industry: string | null
          tech_keywords: Json | null
          tech_stack: Json | null
          tenant_id: string | null
          updated_at: string | null
          urgency_score: number | null
          website: string | null
          website_visits_count: number | null
        }
        Insert: {
          address?: string | null
          ai_business_challenges?: Json | null
          ai_email_template?: string | null
          ai_growth_focus_areas?: Json | null
          ai_it_needs_summary?: string | null
          ai_likely_service_needs?: Json | null
          ai_personalized_opener?: string | null
          ai_recommended_services?: Json | null
          ai_research_summary?: string | null
          ai_sales_talking_points?: Json | null
          ai_whatsapp_template?: string | null
          assigned_at?: string | null
          assigned_to?: string | null
          budget_likelihood?: number | null
          business_keywords?: Json | null
          call_immediately?: boolean | null
          city?: string | null
          company_name: string
          company_type?: string | null
          conversion_probability?: number | null
          converted_at?: string | null
          converted_lead_id?: string | null
          country?: string | null
          created_at?: string | null
          created_by?: string | null
          data_freshness_score?: number | null
          data_source?:
            | Database["public"]["Enums"]["prospect_data_source"]
            | null
          decision_maker_roles?: Json | null
          deleted_at?: string | null
          deleted_by?: string | null
          detected_cloud_platform?: string | null
          detected_cms?: string | null
          domain?: string | null
          duplicate_of_id?: string | null
          employee_growth_rate?: number | null
          employee_size_label?: string | null
          employee_size_max?: number | null
          employee_size_min?: number | null
          enrichment_status?: string | null
          firmographic_score?: number | null
          founding_year?: number | null
          has_security_concern?: boolean | null
          hot_reason?: string | null
          id?: string
          industry?: string | null
          intent_level?: Database["public"]["Enums"]["intent_level"] | null
          intent_strength_score?: number | null
          is_duplicate?: boolean | null
          is_outsourcing_friendly?: boolean | null
          is_verified?: boolean | null
          last_activity_at?: string | null
          last_enriched_at?: string | null
          last_research_at?: string | null
          lead_classification?:
            | Database["public"]["Enums"]["lead_classification"]
            | null
          lead_score?: number | null
          lookalike_source_id?: string | null
          marketing_lead_id?: string | null
          next_refresh_at?: string | null
          primary_contact_email?: string | null
          primary_contact_linkedin?: string | null
          primary_contact_name?: string | null
          primary_contact_phone?: string | null
          primary_contact_title?: string | null
          priority_rank?: number | null
          revenue_range_label?: string | null
          revenue_range_max?: number | null
          revenue_range_min?: number | null
          score_confidence?: number | null
          social_presence?: Json | null
          source_details?: string | null
          status?: Database["public"]["Enums"]["ai_prospect_status"] | null
          sub_industry?: string | null
          tech_keywords?: Json | null
          tech_stack?: Json | null
          tenant_id?: string | null
          updated_at?: string | null
          urgency_score?: number | null
          website?: string | null
          website_visits_count?: number | null
        }
        Update: {
          address?: string | null
          ai_business_challenges?: Json | null
          ai_email_template?: string | null
          ai_growth_focus_areas?: Json | null
          ai_it_needs_summary?: string | null
          ai_likely_service_needs?: Json | null
          ai_personalized_opener?: string | null
          ai_recommended_services?: Json | null
          ai_research_summary?: string | null
          ai_sales_talking_points?: Json | null
          ai_whatsapp_template?: string | null
          assigned_at?: string | null
          assigned_to?: string | null
          budget_likelihood?: number | null
          business_keywords?: Json | null
          call_immediately?: boolean | null
          city?: string | null
          company_name?: string
          company_type?: string | null
          conversion_probability?: number | null
          converted_at?: string | null
          converted_lead_id?: string | null
          country?: string | null
          created_at?: string | null
          created_by?: string | null
          data_freshness_score?: number | null
          data_source?:
            | Database["public"]["Enums"]["prospect_data_source"]
            | null
          decision_maker_roles?: Json | null
          deleted_at?: string | null
          deleted_by?: string | null
          detected_cloud_platform?: string | null
          detected_cms?: string | null
          domain?: string | null
          duplicate_of_id?: string | null
          employee_growth_rate?: number | null
          employee_size_label?: string | null
          employee_size_max?: number | null
          employee_size_min?: number | null
          enrichment_status?: string | null
          firmographic_score?: number | null
          founding_year?: number | null
          has_security_concern?: boolean | null
          hot_reason?: string | null
          id?: string
          industry?: string | null
          intent_level?: Database["public"]["Enums"]["intent_level"] | null
          intent_strength_score?: number | null
          is_duplicate?: boolean | null
          is_outsourcing_friendly?: boolean | null
          is_verified?: boolean | null
          last_activity_at?: string | null
          last_enriched_at?: string | null
          last_research_at?: string | null
          lead_classification?:
            | Database["public"]["Enums"]["lead_classification"]
            | null
          lead_score?: number | null
          lookalike_source_id?: string | null
          marketing_lead_id?: string | null
          next_refresh_at?: string | null
          primary_contact_email?: string | null
          primary_contact_linkedin?: string | null
          primary_contact_name?: string | null
          primary_contact_phone?: string | null
          primary_contact_title?: string | null
          priority_rank?: number | null
          revenue_range_label?: string | null
          revenue_range_max?: number | null
          revenue_range_min?: number | null
          score_confidence?: number | null
          social_presence?: Json | null
          source_details?: string | null
          status?: Database["public"]["Enums"]["ai_prospect_status"] | null
          sub_industry?: string | null
          tech_keywords?: Json | null
          tech_stack?: Json | null
          tenant_id?: string | null
          updated_at?: string | null
          urgency_score?: number | null
          website?: string | null
          website_visits_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_prospects_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "ai_prospects_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_prospects_converted_lead_id_fkey"
            columns: ["converted_lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_prospects_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "ai_prospects_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_prospects_duplicate_of_id_fkey"
            columns: ["duplicate_of_id"]
            isOneToOne: false
            referencedRelation: "ai_prospects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_prospects_marketing_lead_id_fkey"
            columns: ["marketing_lead_id"]
            isOneToOne: false
            referencedRelation: "marketing_leads"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_research_jobs: {
        Row: {
          completed_at: string | null
          created_at: string | null
          error_message: string | null
          id: string
          job_analysis: Json | null
          news_analysis: Json | null
          outreach_pitch: string | null
          pain_points_detected: Json | null
          progress_percent: number | null
          prospect_id: string
          requested_by: string | null
          research_depth: Database["public"]["Enums"]["research_depth"] | null
          research_output: Json | null
          service_recommendations: Json | null
          started_at: string | null
          status: Database["public"]["Enums"]["research_job_status"] | null
          tenant_id: string | null
          updated_at: string | null
          website_analysis: Json | null
        }
        Insert: {
          completed_at?: string | null
          created_at?: string | null
          error_message?: string | null
          id?: string
          job_analysis?: Json | null
          news_analysis?: Json | null
          outreach_pitch?: string | null
          pain_points_detected?: Json | null
          progress_percent?: number | null
          prospect_id: string
          requested_by?: string | null
          research_depth?: Database["public"]["Enums"]["research_depth"] | null
          research_output?: Json | null
          service_recommendations?: Json | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["research_job_status"] | null
          tenant_id?: string | null
          updated_at?: string | null
          website_analysis?: Json | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string | null
          error_message?: string | null
          id?: string
          job_analysis?: Json | null
          news_analysis?: Json | null
          outreach_pitch?: string | null
          pain_points_detected?: Json | null
          progress_percent?: number | null
          prospect_id?: string
          requested_by?: string | null
          research_depth?: Database["public"]["Enums"]["research_depth"] | null
          research_output?: Json | null
          service_recommendations?: Json | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["research_job_status"] | null
          tenant_id?: string | null
          updated_at?: string | null
          website_analysis?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_research_jobs_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "ai_prospects"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_role_access: {
        Row: {
          ai_prospecting_enabled: boolean | null
          ai_research_enabled: boolean | null
          created_at: string | null
          created_by: string | null
          id: string
          role_key: string
          tenant_id: string | null
          updated_at: string | null
        }
        Insert: {
          ai_prospecting_enabled?: boolean | null
          ai_research_enabled?: boolean | null
          created_at?: string | null
          created_by?: string | null
          id?: string
          role_key: string
          tenant_id?: string | null
          updated_at?: string | null
        }
        Update: {
          ai_prospecting_enabled?: boolean | null
          ai_research_enabled?: boolean | null
          created_at?: string | null
          created_by?: string | null
          id?: string
          role_key?: string
          tenant_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      ai_sequence_enrollments: {
        Row: {
          completed_at: string | null
          created_at: string | null
          current_step: number | null
          enrolled_by: string | null
          id: string
          next_action_at: string | null
          paused_at: string | null
          prospect_id: string
          reply_detected_at: string | null
          sequence_id: string
          status: Database["public"]["Enums"]["sequence_status"] | null
          tenant_id: string | null
          updated_at: string | null
        }
        Insert: {
          completed_at?: string | null
          created_at?: string | null
          current_step?: number | null
          enrolled_by?: string | null
          id?: string
          next_action_at?: string | null
          paused_at?: string | null
          prospect_id: string
          reply_detected_at?: string | null
          sequence_id: string
          status?: Database["public"]["Enums"]["sequence_status"] | null
          tenant_id?: string | null
          updated_at?: string | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string | null
          current_step?: number | null
          enrolled_by?: string | null
          id?: string
          next_action_at?: string | null
          paused_at?: string | null
          prospect_id?: string
          reply_detected_at?: string | null
          sequence_id?: string
          status?: Database["public"]["Enums"]["sequence_status"] | null
          tenant_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_sequence_enrollments_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "ai_prospects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_sequence_enrollments_sequence_id_fkey"
            columns: ["sequence_id"]
            isOneToOne: false
            referencedRelation: "ai_outreach_sequences"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_smart_filters: {
        Row: {
          ai_criteria: Json
          allowed_roles: string[] | null
          created_at: string
          description: string | null
          display_order: number | null
          filter_key: string
          filter_name: string
          id: string
          is_enabled: boolean | null
          module: string
          tenant_id: string | null
          updated_at: string
        }
        Insert: {
          ai_criteria?: Json
          allowed_roles?: string[] | null
          created_at?: string
          description?: string | null
          display_order?: number | null
          filter_key: string
          filter_name: string
          id?: string
          is_enabled?: boolean | null
          module: string
          tenant_id?: string | null
          updated_at?: string
        }
        Update: {
          ai_criteria?: Json
          allowed_roles?: string[] | null
          created_at?: string
          description?: string | null
          display_order?: number | null
          filter_key?: string
          filter_name?: string
          id?: string
          is_enabled?: boolean | null
          module?: string
          tenant_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      ai_team_access: {
        Row: {
          ai_prospecting_enabled: boolean | null
          ai_research_enabled: boolean | null
          created_at: string | null
          created_by: string | null
          id: string
          team_id: string
          tenant_id: string | null
          updated_at: string | null
        }
        Insert: {
          ai_prospecting_enabled?: boolean | null
          ai_research_enabled?: boolean | null
          created_at?: string | null
          created_by?: string | null
          id?: string
          team_id: string
          tenant_id?: string | null
          updated_at?: string | null
        }
        Update: {
          ai_prospecting_enabled?: boolean | null
          ai_research_enabled?: boolean | null
          created_at?: string | null
          created_by?: string | null
          id?: string
          team_id?: string
          tenant_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      ai_usage_limits: {
        Row: {
          created_at: string | null
          current_daily_usage: number | null
          current_monthly_usage: number | null
          daily_ai_requests: number
          id: string
          is_active: boolean | null
          last_monthly_reset: string | null
          last_reset_date: string | null
          limit_type: string
          monthly_ai_credits: number
          priority_for_hot_leads: boolean | null
          role_key: string | null
          team_id: string | null
          tenant_id: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          current_daily_usage?: number | null
          current_monthly_usage?: number | null
          daily_ai_requests?: number
          id?: string
          is_active?: boolean | null
          last_monthly_reset?: string | null
          last_reset_date?: string | null
          limit_type: string
          monthly_ai_credits?: number
          priority_for_hot_leads?: boolean | null
          role_key?: string | null
          team_id?: string | null
          tenant_id?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          current_daily_usage?: number | null
          current_monthly_usage?: number | null
          daily_ai_requests?: number
          id?: string
          is_active?: boolean | null
          last_monthly_reset?: string | null
          last_reset_date?: string | null
          limit_type?: string
          monthly_ai_credits?: number
          priority_for_hot_leads?: boolean | null
          role_key?: string | null
          team_id?: string | null
          tenant_id?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      ai_usage_logs: {
        Row: {
          action_type: string
          ai_model: string | null
          ai_version: string | null
          confidence_score: number | null
          created_at: string
          entity_id: string | null
          entity_type: string
          id: string
          input_payload: Json | null
          is_ai_generated: boolean | null
          latency_ms: number | null
          manually_reviewed: boolean | null
          output_payload: Json | null
          override_reason: string | null
          tenant_id: string
          tokens_used: number | null
          user_id: string
          was_overridden: boolean | null
        }
        Insert: {
          action_type: string
          ai_model?: string | null
          ai_version?: string | null
          confidence_score?: number | null
          created_at?: string
          entity_id?: string | null
          entity_type: string
          id?: string
          input_payload?: Json | null
          is_ai_generated?: boolean | null
          latency_ms?: number | null
          manually_reviewed?: boolean | null
          output_payload?: Json | null
          override_reason?: string | null
          tenant_id: string
          tokens_used?: number | null
          user_id: string
          was_overridden?: boolean | null
        }
        Update: {
          action_type?: string
          ai_model?: string | null
          ai_version?: string | null
          confidence_score?: number | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          id?: string
          input_payload?: Json | null
          is_ai_generated?: boolean | null
          latency_ms?: number | null
          manually_reviewed?: boolean | null
          output_payload?: Json | null
          override_reason?: string | null
          tenant_id?: string
          tokens_used?: number | null
          user_id?: string
          was_overridden?: boolean | null
        }
        Relationships: []
      }
      ai_user_access: {
        Row: {
          ai_prospecting_enabled: boolean | null
          ai_research_enabled: boolean | null
          assigned_at: string | null
          assigned_by: string | null
          created_at: string | null
          id: string
          reason: string | null
          tenant_id: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          ai_prospecting_enabled?: boolean | null
          ai_research_enabled?: boolean | null
          assigned_at?: string | null
          assigned_by?: string | null
          created_at?: string | null
          id?: string
          reason?: string | null
          tenant_id?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          ai_prospecting_enabled?: boolean | null
          ai_research_enabled?: boolean | null
          assigned_at?: string | null
          assigned_by?: string | null
          created_at?: string | null
          id?: string
          reason?: string | null
          tenant_id?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      ai_website_visits: {
        Row: {
          created_at: string | null
          first_visit_at: string | null
          id: string
          intent_score_boost: number | null
          ip_location: Json | null
          is_return_visitor: boolean | null
          last_visit_at: string | null
          page_type: string | null
          page_url: string
          prospect_id: string | null
          referrer_source: string | null
          tenant_id: string | null
          total_time_seconds: number | null
          visit_count: number | null
          visitor_company_name: string | null
          visitor_domain: string | null
        }
        Insert: {
          created_at?: string | null
          first_visit_at?: string | null
          id?: string
          intent_score_boost?: number | null
          ip_location?: Json | null
          is_return_visitor?: boolean | null
          last_visit_at?: string | null
          page_type?: string | null
          page_url: string
          prospect_id?: string | null
          referrer_source?: string | null
          tenant_id?: string | null
          total_time_seconds?: number | null
          visit_count?: number | null
          visitor_company_name?: string | null
          visitor_domain?: string | null
        }
        Update: {
          created_at?: string | null
          first_visit_at?: string | null
          id?: string
          intent_score_boost?: number | null
          ip_location?: Json | null
          is_return_visitor?: boolean | null
          last_visit_at?: string | null
          page_type?: string | null
          page_url?: string
          prospect_id?: string | null
          referrer_source?: string | null
          tenant_id?: string | null
          total_time_seconds?: number | null
          visit_count?: number | null
          visitor_company_name?: string | null
          visitor_domain?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_website_visits_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "ai_prospects"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_workflow_executions: {
        Row: {
          completed_at: string | null
          created_at: string | null
          entity_id: string | null
          entity_type: string | null
          error_message: string | null
          id: string
          node_results: Json | null
          started_at: string | null
          status:
            | Database["public"]["Enums"]["workflow_execution_status"]
            | null
          tenant_id: string | null
          trigger_data: Json
          workflow_id: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string | null
          entity_id?: string | null
          entity_type?: string | null
          error_message?: string | null
          id?: string
          node_results?: Json | null
          started_at?: string | null
          status?:
            | Database["public"]["Enums"]["workflow_execution_status"]
            | null
          tenant_id?: string | null
          trigger_data?: Json
          workflow_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string | null
          entity_id?: string | null
          entity_type?: string | null
          error_message?: string | null
          id?: string
          node_results?: Json | null
          started_at?: string | null
          status?:
            | Database["public"]["Enums"]["workflow_execution_status"]
            | null
          tenant_id?: string | null
          trigger_data?: Json
          workflow_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_workflow_executions_workflow_id_fkey"
            columns: ["workflow_id"]
            isOneToOne: false
            referencedRelation: "ai_workflows"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_workflows: {
        Row: {
          assigned_roles: string[] | null
          created_at: string | null
          created_by: string | null
          description: string | null
          edges: Json
          id: string
          is_system_default: boolean | null
          last_triggered_at: string | null
          nodes: Json
          status: Database["public"]["Enums"]["workflow_status"] | null
          tenant_id: string | null
          trigger_config: Json
          trigger_count: number | null
          trigger_type: string
          updated_at: string | null
          workflow_name: string
        }
        Insert: {
          assigned_roles?: string[] | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          edges?: Json
          id?: string
          is_system_default?: boolean | null
          last_triggered_at?: string | null
          nodes?: Json
          status?: Database["public"]["Enums"]["workflow_status"] | null
          tenant_id?: string | null
          trigger_config?: Json
          trigger_count?: number | null
          trigger_type: string
          updated_at?: string | null
          workflow_name: string
        }
        Update: {
          assigned_roles?: string[] | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          edges?: Json
          id?: string
          is_system_default?: boolean | null
          last_triggered_at?: string | null
          nodes?: Json
          status?: Database["public"]["Enums"]["workflow_status"] | null
          tenant_id?: string | null
          trigger_config?: Json
          trigger_count?: number | null
          trigger_type?: string
          updated_at?: string | null
          workflow_name?: string
        }
        Relationships: []
      }
      amc_contracts: {
        Row: {
          auto_renew: boolean | null
          billing_frequency: string | null
          client_id: string | null
          contract_number: string
          contract_type: string | null
          contract_value: number
          covered_assets: string[] | null
          created_at: string
          created_by: string | null
          deleted_at: string | null
          description: string | null
          end_date: string
          id: string
          renewal_reminder_days: number | null
          sla_resolution_hours: number | null
          sla_response_hours: number | null
          start_date: string
          status: Database["public"]["Enums"]["amc_status"]
          support_type: string | null
          tenant_id: string
          terms: string | null
          title: string
          updated_at: string
          visit_frequency: string | null
        }
        Insert: {
          auto_renew?: boolean | null
          billing_frequency?: string | null
          client_id?: string | null
          contract_number: string
          contract_type?: string | null
          contract_value?: number
          covered_assets?: string[] | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          description?: string | null
          end_date: string
          id?: string
          renewal_reminder_days?: number | null
          sla_resolution_hours?: number | null
          sla_response_hours?: number | null
          start_date: string
          status?: Database["public"]["Enums"]["amc_status"]
          support_type?: string | null
          tenant_id: string
          terms?: string | null
          title: string
          updated_at?: string
          visit_frequency?: string | null
        }
        Update: {
          auto_renew?: boolean | null
          billing_frequency?: string | null
          client_id?: string | null
          contract_number?: string
          contract_type?: string | null
          contract_value?: number
          covered_assets?: string[] | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          description?: string | null
          end_date?: string
          id?: string
          renewal_reminder_days?: number | null
          sla_resolution_hours?: number | null
          sla_response_hours?: number | null
          start_date?: string
          status?: Database["public"]["Enums"]["amc_status"]
          support_type?: string | null
          tenant_id?: string
          terms?: string | null
          title?: string
          updated_at?: string
          visit_frequency?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "amc_contracts_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "amc_contracts_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_client_lifetime_value"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "amc_contracts_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "amc_contracts_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "amc_contracts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      amc_renewals: {
        Row: {
          assigned_to: string | null
          client_id: string | null
          created_at: string | null
          id: string
          new_contract_id: string | null
          notes: string | null
          original_contract_id: string
          proposed_end_date: string | null
          proposed_start_date: string | null
          proposed_value: number | null
          renewal_type: string
          renewed_at: string | null
          status: string
          tenant_id: string
          updated_at: string | null
        }
        Insert: {
          assigned_to?: string | null
          client_id?: string | null
          created_at?: string | null
          id?: string
          new_contract_id?: string | null
          notes?: string | null
          original_contract_id: string
          proposed_end_date?: string | null
          proposed_start_date?: string | null
          proposed_value?: number | null
          renewal_type?: string
          renewed_at?: string | null
          status?: string
          tenant_id: string
          updated_at?: string | null
        }
        Update: {
          assigned_to?: string | null
          client_id?: string | null
          created_at?: string | null
          id?: string
          new_contract_id?: string | null
          notes?: string | null
          original_contract_id?: string
          proposed_end_date?: string | null
          proposed_start_date?: string | null
          proposed_value?: number | null
          renewal_type?: string
          renewed_at?: string | null
          status?: string
          tenant_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "amc_renewals_new_contract_id_fkey"
            columns: ["new_contract_id"]
            isOneToOne: false
            referencedRelation: "amc_contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "amc_renewals_original_contract_id_fkey"
            columns: ["original_contract_id"]
            isOneToOne: false
            referencedRelation: "amc_contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "amc_renewals_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      amc_service_visits: {
        Row: {
          actions_taken: string | null
          asset_id: string | null
          client_feedback: string | null
          contract_id: string
          cost: number | null
          created_at: string
          engineer_id: string | null
          id: string
          issues_found: string | null
          next_visit_date: string | null
          parts_replaced: string | null
          status: Database["public"]["Enums"]["service_visit_status"]
          summary: string | null
          tenant_id: string
          updated_at: string
          visit_date: string
          visit_type: string | null
        }
        Insert: {
          actions_taken?: string | null
          asset_id?: string | null
          client_feedback?: string | null
          contract_id: string
          cost?: number | null
          created_at?: string
          engineer_id?: string | null
          id?: string
          issues_found?: string | null
          next_visit_date?: string | null
          parts_replaced?: string | null
          status?: Database["public"]["Enums"]["service_visit_status"]
          summary?: string | null
          tenant_id: string
          updated_at?: string
          visit_date: string
          visit_type?: string | null
        }
        Update: {
          actions_taken?: string | null
          asset_id?: string | null
          client_feedback?: string | null
          contract_id?: string
          cost?: number | null
          created_at?: string
          engineer_id?: string | null
          id?: string
          issues_found?: string | null
          next_visit_date?: string | null
          parts_replaced?: string | null
          status?: Database["public"]["Enums"]["service_visit_status"]
          summary?: string | null
          tenant_id?: string
          updated_at?: string
          visit_date?: string
          visit_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "amc_service_visits_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "amc_service_visits_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "amc_contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "amc_service_visits_engineer_id_fkey"
            columns: ["engineer_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "amc_service_visits_engineer_id_fkey"
            columns: ["engineer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "amc_service_visits_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      anonymization_logs: {
        Row: {
          anonymization_scope: string
          anonymized_by: string
          completed_at: string | null
          error_message: string | null
          id: string
          mask_financials: boolean | null
          preserve_relationships: boolean | null
          preserve_structure: boolean | null
          records_anonymized: Json | null
          started_at: string | null
          status: string
          tables_processed: Json
          tenant_id: string | null
        }
        Insert: {
          anonymization_scope: string
          anonymized_by: string
          completed_at?: string | null
          error_message?: string | null
          id?: string
          mask_financials?: boolean | null
          preserve_relationships?: boolean | null
          preserve_structure?: boolean | null
          records_anonymized?: Json | null
          started_at?: string | null
          status?: string
          tables_processed: Json
          tenant_id?: string | null
        }
        Update: {
          anonymization_scope?: string
          anonymized_by?: string
          completed_at?: string | null
          error_message?: string | null
          id?: string
          mask_financials?: boolean | null
          preserve_relationships?: boolean | null
          preserve_structure?: boolean | null
          records_anonymized?: Json | null
          started_at?: string | null
          status?: string
          tables_processed?: Json
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "anonymization_logs_anonymized_by_fkey"
            columns: ["anonymized_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "anonymization_logs_anonymized_by_fkey"
            columns: ["anonymized_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      api_feature_flags: {
        Row: {
          config: Json | null
          created_at: string
          enabled_for_roles: string[] | null
          feature_key: string
          id: string
          is_enabled: boolean
          required_plan: string
          tenant_id: string
          updated_at: string
        }
        Insert: {
          config?: Json | null
          created_at?: string
          enabled_for_roles?: string[] | null
          feature_key: string
          id?: string
          is_enabled?: boolean
          required_plan?: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          config?: Json | null
          created_at?: string
          enabled_for_roles?: string[] | null
          feature_key?: string
          id?: string
          is_enabled?: boolean
          required_plan?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      api_gateway_config: {
        Row: {
          ai_requests_per_day: number
          allowed_ips: Json | null
          blocked_ips: Json | null
          bulk_batch_size: number
          created_at: string
          enable_request_logging: boolean | null
          enable_webhook: boolean | null
          id: string
          requests_per_day: number
          requests_per_hour: number
          requests_per_minute: number
          tenant_id: string
          updated_at: string
          webhook_max_count: number
        }
        Insert: {
          ai_requests_per_day?: number
          allowed_ips?: Json | null
          blocked_ips?: Json | null
          bulk_batch_size?: number
          created_at?: string
          enable_request_logging?: boolean | null
          enable_webhook?: boolean | null
          id?: string
          requests_per_day?: number
          requests_per_hour?: number
          requests_per_minute?: number
          tenant_id: string
          updated_at?: string
          webhook_max_count?: number
        }
        Update: {
          ai_requests_per_day?: number
          allowed_ips?: Json | null
          blocked_ips?: Json | null
          bulk_batch_size?: number
          created_at?: string
          enable_request_logging?: boolean | null
          enable_webhook?: boolean | null
          id?: string
          requests_per_day?: number
          requests_per_hour?: number
          requests_per_minute?: number
          tenant_id?: string
          updated_at?: string
          webhook_max_count?: number
        }
        Relationships: []
      }
      api_keys: {
        Row: {
          api_key: string
          created_at: string | null
          id: string
          is_active: boolean | null
          key_name: string | null
          tenant_id: string
          usage_limit: number | null
        }
        Insert: {
          api_key: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          key_name?: string | null
          tenant_id: string
          usage_limit?: number | null
        }
        Update: {
          api_key?: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          key_name?: string | null
          tenant_id?: string
          usage_limit?: number | null
        }
        Relationships: []
      }
      api_request_logs: {
        Row: {
          ai_validated: boolean | null
          created_at: string
          endpoint: string
          error_message: string | null
          id: string
          ip_address: string | null
          method: string
          plan_validated: boolean | null
          rate_limited: boolean | null
          request_payload: Json | null
          response_summary: string | null
          response_time_ms: number | null
          role_validated: boolean | null
          status_code: number | null
          tenant_id: string
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          ai_validated?: boolean | null
          created_at?: string
          endpoint: string
          error_message?: string | null
          id?: string
          ip_address?: string | null
          method?: string
          plan_validated?: boolean | null
          rate_limited?: boolean | null
          request_payload?: Json | null
          response_summary?: string | null
          response_time_ms?: number | null
          role_validated?: boolean | null
          status_code?: number | null
          tenant_id: string
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          ai_validated?: boolean | null
          created_at?: string
          endpoint?: string
          error_message?: string | null
          id?: string
          ip_address?: string | null
          method?: string
          plan_validated?: boolean | null
          rate_limited?: boolean | null
          request_payload?: Json | null
          response_summary?: string | null
          response_time_ms?: number | null
          role_validated?: boolean | null
          status_code?: number | null
          tenant_id?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      api_usage_logs: {
        Row: {
          api_key_id: string | null
          created_at: string | null
          endpoint: string | null
          id: string
          request_count: number | null
          tenant_id: string
        }
        Insert: {
          api_key_id?: string | null
          created_at?: string | null
          endpoint?: string | null
          id?: string
          request_count?: number | null
          tenant_id: string
        }
        Update: {
          api_key_id?: string | null
          created_at?: string | null
          endpoint?: string | null
          id?: string
          request_count?: number | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "api_usage_logs_api_key_id_fkey"
            columns: ["api_key_id"]
            isOneToOne: false
            referencedRelation: "api_keys"
            referencedColumns: ["id"]
          },
        ]
      }
      asset_allocations: {
        Row: {
          actual_return_date: string | null
          allocated_by: string | null
          allocated_to_client_id: string | null
          allocated_to_employee_id: string | null
          allocation_date: string
          allocation_type: Database["public"]["Enums"]["allocation_type"]
          asset_id: string
          condition_at_allocation:
            | Database["public"]["Enums"]["asset_condition"]
            | null
          condition_at_return:
            | Database["public"]["Enums"]["asset_condition"]
            | null
          created_at: string
          expected_return_date: string | null
          id: string
          is_active: boolean
          notes: string | null
          tenant_id: string
          updated_at: string
        }
        Insert: {
          actual_return_date?: string | null
          allocated_by?: string | null
          allocated_to_client_id?: string | null
          allocated_to_employee_id?: string | null
          allocation_date?: string
          allocation_type: Database["public"]["Enums"]["allocation_type"]
          asset_id: string
          condition_at_allocation?:
            | Database["public"]["Enums"]["asset_condition"]
            | null
          condition_at_return?:
            | Database["public"]["Enums"]["asset_condition"]
            | null
          created_at?: string
          expected_return_date?: string | null
          id?: string
          is_active?: boolean
          notes?: string | null
          tenant_id: string
          updated_at?: string
        }
        Update: {
          actual_return_date?: string | null
          allocated_by?: string | null
          allocated_to_client_id?: string | null
          allocated_to_employee_id?: string | null
          allocation_date?: string
          allocation_type?: Database["public"]["Enums"]["allocation_type"]
          asset_id?: string
          condition_at_allocation?:
            | Database["public"]["Enums"]["asset_condition"]
            | null
          condition_at_return?:
            | Database["public"]["Enums"]["asset_condition"]
            | null
          created_at?: string
          expected_return_date?: string | null
          id?: string
          is_active?: boolean
          notes?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "asset_allocations_allocated_by_fkey"
            columns: ["allocated_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "asset_allocations_allocated_by_fkey"
            columns: ["allocated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asset_allocations_allocated_to_client_id_fkey"
            columns: ["allocated_to_client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asset_allocations_allocated_to_client_id_fkey"
            columns: ["allocated_to_client_id"]
            isOneToOne: false
            referencedRelation: "v_client_lifetime_value"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "asset_allocations_allocated_to_employee_id_fkey"
            columns: ["allocated_to_employee_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "asset_allocations_allocated_to_employee_id_fkey"
            columns: ["allocated_to_employee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asset_allocations_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asset_allocations_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      assets: {
        Row: {
          amc_contract_id: string | null
          asset_tag: string
          category: Database["public"]["Enums"]["asset_category"]
          created_at: string
          created_by: string | null
          deleted_at: string | null
          department: string | null
          description: string | null
          health_status: string | null
          id: string
          last_service_date: string | null
          location: string | null
          manufacturer: string | null
          model: string | null
          name: string
          next_visit_date: string | null
          notes: string | null
          purchase_cost: number | null
          purchase_date: string | null
          serial_number: string | null
          specifications: Json | null
          status: Database["public"]["Enums"]["asset_status"]
          tenant_id: string
          updated_at: string
          vendor: string | null
          warranty_expiry: string | null
        }
        Insert: {
          amc_contract_id?: string | null
          asset_tag: string
          category?: Database["public"]["Enums"]["asset_category"]
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          department?: string | null
          description?: string | null
          health_status?: string | null
          id?: string
          last_service_date?: string | null
          location?: string | null
          manufacturer?: string | null
          model?: string | null
          name: string
          next_visit_date?: string | null
          notes?: string | null
          purchase_cost?: number | null
          purchase_date?: string | null
          serial_number?: string | null
          specifications?: Json | null
          status?: Database["public"]["Enums"]["asset_status"]
          tenant_id: string
          updated_at?: string
          vendor?: string | null
          warranty_expiry?: string | null
        }
        Update: {
          amc_contract_id?: string | null
          asset_tag?: string
          category?: Database["public"]["Enums"]["asset_category"]
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          department?: string | null
          description?: string | null
          health_status?: string | null
          id?: string
          last_service_date?: string | null
          location?: string | null
          manufacturer?: string | null
          model?: string | null
          name?: string
          next_visit_date?: string | null
          notes?: string | null
          purchase_cost?: number | null
          purchase_date?: string | null
          serial_number?: string | null
          specifications?: Json | null
          status?: Database["public"]["Enums"]["asset_status"]
          tenant_id?: string
          updated_at?: string
          vendor?: string | null
          warranty_expiry?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "assets_amc_contract_id_fkey"
            columns: ["amc_contract_id"]
            isOneToOne: false
            referencedRelation: "amc_contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assets_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "assets_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assets_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          created_at: string
          entity_id: string
          entity_type: string
          id: string
          ip_address: string | null
          new_values: Json | null
          old_values: Json | null
          performed_by_role: string | null
          session_id: string | null
          severity: string | null
          tenant_id: string
          user_agent: string | null
          user_id: string
        }
        Insert: {
          action: string
          created_at?: string
          entity_id: string
          entity_type: string
          id?: string
          ip_address?: string | null
          new_values?: Json | null
          old_values?: Json | null
          performed_by_role?: string | null
          session_id?: string | null
          severity?: string | null
          tenant_id?: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          action?: string
          created_at?: string
          entity_id?: string
          entity_type?: string
          id?: string
          ip_address?: string | null
          new_values?: Json | null
          old_values?: Json | null
          performed_by_role?: string | null
          session_id?: string | null
          severity?: string | null
          tenant_id?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      automation_actions: {
        Row: {
          action_category: string
          action_config: Json
          action_order: number
          action_type: string
          automation_id: string
          created_at: string | null
          delay_minutes: number | null
          id: string
          stop_on_failure: boolean | null
          tenant_id: string | null
        }
        Insert: {
          action_category: string
          action_config?: Json
          action_order?: number
          action_type: string
          automation_id: string
          created_at?: string | null
          delay_minutes?: number | null
          id?: string
          stop_on_failure?: boolean | null
          tenant_id?: string | null
        }
        Update: {
          action_category?: string
          action_config?: Json
          action_order?: number
          action_type?: string
          automation_id?: string
          created_at?: string | null
          delay_minutes?: number | null
          id?: string
          stop_on_failure?: boolean | null
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "automation_actions_automation_id_fkey"
            columns: ["automation_id"]
            isOneToOne: false
            referencedRelation: "automations"
            referencedColumns: ["id"]
          },
        ]
      }
      automation_conditions: {
        Row: {
          automation_id: string
          condition_group: number | null
          created_at: string | null
          field_path: string
          id: string
          logic_operator: string | null
          operator: string
          tenant_id: string | null
          value: Json
        }
        Insert: {
          automation_id: string
          condition_group?: number | null
          created_at?: string | null
          field_path: string
          id?: string
          logic_operator?: string | null
          operator: string
          tenant_id?: string | null
          value: Json
        }
        Update: {
          automation_id?: string
          condition_group?: number | null
          created_at?: string | null
          field_path?: string
          id?: string
          logic_operator?: string | null
          operator?: string
          tenant_id?: string | null
          value?: Json
        }
        Relationships: [
          {
            foreignKeyName: "automation_conditions_automation_id_fkey"
            columns: ["automation_id"]
            isOneToOne: false
            referencedRelation: "automations"
            referencedColumns: ["id"]
          },
        ]
      }
      automation_conflicts: {
        Row: {
          automation_a_id: string | null
          automation_b_id: string | null
          conflict_type: string
          created_at: string | null
          id: string
          resolution: string
          resolved_by: string | null
          tenant_id: string | null
        }
        Insert: {
          automation_a_id?: string | null
          automation_b_id?: string | null
          conflict_type: string
          created_at?: string | null
          id?: string
          resolution: string
          resolved_by?: string | null
          tenant_id?: string | null
        }
        Update: {
          automation_a_id?: string | null
          automation_b_id?: string | null
          conflict_type?: string
          created_at?: string | null
          id?: string
          resolution?: string
          resolved_by?: string | null
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "automation_conflicts_automation_a_id_fkey"
            columns: ["automation_a_id"]
            isOneToOne: false
            referencedRelation: "automations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automation_conflicts_automation_b_id_fkey"
            columns: ["automation_b_id"]
            isOneToOne: false
            referencedRelation: "automations"
            referencedColumns: ["id"]
          },
        ]
      }
      automation_executions: {
        Row: {
          actions_executed: Json | null
          affected_user_id: string | null
          automation_id: string | null
          automation_name: string
          conditions_result: Json | null
          created_at: string | null
          entity_id: string
          entity_type: string
          error_message: string | null
          executed_by: string | null
          execution_time_ms: number | null
          id: string
          status: string
          tenant_id: string | null
          trigger_event: string
        }
        Insert: {
          actions_executed?: Json | null
          affected_user_id?: string | null
          automation_id?: string | null
          automation_name: string
          conditions_result?: Json | null
          created_at?: string | null
          entity_id: string
          entity_type: string
          error_message?: string | null
          executed_by?: string | null
          execution_time_ms?: number | null
          id?: string
          status: string
          tenant_id?: string | null
          trigger_event: string
        }
        Update: {
          actions_executed?: Json | null
          affected_user_id?: string | null
          automation_id?: string | null
          automation_name?: string
          conditions_result?: Json | null
          created_at?: string | null
          entity_id?: string
          entity_type?: string
          error_message?: string | null
          executed_by?: string | null
          execution_time_ms?: number | null
          id?: string
          status?: string
          tenant_id?: string | null
          trigger_event?: string
        }
        Relationships: [
          {
            foreignKeyName: "automation_executions_automation_id_fkey"
            columns: ["automation_id"]
            isOneToOne: false
            referencedRelation: "automations"
            referencedColumns: ["id"]
          },
        ]
      }
      automation_templates: {
        Row: {
          actions_config: Json
          category: string
          conditions_config: Json
          created_at: string | null
          description: string | null
          id: string
          is_system: boolean | null
          module: string
          name: string
          trigger_config: Json
          usage_count: number | null
        }
        Insert: {
          actions_config: Json
          category: string
          conditions_config?: Json
          created_at?: string | null
          description?: string | null
          id?: string
          is_system?: boolean | null
          module: string
          name: string
          trigger_config: Json
          usage_count?: number | null
        }
        Update: {
          actions_config?: Json
          category?: string
          conditions_config?: Json
          created_at?: string | null
          description?: string | null
          id?: string
          is_system?: boolean | null
          module?: string
          name?: string
          trigger_config?: Json
          usage_count?: number | null
        }
        Relationships: []
      }
      automation_triggers: {
        Row: {
          automation_id: string
          created_at: string | null
          id: string
          tenant_id: string | null
          trigger_config: Json | null
          trigger_event: string
          trigger_type: string
        }
        Insert: {
          automation_id: string
          created_at?: string | null
          id?: string
          tenant_id?: string | null
          trigger_config?: Json | null
          trigger_event: string
          trigger_type: string
        }
        Update: {
          automation_id?: string
          created_at?: string | null
          id?: string
          tenant_id?: string | null
          trigger_config?: Json | null
          trigger_event?: string
          trigger_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "automation_triggers_automation_id_fkey"
            columns: ["automation_id"]
            isOneToOne: false
            referencedRelation: "automations"
            referencedColumns: ["id"]
          },
        ]
      }
      automations: {
        Row: {
          created_at: string | null
          created_by: string
          daily_limit: number | null
          description: string | null
          executions_today: number | null
          id: string
          is_template: boolean | null
          last_executed_at: string | null
          module: string
          name: string
          priority: string
          scope: string
          scope_id: string | null
          status: string
          template_id: string | null
          tenant_id: string | null
          updated_at: string | null
          updated_by: string | null
        }
        Insert: {
          created_at?: string | null
          created_by: string
          daily_limit?: number | null
          description?: string | null
          executions_today?: number | null
          id?: string
          is_template?: boolean | null
          last_executed_at?: string | null
          module: string
          name: string
          priority?: string
          scope?: string
          scope_id?: string | null
          status?: string
          template_id?: string | null
          tenant_id?: string | null
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string
          daily_limit?: number | null
          description?: string | null
          executions_today?: number | null
          id?: string
          is_template?: boolean | null
          last_executed_at?: string | null
          module?: string
          name?: string
          priority?: string
          scope?: string
          scope_id?: string | null
          status?: string
          template_id?: string | null
          tenant_id?: string | null
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "automations_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "automations"
            referencedColumns: ["id"]
          },
        ]
      }
      background_jobs: {
        Row: {
          attempts: number | null
          completed_at: string | null
          created_at: string
          error_message: string | null
          id: string
          job_type: string
          max_attempts: number | null
          payload: Json
          priority: number | null
          scheduled_at: string | null
          started_at: string | null
          status: string
          tenant_id: string | null
          updated_at: string
        }
        Insert: {
          attempts?: number | null
          completed_at?: string | null
          created_at?: string
          error_message?: string | null
          id?: string
          job_type: string
          max_attempts?: number | null
          payload?: Json
          priority?: number | null
          scheduled_at?: string | null
          started_at?: string | null
          status?: string
          tenant_id?: string | null
          updated_at?: string
        }
        Update: {
          attempts?: number | null
          completed_at?: string | null
          created_at?: string
          error_message?: string | null
          id?: string
          job_type?: string
          max_attempts?: number | null
          payload?: Json
          priority?: number | null
          scheduled_at?: string | null
          started_at?: string | null
          status?: string
          tenant_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      backup_jobs: {
        Row: {
          backup_type: Database["public"]["Enums"]["backup_type"]
          completed_at: string | null
          created_at: string | null
          created_by: string | null
          error_message: string | null
          expires_at: string | null
          file_name: string | null
          file_size_bytes: number | null
          file_url: string | null
          id: string
          include_audit_logs: boolean | null
          modules_included: Json | null
          started_at: string | null
          status: Database["public"]["Enums"]["backup_status"]
          tenant_id: string | null
          updated_at: string | null
        }
        Insert: {
          backup_type?: Database["public"]["Enums"]["backup_type"]
          completed_at?: string | null
          created_at?: string | null
          created_by?: string | null
          error_message?: string | null
          expires_at?: string | null
          file_name?: string | null
          file_size_bytes?: number | null
          file_url?: string | null
          id?: string
          include_audit_logs?: boolean | null
          modules_included?: Json | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["backup_status"]
          tenant_id?: string | null
          updated_at?: string | null
        }
        Update: {
          backup_type?: Database["public"]["Enums"]["backup_type"]
          completed_at?: string | null
          created_at?: string | null
          created_by?: string | null
          error_message?: string | null
          expires_at?: string | null
          file_name?: string | null
          file_size_bytes?: number | null
          file_url?: string | null
          id?: string
          include_audit_logs?: boolean | null
          modules_included?: Json | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["backup_status"]
          tenant_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "backup_jobs_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "backup_jobs_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      backup_schedules: {
        Row: {
          created_at: string | null
          created_by: string | null
          id: string
          include_audit_logs: boolean | null
          is_enabled: boolean | null
          last_run_at: string | null
          next_run_at: string | null
          retention_days: number | null
          schedule_type: string
          tenant_id: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          id?: string
          include_audit_logs?: boolean | null
          is_enabled?: boolean | null
          last_run_at?: string | null
          next_run_at?: string | null
          retention_days?: number | null
          schedule_type: string
          tenant_id?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          id?: string
          include_audit_logs?: boolean | null
          is_enabled?: boolean | null
          last_run_at?: string | null
          next_run_at?: string | null
          retention_days?: number | null
          schedule_type?: string
          tenant_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "backup_schedules_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "backup_schedules_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      badges: {
        Row: {
          badge_type: Database["public"]["Enums"]["badge_type"]
          created_at: string | null
          criteria: Json | null
          description: string | null
          icon_url: string | null
          id: string
          is_active: boolean | null
          name: string
          points_value: number | null
          tenant_id: string
          updated_at: string | null
        }
        Insert: {
          badge_type: Database["public"]["Enums"]["badge_type"]
          created_at?: string | null
          criteria?: Json | null
          description?: string | null
          icon_url?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          points_value?: number | null
          tenant_id?: string
          updated_at?: string | null
        }
        Update: {
          badge_type?: Database["public"]["Enums"]["badge_type"]
          created_at?: string | null
          criteria?: Json | null
          description?: string | null
          icon_url?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          points_value?: number | null
          tenant_id?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      billing_sop_checklist: {
        Row: {
          closure_id: string | null
          created_at: string | null
          deal_financially_closed: boolean | null
          deal_financially_closed_at: string | null
          deal_financially_closed_by: string | null
          id: string
          invoice_generated: boolean | null
          invoice_generated_at: string | null
          invoice_status_updated: boolean | null
          invoice_status_updated_at: string | null
          invoice_status_updated_by: string | null
          invoice_system: string | null
          notes: string | null
          payment_amount: number | null
          payment_collected: boolean | null
          payment_collected_at: string | null
          proforma_issued: boolean | null
          proforma_issued_at: string | null
          proforma_issued_by: string | null
          quotation_approved: boolean | null
          quotation_approved_at: string | null
          quotation_approved_by: string | null
          tenant_id: string | null
          updated_at: string | null
        }
        Insert: {
          closure_id?: string | null
          created_at?: string | null
          deal_financially_closed?: boolean | null
          deal_financially_closed_at?: string | null
          deal_financially_closed_by?: string | null
          id?: string
          invoice_generated?: boolean | null
          invoice_generated_at?: string | null
          invoice_status_updated?: boolean | null
          invoice_status_updated_at?: string | null
          invoice_status_updated_by?: string | null
          invoice_system?: string | null
          notes?: string | null
          payment_amount?: number | null
          payment_collected?: boolean | null
          payment_collected_at?: string | null
          proforma_issued?: boolean | null
          proforma_issued_at?: string | null
          proforma_issued_by?: string | null
          quotation_approved?: boolean | null
          quotation_approved_at?: string | null
          quotation_approved_by?: string | null
          tenant_id?: string | null
          updated_at?: string | null
        }
        Update: {
          closure_id?: string | null
          created_at?: string | null
          deal_financially_closed?: boolean | null
          deal_financially_closed_at?: string | null
          deal_financially_closed_by?: string | null
          id?: string
          invoice_generated?: boolean | null
          invoice_generated_at?: string | null
          invoice_status_updated?: boolean | null
          invoice_status_updated_at?: string | null
          invoice_status_updated_by?: string | null
          invoice_system?: string | null
          notes?: string | null
          payment_amount?: number | null
          payment_collected?: boolean | null
          payment_collected_at?: string | null
          proforma_issued?: boolean | null
          proforma_issued_at?: string | null
          proforma_issued_by?: string | null
          quotation_approved?: boolean | null
          quotation_approved_at?: string | null
          quotation_approved_by?: string | null
          tenant_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "billing_sop_checklist_closure_id_fkey"
            columns: ["closure_id"]
            isOneToOne: true
            referencedRelation: "closures"
            referencedColumns: ["id"]
          },
        ]
      }
      branch_incentive_rules: {
        Row: {
          base_plan_id: string | null
          branch_id: string
          created_at: string | null
          created_by: string | null
          id: string
          is_active: boolean | null
          max_incentive_cap: number | null
          override_slabs: Json | null
          override_targets: Json | null
          team_incentive_enabled: boolean | null
          team_incentive_pool_percentage: number | null
          tenant_id: string
          updated_at: string | null
        }
        Insert: {
          base_plan_id?: string | null
          branch_id: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          is_active?: boolean | null
          max_incentive_cap?: number | null
          override_slabs?: Json | null
          override_targets?: Json | null
          team_incentive_enabled?: boolean | null
          team_incentive_pool_percentage?: number | null
          tenant_id?: string
          updated_at?: string | null
        }
        Update: {
          base_plan_id?: string | null
          branch_id?: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          is_active?: boolean | null
          max_incentive_cap?: number | null
          override_slabs?: Json | null
          override_targets?: Json | null
          team_incentive_enabled?: boolean | null
          team_incentive_pool_percentage?: number | null
          tenant_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "branch_incentive_rules_base_plan_id_fkey"
            columns: ["base_plan_id"]
            isOneToOne: false
            referencedRelation: "enterprise_incentive_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "branch_incentive_rules_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: true
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "branch_incentive_rules_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: true
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["branch_id"]
          },
          {
            foreignKeyName: "branch_incentive_rules_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "branch_incentive_rules_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      branches: {
        Row: {
          address: string | null
          city: string
          company_id: string
          created_at: string
          id: string
          is_active: boolean | null
          name: string
          tenant_id: string
          updated_at: string
        }
        Insert: {
          address?: string | null
          city: string
          company_id: string
          created_at?: string
          id?: string
          is_active?: boolean | null
          name: string
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          city?: string
          company_id?: string
          created_at?: string
          id?: string
          is_active?: boolean | null
          name?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "branches_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      bulk_edit_audit: {
        Row: {
          created_at: string | null
          entity_ids: string[]
          entity_type: string
          field_changed: string
          id: string
          new_value: string
          old_values: Json | null
          record_count: number
          tenant_id: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          entity_ids: string[]
          entity_type: string
          field_changed: string
          id?: string
          new_value: string
          old_values?: Json | null
          record_count: number
          tenant_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          entity_ids?: string[]
          entity_type?: string
          field_changed?: string
          id?: string
          new_value?: string
          old_values?: Json | null
          record_count?: number
          tenant_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
      bulk_operation_logs: {
        Row: {
          completed_at: string | null
          created_at: string
          error_summary: Json | null
          failed_records: number
          id: string
          job_id: string | null
          operation_type: string
          processed_records: number
          started_at: string | null
          status: string
          success_records: number
          tenant_id: string
          total_records: number
          user_id: string | null
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          error_summary?: Json | null
          failed_records?: number
          id?: string
          job_id?: string | null
          operation_type: string
          processed_records?: number
          started_at?: string | null
          status?: string
          success_records?: number
          tenant_id: string
          total_records?: number
          user_id?: string | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          error_summary?: Json | null
          failed_records?: number
          id?: string
          job_id?: string | null
          operation_type?: string
          processed_records?: number
          started_at?: string | null
          status?: string
          success_records?: number
          tenant_id?: string
          total_records?: number
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bulk_operation_logs_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "background_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      call_lists: {
        Row: {
          assigned_team_id: string | null
          assigned_to: string | null
          called_count: number
          converted_count: number
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_active: boolean
          list_name: string
          max_call_attempts: number
          priority: Database["public"]["Enums"]["call_list_priority"]
          tenant_id: string
          total_prospects: number
          updated_at: string
        }
        Insert: {
          assigned_team_id?: string | null
          assigned_to?: string | null
          called_count?: number
          converted_count?: number
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          list_name: string
          max_call_attempts?: number
          priority?: Database["public"]["Enums"]["call_list_priority"]
          tenant_id?: string
          total_prospects?: number
          updated_at?: string
        }
        Update: {
          assigned_team_id?: string | null
          assigned_to?: string | null
          called_count?: number
          converted_count?: number
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          list_name?: string
          max_call_attempts?: number
          priority?: Database["public"]["Enums"]["call_list_priority"]
          tenant_id?: string
          total_prospects?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "call_lists_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "call_lists_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_lists_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "call_lists_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      call_logs: {
        Row: {
          caller_id: string
          closure_id: string | null
          created_at: string
          duration_seconds: number | null
          end_time: string | null
          id: string
          lead_id: string | null
          receiver_id: string
          room_id: string | null
          start_time: string | null
          status: string
          tenant_id: string | null
        }
        Insert: {
          caller_id: string
          closure_id?: string | null
          created_at?: string
          duration_seconds?: number | null
          end_time?: string | null
          id?: string
          lead_id?: string | null
          receiver_id: string
          room_id?: string | null
          start_time?: string | null
          status?: string
          tenant_id?: string | null
        }
        Update: {
          caller_id?: string
          closure_id?: string | null
          created_at?: string
          duration_seconds?: number | null
          end_time?: string | null
          id?: string
          lead_id?: string | null
          receiver_id?: string
          room_id?: string | null
          start_time?: string | null
          status?: string
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "call_logs_closure_id_fkey"
            columns: ["closure_id"]
            isOneToOne: false
            referencedRelation: "closures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_logs_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_logs_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "chat_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      captcha_settings: {
        Row: {
          always_show: boolean | null
          created_at: string | null
          enable_on_forgot_password: boolean | null
          enable_on_invite_accept: boolean | null
          enable_on_login: boolean | null
          failed_attempts_threshold: number | null
          id: string
          is_enabled: boolean | null
          provider: string | null
          secret_key_encrypted: string | null
          site_key: string | null
          tenant_id: string | null
          updated_at: string | null
        }
        Insert: {
          always_show?: boolean | null
          created_at?: string | null
          enable_on_forgot_password?: boolean | null
          enable_on_invite_accept?: boolean | null
          enable_on_login?: boolean | null
          failed_attempts_threshold?: number | null
          id?: string
          is_enabled?: boolean | null
          provider?: string | null
          secret_key_encrypted?: string | null
          site_key?: string | null
          tenant_id?: string | null
          updated_at?: string | null
        }
        Update: {
          always_show?: boolean | null
          created_at?: string | null
          enable_on_forgot_password?: boolean | null
          enable_on_invite_accept?: boolean | null
          enable_on_login?: boolean | null
          failed_attempts_threshold?: number | null
          id?: string
          is_enabled?: boolean | null
          provider?: string | null
          secret_key_encrypted?: string | null
          site_key?: string | null
          tenant_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      chat_actions: {
        Row: {
          action_data: Json | null
          action_type: string
          created_at: string | null
          created_by: string
          id: string
          message_id: string | null
          room_id: string
          tenant_id: string | null
        }
        Insert: {
          action_data?: Json | null
          action_type: string
          created_at?: string | null
          created_by: string
          id?: string
          message_id?: string | null
          room_id: string
          tenant_id?: string | null
        }
        Update: {
          action_data?: Json | null
          action_type?: string
          created_at?: string | null
          created_by?: string
          id?: string
          message_id?: string | null
          room_id?: string
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chat_actions_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "chat_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_actions_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "chat_rooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_actions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_ai_summaries: {
        Row: {
          action_items: Json | null
          confidence_score: number | null
          content: string
          created_at: string | null
          generated_at: string | null
          generated_by: string | null
          id: string
          last_message_id: string | null
          message_count: number | null
          room_id: string
          sentiment: string | null
          summary_type: string
          tenant_id: string | null
        }
        Insert: {
          action_items?: Json | null
          confidence_score?: number | null
          content: string
          created_at?: string | null
          generated_at?: string | null
          generated_by?: string | null
          id?: string
          last_message_id?: string | null
          message_count?: number | null
          room_id: string
          sentiment?: string | null
          summary_type?: string
          tenant_id?: string | null
        }
        Update: {
          action_items?: Json | null
          confidence_score?: number | null
          content?: string
          created_at?: string | null
          generated_at?: string | null
          generated_by?: string | null
          id?: string
          last_message_id?: string | null
          message_count?: number | null
          room_id?: string
          sentiment?: string | null
          summary_type?: string
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chat_ai_summaries_last_message_id_fkey"
            columns: ["last_message_id"]
            isOneToOne: false
            referencedRelation: "chat_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_ai_summaries_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "chat_rooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_ai_summaries_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_attachments: {
        Row: {
          created_at: string | null
          file_name: string
          file_size: number | null
          file_type: string | null
          file_url: string
          id: string
          message_id: string
          room_id: string
          tenant_id: string | null
          uploaded_by: string
        }
        Insert: {
          created_at?: string | null
          file_name: string
          file_size?: number | null
          file_type?: string | null
          file_url: string
          id?: string
          message_id: string
          room_id: string
          tenant_id?: string | null
          uploaded_by: string
        }
        Update: {
          created_at?: string | null
          file_name?: string
          file_size?: number | null
          file_type?: string | null
          file_url?: string
          id?: string
          message_id?: string
          room_id?: string
          tenant_id?: string | null
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_attachments_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "chat_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_attachments_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "chat_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_audit_log: {
        Row: {
          action_type: string
          actor_id: string
          created_at: string | null
          details: Json | null
          id: string
          ip_address: string | null
          message_id: string | null
          room_id: string | null
          tenant_id: string | null
        }
        Insert: {
          action_type: string
          actor_id: string
          created_at?: string | null
          details?: Json | null
          id?: string
          ip_address?: string | null
          message_id?: string | null
          room_id?: string | null
          tenant_id?: string | null
        }
        Update: {
          action_type?: string
          actor_id?: string
          created_at?: string | null
          details?: Json | null
          id?: string
          ip_address?: string | null
          message_id?: string | null
          room_id?: string | null
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chat_audit_log_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "chat_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_mentions: {
        Row: {
          created_at: string | null
          id: string
          is_read: boolean | null
          mentioned_by: string
          mentioned_user_id: string
          message_id: string
          room_id: string
          tenant_id: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          mentioned_by: string
          mentioned_user_id: string
          message_id: string
          room_id: string
          tenant_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          mentioned_by?: string
          mentioned_user_id?: string
          message_id?: string
          room_id?: string
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chat_mentions_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "chat_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_mentions_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "chat_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_messages: {
        Row: {
          content: string
          created_at: string
          file_name: string | null
          file_url: string | null
          id: string
          is_ai_response: boolean | null
          is_internal: boolean | null
          message_type: string
          metadata: Json | null
          read_by: string[] | null
          room_id: string
          sender_id: string
          tenant_id: string | null
          updated_at: string
        }
        Insert: {
          content: string
          created_at?: string
          file_name?: string | null
          file_url?: string | null
          id?: string
          is_ai_response?: boolean | null
          is_internal?: boolean | null
          message_type?: string
          metadata?: Json | null
          read_by?: string[] | null
          room_id: string
          sender_id: string
          tenant_id?: string | null
          updated_at?: string
        }
        Update: {
          content?: string
          created_at?: string
          file_name?: string | null
          file_url?: string | null
          id?: string
          is_ai_response?: boolean | null
          is_internal?: boolean | null
          message_type?: string
          metadata?: Json | null
          read_by?: string[] | null
          room_id?: string
          sender_id?: string
          tenant_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "chat_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_notification_prefs: {
        Row: {
          actions_created: boolean | null
          client_replies: boolean | null
          created_at: string | null
          id: string
          mentions: boolean | null
          new_message: boolean | null
          tenant_id: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          actions_created?: boolean | null
          client_replies?: boolean | null
          created_at?: string | null
          id?: string
          mentions?: boolean | null
          new_message?: boolean | null
          tenant_id?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          actions_created?: boolean | null
          client_replies?: boolean | null
          created_at?: string | null
          id?: string
          mentions?: boolean | null
          new_message?: boolean | null
          tenant_id?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      chat_participants: {
        Row: {
          id: string
          is_admin: boolean | null
          joined_at: string
          last_read_at: string | null
          room_id: string
          tenant_id: string | null
          user_id: string
        }
        Insert: {
          id?: string
          is_admin?: boolean | null
          joined_at?: string
          last_read_at?: string | null
          room_id: string
          tenant_id?: string | null
          user_id: string
        }
        Update: {
          id?: string
          is_admin?: boolean | null
          joined_at?: string
          last_read_at?: string | null
          room_id?: string
          tenant_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_participants_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "chat_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_rooms: {
        Row: {
          client_id: string | null
          closure_id: string | null
          created_at: string
          created_by: string
          delivery_id: string | null
          id: string
          is_active: boolean | null
          lead_id: string | null
          name: string | null
          prospect_id: string | null
          room_type: string
          task_id: string | null
          tenant_id: string | null
          ticket_id: string | null
          updated_at: string
        }
        Insert: {
          client_id?: string | null
          closure_id?: string | null
          created_at?: string
          created_by: string
          delivery_id?: string | null
          id?: string
          is_active?: boolean | null
          lead_id?: string | null
          name?: string | null
          prospect_id?: string | null
          room_type?: string
          task_id?: string | null
          tenant_id?: string | null
          ticket_id?: string | null
          updated_at?: string
        }
        Update: {
          client_id?: string | null
          closure_id?: string | null
          created_at?: string
          created_by?: string
          delivery_id?: string | null
          id?: string
          is_active?: boolean | null
          lead_id?: string | null
          name?: string | null
          prospect_id?: string | null
          room_type?: string
          task_id?: string | null
          tenant_id?: string | null
          ticket_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_rooms_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_rooms_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_client_lifetime_value"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "chat_rooms_closure_id_fkey"
            columns: ["closure_id"]
            isOneToOne: false
            referencedRelation: "closures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_rooms_delivery_id_fkey"
            columns: ["delivery_id"]
            isOneToOne: false
            referencedRelation: "delivery_sla"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_rooms_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_rooms_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "ai_prospects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_rooms_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_rooms_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "support_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      checkout_sessions: {
        Row: {
          addon_total: number
          admin_email: string
          admin_name: string
          base_price: number
          company_domain: string
          company_name: string
          country_code: string
          created_at: string
          currency: string
          expires_at: string
          grand_total: number
          id: string
          metadata: Json | null
          payment_gateway: string
          payment_intent_id: string | null
          payment_status: string
          plan_type: string
          selected_addons: Json
          session_id: string
          tenant_id: string | null
          updated_at: string
          user_count: number
        }
        Insert: {
          addon_total?: number
          admin_email: string
          admin_name: string
          base_price: number
          company_domain: string
          company_name: string
          country_code: string
          created_at?: string
          currency: string
          expires_at?: string
          grand_total: number
          id?: string
          metadata?: Json | null
          payment_gateway: string
          payment_intent_id?: string | null
          payment_status?: string
          plan_type?: string
          selected_addons?: Json
          session_id: string
          tenant_id?: string | null
          updated_at?: string
          user_count?: number
        }
        Update: {
          addon_total?: number
          admin_email?: string
          admin_name?: string
          base_price?: number
          company_domain?: string
          company_name?: string
          country_code?: string
          created_at?: string
          currency?: string
          expires_at?: string
          grand_total?: number
          id?: string
          metadata?: Json | null
          payment_gateway?: string
          payment_intent_id?: string | null
          payment_status?: string
          plan_type?: string
          selected_addons?: Json
          session_id?: string
          tenant_id?: string | null
          updated_at?: string
          user_count?: number
        }
        Relationships: []
      }
      chrome_extension_logs: {
        Row: {
          action: string
          created_at: string | null
          id: string
          metadata: Json | null
          tenant_id: string | null
          user_id: string
        }
        Insert: {
          action: string
          created_at?: string | null
          id?: string
          metadata?: Json | null
          tenant_id?: string | null
          user_id: string
        }
        Update: {
          action?: string
          created_at?: string | null
          id?: string
          metadata?: Json | null
          tenant_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
      chrome_extension_settings: {
        Row: {
          ai_enabled: boolean | null
          allowed_roles: string[] | null
          created_at: string | null
          daily_capture_limit: number | null
          id: string
          is_enabled: boolean | null
          tenant_id: string
          updated_at: string | null
        }
        Insert: {
          ai_enabled?: boolean | null
          allowed_roles?: string[] | null
          created_at?: string | null
          daily_capture_limit?: number | null
          id?: string
          is_enabled?: boolean | null
          tenant_id: string
          updated_at?: string | null
        }
        Update: {
          ai_enabled?: boolean | null
          allowed_roles?: string[] | null
          created_at?: string | null
          daily_capture_limit?: number | null
          id?: string
          is_enabled?: boolean | null
          tenant_id?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      cities_master: {
        Row: {
          city_name: string
          country_id: string
          display_order: number | null
          id: string
          is_major: boolean
          latitude: number | null
          longitude: number | null
          state: string | null
        }
        Insert: {
          city_name: string
          country_id: string
          display_order?: number | null
          id?: string
          is_major?: boolean
          latitude?: number | null
          longitude?: number | null
          state?: string | null
        }
        Update: {
          city_name?: string
          country_id?: string
          display_order?: number | null
          id?: string
          is_major?: boolean
          latitude?: number | null
          longitude?: number | null
          state?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cities_master_country_id_fkey"
            columns: ["country_id"]
            isOneToOne: false
            referencedRelation: "countries_master"
            referencedColumns: ["id"]
          },
        ]
      }
      client_ai_recommendations: {
        Row: {
          action_notes: string | null
          actioned_at: string | null
          actioned_by: string | null
          client_id: string
          confidence_score: number | null
          created_at: string | null
          expected_revenue_max: number | null
          expected_revenue_min: number | null
          expires_at: string | null
          generated_at: string | null
          id: string
          input_signals: Json | null
          reasoning: string | null
          recommendation_type: string
          recommended_package: string | null
          recommended_service_id: string | null
          status: string | null
          tenant_id: string | null
          updated_at: string | null
        }
        Insert: {
          action_notes?: string | null
          actioned_at?: string | null
          actioned_by?: string | null
          client_id: string
          confidence_score?: number | null
          created_at?: string | null
          expected_revenue_max?: number | null
          expected_revenue_min?: number | null
          expires_at?: string | null
          generated_at?: string | null
          id?: string
          input_signals?: Json | null
          reasoning?: string | null
          recommendation_type: string
          recommended_package?: string | null
          recommended_service_id?: string | null
          status?: string | null
          tenant_id?: string | null
          updated_at?: string | null
        }
        Update: {
          action_notes?: string | null
          actioned_at?: string | null
          actioned_by?: string | null
          client_id?: string
          confidence_score?: number | null
          created_at?: string | null
          expected_revenue_max?: number | null
          expected_revenue_min?: number | null
          expires_at?: string | null
          generated_at?: string | null
          id?: string
          input_signals?: Json | null
          reasoning?: string | null
          recommendation_type?: string
          recommended_package?: string | null
          recommended_service_id?: string | null
          status?: string | null
          tenant_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "client_ai_recommendations_actioned_by_fkey"
            columns: ["actioned_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "client_ai_recommendations_actioned_by_fkey"
            columns: ["actioned_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_ai_recommendations_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_ai_recommendations_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_client_lifetime_value"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "client_ai_recommendations_recommended_service_id_fkey"
            columns: ["recommended_service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      client_contacts: {
        Row: {
          client_id: string
          contact_name: string
          created_at: string | null
          email: string | null
          id: string
          is_active: boolean | null
          is_decision_maker: boolean | null
          is_primary: boolean | null
          last_call_date: string | null
          last_meeting_date: string | null
          mobile: string | null
          notes: string | null
          role_title: string | null
          tenant_id: string | null
          total_interactions: number | null
          updated_at: string | null
        }
        Insert: {
          client_id: string
          contact_name: string
          created_at?: string | null
          email?: string | null
          id?: string
          is_active?: boolean | null
          is_decision_maker?: boolean | null
          is_primary?: boolean | null
          last_call_date?: string | null
          last_meeting_date?: string | null
          mobile?: string | null
          notes?: string | null
          role_title?: string | null
          tenant_id?: string | null
          total_interactions?: number | null
          updated_at?: string | null
        }
        Update: {
          client_id?: string
          contact_name?: string
          created_at?: string | null
          email?: string | null
          id?: string
          is_active?: boolean | null
          is_decision_maker?: boolean | null
          is_primary?: boolean | null
          last_call_date?: string | null
          last_meeting_date?: string | null
          mobile?: string | null
          notes?: string | null
          role_title?: string | null
          tenant_id?: string | null
          total_interactions?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "client_contacts_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_contacts_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_client_lifetime_value"
            referencedColumns: ["client_id"]
          },
        ]
      }
      client_data_audit_log: {
        Row: {
          change_reason: string | null
          change_source: string
          change_type: string
          changed_by: string
          client_id: string
          created_at: string
          id: string
          ip_address: string | null
          new_values: Json
          old_values: Json
          source_entity_id: string | null
          tenant_id: string | null
        }
        Insert: {
          change_reason?: string | null
          change_source: string
          change_type: string
          changed_by: string
          client_id: string
          created_at?: string
          id?: string
          ip_address?: string | null
          new_values?: Json
          old_values?: Json
          source_entity_id?: string | null
          tenant_id?: string | null
        }
        Update: {
          change_reason?: string | null
          change_source?: string
          change_type?: string
          changed_by?: string
          client_id?: string
          created_at?: string
          id?: string
          ip_address?: string | null
          new_values?: Json
          old_values?: Json
          source_entity_id?: string | null
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "client_data_audit_log_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "client_data_audit_log_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_data_audit_log_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_data_audit_log_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_client_lifetime_value"
            referencedColumns: ["client_id"]
          },
        ]
      }
      client_data_update_requests: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          client_id: string
          created_at: string
          id: string
          new_values: Json
          old_values: Json
          rejection_reason: string | null
          request_type: string
          requested_by: string | null
          source_entity_id: string | null
          source_entity_type: string
          status: string
          tenant_id: string | null
          update_scope: string
          updated_at: string
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          client_id: string
          created_at?: string
          id?: string
          new_values?: Json
          old_values?: Json
          rejection_reason?: string | null
          request_type?: string
          requested_by?: string | null
          source_entity_id?: string | null
          source_entity_type: string
          status?: string
          tenant_id?: string | null
          update_scope?: string
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          client_id?: string
          created_at?: string
          id?: string
          new_values?: Json
          old_values?: Json
          rejection_reason?: string | null
          request_type?: string
          requested_by?: string | null
          source_entity_id?: string | null
          source_entity_type?: string
          status?: string
          tenant_id?: string | null
          update_scope?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_data_update_requests_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "client_data_update_requests_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_data_update_requests_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_data_update_requests_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_client_lifetime_value"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "client_data_update_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "client_data_update_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      client_details: {
        Row: {
          business_description: string | null
          closure_id: string
          contact_address: string | null
          created_at: string
          id: string
          logo_url: string | null
          selected_template: string | null
          services_offered: string | null
          social_links: Json | null
          submitted_at: string | null
          tenant_id: string | null
          updated_at: string
        }
        Insert: {
          business_description?: string | null
          closure_id: string
          contact_address?: string | null
          created_at?: string
          id?: string
          logo_url?: string | null
          selected_template?: string | null
          services_offered?: string | null
          social_links?: Json | null
          submitted_at?: string | null
          tenant_id?: string | null
          updated_at?: string
        }
        Update: {
          business_description?: string | null
          closure_id?: string
          contact_address?: string | null
          created_at?: string
          id?: string
          logo_url?: string | null
          selected_template?: string | null
          services_offered?: string | null
          social_links?: Json | null
          submitted_at?: string | null
          tenant_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_details_closure_id_fkey"
            columns: ["closure_id"]
            isOneToOne: true
            referencedRelation: "closures"
            referencedColumns: ["id"]
          },
        ]
      }
      client_feedback: {
        Row: {
          closure_id: string
          comment: string | null
          created_at: string
          csat_rating: number | null
          feedback_token: string | null
          id: string
          nps_score: number | null
          submitted_at: string | null
          tenant_id: string | null
          updated_at: string
        }
        Insert: {
          closure_id: string
          comment?: string | null
          created_at?: string
          csat_rating?: number | null
          feedback_token?: string | null
          id?: string
          nps_score?: number | null
          submitted_at?: string | null
          tenant_id?: string | null
          updated_at?: string
        }
        Update: {
          closure_id?: string
          comment?: string | null
          created_at?: string
          csat_rating?: number | null
          feedback_token?: string | null
          id?: string
          nps_score?: number | null
          submitted_at?: string | null
          tenant_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_feedback_closure_id_fkey"
            columns: ["closure_id"]
            isOneToOne: true
            referencedRelation: "closures"
            referencedColumns: ["id"]
          },
        ]
      }
      client_merge_history: {
        Row: {
          created_at: string | null
          id: string
          is_rolled_back: boolean | null
          merge_method: string | null
          merge_reason: string | null
          merged_by: string
          merged_calls_count: number | null
          merged_deals_count: number | null
          merged_leads_count: number | null
          merged_payments_count: number | null
          primary_client_id: string
          primary_client_snapshot: Json
          rolled_back_at: string | null
          rolled_back_by: string | null
          secondary_client_id: string
          secondary_client_snapshot: Json
          tenant_id: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_rolled_back?: boolean | null
          merge_method?: string | null
          merge_reason?: string | null
          merged_by: string
          merged_calls_count?: number | null
          merged_deals_count?: number | null
          merged_leads_count?: number | null
          merged_payments_count?: number | null
          primary_client_id: string
          primary_client_snapshot: Json
          rolled_back_at?: string | null
          rolled_back_by?: string | null
          secondary_client_id: string
          secondary_client_snapshot: Json
          tenant_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          is_rolled_back?: boolean | null
          merge_method?: string | null
          merge_reason?: string | null
          merged_by?: string
          merged_calls_count?: number | null
          merged_deals_count?: number | null
          merged_leads_count?: number | null
          merged_payments_count?: number | null
          primary_client_id?: string
          primary_client_snapshot?: Json
          rolled_back_at?: string | null
          rolled_back_by?: string | null
          secondary_client_id?: string
          secondary_client_snapshot?: Json
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "client_merge_history_merged_by_fkey"
            columns: ["merged_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "client_merge_history_merged_by_fkey"
            columns: ["merged_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_merge_history_primary_client_id_fkey"
            columns: ["primary_client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_merge_history_primary_client_id_fkey"
            columns: ["primary_client_id"]
            isOneToOne: false
            referencedRelation: "v_client_lifetime_value"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "client_merge_history_rolled_back_by_fkey"
            columns: ["rolled_back_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "client_merge_history_rolled_back_by_fkey"
            columns: ["rolled_back_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      client_otp_tokens: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          identifier: string
          otp_hash: string
          verified: boolean | null
        }
        Insert: {
          created_at?: string
          expires_at: string
          id?: string
          identifier: string
          otp_hash: string
          verified?: boolean | null
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          identifier?: string
          otp_hash?: string
          verified?: boolean | null
        }
        Relationships: []
      }
      client_pricing_history: {
        Row: {
          approved_discount_percent: number | null
          client_id: string
          created_at: string | null
          currency: string | null
          deal_id: string | null
          deal_won: boolean | null
          final_deal_price: number | null
          id: string
          quotation_id: string | null
          quoted_at: string | null
          quoted_price: number
          service_id: string | null
          service_name: string
          tenant_id: string | null
        }
        Insert: {
          approved_discount_percent?: number | null
          client_id: string
          created_at?: string | null
          currency?: string | null
          deal_id?: string | null
          deal_won?: boolean | null
          final_deal_price?: number | null
          id?: string
          quotation_id?: string | null
          quoted_at?: string | null
          quoted_price: number
          service_id?: string | null
          service_name: string
          tenant_id?: string | null
        }
        Update: {
          approved_discount_percent?: number | null
          client_id?: string
          created_at?: string | null
          currency?: string | null
          deal_id?: string | null
          deal_won?: boolean | null
          final_deal_price?: number | null
          id?: string
          quotation_id?: string | null
          quoted_at?: string | null
          quoted_price?: number
          service_id?: string | null
          service_name?: string
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "client_pricing_history_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_pricing_history_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_client_lifetime_value"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "client_pricing_history_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "closures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_pricing_history_quotation_id_fkey"
            columns: ["quotation_id"]
            isOneToOne: false
            referencedRelation: "quotations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_pricing_history_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          address: string | null
          assigned_relationship_manager_id: string | null
          average_deal_size: number | null
          avg_payment_delay_days: number | null
          billing_address: Json | null
          business_name: string
          city: string | null
          client_age_months: number | null
          clv_actual: number | null
          clv_trend: string | null
          company_size: string | null
          contact_person: string | null
          country: string | null
          created_at: string | null
          deleted_at: string | null
          deleted_by: string | null
          email: string | null
          first_purchase_date: string | null
          id: string
          industry_id: string | null
          last_purchase_date: string | null
          merged_at: string | null
          merged_by: string | null
          merged_into_client_id: string | null
          mobile: string
          payment_reliability_score: number | null
          postal_code: string | null
          preferred_currency: string | null
          primary_sales_executive_id: string | null
          purchase_frequency_per_year: number | null
          state_province: string | null
          status: string | null
          tax_id: string | null
          tax_type: string | null
          tenant_id: string
          total_deals_count: number | null
          total_revenue_collected: number | null
          updated_at: string | null
          website_url: string | null
        }
        Insert: {
          address?: string | null
          assigned_relationship_manager_id?: string | null
          average_deal_size?: number | null
          avg_payment_delay_days?: number | null
          billing_address?: Json | null
          business_name: string
          city?: string | null
          client_age_months?: number | null
          clv_actual?: number | null
          clv_trend?: string | null
          company_size?: string | null
          contact_person?: string | null
          country?: string | null
          created_at?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          email?: string | null
          first_purchase_date?: string | null
          id?: string
          industry_id?: string | null
          last_purchase_date?: string | null
          merged_at?: string | null
          merged_by?: string | null
          merged_into_client_id?: string | null
          mobile: string
          payment_reliability_score?: number | null
          postal_code?: string | null
          preferred_currency?: string | null
          primary_sales_executive_id?: string | null
          purchase_frequency_per_year?: number | null
          state_province?: string | null
          status?: string | null
          tax_id?: string | null
          tax_type?: string | null
          tenant_id?: string
          total_deals_count?: number | null
          total_revenue_collected?: number | null
          updated_at?: string | null
          website_url?: string | null
        }
        Update: {
          address?: string | null
          assigned_relationship_manager_id?: string | null
          average_deal_size?: number | null
          avg_payment_delay_days?: number | null
          billing_address?: Json | null
          business_name?: string
          city?: string | null
          client_age_months?: number | null
          clv_actual?: number | null
          clv_trend?: string | null
          company_size?: string | null
          contact_person?: string | null
          country?: string | null
          created_at?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          email?: string | null
          first_purchase_date?: string | null
          id?: string
          industry_id?: string | null
          last_purchase_date?: string | null
          merged_at?: string | null
          merged_by?: string | null
          merged_into_client_id?: string | null
          mobile?: string
          payment_reliability_score?: number | null
          postal_code?: string | null
          preferred_currency?: string | null
          primary_sales_executive_id?: string | null
          purchase_frequency_per_year?: number | null
          state_province?: string | null
          status?: string | null
          tax_id?: string | null
          tax_type?: string | null
          tenant_id?: string
          total_deals_count?: number | null
          total_revenue_collected?: number | null
          updated_at?: string | null
          website_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clients_assigned_relationship_manager_id_fkey"
            columns: ["assigned_relationship_manager_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "clients_assigned_relationship_manager_id_fkey"
            columns: ["assigned_relationship_manager_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clients_industry_id_fkey"
            columns: ["industry_id"]
            isOneToOne: false
            referencedRelation: "industries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clients_merged_by_fkey"
            columns: ["merged_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "clients_merged_by_fkey"
            columns: ["merged_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clients_merged_into_client_id_fkey"
            columns: ["merged_into_client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clients_merged_into_client_id_fkey"
            columns: ["merged_into_client_id"]
            isOneToOne: false
            referencedRelation: "v_client_lifetime_value"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "clients_primary_sales_executive_id_fkey"
            columns: ["primary_sales_executive_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "clients_primary_sales_executive_id_fkey"
            columns: ["primary_sales_executive_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      closure_assignments: {
        Row: {
          assigned_at: string
          assigned_by: string | null
          closure_id: string
          id: string
          tenant_id: string | null
          user_id: string
        }
        Insert: {
          assigned_at?: string
          assigned_by?: string | null
          closure_id: string
          id?: string
          tenant_id?: string | null
          user_id: string
        }
        Update: {
          assigned_at?: string
          assigned_by?: string | null
          closure_id?: string
          id?: string
          tenant_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "closure_assignments_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "closure_assignments_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "closure_assignments_closure_id_fkey"
            columns: ["closure_id"]
            isOneToOne: false
            referencedRelation: "closures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "closure_assignments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "closure_assignments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      closures: {
        Row: {
          ai_confidence_score: number | null
          ai_version: string | null
          amount: number
          approval_required: boolean | null
          archived_at: string | null
          archived_by: string | null
          branch_id: string | null
          business_name: string
          client_email: string | null
          client_id: string | null
          created_at: string
          created_by: string | null
          currency: string | null
          current_stage_id: string | null
          deal_lost_reason: string | null
          deal_margin: number | null
          deal_number: number
          deal_probability: number | null
          deleted_at: string | null
          deleted_by: string | null
          delivery_owner_id: string | null
          has_partial_payment: boolean | null
          id: string
          industry_id: string | null
          internal_referrer_id: string | null
          is_ai_generated: boolean | null
          is_archived: boolean | null
          is_locked: boolean | null
          last_sync_error: string | null
          last_updated_by: string | null
          lead_id: string | null
          locked_at: string | null
          locked_reason: string | null
          manually_reviewed: boolean | null
          mobile: string
          negotiation_notes: string | null
          payment_mode: Database["public"]["Enums"]["payment_mode"] | null
          payment_status: Database["public"]["Enums"]["payment_status"]
          reference_company: string | null
          reference_email: string | null
          reference_mobile: string | null
          reference_name: string | null
          reference_notes: string | null
          reference_type: string | null
          referral_source_id: string | null
          referral_type: string | null
          remarks: string | null
          sales_executive_id: string
          secondary_user_access: string | null
          secondary_user_id: string | null
          selected_services: string[] | null
          source_channel_detail: string | null
          status_reason: string | null
          sync_status: string | null
          tenant_id: string
          updated_at: string
          website_url: string | null
          wrong_commitment: boolean | null
        }
        Insert: {
          ai_confidence_score?: number | null
          ai_version?: string | null
          amount: number
          approval_required?: boolean | null
          archived_at?: string | null
          archived_by?: string | null
          branch_id?: string | null
          business_name: string
          client_email?: string | null
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string | null
          current_stage_id?: string | null
          deal_lost_reason?: string | null
          deal_margin?: number | null
          deal_number?: number
          deal_probability?: number | null
          deleted_at?: string | null
          deleted_by?: string | null
          delivery_owner_id?: string | null
          has_partial_payment?: boolean | null
          id?: string
          industry_id?: string | null
          internal_referrer_id?: string | null
          is_ai_generated?: boolean | null
          is_archived?: boolean | null
          is_locked?: boolean | null
          last_sync_error?: string | null
          last_updated_by?: string | null
          lead_id?: string | null
          locked_at?: string | null
          locked_reason?: string | null
          manually_reviewed?: boolean | null
          mobile: string
          negotiation_notes?: string | null
          payment_mode?: Database["public"]["Enums"]["payment_mode"] | null
          payment_status?: Database["public"]["Enums"]["payment_status"]
          reference_company?: string | null
          reference_email?: string | null
          reference_mobile?: string | null
          reference_name?: string | null
          reference_notes?: string | null
          reference_type?: string | null
          referral_source_id?: string | null
          referral_type?: string | null
          remarks?: string | null
          sales_executive_id: string
          secondary_user_access?: string | null
          secondary_user_id?: string | null
          selected_services?: string[] | null
          source_channel_detail?: string | null
          status_reason?: string | null
          sync_status?: string | null
          tenant_id?: string
          updated_at?: string
          website_url?: string | null
          wrong_commitment?: boolean | null
        }
        Update: {
          ai_confidence_score?: number | null
          ai_version?: string | null
          amount?: number
          approval_required?: boolean | null
          archived_at?: string | null
          archived_by?: string | null
          branch_id?: string | null
          business_name?: string
          client_email?: string | null
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string | null
          current_stage_id?: string | null
          deal_lost_reason?: string | null
          deal_margin?: number | null
          deal_number?: number
          deal_probability?: number | null
          deleted_at?: string | null
          deleted_by?: string | null
          delivery_owner_id?: string | null
          has_partial_payment?: boolean | null
          id?: string
          industry_id?: string | null
          internal_referrer_id?: string | null
          is_ai_generated?: boolean | null
          is_archived?: boolean | null
          is_locked?: boolean | null
          last_sync_error?: string | null
          last_updated_by?: string | null
          lead_id?: string | null
          locked_at?: string | null
          locked_reason?: string | null
          manually_reviewed?: boolean | null
          mobile?: string
          negotiation_notes?: string | null
          payment_mode?: Database["public"]["Enums"]["payment_mode"] | null
          payment_status?: Database["public"]["Enums"]["payment_status"]
          reference_company?: string | null
          reference_email?: string | null
          reference_mobile?: string | null
          reference_name?: string | null
          reference_notes?: string | null
          reference_type?: string | null
          referral_source_id?: string | null
          referral_type?: string | null
          remarks?: string | null
          sales_executive_id?: string
          secondary_user_access?: string | null
          secondary_user_id?: string | null
          selected_services?: string[] | null
          source_channel_detail?: string | null
          status_reason?: string | null
          sync_status?: string | null
          tenant_id?: string
          updated_at?: string
          website_url?: string | null
          wrong_commitment?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "closures_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "closures_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["branch_id"]
          },
          {
            foreignKeyName: "closures_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "closures_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_client_lifetime_value"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "closures_current_stage_id_fkey"
            columns: ["current_stage_id"]
            isOneToOne: false
            referencedRelation: "pipeline_stages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "closures_industry_id_fkey"
            columns: ["industry_id"]
            isOneToOne: false
            referencedRelation: "industries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "closures_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      cloud_backup_config: {
        Row: {
          bucket_name: string | null
          created_at: string | null
          encrypt_before_upload: boolean | null
          id: string
          is_enabled: boolean | null
          keep_local_copy: boolean | null
          last_sync_at: string | null
          path_prefix: string | null
          provider: string
          region: string | null
          tenant_id: string | null
          updated_at: string | null
        }
        Insert: {
          bucket_name?: string | null
          created_at?: string | null
          encrypt_before_upload?: boolean | null
          id?: string
          is_enabled?: boolean | null
          keep_local_copy?: boolean | null
          last_sync_at?: string | null
          path_prefix?: string | null
          provider: string
          region?: string | null
          tenant_id?: string | null
          updated_at?: string | null
        }
        Update: {
          bucket_name?: string | null
          created_at?: string | null
          encrypt_before_upload?: boolean | null
          id?: string
          is_enabled?: boolean | null
          keep_local_copy?: boolean | null
          last_sync_at?: string | null
          path_prefix?: string | null
          provider?: string
          region?: string | null
          tenant_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      commission_records: {
        Row: {
          adjustment_reason: string | null
          approved_at: string | null
          approved_by: string | null
          base_commission: number
          closure_id: string
          created_at: string
          eligibility_reason: string | null
          fast_closure_bonus: number | null
          high_value_bonus: number | null
          hold_flag: boolean | null
          id: string
          is_approved: boolean | null
          is_archived: boolean | null
          last_updated_by: string | null
          month: string
          payout_mode: string | null
          sales_executive_id: string
          sla_bonus: number | null
          status_reason: string | null
          tenant_id: string | null
          total_commission: number
          updated_at: string
        }
        Insert: {
          adjustment_reason?: string | null
          approved_at?: string | null
          approved_by?: string | null
          base_commission?: number
          closure_id: string
          created_at?: string
          eligibility_reason?: string | null
          fast_closure_bonus?: number | null
          high_value_bonus?: number | null
          hold_flag?: boolean | null
          id?: string
          is_approved?: boolean | null
          is_archived?: boolean | null
          last_updated_by?: string | null
          month: string
          payout_mode?: string | null
          sales_executive_id: string
          sla_bonus?: number | null
          status_reason?: string | null
          tenant_id?: string | null
          total_commission?: number
          updated_at?: string
        }
        Update: {
          adjustment_reason?: string | null
          approved_at?: string | null
          approved_by?: string | null
          base_commission?: number
          closure_id?: string
          created_at?: string
          eligibility_reason?: string | null
          fast_closure_bonus?: number | null
          high_value_bonus?: number | null
          hold_flag?: boolean | null
          id?: string
          is_approved?: boolean | null
          is_archived?: boolean | null
          last_updated_by?: string | null
          month?: string
          payout_mode?: string | null
          sales_executive_id?: string
          sla_bonus?: number | null
          status_reason?: string | null
          tenant_id?: string | null
          total_commission?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "commission_records_closure_id_fkey"
            columns: ["closure_id"]
            isOneToOne: true
            referencedRelation: "closures"
            referencedColumns: ["id"]
          },
        ]
      }
      commission_rules: {
        Row: {
          commission_type: string
          commission_value: number
          created_at: string
          fast_closure_bonus: number | null
          fast_closure_hours: number | null
          high_value_bonus: number | null
          high_value_threshold: number | null
          id: string
          is_active: boolean | null
          rule_name: string
          service_id: string | null
          sla_compliant_bonus: number | null
          tenant_id: string | null
          updated_at: string
        }
        Insert: {
          commission_type?: string
          commission_value?: number
          created_at?: string
          fast_closure_bonus?: number | null
          fast_closure_hours?: number | null
          high_value_bonus?: number | null
          high_value_threshold?: number | null
          id?: string
          is_active?: boolean | null
          rule_name: string
          service_id?: string | null
          sla_compliant_bonus?: number | null
          tenant_id?: string | null
          updated_at?: string
        }
        Update: {
          commission_type?: string
          commission_value?: number
          created_at?: string
          fast_closure_bonus?: number | null
          fast_closure_hours?: number | null
          high_value_bonus?: number | null
          high_value_threshold?: number | null
          id?: string
          is_active?: boolean | null
          rule_name?: string
          service_id?: string | null
          sla_compliant_bonus?: number | null
          tenant_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "commission_rules_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      communications: {
        Row: {
          call_duration: number | null
          channel: string
          content: string | null
          created_at: string | null
          created_by: string | null
          direction: string
          email_clicked: boolean | null
          email_opened: boolean | null
          id: string
          related_id: string
          related_type: string
          scheduled_at: string | null
          subject: string | null
          tenant_id: string
        }
        Insert: {
          call_duration?: number | null
          channel: string
          content?: string | null
          created_at?: string | null
          created_by?: string | null
          direction: string
          email_clicked?: boolean | null
          email_opened?: boolean | null
          id?: string
          related_id: string
          related_type: string
          scheduled_at?: string | null
          subject?: string | null
          tenant_id: string
        }
        Update: {
          call_duration?: number | null
          channel?: string
          content?: string | null
          created_at?: string | null
          created_by?: string | null
          direction?: string
          email_clicked?: boolean | null
          email_opened?: boolean | null
          id?: string
          related_id?: string
          related_type?: string
          scheduled_at?: string | null
          subject?: string | null
          tenant_id?: string
        }
        Relationships: []
      }
      companies: {
        Row: {
          created_at: string
          id: string
          logo_url: string | null
          name: string
          tenant_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          logo_url?: string | null
          name: string
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          logo_url?: string | null
          name?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      compliance_report_exports: {
        Row: {
          created_at: string
          exported_by: string
          file_path: string | null
          filters: Json | null
          format: string
          id: string
          record_count: number | null
          report_type: string
          tenant_id: string
        }
        Insert: {
          created_at?: string
          exported_by: string
          file_path?: string | null
          filters?: Json | null
          format?: string
          id?: string
          record_count?: number | null
          report_type: string
          tenant_id: string
        }
        Update: {
          created_at?: string
          exported_by?: string
          file_path?: string | null
          filters?: Json | null
          format?: string
          id?: string
          record_count?: number | null
          report_type?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "compliance_report_exports_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      countries_master: {
        Row: {
          country_name: string
          display_order: number | null
          flag_emoji: string | null
          id: string
          is_active: boolean
          iso_code_2: string
          iso_code_3: string
          region: string | null
        }
        Insert: {
          country_name: string
          display_order?: number | null
          flag_emoji?: string | null
          id?: string
          is_active?: boolean
          iso_code_2: string
          iso_code_3: string
          region?: string | null
        }
        Update: {
          country_name?: string
          display_order?: number | null
          flag_emoji?: string | null
          id?: string
          is_active?: boolean
          iso_code_2?: string
          iso_code_3?: string
          region?: string | null
        }
        Relationships: []
      }
      country_pricing: {
        Row: {
          addon_prices: Json | null
          base_price_per_user: number
          country_code: string
          country_name: string
          created_at: string
          currency: string
          currency_symbol: string
          display_order: number | null
          id: string
          is_active: boolean
          payment_gateway: string
          updated_at: string
          yearly_discount_percent: number
        }
        Insert: {
          addon_prices?: Json | null
          base_price_per_user?: number
          country_code: string
          country_name: string
          created_at?: string
          currency?: string
          currency_symbol?: string
          display_order?: number | null
          id?: string
          is_active?: boolean
          payment_gateway?: string
          updated_at?: string
          yearly_discount_percent?: number
        }
        Update: {
          addon_prices?: Json | null
          base_price_per_user?: number
          country_code?: string
          country_name?: string
          created_at?: string
          currency?: string
          currency_symbol?: string
          display_order?: number | null
          id?: string
          is_active?: boolean
          payment_gateway?: string
          updated_at?: string
          yearly_discount_percent?: number
        }
        Relationships: []
      }
      crm_notification_settings: {
        Row: {
          created_at: string
          description: string | null
          email_enabled: boolean | null
          event_type: string
          id: string
          in_app_enabled: boolean | null
          is_mandatory: boolean | null
          module: string | null
          notify_all_users: boolean | null
          notify_roles: string[] | null
          tenant_id: string
          updated_at: string
          whatsapp_enabled: boolean | null
        }
        Insert: {
          created_at?: string
          description?: string | null
          email_enabled?: boolean | null
          event_type: string
          id?: string
          in_app_enabled?: boolean | null
          is_mandatory?: boolean | null
          module?: string | null
          notify_all_users?: boolean | null
          notify_roles?: string[] | null
          tenant_id: string
          updated_at?: string
          whatsapp_enabled?: boolean | null
        }
        Update: {
          created_at?: string
          description?: string | null
          email_enabled?: boolean | null
          event_type?: string
          id?: string
          in_app_enabled?: boolean | null
          is_mandatory?: boolean | null
          module?: string | null
          notify_all_users?: boolean | null
          notify_roles?: string[] | null
          tenant_id?: string
          updated_at?: string
          whatsapp_enabled?: boolean | null
        }
        Relationships: []
      }
      cross_env_restore_logs: {
        Row: {
          backup_id: string | null
          completed_at: string | null
          error_message: string | null
          id: string
          modules_restored: Json | null
          pre_restore_backup_id: string | null
          restore_mode: string
          restored_by: string
          source_environment: string
          started_at: string | null
          status: string
          target_environment: string
          tenant_id: string | null
        }
        Insert: {
          backup_id?: string | null
          completed_at?: string | null
          error_message?: string | null
          id?: string
          modules_restored?: Json | null
          pre_restore_backup_id?: string | null
          restore_mode: string
          restored_by: string
          source_environment: string
          started_at?: string | null
          status?: string
          target_environment: string
          tenant_id?: string | null
        }
        Update: {
          backup_id?: string | null
          completed_at?: string | null
          error_message?: string | null
          id?: string
          modules_restored?: Json | null
          pre_restore_backup_id?: string | null
          restore_mode?: string
          restored_by?: string
          source_environment?: string
          started_at?: string | null
          status?: string
          target_environment?: string
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cross_env_restore_logs_backup_id_fkey"
            columns: ["backup_id"]
            isOneToOne: false
            referencedRelation: "backup_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cross_env_restore_logs_pre_restore_backup_id_fkey"
            columns: ["pre_restore_backup_id"]
            isOneToOne: false
            referencedRelation: "backup_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cross_env_restore_logs_restored_by_fkey"
            columns: ["restored_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "cross_env_restore_logs_restored_by_fkey"
            columns: ["restored_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      currency_exchange_rates: {
        Row: {
          base_currency: string
          created_at: string | null
          exchange_rate: number
          fetched_at: string | null
          id: string
          source: string | null
          target_currency: string
          tenant_id: string | null
        }
        Insert: {
          base_currency?: string
          created_at?: string | null
          exchange_rate: number
          fetched_at?: string | null
          id?: string
          source?: string | null
          target_currency: string
          tenant_id?: string | null
        }
        Update: {
          base_currency?: string
          created_at?: string | null
          exchange_rate?: number
          fetched_at?: string | null
          id?: string
          source?: string | null
          target_currency?: string
          tenant_id?: string | null
        }
        Relationships: []
      }
      custom_field_definitions: {
        Row: {
          created_at: string
          created_by: string | null
          default_value: string | null
          display_order: number | null
          dropdown_options: Json | null
          entity_type: Database["public"]["Enums"]["customizable_entity"]
          field_key: string
          field_label: string
          field_type: Database["public"]["Enums"]["custom_field_type"]
          help_text: string | null
          id: string
          is_active: boolean | null
          is_required: boolean | null
          tenant_id: string | null
          updated_at: string
          validation_rules: Json | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          default_value?: string | null
          display_order?: number | null
          dropdown_options?: Json | null
          entity_type: Database["public"]["Enums"]["customizable_entity"]
          field_key: string
          field_label: string
          field_type: Database["public"]["Enums"]["custom_field_type"]
          help_text?: string | null
          id?: string
          is_active?: boolean | null
          is_required?: boolean | null
          tenant_id?: string | null
          updated_at?: string
          validation_rules?: Json | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          default_value?: string | null
          display_order?: number | null
          dropdown_options?: Json | null
          entity_type?: Database["public"]["Enums"]["customizable_entity"]
          field_key?: string
          field_label?: string
          field_type?: Database["public"]["Enums"]["custom_field_type"]
          help_text?: string | null
          id?: string
          is_active?: boolean | null
          is_required?: boolean | null
          tenant_id?: string | null
          updated_at?: string
          validation_rules?: Json | null
        }
        Relationships: []
      }
      custom_field_values: {
        Row: {
          created_at: string
          entity_id: string
          entity_type: Database["public"]["Enums"]["customizable_entity"]
          field_definition_id: string | null
          field_value: string | null
          id: string
          tenant_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          entity_id: string
          entity_type: Database["public"]["Enums"]["customizable_entity"]
          field_definition_id?: string | null
          field_value?: string | null
          id?: string
          tenant_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          entity_id?: string
          entity_type?: Database["public"]["Enums"]["customizable_entity"]
          field_definition_id?: string | null
          field_value?: string | null
          id?: string
          tenant_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "custom_field_values_field_definition_id_fkey"
            columns: ["field_definition_id"]
            isOneToOne: false
            referencedRelation: "custom_field_definitions"
            referencedColumns: ["id"]
          },
        ]
      }
      custom_roles: {
        Row: {
          created_at: string | null
          created_by: string | null
          description: string | null
          display_order: number | null
          id: string
          is_active: boolean | null
          is_system_role: boolean | null
          role_key: string
          role_name: string
          role_type: string
          tenant_id: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          is_system_role?: boolean | null
          role_key: string
          role_name: string
          role_type: string
          tenant_id?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          is_system_role?: boolean | null
          role_key?: string
          role_name?: string
          role_type?: string
          tenant_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      daily_call_logs: {
        Row: {
          business_name: string
          call_attempt_number: number | null
          call_cost: number | null
          call_date: string
          call_disposition_code: string | null
          call_duration_minutes: number | null
          call_duration_seconds: number | null
          call_end_time: string | null
          call_number: number
          call_outcome: Database["public"]["Enums"]["call_outcome"]
          call_start_time: string | null
          call_status: string | null
          call_type: Database["public"]["Enums"]["call_type"]
          callback_datetime: string | null
          city: string | null
          closure_id: string | null
          contact_person: string | null
          conversion_status: Database["public"]["Enums"]["call_conversion_status"]
          converted_at: string | null
          converted_closure_id: string | null
          converted_lead_id: string | null
          created_at: string
          id: string
          internal_referrer_id: string | null
          last_updated_by: string | null
          lead_id: string | null
          mobile: string
          notes: string | null
          prospect_id: string | null
          recording_consent_given: boolean | null
          reference_company: string | null
          reference_email: string | null
          reference_mobile: string | null
          reference_name: string | null
          reference_notes: string | null
          reference_type: string | null
          sales_executive_id: string
          source_channel_detail: string | null
          status_reason: string | null
          tenant_id: string | null
          updated_at: string
        }
        Insert: {
          business_name: string
          call_attempt_number?: number | null
          call_cost?: number | null
          call_date?: string
          call_disposition_code?: string | null
          call_duration_minutes?: number | null
          call_duration_seconds?: number | null
          call_end_time?: string | null
          call_number?: number
          call_outcome: Database["public"]["Enums"]["call_outcome"]
          call_start_time?: string | null
          call_status?: string | null
          call_type?: Database["public"]["Enums"]["call_type"]
          callback_datetime?: string | null
          city?: string | null
          closure_id?: string | null
          contact_person?: string | null
          conversion_status?: Database["public"]["Enums"]["call_conversion_status"]
          converted_at?: string | null
          converted_closure_id?: string | null
          converted_lead_id?: string | null
          created_at?: string
          id?: string
          internal_referrer_id?: string | null
          last_updated_by?: string | null
          lead_id?: string | null
          mobile: string
          notes?: string | null
          prospect_id?: string | null
          recording_consent_given?: boolean | null
          reference_company?: string | null
          reference_email?: string | null
          reference_mobile?: string | null
          reference_name?: string | null
          reference_notes?: string | null
          reference_type?: string | null
          sales_executive_id: string
          source_channel_detail?: string | null
          status_reason?: string | null
          tenant_id?: string | null
          updated_at?: string
        }
        Update: {
          business_name?: string
          call_attempt_number?: number | null
          call_cost?: number | null
          call_date?: string
          call_disposition_code?: string | null
          call_duration_minutes?: number | null
          call_duration_seconds?: number | null
          call_end_time?: string | null
          call_number?: number
          call_outcome?: Database["public"]["Enums"]["call_outcome"]
          call_start_time?: string | null
          call_status?: string | null
          call_type?: Database["public"]["Enums"]["call_type"]
          callback_datetime?: string | null
          city?: string | null
          closure_id?: string | null
          contact_person?: string | null
          conversion_status?: Database["public"]["Enums"]["call_conversion_status"]
          converted_at?: string | null
          converted_closure_id?: string | null
          converted_lead_id?: string | null
          created_at?: string
          id?: string
          internal_referrer_id?: string | null
          last_updated_by?: string | null
          lead_id?: string | null
          mobile?: string
          notes?: string | null
          prospect_id?: string | null
          recording_consent_given?: boolean | null
          reference_company?: string | null
          reference_email?: string | null
          reference_mobile?: string | null
          reference_name?: string | null
          reference_notes?: string | null
          reference_type?: string | null
          sales_executive_id?: string
          source_channel_detail?: string | null
          status_reason?: string | null
          tenant_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_call_logs_closure_id_fkey"
            columns: ["closure_id"]
            isOneToOne: false
            referencedRelation: "closures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_call_logs_converted_closure_id_fkey"
            columns: ["converted_closure_id"]
            isOneToOne: false
            referencedRelation: "closures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_call_logs_converted_lead_id_fkey"
            columns: ["converted_lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_call_logs_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_call_logs_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "prospects"
            referencedColumns: ["id"]
          },
        ]
      }
      data_clear_logs: {
        Row: {
          backup_id: string | null
          clear_scope: Database["public"]["Enums"]["clear_scope"]
          cleared_by: string
          confirmation_phrase: string | null
          created_at: string | null
          error_message: string | null
          id: string
          ip_address: string | null
          modules_cleared: Json
          records_deleted: Json | null
          status: string
          tenant_id: string | null
        }
        Insert: {
          backup_id?: string | null
          clear_scope: Database["public"]["Enums"]["clear_scope"]
          cleared_by: string
          confirmation_phrase?: string | null
          created_at?: string | null
          error_message?: string | null
          id?: string
          ip_address?: string | null
          modules_cleared: Json
          records_deleted?: Json | null
          status?: string
          tenant_id?: string | null
        }
        Update: {
          backup_id?: string | null
          clear_scope?: Database["public"]["Enums"]["clear_scope"]
          cleared_by?: string
          confirmation_phrase?: string | null
          created_at?: string | null
          error_message?: string | null
          id?: string
          ip_address?: string | null
          modules_cleared?: Json
          records_deleted?: Json | null
          status?: string
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "data_clear_logs_backup_id_fkey"
            columns: ["backup_id"]
            isOneToOne: false
            referencedRelation: "backup_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "data_clear_logs_cleared_by_fkey"
            columns: ["cleared_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "data_clear_logs_cleared_by_fkey"
            columns: ["cleared_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      data_export_logs: {
        Row: {
          completed_at: string | null
          created_at: string
          entity_type: string
          expires_at: string | null
          export_type: string
          file_url: string | null
          filters: Json | null
          id: string
          record_count: number | null
          started_at: string | null
          status: string
          tenant_id: string | null
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          entity_type: string
          expires_at?: string | null
          export_type: string
          file_url?: string | null
          filters?: Json | null
          id?: string
          record_count?: number | null
          started_at?: string | null
          status?: string
          tenant_id?: string | null
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          entity_type?: string
          expires_at?: string | null
          export_type?: string
          file_url?: string | null
          filters?: Json | null
          id?: string
          record_count?: number | null
          started_at?: string | null
          status?: string
          tenant_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
      data_integrity_logs: {
        Row: {
          affected_count: number | null
          auto_fixed: boolean | null
          check_name: string
          check_type: string
          details: Json | null
          error_message: string | null
          id: string
          ran_at: string
          status: Database["public"]["Enums"]["integrity_check_status"]
          tenant_id: string | null
        }
        Insert: {
          affected_count?: number | null
          auto_fixed?: boolean | null
          check_name: string
          check_type: string
          details?: Json | null
          error_message?: string | null
          id?: string
          ran_at?: string
          status?: Database["public"]["Enums"]["integrity_check_status"]
          tenant_id?: string | null
        }
        Update: {
          affected_count?: number | null
          auto_fixed?: boolean | null
          check_name?: string
          check_type?: string
          details?: Json | null
          error_message?: string | null
          id?: string
          ran_at?: string
          status?: Database["public"]["Enums"]["integrity_check_status"]
          tenant_id?: string | null
        }
        Relationships: []
      }
      data_masking_rules: {
        Row: {
          created_at: string
          entity_type: string
          field_key: string
          id: string
          is_active: boolean
          masking_type: string
          roles_exempt: string[] | null
          tenant_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          entity_type: string
          field_key: string
          id?: string
          is_active?: boolean
          masking_type?: string
          roles_exempt?: string[] | null
          tenant_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          entity_type?: string
          field_key?: string
          id?: string
          is_active?: boolean
          masking_type?: string
          roles_exempt?: string[] | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "data_masking_rules_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      deal_bonus_applications: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          bonus_amount: number
          closure_id: string
          created_at: string | null
          deal_bonus_rule_id: string
          id: string
          status: string
          tenant_id: string
          user_id: string
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          bonus_amount: number
          closure_id: string
          created_at?: string | null
          deal_bonus_rule_id: string
          id?: string
          status?: string
          tenant_id?: string
          user_id: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          bonus_amount?: number
          closure_id?: string
          created_at?: string | null
          deal_bonus_rule_id?: string
          id?: string
          status?: string
          tenant_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "deal_bonus_applications_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "deal_bonus_applications_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_bonus_applications_closure_id_fkey"
            columns: ["closure_id"]
            isOneToOne: false
            referencedRelation: "closures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_bonus_applications_deal_bonus_rule_id_fkey"
            columns: ["deal_bonus_rule_id"]
            isOneToOne: false
            referencedRelation: "deal_bonus_rules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_bonus_applications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "deal_bonus_applications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      deal_bonus_rules: {
        Row: {
          bonus_type: string
          bonus_value: number
          created_at: string | null
          created_by: string | null
          criteria: Json
          current_uses: number | null
          description: string | null
          id: string
          is_active: boolean | null
          max_uses: number | null
          rule_name: string
          tenant_id: string
          updated_at: string | null
          valid_from: string
          valid_until: string | null
        }
        Insert: {
          bonus_type: string
          bonus_value: number
          created_at?: string | null
          created_by?: string | null
          criteria?: Json
          current_uses?: number | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          max_uses?: number | null
          rule_name: string
          tenant_id?: string
          updated_at?: string | null
          valid_from: string
          valid_until?: string | null
        }
        Update: {
          bonus_type?: string
          bonus_value?: number
          created_at?: string | null
          created_by?: string | null
          criteria?: Json
          current_uses?: number | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          max_uses?: number | null
          rule_name?: string
          tenant_id?: string
          updated_at?: string | null
          valid_from?: string
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "deal_bonus_rules_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "deal_bonus_rules_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      deal_stage_history: {
        Row: {
          changed_at: string | null
          changed_by: string | null
          deal_id: string | null
          id: string
          new_stage_id: string | null
          old_stage_id: string | null
          tenant_id: string
        }
        Insert: {
          changed_at?: string | null
          changed_by?: string | null
          deal_id?: string | null
          id?: string
          new_stage_id?: string | null
          old_stage_id?: string | null
          tenant_id: string
        }
        Update: {
          changed_at?: string | null
          changed_by?: string | null
          deal_id?: string | null
          id?: string
          new_stage_id?: string | null
          old_stage_id?: string | null
          tenant_id?: string
        }
        Relationships: []
      }
      deletion_audit_logs: {
        Row: {
          action: string
          created_at: string
          deletion_type: string
          entity_id: string
          entity_name: string | null
          entity_type: string
          id: string
          metadata: Json | null
          record_count: number | null
          tenant_id: string | null
          user_id: string
        }
        Insert: {
          action?: string
          created_at?: string
          deletion_type?: string
          entity_id: string
          entity_name?: string | null
          entity_type: string
          id?: string
          metadata?: Json | null
          record_count?: number | null
          tenant_id?: string | null
          user_id: string
        }
        Update: {
          action?: string
          created_at?: string
          deletion_type?: string
          entity_id?: string
          entity_name?: string | null
          entity_type?: string
          id?: string
          metadata?: Json | null
          record_count?: number | null
          tenant_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
      delivery_access_logs: {
        Row: {
          action_type: string
          created_at: string
          details: string | null
          id: string
          new_values: Json | null
          old_values: Json | null
          performed_by: string
          project_id: string | null
          target_user_id: string | null
          tenant_id: string
        }
        Insert: {
          action_type: string
          created_at?: string
          details?: string | null
          id?: string
          new_values?: Json | null
          old_values?: Json | null
          performed_by: string
          project_id?: string | null
          target_user_id?: string | null
          tenant_id: string
        }
        Update: {
          action_type?: string
          created_at?: string
          details?: string | null
          id?: string
          new_values?: Json | null
          old_values?: Json | null
          performed_by?: string
          project_id?: string | null
          target_user_id?: string | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "delivery_access_logs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "delivery_access_logs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "v_project_delivery_risk"
            referencedColumns: ["project_id"]
          },
          {
            foreignKeyName: "delivery_access_logs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "v_project_profitability"
            referencedColumns: ["project_id"]
          },
        ]
      }
      delivery_assignment_logs: {
        Row: {
          action: string
          delivery_sla_id: string | null
          id: string
          new_value: Json | null
          old_value: Json | null
          performed_at: string | null
          performed_by: string | null
          tenant_id: string
        }
        Insert: {
          action: string
          delivery_sla_id?: string | null
          id?: string
          new_value?: Json | null
          old_value?: Json | null
          performed_at?: string | null
          performed_by?: string | null
          tenant_id: string
        }
        Update: {
          action?: string
          delivery_sla_id?: string | null
          id?: string
          new_value?: Json | null
          old_value?: Json | null
          performed_at?: string | null
          performed_by?: string | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "delivery_assignment_logs_delivery_sla_id_fkey"
            columns: ["delivery_sla_id"]
            isOneToOne: false
            referencedRelation: "delivery_sla"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "delivery_assignment_logs_performed_by_fkey"
            columns: ["performed_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "delivery_assignment_logs_performed_by_fkey"
            columns: ["performed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      delivery_assignment_rules: {
        Row: {
          created_at: string
          delivery_user_id: string
          id: string
          is_active: boolean | null
          priority: number | null
          service_id: string
          tenant_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          delivery_user_id: string
          id?: string
          is_active?: boolean | null
          priority?: number | null
          service_id: string
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          delivery_user_id?: string
          id?: string
          is_active?: boolean | null
          priority?: number | null
          service_id?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "delivery_assignment_rules_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      delivery_kpi_scores: {
        Row: {
          calculated_at: string
          created_at: string
          delivery_punctuality: number | null
          estimate_accuracy: number | null
          id: string
          kpi_score: number
          overdue_task_percent: number | null
          profit_margin: number | null
          project_id: string
          risk_level: string
          sla_compliance: number | null
          sprint_completion_rate: number | null
          sprint_id: string | null
          tenant_id: string
          updated_at: string
          utilization_score: number | null
          velocity_stability: number | null
        }
        Insert: {
          calculated_at?: string
          created_at?: string
          delivery_punctuality?: number | null
          estimate_accuracy?: number | null
          id?: string
          kpi_score?: number
          overdue_task_percent?: number | null
          profit_margin?: number | null
          project_id: string
          risk_level?: string
          sla_compliance?: number | null
          sprint_completion_rate?: number | null
          sprint_id?: string | null
          tenant_id: string
          updated_at?: string
          utilization_score?: number | null
          velocity_stability?: number | null
        }
        Update: {
          calculated_at?: string
          created_at?: string
          delivery_punctuality?: number | null
          estimate_accuracy?: number | null
          id?: string
          kpi_score?: number
          overdue_task_percent?: number | null
          profit_margin?: number | null
          project_id?: string
          risk_level?: string
          sla_compliance?: number | null
          sprint_completion_rate?: number | null
          sprint_id?: string | null
          tenant_id?: string
          updated_at?: string
          utilization_score?: number | null
          velocity_stability?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "delivery_kpi_scores_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "delivery_kpi_scores_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "v_project_delivery_risk"
            referencedColumns: ["project_id"]
          },
          {
            foreignKeyName: "delivery_kpi_scores_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "v_project_profitability"
            referencedColumns: ["project_id"]
          },
          {
            foreignKeyName: "delivery_kpi_scores_sprint_id_fkey"
            columns: ["sprint_id"]
            isOneToOne: false
            referencedRelation: "sprints"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "delivery_kpi_scores_sprint_id_fkey"
            columns: ["sprint_id"]
            isOneToOne: false
            referencedRelation: "v_sprint_burndown"
            referencedColumns: ["sprint_id"]
          },
          {
            foreignKeyName: "delivery_kpi_scores_sprint_id_fkey"
            columns: ["sprint_id"]
            isOneToOne: false
            referencedRelation: "v_sprint_performance"
            referencedColumns: ["sprint_id"]
          },
          {
            foreignKeyName: "delivery_kpi_scores_sprint_id_fkey"
            columns: ["sprint_id"]
            isOneToOne: false
            referencedRelation: "v_sprint_velocity"
            referencedColumns: ["sprint_id"]
          },
        ]
      }
      delivery_sla: {
        Row: {
          assigned_by: string | null
          assigned_delivery_user_id: string | null
          assignment_timestamp: string | null
          closure_id: string
          created_at: string
          deadline: string | null
          delivery_notes: string | null
          delivery_start_date: string | null
          delivery_status: string | null
          details_received: boolean | null
          expected_delivery_date: string | null
          id: string
          payment_received: boolean | null
          requirements_received: boolean | null
          sla_hours: number | null
          sla_status: Database["public"]["Enums"]["sla_status"] | null
          start_time: string | null
          tenant_id: string
          updated_at: string
          website_live_time: string | null
        }
        Insert: {
          assigned_by?: string | null
          assigned_delivery_user_id?: string | null
          assignment_timestamp?: string | null
          closure_id: string
          created_at?: string
          deadline?: string | null
          delivery_notes?: string | null
          delivery_start_date?: string | null
          delivery_status?: string | null
          details_received?: boolean | null
          expected_delivery_date?: string | null
          id?: string
          payment_received?: boolean | null
          requirements_received?: boolean | null
          sla_hours?: number | null
          sla_status?: Database["public"]["Enums"]["sla_status"] | null
          start_time?: string | null
          tenant_id: string
          updated_at?: string
          website_live_time?: string | null
        }
        Update: {
          assigned_by?: string | null
          assigned_delivery_user_id?: string | null
          assignment_timestamp?: string | null
          closure_id?: string
          created_at?: string
          deadline?: string | null
          delivery_notes?: string | null
          delivery_start_date?: string | null
          delivery_status?: string | null
          details_received?: boolean | null
          expected_delivery_date?: string | null
          id?: string
          payment_received?: boolean | null
          requirements_received?: boolean | null
          sla_hours?: number | null
          sla_status?: Database["public"]["Enums"]["sla_status"] | null
          start_time?: string | null
          tenant_id?: string
          updated_at?: string
          website_live_time?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "delivery_sla_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "delivery_sla_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "delivery_sla_closure_id_fkey"
            columns: ["closure_id"]
            isOneToOne: true
            referencedRelation: "closures"
            referencedColumns: ["id"]
          },
        ]
      }
      delivery_team_members: {
        Row: {
          id: string
          is_active: boolean
          joined_at: string
          role: string
          team_id: string
          tenant_id: string
          user_id: string
        }
        Insert: {
          id?: string
          is_active?: boolean
          joined_at?: string
          role?: string
          team_id: string
          tenant_id: string
          user_id: string
        }
        Update: {
          id?: string
          is_active?: boolean
          joined_at?: string
          role?: string
          team_id?: string
          tenant_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "delivery_team_members_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "delivery_teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "delivery_team_members_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "delivery_team_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "delivery_team_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      delivery_teams: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          lead_user_id: string | null
          team_name: string
          team_type: string
          tenant_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          lead_user_id?: string | null
          team_name: string
          team_type?: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          lead_user_id?: string | null
          team_name?: string
          team_type?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "delivery_teams_lead_user_id_fkey"
            columns: ["lead_user_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "delivery_teams_lead_user_id_fkey"
            columns: ["lead_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "delivery_teams_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      demo_reset_logs: {
        Row: {
          backup_created_before: boolean | null
          backup_id: string | null
          created_at: string | null
          duration_seconds: number | null
          error_message: string | null
          id: string
          modules_cleared: Json
          records_deleted: Json | null
          reset_by: string
          reset_type: string
          sample_data_loaded: boolean | null
          status: string
          tenant_id: string | null
        }
        Insert: {
          backup_created_before?: boolean | null
          backup_id?: string | null
          created_at?: string | null
          duration_seconds?: number | null
          error_message?: string | null
          id?: string
          modules_cleared?: Json
          records_deleted?: Json | null
          reset_by: string
          reset_type: string
          sample_data_loaded?: boolean | null
          status?: string
          tenant_id?: string | null
        }
        Update: {
          backup_created_before?: boolean | null
          backup_id?: string | null
          created_at?: string | null
          duration_seconds?: number | null
          error_message?: string | null
          id?: string
          modules_cleared?: Json
          records_deleted?: Json | null
          reset_by?: string
          reset_type?: string
          sample_data_loaded?: boolean | null
          status?: string
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "demo_reset_logs_backup_id_fkey"
            columns: ["backup_id"]
            isOneToOne: false
            referencedRelation: "backup_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "demo_reset_logs_reset_by_fkey"
            columns: ["reset_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "demo_reset_logs_reset_by_fkey"
            columns: ["reset_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      department_budgets: {
        Row: {
          created_at: string
          created_by: string | null
          currency: string
          department: string
          fiscal_year: string
          id: string
          is_active: boolean
          notes: string | null
          remaining_amount: number | null
          reserved_amount: number
          tenant_id: string
          total_budget: number
          updated_at: string
          used_amount: number
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          currency?: string
          department: string
          fiscal_year?: string
          id?: string
          is_active?: boolean
          notes?: string | null
          remaining_amount?: number | null
          reserved_amount?: number
          tenant_id: string
          total_budget?: number
          updated_at?: string
          used_amount?: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          currency?: string
          department?: string
          fiscal_year?: string
          id?: string
          is_active?: boolean
          notes?: string | null
          remaining_amount?: number | null
          reserved_amount?: number
          tenant_id?: string
          total_budget?: number
          updated_at?: string
          used_amount?: number
        }
        Relationships: [
          {
            foreignKeyName: "department_budgets_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      departments: {
        Row: {
          branch_id: string | null
          created_at: string
          department_name: string
          id: string
          is_active: boolean
          tenant_id: string
          updated_at: string
        }
        Insert: {
          branch_id?: string | null
          created_at?: string
          department_name: string
          id?: string
          is_active?: boolean
          tenant_id: string
          updated_at?: string
        }
        Update: {
          branch_id?: string | null
          created_at?: string
          department_name?: string
          id?: string
          is_active?: boolean
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "departments_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "departments_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["branch_id"]
          },
        ]
      }
      deployments: {
        Row: {
          changelog: string | null
          created_at: string
          deploy_notes: string | null
          deployed_at: string | null
          deployed_by: string | null
          environment: string
          id: string
          project_id: string | null
          rollback_at: string | null
          status: string
          tenant_id: string
          updated_at: string
          version: string
        }
        Insert: {
          changelog?: string | null
          created_at?: string
          deploy_notes?: string | null
          deployed_at?: string | null
          deployed_by?: string | null
          environment?: string
          id?: string
          project_id?: string | null
          rollback_at?: string | null
          status?: string
          tenant_id: string
          updated_at?: string
          version: string
        }
        Update: {
          changelog?: string | null
          created_at?: string
          deploy_notes?: string | null
          deployed_at?: string | null
          deployed_by?: string | null
          environment?: string
          id?: string
          project_id?: string | null
          rollback_at?: string | null
          status?: string
          tenant_id?: string
          updated_at?: string
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: "deployments_deployed_by_fkey"
            columns: ["deployed_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "deployments_deployed_by_fkey"
            columns: ["deployed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deployments_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deployments_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "v_project_delivery_risk"
            referencedColumns: ["project_id"]
          },
          {
            foreignKeyName: "deployments_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "v_project_profitability"
            referencedColumns: ["project_id"]
          },
          {
            foreignKeyName: "deployments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      discount_approval_matrix: {
        Row: {
          approver_role: string
          auto_approve: boolean | null
          created_at: string | null
          id: string
          max_discount_percent: number
          min_discount_percent: number
          requires_justification: boolean | null
          tenant_id: string | null
          updated_at: string | null
        }
        Insert: {
          approver_role: string
          auto_approve?: boolean | null
          created_at?: string | null
          id?: string
          max_discount_percent: number
          min_discount_percent?: number
          requires_justification?: boolean | null
          tenant_id?: string | null
          updated_at?: string | null
        }
        Update: {
          approver_role?: string
          auto_approve?: boolean | null
          created_at?: string | null
          id?: string
          max_discount_percent?: number
          min_discount_percent?: number
          requires_justification?: boolean | null
          tenant_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      discovery_criteria: {
        Row: {
          city_ids: string[] | null
          country_ids: string[] | null
          created_at: string
          daily_cap: number
          employee_range_id: string | null
          frequency_hours: number
          id: string
          industry_ids: string[] | null
          is_auto_enabled: boolean
          last_error: string | null
          last_run_at: string | null
          next_run_at: string | null
          signal_type_ids: string[] | null
          tenant_id: string
          total_discovered_today: number
          updated_at: string
        }
        Insert: {
          city_ids?: string[] | null
          country_ids?: string[] | null
          created_at?: string
          daily_cap?: number
          employee_range_id?: string | null
          frequency_hours?: number
          id?: string
          industry_ids?: string[] | null
          is_auto_enabled?: boolean
          last_error?: string | null
          last_run_at?: string | null
          next_run_at?: string | null
          signal_type_ids?: string[] | null
          tenant_id: string
          total_discovered_today?: number
          updated_at?: string
        }
        Update: {
          city_ids?: string[] | null
          country_ids?: string[] | null
          created_at?: string
          daily_cap?: number
          employee_range_id?: string | null
          frequency_hours?: number
          id?: string
          industry_ids?: string[] | null
          is_auto_enabled?: boolean
          last_error?: string | null
          last_run_at?: string | null
          next_run_at?: string | null
          signal_type_ids?: string[] | null
          tenant_id?: string
          total_discovered_today?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "discovery_criteria_employee_range_id_fkey"
            columns: ["employee_range_id"]
            isOneToOne: false
            referencedRelation: "employee_ranges_master"
            referencedColumns: ["id"]
          },
        ]
      }
      document_access_logs: {
        Row: {
          action: string
          created_at: string | null
          document_id: string
          id: string
          ip_address: string | null
          tenant_id: string | null
          user_id: string
        }
        Insert: {
          action: string
          created_at?: string | null
          document_id: string
          id?: string
          ip_address?: string | null
          tenant_id?: string | null
          user_id: string
        }
        Update: {
          action?: string
          created_at?: string | null
          document_id?: string
          id?: string
          ip_address?: string | null
          tenant_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "document_access_logs_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
        ]
      }
      document_esign: {
        Row: {
          created_at: string | null
          declined_at: string | null
          document_id: string
          envelope_id: string | null
          id: string
          provider: string
          sent_at: string | null
          sent_by: string | null
          signed_at: string | null
          signer_email: string
          signer_name: string | null
          status: string | null
          tenant_id: string
          updated_at: string | null
          viewed_at: string | null
        }
        Insert: {
          created_at?: string | null
          declined_at?: string | null
          document_id: string
          envelope_id?: string | null
          id?: string
          provider?: string
          sent_at?: string | null
          sent_by?: string | null
          signed_at?: string | null
          signer_email: string
          signer_name?: string | null
          status?: string | null
          tenant_id: string
          updated_at?: string | null
          viewed_at?: string | null
        }
        Update: {
          created_at?: string | null
          declined_at?: string | null
          document_id?: string
          envelope_id?: string | null
          id?: string
          provider?: string
          sent_at?: string | null
          sent_by?: string | null
          signed_at?: string | null
          signer_email?: string
          signer_name?: string | null
          status?: string | null
          tenant_id?: string
          updated_at?: string | null
          viewed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "document_esign_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documentation"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_esign_sent_by_fkey"
            columns: ["sent_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "document_esign_sent_by_fkey"
            columns: ["sent_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      document_folders: {
        Row: {
          created_at: string | null
          created_by: string | null
          folder_name: string
          id: string
          parent_folder_id: string | null
          tenant_id: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          folder_name: string
          id?: string
          parent_folder_id?: string | null
          tenant_id: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          folder_name?: string
          id?: string
          parent_folder_id?: string | null
          tenant_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "document_folders_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "document_folders_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_folders_parent_folder_id_fkey"
            columns: ["parent_folder_id"]
            isOneToOne: false
            referencedRelation: "document_folders"
            referencedColumns: ["id"]
          },
        ]
      }
      document_shares: {
        Row: {
          created_at: string | null
          created_by: string | null
          document_id: string
          download_count: number | null
          expires_at: string | null
          id: string
          is_active: boolean | null
          max_downloads: number | null
          password_hash: string | null
          share_token: string
          tenant_id: string
          updated_at: string | null
          view_count: number | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          document_id: string
          download_count?: number | null
          expires_at?: string | null
          id?: string
          is_active?: boolean | null
          max_downloads?: number | null
          password_hash?: string | null
          share_token?: string
          tenant_id: string
          updated_at?: string | null
          view_count?: number | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          document_id?: string
          download_count?: number | null
          expires_at?: string | null
          id?: string
          is_active?: boolean | null
          max_downloads?: number | null
          password_hash?: string | null
          share_token?: string
          tenant_id?: string
          updated_at?: string | null
          view_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "document_shares_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "document_shares_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_shares_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documentation"
            referencedColumns: ["id"]
          },
        ]
      }
      document_versions: {
        Row: {
          change_notes: string | null
          created_at: string | null
          document_id: string
          file_path: string
          file_size: number | null
          file_type: string | null
          file_url: string | null
          id: string
          tenant_id: string
          uploaded_by: string | null
          version_number: number
        }
        Insert: {
          change_notes?: string | null
          created_at?: string | null
          document_id: string
          file_path: string
          file_size?: number | null
          file_type?: string | null
          file_url?: string | null
          id?: string
          tenant_id: string
          uploaded_by?: string | null
          version_number?: number
        }
        Update: {
          change_notes?: string | null
          created_at?: string | null
          document_id?: string
          file_path?: string
          file_size?: number | null
          file_type?: string | null
          file_url?: string | null
          id?: string
          tenant_id?: string
          uploaded_by?: string | null
          version_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "document_versions_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documentation"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_versions_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "document_versions_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      documentation: {
        Row: {
          category: string | null
          created_at: string | null
          department: string | null
          document_link: string | null
          document_name: string
          file_path: string | null
          file_size: number | null
          file_type: string | null
          folder_id: string | null
          id: string
          is_active: boolean | null
          replaced_by: string | null
          tenant_id: string
          updated_at: string | null
          uploaded_by: string | null
        }
        Insert: {
          category?: string | null
          created_at?: string | null
          department?: string | null
          document_link?: string | null
          document_name: string
          file_path?: string | null
          file_size?: number | null
          file_type?: string | null
          folder_id?: string | null
          id?: string
          is_active?: boolean | null
          replaced_by?: string | null
          tenant_id: string
          updated_at?: string | null
          uploaded_by?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          department?: string | null
          document_link?: string | null
          document_name?: string
          file_path?: string | null
          file_size?: number | null
          file_type?: string | null
          folder_id?: string | null
          id?: string
          is_active?: boolean | null
          replaced_by?: string | null
          tenant_id?: string
          updated_at?: string | null
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "documentation_folder_id_fkey"
            columns: ["folder_id"]
            isOneToOne: false
            referencedRelation: "document_folders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documentation_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "documentation_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      documentation_logs: {
        Row: {
          action: string
          created_at: string | null
          details: Json | null
          document_id: string | null
          id: string
          ip_address: string | null
          tenant_id: string
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          created_at?: string | null
          details?: Json | null
          document_id?: string | null
          id?: string
          ip_address?: string | null
          tenant_id: string
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string | null
          details?: Json | null
          document_id?: string | null
          id?: string
          ip_address?: string | null
          tenant_id?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "documentation_logs_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documentation"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documentation_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "documentation_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      documents: {
        Row: {
          access_level: string | null
          created_at: string | null
          description: string | null
          file_name: string | null
          file_path: string
          file_size: number | null
          file_type: string | null
          file_url: string | null
          id: string
          is_latest: boolean | null
          is_shared_with_client: boolean | null
          linked_entity_id: string | null
          linked_entity_type: string | null
          name: string
          parent_document_id: string | null
          related_id: string | null
          related_type: string | null
          tenant_id: string
          updated_at: string | null
          uploaded_by: string
          version: number | null
        }
        Insert: {
          access_level?: string | null
          created_at?: string | null
          description?: string | null
          file_name?: string | null
          file_path: string
          file_size?: number | null
          file_type?: string | null
          file_url?: string | null
          id?: string
          is_latest?: boolean | null
          is_shared_with_client?: boolean | null
          linked_entity_id?: string | null
          linked_entity_type?: string | null
          name: string
          parent_document_id?: string | null
          related_id?: string | null
          related_type?: string | null
          tenant_id?: string
          updated_at?: string | null
          uploaded_by: string
          version?: number | null
        }
        Update: {
          access_level?: string | null
          created_at?: string | null
          description?: string | null
          file_name?: string | null
          file_path?: string
          file_size?: number | null
          file_type?: string | null
          file_url?: string | null
          id?: string
          is_latest?: boolean | null
          is_shared_with_client?: boolean | null
          linked_entity_id?: string | null
          linked_entity_type?: string | null
          name?: string
          parent_document_id?: string | null
          related_id?: string | null
          related_type?: string | null
          tenant_id?: string
          updated_at?: string | null
          uploaded_by?: string
          version?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "documents_parent_document_id_fkey"
            columns: ["parent_document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
        ]
      }
      dpdp_audit_logs: {
        Row: {
          action_category: string
          action_type: string
          created_at: string
          description: string | null
          id: string
          ip_address: string | null
          metadata: Json | null
          retention_expires_at: string | null
          tenant_id: string | null
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          action_category: string
          action_type: string
          created_at?: string
          description?: string | null
          id?: string
          ip_address?: string | null
          metadata?: Json | null
          retention_expires_at?: string | null
          tenant_id?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          action_category?: string
          action_type?: string
          created_at?: string
          description?: string | null
          id?: string
          ip_address?: string | null
          metadata?: Json | null
          retention_expires_at?: string | null
          tenant_id?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      efficiency_settings: {
        Row: {
          created_at: string
          id: string
          setting_key: string
          setting_value: Json
          tenant_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          setting_key: string
          setting_value: Json
          tenant_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          setting_key?: string
          setting_value?: Json
          tenant_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      email_attachments: {
        Row: {
          created_at: string
          email_id: string
          file_name: string
          file_path: string | null
          file_size: number | null
          id: string
          mime_type: string | null
        }
        Insert: {
          created_at?: string
          email_id: string
          file_name: string
          file_path?: string | null
          file_size?: number | null
          id?: string
          mime_type?: string | null
        }
        Update: {
          created_at?: string
          email_id?: string
          file_name?: string
          file_path?: string | null
          file_size?: number | null
          id?: string
          mime_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "email_attachments_email_id_fkey"
            columns: ["email_id"]
            isOneToOne: false
            referencedRelation: "email_logs"
            referencedColumns: ["id"]
          },
        ]
      }
      email_branding: {
        Row: {
          company_name: string | null
          created_at: string
          email_width: number | null
          font_family: string | null
          footer_style: string | null
          footer_text: string | null
          header_style: string | null
          id: string
          is_active: boolean | null
          logo_url: string | null
          primary_color: string | null
          secondary_color: string | null
          tenant_id: string
          updated_at: string
        }
        Insert: {
          company_name?: string | null
          created_at?: string
          email_width?: number | null
          font_family?: string | null
          footer_style?: string | null
          footer_text?: string | null
          header_style?: string | null
          id?: string
          is_active?: boolean | null
          logo_url?: string | null
          primary_color?: string | null
          secondary_color?: string | null
          tenant_id: string
          updated_at?: string
        }
        Update: {
          company_name?: string | null
          created_at?: string
          email_width?: number | null
          font_family?: string | null
          footer_style?: string | null
          footer_text?: string | null
          header_style?: string | null
          id?: string
          is_active?: boolean | null
          logo_url?: string | null
          primary_color?: string | null
          secondary_color?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      email_events: {
        Row: {
          created_at: string
          email_id: string
          event_data: Json | null
          event_type: string
          id: string
        }
        Insert: {
          created_at?: string
          email_id: string
          event_data?: Json | null
          event_type?: string
          id?: string
        }
        Update: {
          created_at?: string
          email_id?: string
          event_data?: Json | null
          event_type?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_events_email_id_fkey"
            columns: ["email_id"]
            isOneToOne: false
            referencedRelation: "email_logs"
            referencedColumns: ["id"]
          },
        ]
      }
      email_follow_up_tasks: {
        Row: {
          completed_at: string | null
          created_at: string
          due_date: string
          email_id: string
          entity_id: string
          entity_name: string | null
          entity_type: string
          id: string
          is_auto_generated: boolean | null
          notes: string | null
          reminder_stage: number
          snoozed_until: string | null
          status: string
          tenant_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          due_date: string
          email_id: string
          entity_id: string
          entity_name?: string | null
          entity_type: string
          id?: string
          is_auto_generated?: boolean | null
          notes?: string | null
          reminder_stage?: number
          snoozed_until?: string | null
          status?: string
          tenant_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          due_date?: string
          email_id?: string
          entity_id?: string
          entity_name?: string | null
          entity_type?: string
          id?: string
          is_auto_generated?: boolean | null
          notes?: string | null
          reminder_stage?: number
          snoozed_until?: string | null
          status?: string
          tenant_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_follow_up_tasks_email_id_fkey"
            columns: ["email_id"]
            isOneToOne: false
            referencedRelation: "email_logs"
            referencedColumns: ["id"]
          },
        ]
      }
      email_logs: {
        Row: {
          attachments: Json | null
          body_preview: string | null
          closure_id: string | null
          created_at: string
          direction: string
          email_type: string
          id: string
          lead_id: string | null
          recipient_email: string
          sender_email: string
          sent_at: string | null
          status: string
          subject: string
          tenant_id: string
          updated_at: string
        }
        Insert: {
          attachments?: Json | null
          body_preview?: string | null
          closure_id?: string | null
          created_at?: string
          direction?: string
          email_type?: string
          id?: string
          lead_id?: string | null
          recipient_email: string
          sender_email: string
          sent_at?: string | null
          status?: string
          subject: string
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          attachments?: Json | null
          body_preview?: string | null
          closure_id?: string | null
          created_at?: string
          direction?: string
          email_type?: string
          id?: string
          lead_id?: string | null
          recipient_email?: string
          sender_email?: string
          sent_at?: string | null
          status?: string
          subject?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_logs_closure_id_fkey"
            columns: ["closure_id"]
            isOneToOne: false
            referencedRelation: "closures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_logs_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      email_queue: {
        Row: {
          attempt_count: number | null
          closure_id: string | null
          created_at: string | null
          created_by: string | null
          email_type: string
          error_details: Json | null
          error_message: string | null
          from_email: string | null
          from_name: string | null
          html_body: string
          id: string
          last_attempt_at: string | null
          lead_id: string | null
          max_attempts: number | null
          metadata: Json | null
          next_retry_at: string | null
          priority: number | null
          recipient_email: string
          recipient_name: string | null
          sent_at: string | null
          status: Database["public"]["Enums"]["email_queue_status"] | null
          subject: string
          tenant_id: string | null
          text_body: string | null
          updated_at: string | null
        }
        Insert: {
          attempt_count?: number | null
          closure_id?: string | null
          created_at?: string | null
          created_by?: string | null
          email_type: string
          error_details?: Json | null
          error_message?: string | null
          from_email?: string | null
          from_name?: string | null
          html_body: string
          id?: string
          last_attempt_at?: string | null
          lead_id?: string | null
          max_attempts?: number | null
          metadata?: Json | null
          next_retry_at?: string | null
          priority?: number | null
          recipient_email: string
          recipient_name?: string | null
          sent_at?: string | null
          status?: Database["public"]["Enums"]["email_queue_status"] | null
          subject: string
          tenant_id?: string | null
          text_body?: string | null
          updated_at?: string | null
        }
        Update: {
          attempt_count?: number | null
          closure_id?: string | null
          created_at?: string | null
          created_by?: string | null
          email_type?: string
          error_details?: Json | null
          error_message?: string | null
          from_email?: string | null
          from_name?: string | null
          html_body?: string
          id?: string
          last_attempt_at?: string | null
          lead_id?: string | null
          max_attempts?: number | null
          metadata?: Json | null
          next_retry_at?: string | null
          priority?: number | null
          recipient_email?: string
          recipient_name?: string | null
          sent_at?: string | null
          status?: Database["public"]["Enums"]["email_queue_status"] | null
          subject?: string
          tenant_id?: string | null
          text_body?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "email_queue_closure_id_fkey"
            columns: ["closure_id"]
            isOneToOne: false
            referencedRelation: "closures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_queue_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      email_signatures: {
        Row: {
          brand_color: string | null
          created_at: string
          designation: string | null
          display_name: string | null
          email: string | null
          font_family: string | null
          id: string
          is_active: boolean | null
          is_default: boolean | null
          layout_style: string | null
          logo_url: string | null
          phone: string | null
          photo_url: string | null
          signature_name: string
          tenant_id: string | null
          updated_at: string
          user_id: string
          website: string | null
        }
        Insert: {
          brand_color?: string | null
          created_at?: string
          designation?: string | null
          display_name?: string | null
          email?: string | null
          font_family?: string | null
          id?: string
          is_active?: boolean | null
          is_default?: boolean | null
          layout_style?: string | null
          logo_url?: string | null
          phone?: string | null
          photo_url?: string | null
          signature_name?: string
          tenant_id?: string | null
          updated_at?: string
          user_id: string
          website?: string | null
        }
        Update: {
          brand_color?: string | null
          created_at?: string
          designation?: string | null
          display_name?: string | null
          email?: string | null
          font_family?: string | null
          id?: string
          is_active?: boolean | null
          is_default?: boolean | null
          layout_style?: string | null
          logo_url?: string | null
          phone?: string | null
          photo_url?: string | null
          signature_name?: string
          tenant_id?: string | null
          updated_at?: string
          user_id?: string
          website?: string | null
        }
        Relationships: []
      }
      email_sync_accounts: {
        Row: {
          access_token_encrypted: string | null
          connection_status: string | null
          created_at: string
          email_address: string
          error_message: string | null
          id: string
          last_sync_at: string | null
          last_sync_status: string | null
          provider: string
          refresh_token_encrypted: string | null
          sync_cursor: string | null
          sync_enabled: boolean | null
          tenant_id: string | null
          token_expires_at: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          access_token_encrypted?: string | null
          connection_status?: string | null
          created_at?: string
          email_address: string
          error_message?: string | null
          id?: string
          last_sync_at?: string | null
          last_sync_status?: string | null
          provider: string
          refresh_token_encrypted?: string | null
          sync_cursor?: string | null
          sync_enabled?: boolean | null
          tenant_id?: string | null
          token_expires_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          access_token_encrypted?: string | null
          connection_status?: string | null
          created_at?: string
          email_address?: string
          error_message?: string | null
          id?: string
          last_sync_at?: string | null
          last_sync_status?: string | null
          provider?: string
          refresh_token_encrypted?: string | null
          sync_cursor?: string | null
          sync_enabled?: boolean | null
          tenant_id?: string | null
          token_expires_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_sync_accounts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      email_threads: {
        Row: {
          created_at: string
          id: string
          is_replied: boolean | null
          last_message_at: string | null
          lead_id: string | null
          message_count: number | null
          prospect_id: string | null
          subject: string
          tenant_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_replied?: boolean | null
          last_message_at?: string | null
          lead_id?: string | null
          message_count?: number | null
          prospect_id?: string | null
          subject: string
          tenant_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_replied?: boolean | null
          last_message_at?: string | null
          lead_id?: string | null
          message_count?: number | null
          prospect_id?: string | null
          subject?: string
          tenant_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_threads_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_threads_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_ranges_master: {
        Row: {
          apollo_filter: string | null
          display_order: number
          id: string
          max_value: number | null
          min_value: number
          range_label: string
          segment_type: string
        }
        Insert: {
          apollo_filter?: string | null
          display_order: number
          id?: string
          max_value?: number | null
          min_value: number
          range_label: string
          segment_type: string
        }
        Update: {
          apollo_filter?: string | null
          display_order?: number
          id?: string
          max_value?: number | null
          min_value?: number
          range_label?: string
          segment_type?: string
        }
        Relationships: []
      }
      encrypted_fields: {
        Row: {
          created_at: string
          encrypted_value: string
          entity_id: string
          entity_type: string
          field_key: string
          id: string
          tenant_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          encrypted_value: string
          entity_id: string
          entity_type: string
          field_key: string
          id?: string
          tenant_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          encrypted_value?: string
          entity_id?: string
          entity_type?: string
          field_key?: string
          id?: string
          tenant_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "encrypted_fields_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      enterprise_incentive_plans: {
        Row: {
          base_value: number | null
          created_at: string | null
          created_by: string | null
          description: string | null
          eligibility_rules: Json | null
          frequency: string
          id: string
          incentive_basis: string
          incentive_type: string
          is_active: boolean | null
          is_default: boolean | null
          min_deal_value: number | null
          min_target_percentage: number | null
          percentage_value: number | null
          plan_name: string
          slabs: Json | null
          tenant_id: string
          updated_at: string | null
        }
        Insert: {
          base_value?: number | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          eligibility_rules?: Json | null
          frequency: string
          id?: string
          incentive_basis: string
          incentive_type: string
          is_active?: boolean | null
          is_default?: boolean | null
          min_deal_value?: number | null
          min_target_percentage?: number | null
          percentage_value?: number | null
          plan_name: string
          slabs?: Json | null
          tenant_id?: string
          updated_at?: string | null
        }
        Update: {
          base_value?: number | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          eligibility_rules?: Json | null
          frequency?: string
          id?: string
          incentive_basis?: string
          incentive_type?: string
          is_active?: boolean | null
          is_default?: boolean | null
          min_deal_value?: number | null
          min_target_percentage?: number | null
          percentage_value?: number | null
          plan_name?: string
          slabs?: Json | null
          tenant_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "incentive_plans_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "incentive_plans_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      enterprise_incentive_slabs: {
        Row: {
          created_at: string | null
          fixed_bonus: number | null
          id: string
          incentive_percentage: number | null
          label: string | null
          max_percentage_achievement: number | null
          min_percentage_achievement: number
          plan_id: string
          tenant_id: string
        }
        Insert: {
          created_at?: string | null
          fixed_bonus?: number | null
          id?: string
          incentive_percentage?: number | null
          label?: string | null
          max_percentage_achievement?: number | null
          min_percentage_achievement?: number
          plan_id: string
          tenant_id: string
        }
        Update: {
          created_at?: string | null
          fixed_bonus?: number | null
          id?: string
          incentive_percentage?: number | null
          label?: string | null
          max_percentage_achievement?: number | null
          min_percentage_achievement?: number
          plan_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "enterprise_incentive_slabs_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "enterprise_incentive_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      entity_activity_logs: {
        Row: {
          action_type: string
          created_at: string
          entity_id: string
          entity_type: string
          field_name: string | null
          id: string
          metadata: Json | null
          new_value: string | null
          old_value: string | null
          performed_by: string | null
          tenant_id: string | null
        }
        Insert: {
          action_type: string
          created_at?: string
          entity_id: string
          entity_type: string
          field_name?: string | null
          id?: string
          metadata?: Json | null
          new_value?: string | null
          old_value?: string | null
          performed_by?: string | null
          tenant_id?: string | null
        }
        Update: {
          action_type?: string
          created_at?: string
          entity_id?: string
          entity_type?: string
          field_name?: string | null
          id?: string
          metadata?: Json | null
          new_value?: string | null
          old_value?: string | null
          performed_by?: string | null
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "entity_activity_logs_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      entity_comments: {
        Row: {
          content: string
          created_at: string
          edited_at: string | null
          entity_id: string
          entity_type: string
          id: string
          is_edited: boolean
          tenant_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          edited_at?: string | null
          entity_id: string
          entity_type: string
          id?: string
          is_edited?: boolean
          tenant_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          edited_at?: string | null
          entity_id?: string
          entity_type?: string
          id?: string
          is_edited?: boolean
          tenant_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "entity_comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "entity_comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      entity_tags: {
        Row: {
          created_at: string | null
          entity_id: string
          entity_type: string
          id: string
          tag_id: string
          tagged_by: string | null
          tenant_id: string | null
        }
        Insert: {
          created_at?: string | null
          entity_id: string
          entity_type: string
          id?: string
          tag_id: string
          tagged_by?: string | null
          tenant_id?: string | null
        }
        Update: {
          created_at?: string | null
          entity_id?: string
          entity_type?: string
          id?: string
          tag_id?: string
          tagged_by?: string | null
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "entity_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "tags"
            referencedColumns: ["id"]
          },
        ]
      }
      environment_config: {
        Row: {
          allow_restore_from: string[] | null
          allow_restore_to: string[] | null
          created_at: string | null
          environment_label: string
          id: string
          is_current: boolean | null
          tenant_id: string | null
          updated_at: string | null
        }
        Insert: {
          allow_restore_from?: string[] | null
          allow_restore_to?: string[] | null
          created_at?: string | null
          environment_label: string
          id?: string
          is_current?: boolean | null
          tenant_id?: string | null
          updated_at?: string | null
        }
        Update: {
          allow_restore_from?: string[] | null
          allow_restore_to?: string[] | null
          created_at?: string | null
          environment_label?: string
          id?: string
          is_current?: boolean | null
          tenant_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      epics: {
        Row: {
          created_at: string
          description: string | null
          epic_name: string
          id: string
          project_id: string
          status: string
          tenant_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          epic_name: string
          id?: string
          project_id: string
          status?: string
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          epic_name?: string
          id?: string
          project_id?: string
          status?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "epics_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "epics_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "v_project_delivery_risk"
            referencedColumns: ["project_id"]
          },
          {
            foreignKeyName: "epics_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "v_project_profitability"
            referencedColumns: ["project_id"]
          },
        ]
      }
      exchange_rate_cache: {
        Row: {
          base_currency: string
          fetched_at: string
          id: string
          is_fallback: boolean | null
          rate: number
          source: string | null
          target_currency: string
          tenant_id: string | null
        }
        Insert: {
          base_currency: string
          fetched_at?: string
          id?: string
          is_fallback?: boolean | null
          rate: number
          source?: string | null
          target_currency: string
          tenant_id?: string | null
        }
        Update: {
          base_currency?: string
          fetched_at?: string
          id?: string
          is_fallback?: boolean | null
          rate?: number
          source?: string | null
          target_currency?: string
          tenant_id?: string | null
        }
        Relationships: []
      }
      external_invoice_status: {
        Row: {
          closure_id: string
          created_at: string | null
          currency: string | null
          external_invoice_date: string | null
          external_invoice_number: string | null
          external_system: string | null
          id: string
          invoice_amount: number | null
          invoice_generated: boolean | null
          last_payment_date: string | null
          last_sync_at: string | null
          notes: string | null
          payment_received: number | null
          payment_status: string | null
          proforma_id: string | null
          sync_error: string | null
          sync_status: string | null
          tenant_id: string | null
          updated_at: string | null
          updated_by: string | null
        }
        Insert: {
          closure_id: string
          created_at?: string | null
          currency?: string | null
          external_invoice_date?: string | null
          external_invoice_number?: string | null
          external_system?: string | null
          id?: string
          invoice_amount?: number | null
          invoice_generated?: boolean | null
          last_payment_date?: string | null
          last_sync_at?: string | null
          notes?: string | null
          payment_received?: number | null
          payment_status?: string | null
          proforma_id?: string | null
          sync_error?: string | null
          sync_status?: string | null
          tenant_id?: string | null
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          closure_id?: string
          created_at?: string | null
          currency?: string | null
          external_invoice_date?: string | null
          external_invoice_number?: string | null
          external_system?: string | null
          id?: string
          invoice_amount?: number | null
          invoice_generated?: boolean | null
          last_payment_date?: string | null
          last_sync_at?: string | null
          notes?: string | null
          payment_received?: number | null
          payment_status?: string | null
          proforma_id?: string | null
          sync_error?: string | null
          sync_status?: string | null
          tenant_id?: string | null
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "external_invoice_status_closure_id_fkey"
            columns: ["closure_id"]
            isOneToOne: true
            referencedRelation: "closures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "external_invoice_status_proforma_id_fkey"
            columns: ["proforma_id"]
            isOneToOne: false
            referencedRelation: "proforma_invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "external_invoice_status_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "external_invoice_status_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      faq_knowledge: {
        Row: {
          answer: string
          category: string
          created_at: string
          created_by: string
          display_order: number | null
          id: string
          is_active: boolean | null
          keywords: string[] | null
          question: string
          tenant_id: string | null
          updated_at: string
        }
        Insert: {
          answer: string
          category: string
          created_at?: string
          created_by: string
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          keywords?: string[] | null
          question: string
          tenant_id?: string | null
          updated_at?: string
        }
        Update: {
          answer?: string
          category?: string
          created_at?: string
          created_by?: string
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          keywords?: string[] | null
          question?: string
          tenant_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      feature_flags: {
        Row: {
          addon_key: string | null
          category: string | null
          created_at: string | null
          description: string | null
          enterprise_enabled: boolean | null
          feature_key: string
          feature_name: string
          growth_enabled: boolean | null
          id: string
          is_addon: boolean | null
          starter_enabled: boolean | null
          updated_at: string | null
        }
        Insert: {
          addon_key?: string | null
          category?: string | null
          created_at?: string | null
          description?: string | null
          enterprise_enabled?: boolean | null
          feature_key: string
          feature_name: string
          growth_enabled?: boolean | null
          id?: string
          is_addon?: boolean | null
          starter_enabled?: boolean | null
          updated_at?: string | null
        }
        Update: {
          addon_key?: string | null
          category?: string | null
          created_at?: string | null
          description?: string | null
          enterprise_enabled?: boolean | null
          feature_key?: string
          feature_name?: string
          growth_enabled?: boolean | null
          id?: string
          is_addon?: boolean | null
          starter_enabled?: boolean | null
          updated_at?: string | null
        }
        Relationships: []
      }
      feature_link_events: {
        Row: {
          created_at: string
          error_message: string | null
          event_type: string
          id: string
          payload: Json | null
          processed_at: string | null
          source_entity_id: string | null
          source_entity_type: string | null
          source_module: string
          status: string | null
          target_modules: Json | null
          tenant_id: string
        }
        Insert: {
          created_at?: string
          error_message?: string | null
          event_type: string
          id?: string
          payload?: Json | null
          processed_at?: string | null
          source_entity_id?: string | null
          source_entity_type?: string | null
          source_module: string
          status?: string | null
          target_modules?: Json | null
          tenant_id: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          event_type?: string
          id?: string
          payload?: Json | null
          processed_at?: string | null
          source_entity_id?: string | null
          source_entity_type?: string | null
          source_module?: string
          status?: string | null
          target_modules?: Json | null
          tenant_id?: string
        }
        Relationships: []
      }
      feature_trials: {
        Row: {
          addon_key: string | null
          converted_at: string | null
          converted_to_paid: boolean | null
          created_at: string
          expires_at: string
          feature_key: string
          id: string
          is_active: boolean
          started_at: string
          started_by: string | null
          tenant_id: string
          trial_duration_days: number
        }
        Insert: {
          addon_key?: string | null
          converted_at?: string | null
          converted_to_paid?: boolean | null
          created_at?: string
          expires_at: string
          feature_key: string
          id?: string
          is_active?: boolean
          started_at?: string
          started_by?: string | null
          tenant_id: string
          trial_duration_days?: number
        }
        Update: {
          addon_key?: string | null
          converted_at?: string | null
          converted_to_paid?: boolean | null
          created_at?: string
          expires_at?: string
          feature_key?: string
          id?: string
          is_active?: boolean
          started_at?: string
          started_by?: string | null
          tenant_id?: string
          trial_duration_days?: number
        }
        Relationships: [
          {
            foreignKeyName: "feature_trials_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      feature_usage_logs: {
        Row: {
          feature_key: string
          id: string
          metadata: Json | null
          period: string
          period_start: string
          recorded_at: string
          tenant_id: string
          usage_value: number
        }
        Insert: {
          feature_key: string
          id?: string
          metadata?: Json | null
          period?: string
          period_start?: string
          recorded_at?: string
          tenant_id: string
          usage_value?: number
        }
        Update: {
          feature_key?: string
          id?: string
          metadata?: Json | null
          period?: string
          period_start?: string
          recorded_at?: string
          tenant_id?: string
          usage_value?: number
        }
        Relationships: [
          {
            foreignKeyName: "feature_usage_logs_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      feature_usage_stats: {
        Row: {
          created_at: string | null
          feature_key: string
          id: string
          tenant_id: string
          unique_users: number | null
          updated_at: string | null
          usage_count: number | null
          usage_date: string
        }
        Insert: {
          created_at?: string | null
          feature_key: string
          id?: string
          tenant_id: string
          unique_users?: number | null
          updated_at?: string | null
          usage_count?: number | null
          usage_date: string
        }
        Update: {
          created_at?: string | null
          feature_key?: string
          id?: string
          tenant_id?: string
          unique_users?: number | null
          updated_at?: string | null
          usage_count?: number | null
          usage_date?: string
        }
        Relationships: []
      }
      features_master: {
        Row: {
          created_at: string | null
          description: string | null
          display_order: number | null
          feature_key: string
          feature_name: string
          id: string
          is_active: boolean | null
          module_key: string
          required_plan: string
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          feature_key: string
          feature_name: string
          id?: string
          is_active?: boolean | null
          module_key: string
          required_plan?: string
        }
        Update: {
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          feature_key?: string
          feature_name?: string
          id?: string
          is_active?: boolean | null
          module_key?: string
          required_plan?: string
        }
        Relationships: []
      }
      field_change_log: {
        Row: {
          change_type: string
          changed_by: string
          created_at: string
          field_definition_id: string | null
          id: string
          new_values: Json | null
          old_values: Json | null
          tenant_id: string | null
        }
        Insert: {
          change_type: string
          changed_by: string
          created_at?: string
          field_definition_id?: string | null
          id?: string
          new_values?: Json | null
          old_values?: Json | null
          tenant_id?: string | null
        }
        Update: {
          change_type?: string
          changed_by?: string
          created_at?: string
          field_definition_id?: string | null
          id?: string
          new_values?: Json | null
          old_values?: Json | null
          tenant_id?: string | null
        }
        Relationships: []
      }
      field_permissions: {
        Row: {
          can_edit: boolean | null
          can_view: boolean | null
          created_at: string
          field_definition_id: string | null
          id: string
          is_hidden: boolean | null
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
        }
        Insert: {
          can_edit?: boolean | null
          can_view?: boolean | null
          created_at?: string
          field_definition_id?: string | null
          id?: string
          is_hidden?: boolean | null
          role: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Update: {
          can_edit?: boolean | null
          can_view?: boolean | null
          created_at?: string
          field_definition_id?: string | null
          id?: string
          is_hidden?: boolean | null
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "field_permissions_field_definition_id_fkey"
            columns: ["field_definition_id"]
            isOneToOne: false
            referencedRelation: "custom_field_definitions"
            referencedColumns: ["id"]
          },
        ]
      }
      field_service_visits: {
        Row: {
          amc_contract_id: string | null
          asset_id: string | null
          assigned_by: string | null
          assigned_user_id: string | null
          check_in_lat: number | null
          check_in_lng: number | null
          check_in_time: string | null
          check_out_lat: number | null
          check_out_lng: number | null
          check_out_time: string | null
          client_feedback: string | null
          client_id: string | null
          created_at: string
          created_by: string | null
          customer_signature: boolean | null
          deal_id: string | null
          distance_km: number | null
          expected_duration: string | null
          id: string
          instructions: string | null
          issue_resolved: boolean | null
          location: string | null
          parts_used: string | null
          priority: string | null
          problem_description: string | null
          report_notes: string | null
          scheduled_time: string | null
          status: string
          tenant_id: string
          updated_at: string
          visit_date: string
          visit_title: string | null
          visit_type: string | null
          work_done_summary: string | null
          work_order_id: string | null
        }
        Insert: {
          amc_contract_id?: string | null
          asset_id?: string | null
          assigned_by?: string | null
          assigned_user_id?: string | null
          check_in_lat?: number | null
          check_in_lng?: number | null
          check_in_time?: string | null
          check_out_lat?: number | null
          check_out_lng?: number | null
          check_out_time?: string | null
          client_feedback?: string | null
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          customer_signature?: boolean | null
          deal_id?: string | null
          distance_km?: number | null
          expected_duration?: string | null
          id?: string
          instructions?: string | null
          issue_resolved?: boolean | null
          location?: string | null
          parts_used?: string | null
          priority?: string | null
          problem_description?: string | null
          report_notes?: string | null
          scheduled_time?: string | null
          status?: string
          tenant_id: string
          updated_at?: string
          visit_date: string
          visit_title?: string | null
          visit_type?: string | null
          work_done_summary?: string | null
          work_order_id?: string | null
        }
        Update: {
          amc_contract_id?: string | null
          asset_id?: string | null
          assigned_by?: string | null
          assigned_user_id?: string | null
          check_in_lat?: number | null
          check_in_lng?: number | null
          check_in_time?: string | null
          check_out_lat?: number | null
          check_out_lng?: number | null
          check_out_time?: string | null
          client_feedback?: string | null
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          customer_signature?: boolean | null
          deal_id?: string | null
          distance_km?: number | null
          expected_duration?: string | null
          id?: string
          instructions?: string | null
          issue_resolved?: boolean | null
          location?: string | null
          parts_used?: string | null
          priority?: string | null
          problem_description?: string | null
          report_notes?: string | null
          scheduled_time?: string | null
          status?: string
          tenant_id?: string
          updated_at?: string
          visit_date?: string
          visit_title?: string | null
          visit_type?: string | null
          work_done_summary?: string | null
          work_order_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "field_service_visits_amc_contract_id_fkey"
            columns: ["amc_contract_id"]
            isOneToOne: false
            referencedRelation: "amc_contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "field_service_visits_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "field_service_visits_assigned_user_id_fkey"
            columns: ["assigned_user_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "field_service_visits_assigned_user_id_fkey"
            columns: ["assigned_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "field_service_visits_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "field_service_visits_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_client_lifetime_value"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "field_service_visits_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "closures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "field_service_visits_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "field_service_visits_work_order_id_fkey"
            columns: ["work_order_id"]
            isOneToOne: false
            referencedRelation: "work_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      follow_up_reminders: {
        Row: {
          completed_at: string | null
          created_at: string | null
          entity_id: string
          entity_type: string
          id: string
          is_completed: boolean | null
          is_snoozed: boolean | null
          notes: string | null
          reminder_date: string
          reminder_time: string | null
          snoozed_until: string | null
          tenant_id: string
          title: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string | null
          entity_id: string
          entity_type: string
          id?: string
          is_completed?: boolean | null
          is_snoozed?: boolean | null
          notes?: string | null
          reminder_date: string
          reminder_time?: string | null
          snoozed_until?: string | null
          tenant_id: string
          title: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string | null
          entity_id?: string
          entity_type?: string
          id?: string
          is_completed?: boolean | null
          is_snoozed?: boolean | null
          notes?: string | null
          reminder_date?: string
          reminder_time?: string | null
          snoozed_until?: string | null
          tenant_id?: string
          title?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "follow_up_reminders_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      founder_pipeline: {
        Row: {
          created_at: string
          deal_value: number | null
          expected_close_date: string | null
          id: string
          lead_source: string | null
          notes: string | null
          owner_id: string | null
          pod: Database["public"]["Enums"]["business_pod"] | null
          probability: number | null
          stage: string
          tenant_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          deal_value?: number | null
          expected_close_date?: string | null
          id?: string
          lead_source?: string | null
          notes?: string | null
          owner_id?: string | null
          pod?: Database["public"]["Enums"]["business_pod"] | null
          probability?: number | null
          stage: string
          tenant_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          deal_value?: number | null
          expected_close_date?: string | null
          id?: string
          lead_source?: string | null
          notes?: string | null
          owner_id?: string | null
          pod?: Database["public"]["Enums"]["business_pod"] | null
          probability?: number | null
          stage?: string
          tenant_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "founder_pipeline_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "founder_pipeline_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "founder_pipeline_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      gamification_settings: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          setting_key: string
          setting_value: Json | null
          tenant_id: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          setting_key: string
          setting_value?: Json | null
          tenant_id?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          setting_key?: string
          setting_value?: Json | null
          tenant_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      global_theme_settings: {
        Row: {
          accent_color: string
          button_style: Database["public"]["Enums"]["button_style"]
          card_style: Database["public"]["Enums"]["card_style"]
          created_at: string
          density: Database["public"]["Enums"]["density_mode"]
          font_family: string
          id: string
          is_active: boolean
          primary_color: string
          secondary_color: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          accent_color?: string
          button_style?: Database["public"]["Enums"]["button_style"]
          card_style?: Database["public"]["Enums"]["card_style"]
          created_at?: string
          density?: Database["public"]["Enums"]["density_mode"]
          font_family?: string
          id?: string
          is_active?: boolean
          primary_color?: string
          secondary_color?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          accent_color?: string
          button_style?: Database["public"]["Enums"]["button_style"]
          card_style?: Database["public"]["Enums"]["card_style"]
          created_at?: string
          density?: Database["public"]["Enums"]["density_mode"]
          font_family?: string
          id?: string
          is_active?: boolean
          primary_color?: string
          secondary_color?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      goods_received_notes: {
        Row: {
          attachments: Json | null
          created_at: string
          grn_number: number
          id: string
          inspection_notes: string | null
          items: Json
          notes: string | null
          purchase_order_id: string | null
          quality_status: string
          received_by: string
          received_date: string
          status: string
          tenant_id: string
          total_ordered_qty: number | null
          total_received_qty: number | null
          total_rejected_qty: number | null
          updated_at: string
          vendor_id: string
        }
        Insert: {
          attachments?: Json | null
          created_at?: string
          grn_number?: number
          id?: string
          inspection_notes?: string | null
          items?: Json
          notes?: string | null
          purchase_order_id?: string | null
          quality_status?: string
          received_by: string
          received_date?: string
          status?: string
          tenant_id: string
          total_ordered_qty?: number | null
          total_received_qty?: number | null
          total_rejected_qty?: number | null
          updated_at?: string
          vendor_id: string
        }
        Update: {
          attachments?: Json | null
          created_at?: string
          grn_number?: number
          id?: string
          inspection_notes?: string | null
          items?: Json
          notes?: string | null
          purchase_order_id?: string | null
          quality_status?: string
          received_by?: string
          received_date?: string
          status?: string
          tenant_id?: string
          total_ordered_qty?: number | null
          total_received_qty?: number | null
          total_rejected_qty?: number | null
          updated_at?: string
          vendor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "goods_received_notes_purchase_order_id_fkey"
            columns: ["purchase_order_id"]
            isOneToOne: false
            referencedRelation: "purchase_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "goods_received_notes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "goods_received_notes_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "vendors"
            referencedColumns: ["id"]
          },
        ]
      }
      hr_activities: {
        Row: {
          activity_type: string
          assigned_to: string | null
          candidate_id: string | null
          completed_at: string | null
          created_at: string
          created_by: string | null
          description: string | null
          due_date: string | null
          id: string
          is_timer_running: boolean | null
          job_opening_id: string | null
          priority: string
          remarks: string | null
          sla_breached: boolean | null
          sla_hours: number | null
          started_at: string | null
          status: string
          tenant_id: string
          time_spent_minutes: number | null
          timer_started_at: string | null
          title: string
          updated_at: string
        }
        Insert: {
          activity_type?: string
          assigned_to?: string | null
          candidate_id?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          is_timer_running?: boolean | null
          job_opening_id?: string | null
          priority?: string
          remarks?: string | null
          sla_breached?: boolean | null
          sla_hours?: number | null
          started_at?: string | null
          status?: string
          tenant_id: string
          time_spent_minutes?: number | null
          timer_started_at?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          activity_type?: string
          assigned_to?: string | null
          candidate_id?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          is_timer_running?: boolean | null
          job_opening_id?: string | null
          priority?: string
          remarks?: string | null
          sla_breached?: boolean | null
          sla_hours?: number | null
          started_at?: string | null
          status?: string
          tenant_id?: string
          time_spent_minutes?: number | null
          timer_started_at?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hr_activities_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "hr_activities_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hr_activities_candidate_id_fkey"
            columns: ["candidate_id"]
            isOneToOne: false
            referencedRelation: "hr_candidates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hr_activities_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "hr_activities_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hr_activities_job_opening_id_fkey"
            columns: ["job_opening_id"]
            isOneToOne: false
            referencedRelation: "job_openings"
            referencedColumns: ["id"]
          },
        ]
      }
      hr_activity_assignments: {
        Row: {
          activity_id: string
          assigned_by: string | null
          created_at: string
          id: string
          tenant_id: string
          user_id: string
        }
        Insert: {
          activity_id: string
          assigned_by?: string | null
          created_at?: string
          id?: string
          tenant_id: string
          user_id: string
        }
        Update: {
          activity_id?: string
          assigned_by?: string | null
          created_at?: string
          id?: string
          tenant_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hr_activity_assignments_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "hr_activities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hr_activity_assignments_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "hr_activity_assignments_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hr_activity_assignments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "hr_activity_assignments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      hr_activity_attachments: {
        Row: {
          activity_id: string
          created_at: string
          file_name: string
          file_size: number | null
          file_type: string | null
          file_url: string
          id: string
          tenant_id: string
          uploaded_by: string | null
        }
        Insert: {
          activity_id: string
          created_at?: string
          file_name: string
          file_size?: number | null
          file_type?: string | null
          file_url: string
          id?: string
          tenant_id: string
          uploaded_by?: string | null
        }
        Update: {
          activity_id?: string
          created_at?: string
          file_name?: string
          file_size?: number | null
          file_type?: string | null
          file_url?: string
          id?: string
          tenant_id?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "hr_activity_attachments_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "hr_activities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hr_activity_attachments_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "hr_activity_attachments_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      hr_activity_comments: {
        Row: {
          activity_id: string
          content: string
          created_at: string
          edited_at: string | null
          id: string
          is_edited: boolean | null
          subtask_id: string | null
          tenant_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          activity_id: string
          content: string
          created_at?: string
          edited_at?: string | null
          id?: string
          is_edited?: boolean | null
          subtask_id?: string | null
          tenant_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          activity_id?: string
          content?: string
          created_at?: string
          edited_at?: string | null
          id?: string
          is_edited?: boolean | null
          subtask_id?: string | null
          tenant_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hr_activity_comments_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "hr_activities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hr_activity_comments_subtask_id_fkey"
            columns: ["subtask_id"]
            isOneToOne: false
            referencedRelation: "hr_activity_subtasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hr_activity_comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "hr_activity_comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      hr_activity_subtasks: {
        Row: {
          activity_id: string
          assigned_to: string | null
          completed_at: string | null
          created_at: string
          created_by: string | null
          description: string | null
          due_date: string | null
          estimated_hours: number | null
          id: string
          priority: string
          sort_order: number | null
          status: string
          tenant_id: string
          title: string
          updated_at: string
        }
        Insert: {
          activity_id: string
          assigned_to?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          estimated_hours?: number | null
          id?: string
          priority?: string
          sort_order?: number | null
          status?: string
          tenant_id: string
          title: string
          updated_at?: string
        }
        Update: {
          activity_id?: string
          assigned_to?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          estimated_hours?: number | null
          id?: string
          priority?: string
          sort_order?: number | null
          status?: string
          tenant_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hr_activity_subtasks_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "hr_activities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hr_activity_subtasks_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "hr_activity_subtasks_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hr_activity_subtasks_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "hr_activity_subtasks_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      hr_activity_time_logs: {
        Row: {
          activity_id: string
          created_at: string
          duration_minutes: number | null
          end_time: string | null
          id: string
          notes: string | null
          start_time: string
          tenant_id: string
          user_id: string
        }
        Insert: {
          activity_id: string
          created_at?: string
          duration_minutes?: number | null
          end_time?: string | null
          id?: string
          notes?: string | null
          start_time: string
          tenant_id: string
          user_id: string
        }
        Update: {
          activity_id?: string
          created_at?: string
          duration_minutes?: number | null
          end_time?: string | null
          id?: string
          notes?: string | null
          start_time?: string
          tenant_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hr_activity_time_logs_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "hr_activities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hr_activity_time_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "hr_activity_time_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      hr_activity_timeline: {
        Row: {
          action_type: string
          activity_id: string
          created_at: string
          field_name: string | null
          id: string
          metadata: Json | null
          new_value: string | null
          old_value: string | null
          tenant_id: string
          user_id: string
        }
        Insert: {
          action_type: string
          activity_id: string
          created_at?: string
          field_name?: string | null
          id?: string
          metadata?: Json | null
          new_value?: string | null
          old_value?: string | null
          tenant_id: string
          user_id: string
        }
        Update: {
          action_type?: string
          activity_id?: string
          created_at?: string
          field_name?: string | null
          id?: string
          metadata?: Json | null
          new_value?: string | null
          old_value?: string | null
          tenant_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hr_activity_timeline_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "hr_activities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hr_activity_timeline_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "hr_activity_timeline_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      hr_candidate_documents: {
        Row: {
          candidate_id: string
          created_at: string
          file_name: string
          file_size: number | null
          file_type: string | null
          file_url: string
          id: string
          tenant_id: string
          uploaded_by: string | null
        }
        Insert: {
          candidate_id: string
          created_at?: string
          file_name: string
          file_size?: number | null
          file_type?: string | null
          file_url: string
          id?: string
          tenant_id: string
          uploaded_by?: string | null
        }
        Update: {
          candidate_id?: string
          created_at?: string
          file_name?: string
          file_size?: number | null
          file_type?: string | null
          file_url?: string
          id?: string
          tenant_id?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "hr_candidate_documents_candidate_id_fkey"
            columns: ["candidate_id"]
            isOneToOne: false
            referencedRelation: "hr_candidates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hr_candidate_documents_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "hr_candidate_documents_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      hr_candidate_notes: {
        Row: {
          candidate_id: string
          created_at: string
          created_by: string | null
          id: string
          note: string
          note_type: string
          tenant_id: string
        }
        Insert: {
          candidate_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          note: string
          note_type?: string
          tenant_id: string
        }
        Update: {
          candidate_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          note?: string
          note_type?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hr_candidate_notes_candidate_id_fkey"
            columns: ["candidate_id"]
            isOneToOne: false
            referencedRelation: "hr_candidates"
            referencedColumns: ["id"]
          },
        ]
      }
      hr_candidates: {
        Row: {
          created_at: string
          created_by: string | null
          education: string | null
          email: string | null
          expected_salary: number | null
          experience_years: number | null
          full_name: string
          id: string
          interview_date: string | null
          interview_notes: string | null
          interview_type: string | null
          interviewer_id: string | null
          job_opening_id: string
          joining_date: string | null
          linkedin_url: string | null
          location: string | null
          notice_period: string | null
          offer_amount: number | null
          offer_date: string | null
          offer_letter_url: string | null
          parsed_resume_data: Json | null
          phone: string | null
          present_company: string | null
          present_role: string | null
          rating: number | null
          recruitment_status: string
          rejection_reason: string | null
          remarks: string | null
          resume_url: string | null
          skills: string | null
          source: string | null
          tenant_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          education?: string | null
          email?: string | null
          expected_salary?: number | null
          experience_years?: number | null
          full_name: string
          id?: string
          interview_date?: string | null
          interview_notes?: string | null
          interview_type?: string | null
          interviewer_id?: string | null
          job_opening_id: string
          joining_date?: string | null
          linkedin_url?: string | null
          location?: string | null
          notice_period?: string | null
          offer_amount?: number | null
          offer_date?: string | null
          offer_letter_url?: string | null
          parsed_resume_data?: Json | null
          phone?: string | null
          present_company?: string | null
          present_role?: string | null
          rating?: number | null
          recruitment_status?: string
          rejection_reason?: string | null
          remarks?: string | null
          resume_url?: string | null
          skills?: string | null
          source?: string | null
          tenant_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          education?: string | null
          email?: string | null
          expected_salary?: number | null
          experience_years?: number | null
          full_name?: string
          id?: string
          interview_date?: string | null
          interview_notes?: string | null
          interview_type?: string | null
          interviewer_id?: string | null
          job_opening_id?: string
          joining_date?: string | null
          linkedin_url?: string | null
          location?: string | null
          notice_period?: string | null
          offer_amount?: number | null
          offer_date?: string | null
          offer_letter_url?: string | null
          parsed_resume_data?: Json | null
          phone?: string | null
          present_company?: string | null
          present_role?: string | null
          rating?: number | null
          recruitment_status?: string
          rejection_reason?: string | null
          remarks?: string | null
          resume_url?: string | null
          skills?: string | null
          source?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hr_candidates_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "hr_candidates_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hr_candidates_interviewer_id_fkey"
            columns: ["interviewer_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "hr_candidates_interviewer_id_fkey"
            columns: ["interviewer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hr_candidates_job_opening_id_fkey"
            columns: ["job_opening_id"]
            isOneToOne: false
            referencedRelation: "job_openings"
            referencedColumns: ["id"]
          },
        ]
      }
      hr_employees: {
        Row: {
          candidate_id: string | null
          created_at: string
          created_by: string | null
          department: string | null
          designation: string | null
          email: string | null
          employee_code: string | null
          employment_status: string
          exit_date: string | null
          exit_interview_done: boolean | null
          exit_reason: string | null
          final_settlement_done: boolean | null
          full_name: string
          id: string
          joining_date: string | null
          notice_period_days: number | null
          phone: string | null
          profile_id: string | null
          reporting_manager: string | null
          reporting_manager_id: string | null
          salary: number | null
          tenant_id: string
          updated_at: string
        }
        Insert: {
          candidate_id?: string | null
          created_at?: string
          created_by?: string | null
          department?: string | null
          designation?: string | null
          email?: string | null
          employee_code?: string | null
          employment_status?: string
          exit_date?: string | null
          exit_interview_done?: boolean | null
          exit_reason?: string | null
          final_settlement_done?: boolean | null
          full_name: string
          id?: string
          joining_date?: string | null
          notice_period_days?: number | null
          phone?: string | null
          profile_id?: string | null
          reporting_manager?: string | null
          reporting_manager_id?: string | null
          salary?: number | null
          tenant_id: string
          updated_at?: string
        }
        Update: {
          candidate_id?: string | null
          created_at?: string
          created_by?: string | null
          department?: string | null
          designation?: string | null
          email?: string | null
          employee_code?: string | null
          employment_status?: string
          exit_date?: string | null
          exit_interview_done?: boolean | null
          exit_reason?: string | null
          final_settlement_done?: boolean | null
          full_name?: string
          id?: string
          joining_date?: string | null
          notice_period_days?: number | null
          phone?: string | null
          profile_id?: string | null
          reporting_manager?: string | null
          reporting_manager_id?: string | null
          salary?: number | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hr_employees_candidate_id_fkey"
            columns: ["candidate_id"]
            isOneToOne: false
            referencedRelation: "hr_candidates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hr_employees_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "hr_employees_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hr_employees_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "hr_employees_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hr_employees_reporting_manager_id_fkey"
            columns: ["reporting_manager_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "hr_employees_reporting_manager_id_fkey"
            columns: ["reporting_manager_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      hr_interview_feedback: {
        Row: {
          candidate_id: string
          comments: string | null
          communication: number | null
          created_at: string
          culture_fit: number | null
          id: string
          interview_date: string | null
          interview_id: string | null
          interviewer_id: string | null
          interviewer_name: string
          job_opening_id: string | null
          overall_rating: number | null
          problem_solving: number | null
          recommendation: string
          round_type: string
          strengths: string | null
          technical_skills: number | null
          tenant_id: string
          updated_at: string
          weaknesses: string | null
        }
        Insert: {
          candidate_id: string
          comments?: string | null
          communication?: number | null
          created_at?: string
          culture_fit?: number | null
          id?: string
          interview_date?: string | null
          interview_id?: string | null
          interviewer_id?: string | null
          interviewer_name: string
          job_opening_id?: string | null
          overall_rating?: number | null
          problem_solving?: number | null
          recommendation?: string
          round_type?: string
          strengths?: string | null
          technical_skills?: number | null
          tenant_id: string
          updated_at?: string
          weaknesses?: string | null
        }
        Update: {
          candidate_id?: string
          comments?: string | null
          communication?: number | null
          created_at?: string
          culture_fit?: number | null
          id?: string
          interview_date?: string | null
          interview_id?: string | null
          interviewer_id?: string | null
          interviewer_name?: string
          job_opening_id?: string | null
          overall_rating?: number | null
          problem_solving?: number | null
          recommendation?: string
          round_type?: string
          strengths?: string | null
          technical_skills?: number | null
          tenant_id?: string
          updated_at?: string
          weaknesses?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "hr_interview_feedback_candidate_id_fkey"
            columns: ["candidate_id"]
            isOneToOne: false
            referencedRelation: "hr_candidates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hr_interview_feedback_interview_id_fkey"
            columns: ["interview_id"]
            isOneToOne: false
            referencedRelation: "hr_interviews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hr_interview_feedback_job_opening_id_fkey"
            columns: ["job_opening_id"]
            isOneToOne: false
            referencedRelation: "job_openings"
            referencedColumns: ["id"]
          },
        ]
      }
      hr_interviews: {
        Row: {
          candidate_id: string
          created_at: string
          created_by: string | null
          feedback: string | null
          id: string
          interview_date: string | null
          interview_type: string
          interviewer_id: string | null
          interviewer_name: string | null
          job_opening_id: string
          rating: number | null
          status: string
          tenant_id: string
          updated_at: string
        }
        Insert: {
          candidate_id: string
          created_at?: string
          created_by?: string | null
          feedback?: string | null
          id?: string
          interview_date?: string | null
          interview_type?: string
          interviewer_id?: string | null
          interviewer_name?: string | null
          job_opening_id: string
          rating?: number | null
          status?: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          candidate_id?: string
          created_at?: string
          created_by?: string | null
          feedback?: string | null
          id?: string
          interview_date?: string | null
          interview_type?: string
          interviewer_id?: string | null
          interviewer_name?: string | null
          job_opening_id?: string
          rating?: number | null
          status?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hr_interviews_candidate_id_fkey"
            columns: ["candidate_id"]
            isOneToOne: false
            referencedRelation: "hr_candidates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hr_interviews_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "hr_interviews_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hr_interviews_interviewer_id_fkey"
            columns: ["interviewer_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "hr_interviews_interviewer_id_fkey"
            columns: ["interviewer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hr_interviews_job_opening_id_fkey"
            columns: ["job_opening_id"]
            isOneToOne: false
            referencedRelation: "job_openings"
            referencedColumns: ["id"]
          },
        ]
      }
      hr_offer_letters: {
        Row: {
          accepted_at: string | null
          candidate_id: string
          candidate_name: string
          created_at: string
          created_by: string | null
          department: string | null
          id: string
          job_opening_id: string | null
          job_title: string
          joining_date: string | null
          letter_content: string | null
          letter_pdf_url: string | null
          location: string | null
          rejected_at: string | null
          rejection_reason: string | null
          reporting_manager: string | null
          salary_ctc: number | null
          sent_at: string | null
          status: string
          template_id: string | null
          tenant_id: string
          updated_at: string
        }
        Insert: {
          accepted_at?: string | null
          candidate_id: string
          candidate_name: string
          created_at?: string
          created_by?: string | null
          department?: string | null
          id?: string
          job_opening_id?: string | null
          job_title: string
          joining_date?: string | null
          letter_content?: string | null
          letter_pdf_url?: string | null
          location?: string | null
          rejected_at?: string | null
          rejection_reason?: string | null
          reporting_manager?: string | null
          salary_ctc?: number | null
          sent_at?: string | null
          status?: string
          template_id?: string | null
          tenant_id: string
          updated_at?: string
        }
        Update: {
          accepted_at?: string | null
          candidate_id?: string
          candidate_name?: string
          created_at?: string
          created_by?: string | null
          department?: string | null
          id?: string
          job_opening_id?: string | null
          job_title?: string
          joining_date?: string | null
          letter_content?: string | null
          letter_pdf_url?: string | null
          location?: string | null
          rejected_at?: string | null
          rejection_reason?: string | null
          reporting_manager?: string | null
          salary_ctc?: number | null
          sent_at?: string | null
          status?: string
          template_id?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hr_offer_letters_candidate_id_fkey"
            columns: ["candidate_id"]
            isOneToOne: false
            referencedRelation: "hr_candidates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hr_offer_letters_job_opening_id_fkey"
            columns: ["job_opening_id"]
            isOneToOne: false
            referencedRelation: "job_openings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hr_offer_letters_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "hr_offer_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      hr_offer_templates: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          is_default: boolean | null
          template_content: string
          template_name: string
          tenant_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_default?: boolean | null
          template_content: string
          template_name: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_default?: boolean | null
          template_content?: string
          template_name?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      hr_onboarding_documents: {
        Row: {
          candidate_id: string
          created_at: string
          document_name: string
          document_type: string
          employee_id: string | null
          file_url: string | null
          id: string
          is_verified: boolean | null
          tenant_id: string
          updated_at: string
          verified_at: string | null
          verified_by: string | null
        }
        Insert: {
          candidate_id: string
          created_at?: string
          document_name: string
          document_type: string
          employee_id?: string | null
          file_url?: string | null
          id?: string
          is_verified?: boolean | null
          tenant_id: string
          updated_at?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          candidate_id?: string
          created_at?: string
          document_name?: string
          document_type?: string
          employee_id?: string | null
          file_url?: string | null
          id?: string
          is_verified?: boolean | null
          tenant_id?: string
          updated_at?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "hr_onboarding_documents_candidate_id_fkey"
            columns: ["candidate_id"]
            isOneToOne: false
            referencedRelation: "hr_candidates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hr_onboarding_documents_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "hr_employees"
            referencedColumns: ["id"]
          },
        ]
      }
      hr_onboarding_tasks: {
        Row: {
          assigned_to: string | null
          candidate_id: string
          completed_at: string | null
          completed_by: string | null
          created_at: string
          due_date: string | null
          id: string
          is_completed: boolean
          notes: string | null
          priority: string | null
          task_name: string
          tenant_id: string
        }
        Insert: {
          assigned_to?: string | null
          candidate_id: string
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          due_date?: string | null
          id?: string
          is_completed?: boolean
          notes?: string | null
          priority?: string | null
          task_name: string
          tenant_id: string
        }
        Update: {
          assigned_to?: string | null
          candidate_id?: string
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          due_date?: string | null
          id?: string
          is_completed?: boolean
          notes?: string | null
          priority?: string | null
          task_name?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hr_onboarding_tasks_candidate_id_fkey"
            columns: ["candidate_id"]
            isOneToOne: false
            referencedRelation: "hr_candidates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hr_onboarding_tasks_completed_by_fkey"
            columns: ["completed_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "hr_onboarding_tasks_completed_by_fkey"
            columns: ["completed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      hr_referrals: {
        Row: {
          candidate_email: string | null
          candidate_id: string | null
          candidate_name: string
          candidate_phone: string | null
          created_at: string
          id: string
          job_opening_id: string | null
          referral_status: string
          referred_by: string
          reward_amount: number | null
          reward_paid: boolean | null
          tenant_id: string
          updated_at: string
        }
        Insert: {
          candidate_email?: string | null
          candidate_id?: string | null
          candidate_name: string
          candidate_phone?: string | null
          created_at?: string
          id?: string
          job_opening_id?: string | null
          referral_status?: string
          referred_by: string
          reward_amount?: number | null
          reward_paid?: boolean | null
          tenant_id: string
          updated_at?: string
        }
        Update: {
          candidate_email?: string | null
          candidate_id?: string | null
          candidate_name?: string
          candidate_phone?: string | null
          created_at?: string
          id?: string
          job_opening_id?: string | null
          referral_status?: string
          referred_by?: string
          reward_amount?: number | null
          reward_paid?: boolean | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hr_referrals_candidate_id_fkey"
            columns: ["candidate_id"]
            isOneToOne: false
            referencedRelation: "hr_candidates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hr_referrals_job_opening_id_fkey"
            columns: ["job_opening_id"]
            isOneToOne: false
            referencedRelation: "job_openings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hr_referrals_referred_by_fkey"
            columns: ["referred_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "hr_referrals_referred_by_fkey"
            columns: ["referred_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      incentive_analytics_snapshots: {
        Row: {
          churn_rate: number | null
          created_at: string | null
          deals_cancelled: number | null
          deals_closed: number | null
          deals_refunded: number | null
          id: string
          performance_score: number | null
          retention_score: number | null
          revenue_generated: number | null
          snapshot_date: string
          tenant_id: string | null
          total_incentive_earned: number | null
          user_id: string | null
        }
        Insert: {
          churn_rate?: number | null
          created_at?: string | null
          deals_cancelled?: number | null
          deals_closed?: number | null
          deals_refunded?: number | null
          id?: string
          performance_score?: number | null
          retention_score?: number | null
          revenue_generated?: number | null
          snapshot_date: string
          tenant_id?: string | null
          total_incentive_earned?: number | null
          user_id?: string | null
        }
        Update: {
          churn_rate?: number | null
          created_at?: string | null
          deals_cancelled?: number | null
          deals_closed?: number | null
          deals_refunded?: number | null
          id?: string
          performance_score?: number | null
          retention_score?: number | null
          revenue_generated?: number | null
          snapshot_date?: string
          tenant_id?: string | null
          total_incentive_earned?: number | null
          user_id?: string | null
        }
        Relationships: []
      }
      incentive_approval_flow: {
        Row: {
          action_at: string | null
          approver_id: string | null
          approver_role: string
          calculation_id: string
          comments: string | null
          created_at: string | null
          id: string
          status: string
          step_order: number
          tenant_id: string
        }
        Insert: {
          action_at?: string | null
          approver_id?: string | null
          approver_role: string
          calculation_id: string
          comments?: string | null
          created_at?: string | null
          id?: string
          status?: string
          step_order: number
          tenant_id?: string
        }
        Update: {
          action_at?: string | null
          approver_id?: string | null
          approver_role?: string
          calculation_id?: string
          comments?: string | null
          created_at?: string | null
          id?: string
          status?: string
          step_order?: number
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "incentive_approval_flow_approver_id_fkey"
            columns: ["approver_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "incentive_approval_flow_approver_id_fkey"
            columns: ["approver_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "incentive_approval_flow_calculation_id_fkey"
            columns: ["calculation_id"]
            isOneToOne: false
            referencedRelation: "incentive_calculations"
            referencedColumns: ["id"]
          },
        ]
      }
      incentive_approvals: {
        Row: {
          ai_bonus_id: string | null
          approval_status: string | null
          approved_at: string | null
          approved_by: string | null
          created_at: string | null
          id: string
          incentive_tracking_id: string | null
          rejection_reason: string | null
          tenant_id: string
          updated_at: string | null
        }
        Insert: {
          ai_bonus_id?: string | null
          approval_status?: string | null
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string | null
          id?: string
          incentive_tracking_id?: string | null
          rejection_reason?: string | null
          tenant_id: string
          updated_at?: string | null
        }
        Update: {
          ai_bonus_id?: string | null
          approval_status?: string | null
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string | null
          id?: string
          incentive_tracking_id?: string | null
          rejection_reason?: string | null
          tenant_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "incentive_approvals_ai_bonus_id_fkey"
            columns: ["ai_bonus_id"]
            isOneToOne: false
            referencedRelation: "ai_performance_bonus"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "incentive_approvals_incentive_tracking_id_fkey"
            columns: ["incentive_tracking_id"]
            isOneToOne: false
            referencedRelation: "user_incentive_tracking"
            referencedColumns: ["id"]
          },
        ]
      }
      incentive_audit_logs: {
        Row: {
          action_type: string
          actor_id: string
          created_at: string | null
          entity_id: string | null
          entity_type: string
          id: string
          metadata: Json | null
          new_values: Json | null
          old_values: Json | null
          reason: string | null
          tenant_id: string | null
        }
        Insert: {
          action_type: string
          actor_id: string
          created_at?: string | null
          entity_id?: string | null
          entity_type: string
          id?: string
          metadata?: Json | null
          new_values?: Json | null
          old_values?: Json | null
          reason?: string | null
          tenant_id?: string | null
        }
        Update: {
          action_type?: string
          actor_id?: string
          created_at?: string | null
          entity_id?: string | null
          entity_type?: string
          id?: string
          metadata?: Json | null
          new_values?: Json | null
          old_values?: Json | null
          reason?: string | null
          tenant_id?: string | null
        }
        Relationships: []
      }
      incentive_calculations: {
        Row: {
          achieved_value: number | null
          achievement_percentage: number | null
          approved_at: string | null
          approved_by: string | null
          base_incentive: number | null
          bonus_incentive: number | null
          branch_id: string | null
          calculation_details: Json | null
          created_at: string | null
          deductions: number | null
          id: string
          is_locked: boolean
          paid_at: string | null
          payment_reference: string | null
          period_end: string
          period_start: string
          period_type: string
          plan_id: string | null
          rejection_reason: string | null
          status: string
          target_value: number | null
          team_share: number | null
          tenant_id: string
          total_incentive: number | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          achieved_value?: number | null
          achievement_percentage?: number | null
          approved_at?: string | null
          approved_by?: string | null
          base_incentive?: number | null
          bonus_incentive?: number | null
          branch_id?: string | null
          calculation_details?: Json | null
          created_at?: string | null
          deductions?: number | null
          id?: string
          is_locked?: boolean
          paid_at?: string | null
          payment_reference?: string | null
          period_end: string
          period_start: string
          period_type: string
          plan_id?: string | null
          rejection_reason?: string | null
          status?: string
          target_value?: number | null
          team_share?: number | null
          tenant_id?: string
          total_incentive?: number | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          achieved_value?: number | null
          achievement_percentage?: number | null
          approved_at?: string | null
          approved_by?: string | null
          base_incentive?: number | null
          bonus_incentive?: number | null
          branch_id?: string | null
          calculation_details?: Json | null
          created_at?: string | null
          deductions?: number | null
          id?: string
          is_locked?: boolean
          paid_at?: string | null
          payment_reference?: string | null
          period_end?: string
          period_start?: string
          period_type?: string
          plan_id?: string | null
          rejection_reason?: string | null
          status?: string
          target_value?: number | null
          team_share?: number | null
          tenant_id?: string
          total_incentive?: number | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "incentive_calculations_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "incentive_calculations_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "incentive_calculations_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "incentive_calculations_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["branch_id"]
          },
          {
            foreignKeyName: "incentive_calculations_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "enterprise_incentive_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "incentive_calculations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "incentive_calculations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      incentive_change_logs: {
        Row: {
          action: string
          changed_by: string
          created_at: string | null
          entity_id: string
          entity_type: string
          id: string
          ip_address: string | null
          new_values: Json | null
          old_values: Json | null
          reason: string | null
          tenant_id: string
        }
        Insert: {
          action: string
          changed_by: string
          created_at?: string | null
          entity_id: string
          entity_type: string
          id?: string
          ip_address?: string | null
          new_values?: Json | null
          old_values?: Json | null
          reason?: string | null
          tenant_id?: string
        }
        Update: {
          action?: string
          changed_by?: string
          created_at?: string | null
          entity_id?: string
          entity_type?: string
          id?: string
          ip_address?: string | null
          new_values?: Json | null
          old_values?: Json | null
          reason?: string | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "incentive_change_logs_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "incentive_change_logs_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      incentive_distribution: {
        Row: {
          attributed_amount: number
          closure_id: string | null
          created_at: string
          deal_amount: number
          id: string
          incentive_amount: number
          role_level: string
          split_percentage: number
          status: string
          tenant_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          attributed_amount?: number
          closure_id?: string | null
          created_at?: string
          deal_amount?: number
          id?: string
          incentive_amount?: number
          role_level?: string
          split_percentage?: number
          status?: string
          tenant_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          attributed_amount?: number
          closure_id?: string | null
          created_at?: string
          deal_amount?: number
          id?: string
          incentive_amount?: number
          role_level?: string
          split_percentage?: number
          status?: string
          tenant_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "incentive_distribution_closure_id_fkey"
            columns: ["closure_id"]
            isOneToOne: false
            referencedRelation: "closures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "incentive_distribution_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      incentive_global_config: {
        Row: {
          config_key: string
          config_value: Json
          created_at: string | null
          description: string | null
          id: string
          is_locked: boolean | null
          tenant_id: string
          updated_at: string | null
        }
        Insert: {
          config_key: string
          config_value?: Json
          created_at?: string | null
          description?: string | null
          id?: string
          is_locked?: boolean | null
          tenant_id?: string
          updated_at?: string | null
        }
        Update: {
          config_key?: string
          config_value?: Json
          created_at?: string | null
          description?: string | null
          id?: string
          is_locked?: boolean | null
          tenant_id?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      incentive_penalties: {
        Row: {
          applied_at: string
          created_at: string
          created_by: string | null
          id: string
          is_reversed: boolean
          penalty_amount: number
          penalty_type: string
          reason: string | null
          reference_id: string | null
          reference_type: string | null
          reversed_at: string | null
          reversed_by: string | null
          tenant_id: string
          user_id: string
        }
        Insert: {
          applied_at?: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_reversed?: boolean
          penalty_amount?: number
          penalty_type?: string
          reason?: string | null
          reference_id?: string | null
          reference_type?: string | null
          reversed_at?: string | null
          reversed_by?: string | null
          tenant_id: string
          user_id: string
        }
        Update: {
          applied_at?: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_reversed?: boolean
          penalty_amount?: number
          penalty_type?: string
          reason?: string | null
          reference_id?: string | null
          reference_type?: string | null
          reversed_at?: string | null
          reversed_by?: string | null
          tenant_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "incentive_penalties_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      incentive_summary_cache: {
        Row: {
          created_at: string | null
          deals_count: number | null
          entity_id: string
          entity_type: string
          id: string
          last_calculated_at: string | null
          pending_approval_count: number | null
          period_key: string
          period_type: string
          tenant_id: string
          total_achieved: number | null
          total_incentive: number | null
          total_target: number | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          deals_count?: number | null
          entity_id: string
          entity_type: string
          id?: string
          last_calculated_at?: string | null
          pending_approval_count?: number | null
          period_key: string
          period_type: string
          tenant_id?: string
          total_achieved?: number | null
          total_incentive?: number | null
          total_target?: number | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          deals_count?: number | null
          entity_id?: string
          entity_type?: string
          id?: string
          last_calculated_at?: string | null
          pending_approval_count?: number | null
          period_key?: string
          period_type?: string
          tenant_id?: string
          total_achieved?: number | null
          total_incentive?: number | null
          total_target?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      incentive_wallet: {
        Row: {
          id: string
          last_updated: string
          tenant_id: string
          total_approved: number
          total_deductions: number
          total_earned: number
          total_paid: number
          total_pending: number
          user_id: string
        }
        Insert: {
          id?: string
          last_updated?: string
          tenant_id: string
          total_approved?: number
          total_deductions?: number
          total_earned?: number
          total_paid?: number
          total_pending?: number
          user_id: string
        }
        Update: {
          id?: string
          last_updated?: string
          tenant_id?: string
          total_approved?: number
          total_deductions?: number
          total_earned?: number
          total_paid?: number
          total_pending?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "incentive_wallet_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      incentives: {
        Row: {
          created_at: string
          deals_closed: number | null
          id: string
          incentive_adjustment_reason: string | null
          incentive_amount: number | null
          incentive_eligibility_reason: string | null
          incentive_hold_flag: boolean | null
          is_archived: boolean | null
          last_updated_at: string | null
          last_updated_by: string | null
          month: string
          payout_mode: string | null
          sales_executive_id: string
          source_channel_detail: string | null
          status_reason: string | null
          tenant_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          deals_closed?: number | null
          id?: string
          incentive_adjustment_reason?: string | null
          incentive_amount?: number | null
          incentive_eligibility_reason?: string | null
          incentive_hold_flag?: boolean | null
          is_archived?: boolean | null
          last_updated_at?: string | null
          last_updated_by?: string | null
          month: string
          payout_mode?: string | null
          sales_executive_id: string
          source_channel_detail?: string | null
          status_reason?: string | null
          tenant_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          deals_closed?: number | null
          id?: string
          incentive_adjustment_reason?: string | null
          incentive_amount?: number | null
          incentive_eligibility_reason?: string | null
          incentive_hold_flag?: boolean | null
          is_archived?: boolean | null
          last_updated_at?: string | null
          last_updated_by?: string | null
          month?: string
          payout_mode?: string | null
          sales_executive_id?: string
          source_channel_detail?: string | null
          status_reason?: string | null
          tenant_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      industries: {
        Row: {
          created_at: string
          description: string | null
          display_order: number | null
          id: string
          is_active: boolean | null
          name: string
          tenant_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          name: string
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          name?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      industries_master: {
        Row: {
          ai_weight: number | null
          category: string
          display_order: number | null
          id: string
          industry_code: string
          industry_name: string
          is_active: boolean
          parent_industry: string | null
        }
        Insert: {
          ai_weight?: number | null
          category: string
          display_order?: number | null
          id?: string
          industry_code: string
          industry_name: string
          is_active?: boolean
          parent_industry?: string | null
        }
        Update: {
          ai_weight?: number | null
          category?: string
          display_order?: number | null
          id?: string
          industry_code?: string
          industry_name?: string
          is_active?: boolean
          parent_industry?: string | null
        }
        Relationships: []
      }
      integration_logs: {
        Row: {
          created_at: string | null
          duration_ms: number | null
          entity_id: string | null
          entity_type: string | null
          error_message: string | null
          event_type: string
          id: string
          integration_id: string | null
          ip_address: string | null
          request_payload: Json | null
          response_payload: Json | null
          status: string
          tenant_id: string
          tenant_integration_id: string | null
        }
        Insert: {
          created_at?: string | null
          duration_ms?: number | null
          entity_id?: string | null
          entity_type?: string | null
          error_message?: string | null
          event_type: string
          id?: string
          integration_id?: string | null
          ip_address?: string | null
          request_payload?: Json | null
          response_payload?: Json | null
          status: string
          tenant_id: string
          tenant_integration_id?: string | null
        }
        Update: {
          created_at?: string | null
          duration_ms?: number | null
          entity_id?: string | null
          entity_type?: string | null
          error_message?: string | null
          event_type?: string
          id?: string
          integration_id?: string | null
          ip_address?: string | null
          request_payload?: Json | null
          response_payload?: Json | null
          status?: string
          tenant_id?: string
          tenant_integration_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "integration_logs_integration_id_fkey"
            columns: ["integration_id"]
            isOneToOne: false
            referencedRelation: "integrations_master"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integration_logs_tenant_integration_id_fkey"
            columns: ["tenant_integration_id"]
            isOneToOne: false
            referencedRelation: "tenant_integrations"
            referencedColumns: ["id"]
          },
        ]
      }
      integration_settings: {
        Row: {
          allow_sales_email: boolean | null
          api_key_encrypted: string | null
          api_secret_encrypted: string | null
          auto_log_emails: boolean | null
          connection_status: string | null
          created_at: string
          default_currency: string | null
          email_priority: string | null
          environment: string | null
          error_message: string | null
          from_email: string | null
          id: string
          integration_name: string
          is_enabled: boolean | null
          is_locked: boolean | null
          last_sync_at: string | null
          last_sync_status: string | null
          lock_reason: string | null
          locked_at: string | null
          locked_by: string | null
          oauth_access_token: string | null
          oauth_expires_at: string | null
          oauth_refresh_token: string | null
          organization_id: string | null
          provider_type: string | null
          settings: Json | null
          sla_emails_enabled: boolean | null
          smtp_encryption: string | null
          smtp_from_name: string | null
          smtp_host: string | null
          smtp_password_encrypted: string | null
          smtp_port: number | null
          smtp_username: string | null
          sync_customers: boolean | null
          sync_invoices: boolean | null
          sync_payments: boolean | null
          tenant_id: string | null
          updated_at: string
          webhook_secret: string | null
        }
        Insert: {
          allow_sales_email?: boolean | null
          api_key_encrypted?: string | null
          api_secret_encrypted?: string | null
          auto_log_emails?: boolean | null
          connection_status?: string | null
          created_at?: string
          default_currency?: string | null
          email_priority?: string | null
          environment?: string | null
          error_message?: string | null
          from_email?: string | null
          id?: string
          integration_name: string
          is_enabled?: boolean | null
          is_locked?: boolean | null
          last_sync_at?: string | null
          last_sync_status?: string | null
          lock_reason?: string | null
          locked_at?: string | null
          locked_by?: string | null
          oauth_access_token?: string | null
          oauth_expires_at?: string | null
          oauth_refresh_token?: string | null
          organization_id?: string | null
          provider_type?: string | null
          settings?: Json | null
          sla_emails_enabled?: boolean | null
          smtp_encryption?: string | null
          smtp_from_name?: string | null
          smtp_host?: string | null
          smtp_password_encrypted?: string | null
          smtp_port?: number | null
          smtp_username?: string | null
          sync_customers?: boolean | null
          sync_invoices?: boolean | null
          sync_payments?: boolean | null
          tenant_id?: string | null
          updated_at?: string
          webhook_secret?: string | null
        }
        Update: {
          allow_sales_email?: boolean | null
          api_key_encrypted?: string | null
          api_secret_encrypted?: string | null
          auto_log_emails?: boolean | null
          connection_status?: string | null
          created_at?: string
          default_currency?: string | null
          email_priority?: string | null
          environment?: string | null
          error_message?: string | null
          from_email?: string | null
          id?: string
          integration_name?: string
          is_enabled?: boolean | null
          is_locked?: boolean | null
          last_sync_at?: string | null
          last_sync_status?: string | null
          lock_reason?: string | null
          locked_at?: string | null
          locked_by?: string | null
          oauth_access_token?: string | null
          oauth_expires_at?: string | null
          oauth_refresh_token?: string | null
          organization_id?: string | null
          provider_type?: string | null
          settings?: Json | null
          sla_emails_enabled?: boolean | null
          smtp_encryption?: string | null
          smtp_from_name?: string | null
          smtp_host?: string | null
          smtp_password_encrypted?: string | null
          smtp_port?: number | null
          smtp_username?: string | null
          sync_customers?: boolean | null
          sync_invoices?: boolean | null
          sync_payments?: boolean | null
          tenant_id?: string | null
          updated_at?: string
          webhook_secret?: string | null
        }
        Relationships: []
      }
      integration_sync_logs: {
        Row: {
          action: string
          created_at: string
          created_by: string | null
          error_message: string | null
          id: string
          integration_name: string
          record_id: string | null
          record_type: string | null
          request_payload: Json | null
          response_payload: Json | null
          status: string
          tenant_id: string | null
        }
        Insert: {
          action: string
          created_at?: string
          created_by?: string | null
          error_message?: string | null
          id?: string
          integration_name: string
          record_id?: string | null
          record_type?: string | null
          request_payload?: Json | null
          response_payload?: Json | null
          status?: string
          tenant_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          created_by?: string | null
          error_message?: string | null
          id?: string
          integration_name?: string
          record_id?: string | null
          record_type?: string | null
          request_payload?: Json | null
          response_payload?: Json | null
          status?: string
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "integration_sync_logs_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      integrations_master: {
        Row: {
          auth_type: string
          category: string
          created_at: string | null
          description: string | null
          docs_url: string | null
          id: string
          is_active: boolean | null
          logo_url: string | null
          name: string
          required_plan: string | null
          slug: string
          updated_at: string | null
        }
        Insert: {
          auth_type: string
          category: string
          created_at?: string | null
          description?: string | null
          docs_url?: string | null
          id?: string
          is_active?: boolean | null
          logo_url?: string | null
          name: string
          required_plan?: string | null
          slug: string
          updated_at?: string | null
        }
        Update: {
          auth_type?: string
          category?: string
          created_at?: string | null
          description?: string | null
          docs_url?: string | null
          id?: string
          is_active?: boolean | null
          logo_url?: string | null
          name?: string
          required_plan?: string | null
          slug?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      intelligence_prospects: {
        Row: {
          account_heat: number | null
          address: string | null
          ai_cold_email: string | null
          ai_linkedin_opener: string | null
          ai_recommended_service: string | null
          ai_summary: string | null
          ai_talking_points: Json | null
          assigned_to: string | null
          buying_probability: number | null
          city: string | null
          company_name: string
          company_type: string | null
          converted_at: string | null
          converted_lead_id: string | null
          country: string | null
          created_at: string
          created_by_user_id: string | null
          deleted_at: string | null
          detected_cloud: string | null
          detected_cms: string | null
          discovery_criteria: Json | null
          domain: string | null
          employee_count_max: number | null
          employee_count_min: number | null
          employee_range: string | null
          enrichment_status: string | null
          founding_year: number | null
          id: string
          ignored_by: string[] | null
          industry: string | null
          intent_level: string | null
          intent_score: number | null
          intent_signals: Json | null
          last_signal_date: string | null
          outreach_status: string | null
          primary_contact_email: string | null
          primary_contact_linkedin: string | null
          primary_contact_name: string | null
          primary_contact_phone: string | null
          primary_contact_title: string | null
          revenue_max: number | null
          revenue_min: number | null
          revenue_range: string | null
          signal_decay_applied_at: string | null
          source: string | null
          state: string | null
          sub_industry: string | null
          tags: string[] | null
          tech_stack: Json | null
          tenant_id: string
          updated_at: string
          watchlisted_by: string[] | null
          website: string | null
        }
        Insert: {
          account_heat?: number | null
          address?: string | null
          ai_cold_email?: string | null
          ai_linkedin_opener?: string | null
          ai_recommended_service?: string | null
          ai_summary?: string | null
          ai_talking_points?: Json | null
          assigned_to?: string | null
          buying_probability?: number | null
          city?: string | null
          company_name: string
          company_type?: string | null
          converted_at?: string | null
          converted_lead_id?: string | null
          country?: string | null
          created_at?: string
          created_by_user_id?: string | null
          deleted_at?: string | null
          detected_cloud?: string | null
          detected_cms?: string | null
          discovery_criteria?: Json | null
          domain?: string | null
          employee_count_max?: number | null
          employee_count_min?: number | null
          employee_range?: string | null
          enrichment_status?: string | null
          founding_year?: number | null
          id?: string
          ignored_by?: string[] | null
          industry?: string | null
          intent_level?: string | null
          intent_score?: number | null
          intent_signals?: Json | null
          last_signal_date?: string | null
          outreach_status?: string | null
          primary_contact_email?: string | null
          primary_contact_linkedin?: string | null
          primary_contact_name?: string | null
          primary_contact_phone?: string | null
          primary_contact_title?: string | null
          revenue_max?: number | null
          revenue_min?: number | null
          revenue_range?: string | null
          signal_decay_applied_at?: string | null
          source?: string | null
          state?: string | null
          sub_industry?: string | null
          tags?: string[] | null
          tech_stack?: Json | null
          tenant_id: string
          updated_at?: string
          watchlisted_by?: string[] | null
          website?: string | null
        }
        Update: {
          account_heat?: number | null
          address?: string | null
          ai_cold_email?: string | null
          ai_linkedin_opener?: string | null
          ai_recommended_service?: string | null
          ai_summary?: string | null
          ai_talking_points?: Json | null
          assigned_to?: string | null
          buying_probability?: number | null
          city?: string | null
          company_name?: string
          company_type?: string | null
          converted_at?: string | null
          converted_lead_id?: string | null
          country?: string | null
          created_at?: string
          created_by_user_id?: string | null
          deleted_at?: string | null
          detected_cloud?: string | null
          detected_cms?: string | null
          discovery_criteria?: Json | null
          domain?: string | null
          employee_count_max?: number | null
          employee_count_min?: number | null
          employee_range?: string | null
          enrichment_status?: string | null
          founding_year?: number | null
          id?: string
          ignored_by?: string[] | null
          industry?: string | null
          intent_level?: string | null
          intent_score?: number | null
          intent_signals?: Json | null
          last_signal_date?: string | null
          outreach_status?: string | null
          primary_contact_email?: string | null
          primary_contact_linkedin?: string | null
          primary_contact_name?: string | null
          primary_contact_phone?: string | null
          primary_contact_title?: string | null
          revenue_max?: number | null
          revenue_min?: number | null
          revenue_range?: string | null
          signal_decay_applied_at?: string | null
          source?: string | null
          state?: string | null
          sub_industry?: string | null
          tags?: string[] | null
          tech_stack?: Json | null
          tenant_id?: string
          updated_at?: string
          watchlisted_by?: string[] | null
          website?: string | null
        }
        Relationships: []
      }
      intent_scoring_config: {
        Row: {
          created_at: string | null
          hot_threshold: number
          id: string
          job_cloud_weight: number | null
          job_devops_weight: number | null
          job_it_manager_weight: number | null
          job_portal_weight: number
          job_security_weight: number | null
          linkedin_activity_weight: number | null
          linkedin_growth_weight: number | null
          linkedin_hiring_weight: number | null
          linkedin_role_change_weight: number | null
          linkedin_weight: number
          tenant_id: string | null
          updated_at: string | null
          warm_threshold: number
          website_form_abandon_weight: number | null
          website_frequency_weight: number | null
          website_pricing_weight: number | null
          website_service_page_weight: number | null
          website_weight: number
        }
        Insert: {
          created_at?: string | null
          hot_threshold?: number
          id?: string
          job_cloud_weight?: number | null
          job_devops_weight?: number | null
          job_it_manager_weight?: number | null
          job_portal_weight?: number
          job_security_weight?: number | null
          linkedin_activity_weight?: number | null
          linkedin_growth_weight?: number | null
          linkedin_hiring_weight?: number | null
          linkedin_role_change_weight?: number | null
          linkedin_weight?: number
          tenant_id?: string | null
          updated_at?: string | null
          warm_threshold?: number
          website_form_abandon_weight?: number | null
          website_frequency_weight?: number | null
          website_pricing_weight?: number | null
          website_service_page_weight?: number | null
          website_weight?: number
        }
        Update: {
          created_at?: string | null
          hot_threshold?: number
          id?: string
          job_cloud_weight?: number | null
          job_devops_weight?: number | null
          job_it_manager_weight?: number | null
          job_portal_weight?: number
          job_security_weight?: number | null
          linkedin_activity_weight?: number | null
          linkedin_growth_weight?: number | null
          linkedin_hiring_weight?: number | null
          linkedin_role_change_weight?: number | null
          linkedin_weight?: number
          tenant_id?: string | null
          updated_at?: string | null
          warm_threshold?: number
          website_form_abandon_weight?: number | null
          website_frequency_weight?: number | null
          website_pricing_weight?: number | null
          website_service_page_weight?: number | null
          website_weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "intent_scoring_config_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      investor_metrics: {
        Row: {
          cost_per_deal: number | null
          created_at: string
          id: string
          marketing_spend: number | null
          metric_date: string
          notes: string | null
          tenant_id: string | null
          updated_at: string
        }
        Insert: {
          cost_per_deal?: number | null
          created_at?: string
          id?: string
          marketing_spend?: number | null
          metric_date: string
          notes?: string | null
          tenant_id?: string | null
          updated_at?: string
        }
        Update: {
          cost_per_deal?: number | null
          created_at?: string
          id?: string
          marketing_spend?: number | null
          metric_date?: string
          notes?: string | null
          tenant_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "investor_metrics_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      invoice_audit_log: {
        Row: {
          action_by: string
          action_type: string
          created_at: string | null
          id: string
          invoice_id: string
          new_values: Json | null
          notes: string | null
          old_values: Json | null
          tenant_id: string | null
        }
        Insert: {
          action_by: string
          action_type: string
          created_at?: string | null
          id?: string
          invoice_id: string
          new_values?: Json | null
          notes?: string | null
          old_values?: Json | null
          tenant_id?: string | null
        }
        Update: {
          action_by?: string
          action_type?: string
          created_at?: string | null
          id?: string
          invoice_id?: string
          new_values?: Json | null
          notes?: string | null
          old_values?: Json | null
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invoice_audit_log_action_by_fkey"
            columns: ["action_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "invoice_audit_log_action_by_fkey"
            columns: ["action_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoice_audit_log_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          amount: number
          amount_change_approved_at: string | null
          amount_change_approved_by: string | null
          closure_id: string
          created_at: string
          created_by: string
          currency: string | null
          due_date: string | null
          id: string
          internal_notes: string | null
          invoice_number: number
          invoice_owner_id: string | null
          is_locked: boolean | null
          locked_at: string | null
          locked_reason: string | null
          notes: string | null
          paid_at: string | null
          pdf_url: string | null
          sent_at: string | null
          share_with_client: boolean | null
          shared_at: string | null
          shared_via: string | null
          status: string
          tax_amount: number | null
          tenant_id: string | null
          total_amount: number
          updated_at: string
          zoho_invoice_id: string | null
          zoho_sync_at: string | null
          zoho_sync_status: string | null
        }
        Insert: {
          amount: number
          amount_change_approved_at?: string | null
          amount_change_approved_by?: string | null
          closure_id: string
          created_at?: string
          created_by: string
          currency?: string | null
          due_date?: string | null
          id?: string
          internal_notes?: string | null
          invoice_number?: number
          invoice_owner_id?: string | null
          is_locked?: boolean | null
          locked_at?: string | null
          locked_reason?: string | null
          notes?: string | null
          paid_at?: string | null
          pdf_url?: string | null
          sent_at?: string | null
          share_with_client?: boolean | null
          shared_at?: string | null
          shared_via?: string | null
          status?: string
          tax_amount?: number | null
          tenant_id?: string | null
          total_amount: number
          updated_at?: string
          zoho_invoice_id?: string | null
          zoho_sync_at?: string | null
          zoho_sync_status?: string | null
        }
        Update: {
          amount?: number
          amount_change_approved_at?: string | null
          amount_change_approved_by?: string | null
          closure_id?: string
          created_at?: string
          created_by?: string
          currency?: string | null
          due_date?: string | null
          id?: string
          internal_notes?: string | null
          invoice_number?: number
          invoice_owner_id?: string | null
          is_locked?: boolean | null
          locked_at?: string | null
          locked_reason?: string | null
          notes?: string | null
          paid_at?: string | null
          pdf_url?: string | null
          sent_at?: string | null
          share_with_client?: boolean | null
          shared_at?: string | null
          shared_via?: string | null
          status?: string
          tax_amount?: number | null
          tenant_id?: string | null
          total_amount?: number
          updated_at?: string
          zoho_invoice_id?: string | null
          zoho_sync_at?: string | null
          zoho_sync_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invoices_closure_id_fkey"
            columns: ["closure_id"]
            isOneToOne: false
            referencedRelation: "closures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_invoice_owner_id_fkey"
            columns: ["invoice_owner_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "invoices_invoice_owner_id_fkey"
            columns: ["invoice_owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ip_access_rules: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          expires_at: string | null
          id: string
          ip_address: string
          is_active: boolean
          rule_type: string
          tenant_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          expires_at?: string | null
          id?: string
          ip_address: string
          is_active?: boolean
          rule_type?: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          expires_at?: string | null
          id?: string
          ip_address?: string
          is_active?: boolean
          rule_type?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ip_access_rules_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      it_alerts: {
        Row: {
          acknowledged_at: string | null
          acknowledged_by: string | null
          alert_type: string
          asset_id: string | null
          auto_task_created: boolean | null
          created_at: string
          description: string | null
          id: string
          resolved_at: string | null
          resolved_by: string | null
          severity: Database["public"]["Enums"]["alert_severity"]
          source_id: string | null
          source_type: string | null
          status: Database["public"]["Enums"]["alert_status_it"]
          task_id: string | null
          tenant_id: string
          title: string
          updated_at: string
        }
        Insert: {
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          alert_type: string
          asset_id?: string | null
          auto_task_created?: boolean | null
          created_at?: string
          description?: string | null
          id?: string
          resolved_at?: string | null
          resolved_by?: string | null
          severity?: Database["public"]["Enums"]["alert_severity"]
          source_id?: string | null
          source_type?: string | null
          status?: Database["public"]["Enums"]["alert_status_it"]
          task_id?: string | null
          tenant_id: string
          title: string
          updated_at?: string
        }
        Update: {
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          alert_type?: string
          asset_id?: string | null
          auto_task_created?: boolean | null
          created_at?: string
          description?: string | null
          id?: string
          resolved_at?: string | null
          resolved_by?: string | null
          severity?: Database["public"]["Enums"]["alert_severity"]
          source_id?: string | null
          source_type?: string | null
          status?: Database["public"]["Enums"]["alert_status_it"]
          task_id?: string | null
          tenant_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "it_alerts_acknowledged_by_fkey"
            columns: ["acknowledged_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "it_alerts_acknowledged_by_fkey"
            columns: ["acknowledged_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "it_alerts_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "it_alerts_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "it_alerts_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "it_alerts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      it_backup_monitors: {
        Row: {
          backup_name: string
          backup_type: string | null
          created_at: string
          destination: string | null
          error_message: string | null
          id: string
          last_backup_at: string | null
          next_backup_at: string | null
          retention_days: number | null
          server_id: string | null
          size_gb: number | null
          status: string
          tenant_id: string
          updated_at: string
        }
        Insert: {
          backup_name: string
          backup_type?: string | null
          created_at?: string
          destination?: string | null
          error_message?: string | null
          id?: string
          last_backup_at?: string | null
          next_backup_at?: string | null
          retention_days?: number | null
          server_id?: string | null
          size_gb?: number | null
          status?: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          backup_name?: string
          backup_type?: string | null
          created_at?: string
          destination?: string | null
          error_message?: string | null
          id?: string
          last_backup_at?: string | null
          next_backup_at?: string | null
          retention_days?: number | null
          server_id?: string | null
          size_gb?: number | null
          status?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "it_backup_monitors_server_id_fkey"
            columns: ["server_id"]
            isOneToOne: false
            referencedRelation: "it_server_monitors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "it_backup_monitors_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      it_network_monitors: {
        Row: {
          asset_id: string | null
          bandwidth_mbps: number | null
          created_at: string
          device_name: string
          device_type: string | null
          id: string
          ip_address: string | null
          last_checked_at: string | null
          latency_ms: number | null
          packet_loss_percent: number | null
          status: Database["public"]["Enums"]["monitor_status"]
          tenant_id: string
          updated_at: string
          uptime_percent: number | null
        }
        Insert: {
          asset_id?: string | null
          bandwidth_mbps?: number | null
          created_at?: string
          device_name: string
          device_type?: string | null
          id?: string
          ip_address?: string | null
          last_checked_at?: string | null
          latency_ms?: number | null
          packet_loss_percent?: number | null
          status?: Database["public"]["Enums"]["monitor_status"]
          tenant_id: string
          updated_at?: string
          uptime_percent?: number | null
        }
        Update: {
          asset_id?: string | null
          bandwidth_mbps?: number | null
          created_at?: string
          device_name?: string
          device_type?: string | null
          id?: string
          ip_address?: string | null
          last_checked_at?: string | null
          latency_ms?: number | null
          packet_loss_percent?: number | null
          status?: Database["public"]["Enums"]["monitor_status"]
          tenant_id?: string
          updated_at?: string
          uptime_percent?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "it_network_monitors_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "it_network_monitors_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      it_security_monitors: {
        Row: {
          antivirus_last_scan: string | null
          antivirus_status: Database["public"]["Enums"]["monitor_status"] | null
          created_at: string
          firewall_status: Database["public"]["Enums"]["monitor_status"] | null
          id: string
          last_login_alert: string | null
          last_login_alert_at: string | null
          notes: string | null
          open_vulnerabilities: number | null
          patches_pending: number | null
          server_id: string | null
          ssl_expiry: string | null
          tenant_id: string
          updated_at: string
        }
        Insert: {
          antivirus_last_scan?: string | null
          antivirus_status?:
            | Database["public"]["Enums"]["monitor_status"]
            | null
          created_at?: string
          firewall_status?: Database["public"]["Enums"]["monitor_status"] | null
          id?: string
          last_login_alert?: string | null
          last_login_alert_at?: string | null
          notes?: string | null
          open_vulnerabilities?: number | null
          patches_pending?: number | null
          server_id?: string | null
          ssl_expiry?: string | null
          tenant_id: string
          updated_at?: string
        }
        Update: {
          antivirus_last_scan?: string | null
          antivirus_status?:
            | Database["public"]["Enums"]["monitor_status"]
            | null
          created_at?: string
          firewall_status?: Database["public"]["Enums"]["monitor_status"] | null
          id?: string
          last_login_alert?: string | null
          last_login_alert_at?: string | null
          notes?: string | null
          open_vulnerabilities?: number | null
          patches_pending?: number | null
          server_id?: string | null
          ssl_expiry?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "it_security_monitors_server_id_fkey"
            columns: ["server_id"]
            isOneToOne: false
            referencedRelation: "it_server_monitors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "it_security_monitors_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      it_server_monitors: {
        Row: {
          asset_id: string | null
          cpu_usage: number | null
          created_at: string
          disk_usage: number | null
          hostname: string
          id: string
          ip_address: string | null
          last_checked_at: string | null
          os: string | null
          ram_usage: number | null
          status: Database["public"]["Enums"]["monitor_status"]
          tenant_id: string
          updated_at: string
          uptime_hours: number | null
        }
        Insert: {
          asset_id?: string | null
          cpu_usage?: number | null
          created_at?: string
          disk_usage?: number | null
          hostname: string
          id?: string
          ip_address?: string | null
          last_checked_at?: string | null
          os?: string | null
          ram_usage?: number | null
          status?: Database["public"]["Enums"]["monitor_status"]
          tenant_id: string
          updated_at?: string
          uptime_hours?: number | null
        }
        Update: {
          asset_id?: string | null
          cpu_usage?: number | null
          created_at?: string
          disk_usage?: number | null
          hostname?: string
          id?: string
          ip_address?: string | null
          last_checked_at?: string | null
          os?: string | null
          ram_usage?: number | null
          status?: Database["public"]["Enums"]["monitor_status"]
          tenant_id?: string
          updated_at?: string
          uptime_hours?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "it_server_monitors_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "it_server_monitors_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      it_tickets: {
        Row: {
          alert_id: string | null
          asset_id: string | null
          assigned_team: string | null
          assigned_to: string | null
          client_id: string | null
          closed_at: string | null
          contract_id: string | null
          created_at: string | null
          created_by: string | null
          description: string | null
          device_id: string | null
          escalated: boolean | null
          escalated_at: string | null
          escalation_level: number | null
          first_response_at: string | null
          id: string
          priority: string
          resolution_notes: string | null
          resolved_at: string | null
          sla_hours: number
          sla_response_hours: number
          sla_response_status: string | null
          sla_started_at: string | null
          sla_status: string | null
          source: string
          status: string
          tenant_id: string
          ticket_number: string
          title: string
          updated_at: string | null
        }
        Insert: {
          alert_id?: string | null
          asset_id?: string | null
          assigned_team?: string | null
          assigned_to?: string | null
          client_id?: string | null
          closed_at?: string | null
          contract_id?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          device_id?: string | null
          escalated?: boolean | null
          escalated_at?: string | null
          escalation_level?: number | null
          first_response_at?: string | null
          id?: string
          priority?: string
          resolution_notes?: string | null
          resolved_at?: string | null
          sla_hours?: number
          sla_response_hours?: number
          sla_response_status?: string | null
          sla_started_at?: string | null
          sla_status?: string | null
          source?: string
          status?: string
          tenant_id: string
          ticket_number: string
          title: string
          updated_at?: string | null
        }
        Update: {
          alert_id?: string | null
          asset_id?: string | null
          assigned_team?: string | null
          assigned_to?: string | null
          client_id?: string | null
          closed_at?: string | null
          contract_id?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          device_id?: string | null
          escalated?: boolean | null
          escalated_at?: string | null
          escalation_level?: number | null
          first_response_at?: string | null
          id?: string
          priority?: string
          resolution_notes?: string | null
          resolved_at?: string | null
          sla_hours?: number
          sla_response_hours?: number
          sla_response_status?: string | null
          sla_started_at?: string | null
          sla_status?: string | null
          source?: string
          status?: string
          tenant_id?: string
          ticket_number?: string
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "it_tickets_alert_id_fkey"
            columns: ["alert_id"]
            isOneToOne: false
            referencedRelation: "it_alerts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "it_tickets_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "monitored_devices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "it_tickets_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      itil_escalation_matrix: {
        Row: {
          created_at: string | null
          escalate_after_minutes: number
          escalate_to_role: string
          escalation_level: number
          id: string
          is_active: boolean | null
          notify_via_chat: boolean | null
          notify_via_email: boolean | null
          severity: Database["public"]["Enums"]["itil_severity"]
          tenant_id: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          escalate_after_minutes: number
          escalate_to_role: string
          escalation_level?: number
          id?: string
          is_active?: boolean | null
          notify_via_chat?: boolean | null
          notify_via_email?: boolean | null
          severity: Database["public"]["Enums"]["itil_severity"]
          tenant_id?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          escalate_after_minutes?: number
          escalate_to_role?: string
          escalation_level?: number
          id?: string
          is_active?: boolean | null
          notify_via_chat?: boolean | null
          notify_via_email?: boolean | null
          severity?: Database["public"]["Enums"]["itil_severity"]
          tenant_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "itil_escalation_matrix_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      job_opening_assignments: {
        Row: {
          assigned_at: string
          assigned_by: string | null
          id: string
          job_opening_id: string
          tenant_id: string
          user_id: string
        }
        Insert: {
          assigned_at?: string
          assigned_by?: string | null
          id?: string
          job_opening_id: string
          tenant_id: string
          user_id: string
        }
        Update: {
          assigned_at?: string
          assigned_by?: string | null
          id?: string
          job_opening_id?: string
          tenant_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_opening_assignments_job_opening_id_fkey"
            columns: ["job_opening_id"]
            isOneToOne: false
            referencedRelation: "job_openings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_opening_assignments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      job_openings: {
        Row: {
          assigned_hr: string | null
          client_id: string | null
          client_name: string | null
          closed_at: string | null
          created_at: string
          created_by: string | null
          department: string | null
          description: string | null
          experience_max: number | null
          experience_min: number | null
          hiring_manager_id: string | null
          id: string
          location: string | null
          positions_count: number
          priority: string | null
          required_skills: string | null
          requirements: string | null
          salary_max: number | null
          salary_min: number | null
          status: string
          tenant_id: string
          title: string
          updated_at: string
        }
        Insert: {
          assigned_hr?: string | null
          client_id?: string | null
          client_name?: string | null
          closed_at?: string | null
          created_at?: string
          created_by?: string | null
          department?: string | null
          description?: string | null
          experience_max?: number | null
          experience_min?: number | null
          hiring_manager_id?: string | null
          id?: string
          location?: string | null
          positions_count?: number
          priority?: string | null
          required_skills?: string | null
          requirements?: string | null
          salary_max?: number | null
          salary_min?: number | null
          status?: string
          tenant_id: string
          title: string
          updated_at?: string
        }
        Update: {
          assigned_hr?: string | null
          client_id?: string | null
          client_name?: string | null
          closed_at?: string | null
          created_at?: string
          created_by?: string | null
          department?: string | null
          description?: string | null
          experience_max?: number | null
          experience_min?: number | null
          hiring_manager_id?: string | null
          id?: string
          location?: string | null
          positions_count?: number
          priority?: string | null
          required_skills?: string | null
          requirements?: string | null
          salary_max?: number | null
          salary_min?: number | null
          status?: string
          tenant_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_openings_assigned_hr_fkey"
            columns: ["assigned_hr"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "job_openings_assigned_hr_fkey"
            columns: ["assigned_hr"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_openings_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_openings_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_client_lifetime_value"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "job_openings_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "job_openings_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_openings_hiring_manager_id_fkey"
            columns: ["hiring_manager_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "job_openings_hiring_manager_id_fkey"
            columns: ["hiring_manager_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_assignment_tracker: {
        Row: {
          id: string
          last_assigned_index: number | null
          tenant_id: string | null
          updated_at: string
        }
        Insert: {
          id?: string
          last_assigned_index?: number | null
          tenant_id?: string | null
          updated_at?: string
        }
        Update: {
          id?: string
          last_assigned_index?: number | null
          tenant_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_assignment_tracker_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_assignments: {
        Row: {
          assigned_at: string
          assigned_by: string | null
          id: string
          lead_id: string
          tenant_id: string | null
          user_id: string
        }
        Insert: {
          assigned_at?: string
          assigned_by?: string | null
          id?: string
          lead_id: string
          tenant_id?: string | null
          user_id: string
        }
        Update: {
          assigned_at?: string
          assigned_by?: string | null
          id?: string
          lead_id?: string
          tenant_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_assignments_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "lead_assignments_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_assignments_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_assignments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "lead_assignments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_behavior_scores: {
        Row: {
          auto_qualified: boolean | null
          auto_qualified_at: string | null
          bounce_penalties: number | null
          created_at: string
          email_opens: number | null
          id: string
          last_engagement_at: string | null
          lead_id: string
          link_clicks: number | null
          multiple_interactions: number | null
          no_response_penalties: number | null
          replies_received: number | null
          temperature: string | null
          tenant_id: string | null
          total_score: number | null
          updated_at: string
        }
        Insert: {
          auto_qualified?: boolean | null
          auto_qualified_at?: string | null
          bounce_penalties?: number | null
          created_at?: string
          email_opens?: number | null
          id?: string
          last_engagement_at?: string | null
          lead_id: string
          link_clicks?: number | null
          multiple_interactions?: number | null
          no_response_penalties?: number | null
          replies_received?: number | null
          temperature?: string | null
          tenant_id?: string | null
          total_score?: number | null
          updated_at?: string
        }
        Update: {
          auto_qualified?: boolean | null
          auto_qualified_at?: string | null
          bounce_penalties?: number | null
          created_at?: string
          email_opens?: number | null
          id?: string
          last_engagement_at?: string | null
          lead_id?: string
          link_clicks?: number | null
          multiple_interactions?: number | null
          no_response_penalties?: number | null
          replies_received?: number | null
          temperature?: string | null
          tenant_id?: string | null
          total_score?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_behavior_scores_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: true
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_behavior_scores_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_comments: {
        Row: {
          content: string
          created_at: string | null
          id: string
          is_edited: boolean | null
          lead_id: string
          tenant_id: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string | null
          id?: string
          is_edited?: boolean | null
          lead_id: string
          tenant_id: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string | null
          id?: string
          is_edited?: boolean | null
          lead_id?: string
          tenant_id?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_comments_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_integration_settings: {
        Row: {
          account_id: string | null
          api_key: string | null
          connection_status: string | null
          created_at: string
          display_name: string
          error_message: string | null
          form_ids: string[] | null
          id: string
          integration_name: string
          is_enabled: boolean | null
          last_sync_at: string | null
          last_sync_status: string | null
          oauth_access_token: string | null
          oauth_expires_at: string | null
          oauth_refresh_token: string | null
          settings: Json | null
          tenant_id: string | null
          updated_at: string
          webhook_secret: string | null
        }
        Insert: {
          account_id?: string | null
          api_key?: string | null
          connection_status?: string | null
          created_at?: string
          display_name: string
          error_message?: string | null
          form_ids?: string[] | null
          id?: string
          integration_name: string
          is_enabled?: boolean | null
          last_sync_at?: string | null
          last_sync_status?: string | null
          oauth_access_token?: string | null
          oauth_expires_at?: string | null
          oauth_refresh_token?: string | null
          settings?: Json | null
          tenant_id?: string | null
          updated_at?: string
          webhook_secret?: string | null
        }
        Update: {
          account_id?: string | null
          api_key?: string | null
          connection_status?: string | null
          created_at?: string
          display_name?: string
          error_message?: string | null
          form_ids?: string[] | null
          id?: string
          integration_name?: string
          is_enabled?: boolean | null
          last_sync_at?: string | null
          last_sync_status?: string | null
          oauth_access_token?: string | null
          oauth_expires_at?: string | null
          oauth_refresh_token?: string | null
          settings?: Json | null
          tenant_id?: string | null
          updated_at?: string
          webhook_secret?: string | null
        }
        Relationships: []
      }
      lead_qualification_rules: {
        Row: {
          auto_assign_strategy: string | null
          auto_assign_to: string | null
          created_at: string | null
          from_stage: string
          id: string
          is_active: boolean | null
          notify_on_trigger: boolean | null
          rule_name: string
          rule_type: string
          score_threshold: number | null
          tenant_id: string
          to_stage: string
          updated_at: string | null
        }
        Insert: {
          auto_assign_strategy?: string | null
          auto_assign_to?: string | null
          created_at?: string | null
          from_stage?: string
          id?: string
          is_active?: boolean | null
          notify_on_trigger?: boolean | null
          rule_name: string
          rule_type?: string
          score_threshold?: number | null
          tenant_id: string
          to_stage?: string
          updated_at?: string | null
        }
        Update: {
          auto_assign_strategy?: string | null
          auto_assign_to?: string | null
          created_at?: string | null
          from_stage?: string
          id?: string
          is_active?: boolean | null
          notify_on_trigger?: boolean | null
          rule_name?: string
          rule_type?: string
          score_threshold?: number | null
          tenant_id?: string
          to_stage?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lead_qualification_rules_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_stage_transitions: {
        Row: {
          from_stage: string | null
          id: string
          marketing_lead_id: string | null
          metadata: Json | null
          sales_lead_id: string | null
          tenant_id: string
          to_stage: string
          transitioned_at: string
          transitioned_by: string | null
          trigger_type: string
        }
        Insert: {
          from_stage?: string | null
          id?: string
          marketing_lead_id?: string | null
          metadata?: Json | null
          sales_lead_id?: string | null
          tenant_id: string
          to_stage: string
          transitioned_at?: string
          transitioned_by?: string | null
          trigger_type?: string
        }
        Update: {
          from_stage?: string | null
          id?: string
          marketing_lead_id?: string | null
          metadata?: Json | null
          sales_lead_id?: string | null
          tenant_id?: string
          to_stage?: string
          transitioned_at?: string
          transitioned_by?: string | null
          trigger_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_stage_transitions_marketing_lead_id_fkey"
            columns: ["marketing_lead_id"]
            isOneToOne: false
            referencedRelation: "marketing_leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_stage_transitions_sales_lead_id_fkey"
            columns: ["sales_lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_stage_transitions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_sync_logs: {
        Row: {
          action: string
          created_at: string
          error_message: string | null
          external_lead_id: string | null
          id: string
          integration_name: string
          is_duplicate: boolean | null
          lead_id: string | null
          request_payload: Json | null
          response_payload: Json | null
          status: string
          tenant_id: string | null
        }
        Insert: {
          action: string
          created_at?: string
          error_message?: string | null
          external_lead_id?: string | null
          id?: string
          integration_name: string
          is_duplicate?: boolean | null
          lead_id?: string | null
          request_payload?: Json | null
          response_payload?: Json | null
          status?: string
          tenant_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          error_message?: string | null
          external_lead_id?: string | null
          id?: string
          integration_name?: string
          is_duplicate?: boolean | null
          lead_id?: string | null
          request_payload?: Json | null
          response_payload?: Json | null
          status?: string
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lead_sync_logs_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      leaderboard_config: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          is_active: boolean | null
          is_anonymized: boolean | null
          leaderboard_type: string
          metric_type: string
          name: string
          period_type: string
          tenant_id: string | null
          updated_at: string | null
          visibility_roles: string[] | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          is_anonymized?: boolean | null
          leaderboard_type: string
          metric_type: string
          name: string
          period_type: string
          tenant_id?: string | null
          updated_at?: string | null
          visibility_roles?: string[] | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          is_anonymized?: boolean | null
          leaderboard_type?: string
          metric_type?: string
          name?: string
          period_type?: string
          tenant_id?: string | null
          updated_at?: string | null
          visibility_roles?: string[] | null
        }
        Relationships: []
      }
      leads: {
        Row: {
          ad_name: string | null
          ai_confidence_score: number | null
          ai_last_enriched_at: string | null
          ai_version: string | null
          archived_at: string | null
          archived_by: string | null
          branch_id: string | null
          business_name: string
          call_status: Database["public"]["Enums"]["call_status"]
          campaign_name: string | null
          city: string
          client_id: string | null
          consent_status: boolean | null
          contact_person: string
          converted_at: string | null
          created_at: string
          created_by: string | null
          created_by_role: string | null
          created_by_user_id: string | null
          customer_requirement: string | null
          deleted_at: string | null
          deleted_by: string | null
          disqualification_reason: string | null
          duplicate_of: string | null
          email: string | null
          expected_amount: number | null
          expected_close_date: string | null
          expected_currency: string | null
          expected_quotation_date: string | null
          external_lead_id: string | null
          id: string
          industry_id: string | null
          interested_services: string[] | null
          internal_referrer_id: string | null
          is_ai_enriched: boolean | null
          is_archived: boolean | null
          is_converted: boolean | null
          is_duplicate: boolean | null
          is_scoring_excluded: boolean | null
          last_updated_by: string | null
          lead_number: number
          lead_priority: string | null
          lead_score: number | null
          lead_source: Database["public"]["Enums"]["lead_source"]
          manually_reviewed: boolean | null
          mobile: string
          next_followup_date: string | null
          non_relevant_reason: string | null
          partner_id: string | null
          probability: number | null
          prospect_id: string | null
          quotation_owner_id: string | null
          quotation_requested: boolean | null
          quotation_workflow_notes: string | null
          quotation_workflow_status: string | null
          quotation_workflow_updated_at: string | null
          quotation_workflow_updated_by: string | null
          raw_source_payload: Json | null
          reference_company: string | null
          reference_email: string | null
          reference_mobile: string | null
          reference_name: string | null
          reference_notes: string | null
          reference_type: string | null
          remarks: string | null
          sales_executive_id: string
          secondary_user_access: string | null
          secondary_user_id: string | null
          source_channel_detail: string | null
          status_reason: string | null
          tenant_id: string
          updated_at: string
        }
        Insert: {
          ad_name?: string | null
          ai_confidence_score?: number | null
          ai_last_enriched_at?: string | null
          ai_version?: string | null
          archived_at?: string | null
          archived_by?: string | null
          branch_id?: string | null
          business_name: string
          call_status?: Database["public"]["Enums"]["call_status"]
          campaign_name?: string | null
          city: string
          client_id?: string | null
          consent_status?: boolean | null
          contact_person: string
          converted_at?: string | null
          created_at?: string
          created_by?: string | null
          created_by_role?: string | null
          created_by_user_id?: string | null
          customer_requirement?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          disqualification_reason?: string | null
          duplicate_of?: string | null
          email?: string | null
          expected_amount?: number | null
          expected_close_date?: string | null
          expected_currency?: string | null
          expected_quotation_date?: string | null
          external_lead_id?: string | null
          id?: string
          industry_id?: string | null
          interested_services?: string[] | null
          internal_referrer_id?: string | null
          is_ai_enriched?: boolean | null
          is_archived?: boolean | null
          is_converted?: boolean | null
          is_duplicate?: boolean | null
          is_scoring_excluded?: boolean | null
          last_updated_by?: string | null
          lead_number?: number
          lead_priority?: string | null
          lead_score?: number | null
          lead_source: Database["public"]["Enums"]["lead_source"]
          manually_reviewed?: boolean | null
          mobile: string
          next_followup_date?: string | null
          non_relevant_reason?: string | null
          partner_id?: string | null
          probability?: number | null
          prospect_id?: string | null
          quotation_owner_id?: string | null
          quotation_requested?: boolean | null
          quotation_workflow_notes?: string | null
          quotation_workflow_status?: string | null
          quotation_workflow_updated_at?: string | null
          quotation_workflow_updated_by?: string | null
          raw_source_payload?: Json | null
          reference_company?: string | null
          reference_email?: string | null
          reference_mobile?: string | null
          reference_name?: string | null
          reference_notes?: string | null
          reference_type?: string | null
          remarks?: string | null
          sales_executive_id: string
          secondary_user_access?: string | null
          secondary_user_id?: string | null
          source_channel_detail?: string | null
          status_reason?: string | null
          tenant_id: string
          updated_at?: string
        }
        Update: {
          ad_name?: string | null
          ai_confidence_score?: number | null
          ai_last_enriched_at?: string | null
          ai_version?: string | null
          archived_at?: string | null
          archived_by?: string | null
          branch_id?: string | null
          business_name?: string
          call_status?: Database["public"]["Enums"]["call_status"]
          campaign_name?: string | null
          city?: string
          client_id?: string | null
          consent_status?: boolean | null
          contact_person?: string
          converted_at?: string | null
          created_at?: string
          created_by?: string | null
          created_by_role?: string | null
          created_by_user_id?: string | null
          customer_requirement?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          disqualification_reason?: string | null
          duplicate_of?: string | null
          email?: string | null
          expected_amount?: number | null
          expected_close_date?: string | null
          expected_currency?: string | null
          expected_quotation_date?: string | null
          external_lead_id?: string | null
          id?: string
          industry_id?: string | null
          interested_services?: string[] | null
          internal_referrer_id?: string | null
          is_ai_enriched?: boolean | null
          is_archived?: boolean | null
          is_converted?: boolean | null
          is_duplicate?: boolean | null
          is_scoring_excluded?: boolean | null
          last_updated_by?: string | null
          lead_number?: number
          lead_priority?: string | null
          lead_score?: number | null
          lead_source?: Database["public"]["Enums"]["lead_source"]
          manually_reviewed?: boolean | null
          mobile?: string
          next_followup_date?: string | null
          non_relevant_reason?: string | null
          partner_id?: string | null
          probability?: number | null
          prospect_id?: string | null
          quotation_owner_id?: string | null
          quotation_requested?: boolean | null
          quotation_workflow_notes?: string | null
          quotation_workflow_status?: string | null
          quotation_workflow_updated_at?: string | null
          quotation_workflow_updated_by?: string | null
          raw_source_payload?: Json | null
          reference_company?: string | null
          reference_email?: string | null
          reference_mobile?: string | null
          reference_name?: string | null
          reference_notes?: string | null
          reference_type?: string | null
          remarks?: string | null
          sales_executive_id?: string
          secondary_user_access?: string | null
          secondary_user_id?: string | null
          source_channel_detail?: string | null
          status_reason?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "leads_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["branch_id"]
          },
          {
            foreignKeyName: "leads_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_client_lifetime_value"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "leads_duplicate_of_fkey"
            columns: ["duplicate_of"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_industry_id_fkey"
            columns: ["industry_id"]
            isOneToOne: false
            referencedRelation: "industries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "ai_prospects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_quotation_owner_id_fkey"
            columns: ["quotation_owner_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "leads_quotation_owner_id_fkey"
            columns: ["quotation_owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      linkedin_company_cache: {
        Row: {
          company_name: string | null
          description: string | null
          employee_count_max: number | null
          employee_count_min: number | null
          employee_size_range: string | null
          expires_at: string | null
          fetched_at: string | null
          founded_year: number | null
          id: string
          industry: string | null
          linkedin_url: string
          location: string | null
          open_jobs_count: number | null
          raw_data: Json | null
          specialties: string[] | null
          tenant_id: string | null
          website: string | null
        }
        Insert: {
          company_name?: string | null
          description?: string | null
          employee_count_max?: number | null
          employee_count_min?: number | null
          employee_size_range?: string | null
          expires_at?: string | null
          fetched_at?: string | null
          founded_year?: number | null
          id?: string
          industry?: string | null
          linkedin_url: string
          location?: string | null
          open_jobs_count?: number | null
          raw_data?: Json | null
          specialties?: string[] | null
          tenant_id?: string | null
          website?: string | null
        }
        Update: {
          company_name?: string | null
          description?: string | null
          employee_count_max?: number | null
          employee_count_min?: number | null
          employee_size_range?: string | null
          expires_at?: string | null
          fetched_at?: string | null
          founded_year?: number | null
          id?: string
          industry?: string | null
          linkedin_url?: string
          location?: string | null
          open_jobs_count?: number | null
          raw_data?: Json | null
          specialties?: string[] | null
          tenant_id?: string | null
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "linkedin_company_cache_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      linkedin_compliance_audit: {
        Row: {
          action_description: string | null
          action_type: string
          consent_recorded: boolean | null
          created_at: string | null
          data_source: string | null
          data_type: string | null
          id: string
          ip_address: string | null
          performed_by: string | null
          tenant_id: string | null
          user_email: string | null
        }
        Insert: {
          action_description?: string | null
          action_type: string
          consent_recorded?: boolean | null
          created_at?: string | null
          data_source?: string | null
          data_type?: string | null
          id?: string
          ip_address?: string | null
          performed_by?: string | null
          tenant_id?: string | null
          user_email?: string | null
        }
        Update: {
          action_description?: string | null
          action_type?: string
          consent_recorded?: boolean | null
          created_at?: string | null
          data_source?: string | null
          data_type?: string | null
          id?: string
          ip_address?: string | null
          performed_by?: string | null
          tenant_id?: string | null
          user_email?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "linkedin_compliance_audit_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      linkedin_decision_makers: {
        Row: {
          company_name: string | null
          created_at: string | null
          full_name: string
          id: string
          is_primary_contact: boolean | null
          job_change_date: string | null
          job_change_detected: boolean | null
          last_verified_at: string | null
          linkedin_url: string | null
          previous_company: string | null
          previous_title: string | null
          prospect_id: string | null
          role_category: string | null
          tenant_id: string | null
          title: string
          updated_at: string | null
        }
        Insert: {
          company_name?: string | null
          created_at?: string | null
          full_name: string
          id?: string
          is_primary_contact?: boolean | null
          job_change_date?: string | null
          job_change_detected?: boolean | null
          last_verified_at?: string | null
          linkedin_url?: string | null
          previous_company?: string | null
          previous_title?: string | null
          prospect_id?: string | null
          role_category?: string | null
          tenant_id?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          company_name?: string | null
          created_at?: string | null
          full_name?: string
          id?: string
          is_primary_contact?: boolean | null
          job_change_date?: string | null
          job_change_detected?: boolean | null
          last_verified_at?: string | null
          linkedin_url?: string | null
          previous_company?: string | null
          previous_title?: string | null
          prospect_id?: string | null
          role_category?: string | null
          tenant_id?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "linkedin_decision_makers_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "ai_prospects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "linkedin_decision_makers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      linkedin_integration_settings: {
        Row: {
          allowed_roles: string[] | null
          company_fetch_enabled: boolean | null
          compliance_disclaimer: string | null
          created_at: string | null
          daily_request_limit: number | null
          decision_maker_fetch_enabled: boolean | null
          id: string
          is_enabled: boolean | null
          job_change_detection: boolean | null
          job_signal_enabled: boolean | null
          requests_per_minute: number | null
          tenant_id: string | null
          updated_at: string | null
        }
        Insert: {
          allowed_roles?: string[] | null
          company_fetch_enabled?: boolean | null
          compliance_disclaimer?: string | null
          created_at?: string | null
          daily_request_limit?: number | null
          decision_maker_fetch_enabled?: boolean | null
          id?: string
          is_enabled?: boolean | null
          job_change_detection?: boolean | null
          job_signal_enabled?: boolean | null
          requests_per_minute?: number | null
          tenant_id?: string | null
          updated_at?: string | null
        }
        Update: {
          allowed_roles?: string[] | null
          company_fetch_enabled?: boolean | null
          compliance_disclaimer?: string | null
          created_at?: string | null
          daily_request_limit?: number | null
          decision_maker_fetch_enabled?: boolean | null
          id?: string
          is_enabled?: boolean | null
          job_change_detection?: boolean | null
          job_signal_enabled?: boolean | null
          requests_per_minute?: number | null
          tenant_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "linkedin_integration_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      linkedin_job_signals: {
        Row: {
          created_at: string | null
          detected_at: string | null
          expires_at: string | null
          id: string
          intent_weight: number | null
          is_active: boolean | null
          job_category: string | null
          job_location: string | null
          job_title: string
          job_url: string | null
          prospect_id: string | null
          tenant_id: string | null
        }
        Insert: {
          created_at?: string | null
          detected_at?: string | null
          expires_at?: string | null
          id?: string
          intent_weight?: number | null
          is_active?: boolean | null
          job_category?: string | null
          job_location?: string | null
          job_title: string
          job_url?: string | null
          prospect_id?: string | null
          tenant_id?: string | null
        }
        Update: {
          created_at?: string | null
          detected_at?: string | null
          expires_at?: string | null
          id?: string
          intent_weight?: number | null
          is_active?: boolean | null
          job_category?: string | null
          job_location?: string | null
          job_title?: string
          job_url?: string | null
          prospect_id?: string | null
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "linkedin_job_signals_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "ai_prospects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "linkedin_job_signals_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      linkedin_outreach_sequences: {
        Row: {
          connection_copied_at: string | null
          connection_request: string | null
          created_at: string | null
          created_by: string | null
          day2_copied_at: string | null
          day2_followup: string | null
          day5_copied_at: string | null
          day5_value_message: string | null
          decision_maker_id: string | null
          id: string
          intent_signals: Json | null
          personalization_points: Json | null
          pitch_copied_at: string | null
          prospect_id: string
          recommended_service: string | null
          soft_pitch_message: string | null
          status: string | null
          target_linkedin_url: string | null
          target_name: string | null
          target_title: string | null
          tenant_id: string | null
          tone: string
          updated_at: string | null
        }
        Insert: {
          connection_copied_at?: string | null
          connection_request?: string | null
          created_at?: string | null
          created_by?: string | null
          day2_copied_at?: string | null
          day2_followup?: string | null
          day5_copied_at?: string | null
          day5_value_message?: string | null
          decision_maker_id?: string | null
          id?: string
          intent_signals?: Json | null
          personalization_points?: Json | null
          pitch_copied_at?: string | null
          prospect_id: string
          recommended_service?: string | null
          soft_pitch_message?: string | null
          status?: string | null
          target_linkedin_url?: string | null
          target_name?: string | null
          target_title?: string | null
          tenant_id?: string | null
          tone?: string
          updated_at?: string | null
        }
        Update: {
          connection_copied_at?: string | null
          connection_request?: string | null
          created_at?: string | null
          created_by?: string | null
          day2_copied_at?: string | null
          day2_followup?: string | null
          day5_copied_at?: string | null
          day5_value_message?: string | null
          decision_maker_id?: string | null
          id?: string
          intent_signals?: Json | null
          personalization_points?: Json | null
          pitch_copied_at?: string | null
          prospect_id?: string
          recommended_service?: string | null
          soft_pitch_message?: string | null
          status?: string | null
          target_linkedin_url?: string | null
          target_name?: string | null
          target_title?: string | null
          tenant_id?: string | null
          tone?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "linkedin_outreach_sequences_decision_maker_id_fkey"
            columns: ["decision_maker_id"]
            isOneToOne: false
            referencedRelation: "ai_prospect_decision_makers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "linkedin_outreach_sequences_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "ai_prospects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "linkedin_outreach_sequences_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      linkedin_usage_logs: {
        Row: {
          action_type: string
          company_name: string | null
          created_at: string | null
          credits_used: number | null
          data_fetched: Json | null
          error_message: string | null
          id: string
          linkedin_url: string | null
          request_source: string | null
          success: boolean | null
          tenant_id: string | null
          user_id: string | null
        }
        Insert: {
          action_type: string
          company_name?: string | null
          created_at?: string | null
          credits_used?: number | null
          data_fetched?: Json | null
          error_message?: string | null
          id?: string
          linkedin_url?: string | null
          request_source?: string | null
          success?: boolean | null
          tenant_id?: string | null
          user_id?: string | null
        }
        Update: {
          action_type?: string
          company_name?: string | null
          created_at?: string | null
          credits_used?: number | null
          data_fetched?: Json | null
          error_message?: string | null
          id?: string
          linkedin_url?: string | null
          request_source?: string | null
          success?: boolean | null
          tenant_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "linkedin_usage_logs_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      maintenance_logs: {
        Row: {
          asset_id: string
          cost: number | null
          created_at: string
          description: string | null
          end_date: string | null
          id: string
          is_warranty_claim: boolean | null
          maintenance_type: Database["public"]["Enums"]["maintenance_type"]
          parts_used: string | null
          performed_by: string | null
          resolution: string | null
          start_date: string
          tenant_id: string
          title: string
          updated_at: string
          vendor_name: string | null
        }
        Insert: {
          asset_id: string
          cost?: number | null
          created_at?: string
          description?: string | null
          end_date?: string | null
          id?: string
          is_warranty_claim?: boolean | null
          maintenance_type?: Database["public"]["Enums"]["maintenance_type"]
          parts_used?: string | null
          performed_by?: string | null
          resolution?: string | null
          start_date?: string
          tenant_id: string
          title: string
          updated_at?: string
          vendor_name?: string | null
        }
        Update: {
          asset_id?: string
          cost?: number | null
          created_at?: string
          description?: string | null
          end_date?: string | null
          id?: string
          is_warranty_claim?: boolean | null
          maintenance_type?: Database["public"]["Enums"]["maintenance_type"]
          parts_used?: string | null
          performed_by?: string | null
          resolution?: string | null
          start_date?: string
          tenant_id?: string
          title?: string
          updated_at?: string
          vendor_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "maintenance_logs_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maintenance_logs_performed_by_fkey"
            columns: ["performed_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "maintenance_logs_performed_by_fkey"
            columns: ["performed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maintenance_logs_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      marketing_campaigns: {
        Row: {
          budget: number | null
          campaign_name: string
          campaign_owner: string | null
          channel: string
          conversion_rate: number | null
          cost_per_lead: number | null
          created_at: string
          created_by: string | null
          deals_converted: number | null
          description: string | null
          end_date: string | null
          id: string
          leads_generated: number | null
          prospects_created: number | null
          spent: number | null
          start_date: string | null
          status: string
          tags: string[] | null
          target_audience: string | null
          tenant_id: string
          updated_at: string
        }
        Insert: {
          budget?: number | null
          campaign_name: string
          campaign_owner?: string | null
          channel?: string
          conversion_rate?: number | null
          cost_per_lead?: number | null
          created_at?: string
          created_by?: string | null
          deals_converted?: number | null
          description?: string | null
          end_date?: string | null
          id?: string
          leads_generated?: number | null
          prospects_created?: number | null
          spent?: number | null
          start_date?: string | null
          status?: string
          tags?: string[] | null
          target_audience?: string | null
          tenant_id: string
          updated_at?: string
        }
        Update: {
          budget?: number | null
          campaign_name?: string
          campaign_owner?: string | null
          channel?: string
          conversion_rate?: number | null
          cost_per_lead?: number | null
          created_at?: string
          created_by?: string | null
          deals_converted?: number | null
          description?: string | null
          end_date?: string | null
          id?: string
          leads_generated?: number | null
          prospects_created?: number | null
          spent?: number | null
          start_date?: string | null
          status?: string
          tags?: string[] | null
          target_audience?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketing_campaigns_campaign_owner_fkey"
            columns: ["campaign_owner"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "marketing_campaigns_campaign_owner_fkey"
            columns: ["campaign_owner"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_campaigns_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "marketing_campaigns_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      marketing_lead_events: {
        Row: {
          created_at: string
          event_type: string
          id: string
          marketing_lead_id: string
          metadata: Json | null
          score_impact: number
          tenant_id: string
        }
        Insert: {
          created_at?: string
          event_type: string
          id?: string
          marketing_lead_id: string
          metadata?: Json | null
          score_impact?: number
          tenant_id: string
        }
        Update: {
          created_at?: string
          event_type?: string
          id?: string
          marketing_lead_id?: string
          metadata?: Json | null
          score_impact?: number
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketing_lead_events_marketing_lead_id_fkey"
            columns: ["marketing_lead_id"]
            isOneToOne: false
            referencedRelation: "marketing_leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_lead_events_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      marketing_leads: {
        Row: {
          assigned_to: string | null
          campaign_id: string | null
          company_name: string | null
          converted_at: string | null
          converted_by: string | null
          converted_to_lead_id: string | null
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          designation: string | null
          email: string | null
          engaged_at: string | null
          id: string
          is_deleted: boolean
          lead_name: string
          lead_score: number
          lead_source: string
          mql_at: string | null
          notes: string | null
          phone: string | null
          prospect_sync_error: string | null
          prospect_sync_status: string
          score_breakdown: Json | null
          sql_at: string | null
          status: string
          synced_prospect_id: string | null
          tenant_id: string
          updated_at: string
          utm_campaign: string | null
          utm_content: string | null
          utm_medium: string | null
          utm_source: string | null
          utm_term: string | null
        }
        Insert: {
          assigned_to?: string | null
          campaign_id?: string | null
          company_name?: string | null
          converted_at?: string | null
          converted_by?: string | null
          converted_to_lead_id?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          designation?: string | null
          email?: string | null
          engaged_at?: string | null
          id?: string
          is_deleted?: boolean
          lead_name: string
          lead_score?: number
          lead_source?: string
          mql_at?: string | null
          notes?: string | null
          phone?: string | null
          prospect_sync_error?: string | null
          prospect_sync_status?: string
          score_breakdown?: Json | null
          sql_at?: string | null
          status?: string
          synced_prospect_id?: string | null
          tenant_id: string
          updated_at?: string
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
        }
        Update: {
          assigned_to?: string | null
          campaign_id?: string | null
          company_name?: string | null
          converted_at?: string | null
          converted_by?: string | null
          converted_to_lead_id?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          designation?: string | null
          email?: string | null
          engaged_at?: string | null
          id?: string
          is_deleted?: boolean
          lead_name?: string
          lead_score?: number
          lead_source?: string
          mql_at?: string | null
          notes?: string | null
          phone?: string | null
          prospect_sync_error?: string | null
          prospect_sync_status?: string
          score_breakdown?: Json | null
          sql_at?: string | null
          status?: string
          synced_prospect_id?: string | null
          tenant_id?: string
          updated_at?: string
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "marketing_leads_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "marketing_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_leads_synced_prospect_id_fkey"
            columns: ["synced_prospect_id"]
            isOneToOne: false
            referencedRelation: "ai_prospects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_leads_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      meetings: {
        Row: {
          created_at: string
          created_by: string
          description: string | null
          end_time: string | null
          entity_id: string | null
          entity_type: string | null
          id: string
          location: string | null
          meeting_type: string
          participants: Json | null
          start_time: string
          tenant_id: string
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by: string
          description?: string | null
          end_time?: string | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          location?: string | null
          meeting_type?: string
          participants?: Json | null
          start_time: string
          tenant_id: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          description?: string | null
          end_time?: string | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          location?: string | null
          meeting_type?: string
          participants?: Json | null
          start_time?: string
          tenant_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "meetings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      message_templates: {
        Row: {
          created_at: string
          email_body: string | null
          email_subject: string | null
          id: string
          is_active: boolean | null
          is_email_template: boolean | null
          message_content: string
          template_name: string
          template_type: Database["public"]["Enums"]["template_type"]
          tenant_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          email_body?: string | null
          email_subject?: string | null
          id?: string
          is_active?: boolean | null
          is_email_template?: boolean | null
          message_content: string
          template_name: string
          template_type: Database["public"]["Enums"]["template_type"]
          tenant_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          email_body?: string | null
          email_subject?: string | null
          id?: string
          is_active?: boolean | null
          is_email_template?: boolean | null
          message_content?: string
          template_name?: string
          template_type?: Database["public"]["Enums"]["template_type"]
          tenant_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      milestone_rewards: {
        Row: {
          badge_id: string | null
          created_at: string | null
          description: string | null
          id: string
          is_active: boolean | null
          milestone_type: string
          name: string
          reward_type: string
          reward_value: number | null
          tenant_id: string | null
          threshold_value: number
          updated_at: string | null
        }
        Insert: {
          badge_id?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          milestone_type: string
          name: string
          reward_type: string
          reward_value?: number | null
          tenant_id?: string | null
          threshold_value: number
          updated_at?: string | null
        }
        Update: {
          badge_id?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          milestone_type?: string
          name?: string
          reward_type?: string
          reward_value?: number | null
          tenant_id?: string | null
          threshold_value?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "milestone_rewards_badge_id_fkey"
            columns: ["badge_id"]
            isOneToOne: false
            referencedRelation: "badges"
            referencedColumns: ["id"]
          },
        ]
      }
      modules_master: {
        Row: {
          category: string
          created_at: string | null
          description: string | null
          display_order: number | null
          icon: string | null
          id: string
          is_active: boolean | null
          module_key: string
          module_name: string
        }
        Insert: {
          category?: string
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          module_key: string
          module_name: string
        }
        Update: {
          category?: string
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          module_key?: string
          module_name?: string
        }
        Relationships: []
      }
      monitored_devices: {
        Row: {
          agent_version: string | null
          api_key: string | null
          asset_id: string | null
          auto_registered: boolean | null
          client_id: string | null
          created_at: string | null
          created_by: string | null
          deleted_at: string | null
          device_name: string
          device_type: string
          hostname: string | null
          id: string
          ip_address: string | null
          last_cpu: number | null
          last_disk: number | null
          last_metric_at: string | null
          last_ram: number | null
          last_uptime_hours: number | null
          mac_address: string | null
          metrics_enabled: Json | null
          monitoring_method: string
          os_type: string | null
          os_version: string | null
          snmp_community: string | null
          snmp_version: string | null
          status: string
          tenant_id: string
          threshold_cpu: number | null
          threshold_disk: number | null
          threshold_ram: number | null
          updated_at: string | null
        }
        Insert: {
          agent_version?: string | null
          api_key?: string | null
          asset_id?: string | null
          auto_registered?: boolean | null
          client_id?: string | null
          created_at?: string | null
          created_by?: string | null
          deleted_at?: string | null
          device_name: string
          device_type?: string
          hostname?: string | null
          id?: string
          ip_address?: string | null
          last_cpu?: number | null
          last_disk?: number | null
          last_metric_at?: string | null
          last_ram?: number | null
          last_uptime_hours?: number | null
          mac_address?: string | null
          metrics_enabled?: Json | null
          monitoring_method?: string
          os_type?: string | null
          os_version?: string | null
          snmp_community?: string | null
          snmp_version?: string | null
          status?: string
          tenant_id: string
          threshold_cpu?: number | null
          threshold_disk?: number | null
          threshold_ram?: number | null
          updated_at?: string | null
        }
        Update: {
          agent_version?: string | null
          api_key?: string | null
          asset_id?: string | null
          auto_registered?: boolean | null
          client_id?: string | null
          created_at?: string | null
          created_by?: string | null
          deleted_at?: string | null
          device_name?: string
          device_type?: string
          hostname?: string | null
          id?: string
          ip_address?: string | null
          last_cpu?: number | null
          last_disk?: number | null
          last_metric_at?: string | null
          last_ram?: number | null
          last_uptime_hours?: number | null
          mac_address?: string | null
          metrics_enabled?: Json | null
          monitoring_method?: string
          os_type?: string | null
          os_version?: string | null
          snmp_community?: string | null
          snmp_version?: string | null
          status?: string
          tenant_id?: string
          threshold_cpu?: number | null
          threshold_disk?: number | null
          threshold_ram?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "monitored_devices_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      monitoring_logs: {
        Row: {
          asset_id: string | null
          cpu_usage: number | null
          created_at: string
          disk_usage: number | null
          id: string
          payload: Json | null
          ram_usage: number | null
          recorded_at: string
          server_id: string | null
          status: string | null
          tenant_id: string
        }
        Insert: {
          asset_id?: string | null
          cpu_usage?: number | null
          created_at?: string
          disk_usage?: number | null
          id?: string
          payload?: Json | null
          ram_usage?: number | null
          recorded_at?: string
          server_id?: string | null
          status?: string | null
          tenant_id: string
        }
        Update: {
          asset_id?: string | null
          cpu_usage?: number | null
          created_at?: string
          disk_usage?: number | null
          id?: string
          payload?: Json | null
          ram_usage?: number | null
          recorded_at?: string
          server_id?: string | null
          status?: string | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "monitoring_logs_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "monitoring_logs_server_id_fkey"
            columns: ["server_id"]
            isOneToOne: false
            referencedRelation: "it_server_monitors"
            referencedColumns: ["id"]
          },
        ]
      }
      monitoring_metrics: {
        Row: {
          cpu_usage: number | null
          device_id: string
          disk_usage: number | null
          extra_metrics: Json | null
          id: string
          ram_usage: number | null
          recorded_at: string | null
          tenant_id: string
          uptime_hours: number | null
        }
        Insert: {
          cpu_usage?: number | null
          device_id: string
          disk_usage?: number | null
          extra_metrics?: Json | null
          id?: string
          ram_usage?: number | null
          recorded_at?: string | null
          tenant_id: string
          uptime_hours?: number | null
        }
        Update: {
          cpu_usage?: number | null
          device_id?: string
          disk_usage?: number | null
          extra_metrics?: Json | null
          id?: string
          ram_usage?: number | null
          recorded_at?: string | null
          tenant_id?: string
          uptime_hours?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "monitoring_metrics_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "monitored_devices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "monitoring_metrics_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      network_scans: {
        Row: {
          completed_at: string | null
          created_at: string | null
          created_by: string | null
          devices_added: number | null
          devices_found: number | null
          id: string
          ip_range: string
          results: Json | null
          scan_type: string
          started_at: string | null
          status: string
          tenant_id: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string | null
          created_by?: string | null
          devices_added?: number | null
          devices_found?: number | null
          id?: string
          ip_range: string
          results?: Json | null
          scan_type?: string
          started_at?: string | null
          status?: string
          tenant_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string | null
          created_by?: string | null
          devices_added?: number | null
          devices_found?: number | null
          id?: string
          ip_range?: string
          results?: Json | null
          scan_type?: string
          started_at?: string | null
          status?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "network_scans_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_queue: {
        Row: {
          channel: string
          created_at: string | null
          error_message: string | null
          id: string
          message: string
          notification_type: string
          related_entity_id: string | null
          related_entity_type: string | null
          retry_count: number | null
          scheduled_at: string | null
          sent_at: string | null
          status: string | null
          tenant_id: string | null
          title: string
          user_id: string
        }
        Insert: {
          channel: string
          created_at?: string | null
          error_message?: string | null
          id?: string
          message: string
          notification_type: string
          related_entity_id?: string | null
          related_entity_type?: string | null
          retry_count?: number | null
          scheduled_at?: string | null
          sent_at?: string | null
          status?: string | null
          tenant_id?: string | null
          title: string
          user_id: string
        }
        Update: {
          channel?: string
          created_at?: string | null
          error_message?: string | null
          id?: string
          message?: string
          notification_type?: string
          related_entity_id?: string | null
          related_entity_type?: string | null
          retry_count?: number | null
          scheduled_at?: string | null
          sent_at?: string | null
          status?: string | null
          tenant_id?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          is_read: boolean | null
          message: string
          module_source: string | null
          notification_type: Database["public"]["Enums"]["notification_type"]
          priority: string | null
          related_entity_id: string | null
          related_entity_type: string | null
          related_id: string | null
          tenant_id: string
          title: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_read?: boolean | null
          message: string
          module_source?: string | null
          notification_type: Database["public"]["Enums"]["notification_type"]
          priority?: string | null
          related_entity_id?: string | null
          related_entity_type?: string | null
          related_id?: string | null
          tenant_id?: string
          title: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_read?: boolean | null
          message?: string
          module_source?: string | null
          notification_type?: Database["public"]["Enums"]["notification_type"]
          priority?: string | null
          related_entity_id?: string | null
          related_entity_type?: string | null
          related_id?: string | null
          tenant_id?: string
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      nps_surveys: {
        Row: {
          client_id: string | null
          created_at: string | null
          feedback: string | null
          id: string
          score: number | null
          tenant_id: string
        }
        Insert: {
          client_id?: string | null
          created_at?: string | null
          feedback?: string | null
          id?: string
          score?: number | null
          tenant_id: string
        }
        Update: {
          client_id?: string | null
          created_at?: string | null
          feedback?: string | null
          id?: string
          score?: number | null
          tenant_id?: string
        }
        Relationships: []
      }
      oauth_login_audit: {
        Row: {
          created_at: string
          email: string | null
          error_message: string | null
          event_type: string
          id: string
          ip_address: string | null
          metadata: Json | null
          provider: string
          tenant_id: string | null
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string
          email?: string | null
          error_message?: string | null
          event_type?: string
          id?: string
          ip_address?: string | null
          metadata?: Json | null
          provider: string
          tenant_id?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string | null
          error_message?: string | null
          event_type?: string
          id?: string
          ip_address?: string | null
          metadata?: Json | null
          provider?: string
          tenant_id?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      organization_change_logs: {
        Row: {
          changed_at: string
          changed_by: string
          field_changed: string
          id: string
          new_value: string | null
          old_value: string | null
          tenant_id: string
        }
        Insert: {
          changed_at?: string
          changed_by: string
          field_changed: string
          id?: string
          new_value?: string | null
          old_value?: string | null
          tenant_id: string
        }
        Update: {
          changed_at?: string
          changed_by?: string
          field_changed?: string
          id?: string
          new_value?: string | null
          old_value?: string | null
          tenant_id?: string
        }
        Relationships: []
      }
      organization_settings: {
        Row: {
          created_at: string
          description: string | null
          id: string
          setting_key: string
          setting_type: string
          setting_value: Json
          tenant_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          setting_key: string
          setting_type?: string
          setting_value?: Json
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          setting_key?: string
          setting_type?: string
          setting_value?: Json
          tenant_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      ownership_change_logs: {
        Row: {
          change_type: string
          changed_by: string
          created_at: string
          entity_id: string
          entity_type: string
          id: string
          new_user_id: string | null
          new_value: Json | null
          old_user_id: string | null
          old_value: Json | null
          reason: string | null
          tenant_id: string | null
        }
        Insert: {
          change_type: string
          changed_by: string
          created_at?: string
          entity_id: string
          entity_type: string
          id?: string
          new_user_id?: string | null
          new_value?: Json | null
          old_user_id?: string | null
          old_value?: Json | null
          reason?: string | null
          tenant_id?: string | null
        }
        Update: {
          change_type?: string
          changed_by?: string
          created_at?: string
          entity_id?: string
          entity_type?: string
          id?: string
          new_user_id?: string | null
          new_value?: Json | null
          old_user_id?: string | null
          old_value?: Json | null
          reason?: string | null
          tenant_id?: string | null
        }
        Relationships: []
      }
      password_reset_tokens: {
        Row: {
          created_at: string | null
          email: string
          expires_at: string
          id: string
          is_used: boolean | null
          request_ip: string | null
          token_hash: string
          used_at: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          email: string
          expires_at: string
          id?: string
          is_used?: boolean | null
          request_ip?: string | null
          token_hash: string
          used_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          email?: string
          expires_at?: string
          id?: string
          is_used?: boolean | null
          request_ip?: string | null
          token_hash?: string
          used_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      payment_milestones: {
        Row: {
          amount: number
          closure_id: string
          created_at: string
          created_by: string | null
          description: string | null
          due_date: string | null
          id: string
          milestone_order: number
          percentage: number
          project_id: string | null
          received_amount: number
          received_date: string | null
          status: string
          task_id: string | null
          tenant_id: string
          title: string
          updated_at: string
        }
        Insert: {
          amount?: number
          closure_id: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          milestone_order?: number
          percentage: number
          project_id?: string | null
          received_amount?: number
          received_date?: string | null
          status?: string
          task_id?: string | null
          tenant_id: string
          title: string
          updated_at?: string
        }
        Update: {
          amount?: number
          closure_id?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          milestone_order?: number
          percentage?: number
          project_id?: string | null
          received_amount?: number
          received_date?: string | null
          status?: string
          task_id?: string | null
          tenant_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_milestones_closure_id_fkey"
            columns: ["closure_id"]
            isOneToOne: false
            referencedRelation: "closures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_milestones_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "payment_milestones_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_milestones_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_milestones_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "v_project_delivery_risk"
            referencedColumns: ["project_id"]
          },
          {
            foreignKeyName: "payment_milestones_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "v_project_profitability"
            referencedColumns: ["project_id"]
          },
          {
            foreignKeyName: "payment_milestones_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_transactions: {
        Row: {
          amount: number
          closure_id: string
          created_at: string
          gateway_response: Json | null
          id: string
          payment_gateway: string
          status: string
          tenant_id: string
          transaction_id: string | null
          updated_at: string
        }
        Insert: {
          amount: number
          closure_id: string
          created_at?: string
          gateway_response?: Json | null
          id?: string
          payment_gateway: string
          status?: string
          tenant_id?: string
          transaction_id?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          closure_id?: string
          created_at?: string
          gateway_response?: Json | null
          id?: string
          payment_gateway?: string
          status?: string
          tenant_id?: string
          transaction_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_transactions_closure_id_fkey"
            columns: ["closure_id"]
            isOneToOne: false
            referencedRelation: "closures"
            referencedColumns: ["id"]
          },
        ]
      }
      performance_targets: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          is_locked: boolean | null
          lead_source: string | null
          locked_at: string | null
          locked_by: string | null
          notes: string | null
          pod: Database["public"]["Enums"]["business_pod"] | null
          service_id: string | null
          target_level: Database["public"]["Enums"]["target_level"]
          target_month: string
          target_type: Database["public"]["Enums"]["target_type"]
          target_value: number
          tenant_id: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_locked?: boolean | null
          lead_source?: string | null
          locked_at?: string | null
          locked_by?: string | null
          notes?: string | null
          pod?: Database["public"]["Enums"]["business_pod"] | null
          service_id?: string | null
          target_level: Database["public"]["Enums"]["target_level"]
          target_month: string
          target_type: Database["public"]["Enums"]["target_type"]
          target_value: number
          tenant_id?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_locked?: boolean | null
          lead_source?: string | null
          locked_at?: string | null
          locked_by?: string | null
          notes?: string | null
          pod?: Database["public"]["Enums"]["business_pod"] | null
          service_id?: string | null
          target_level?: Database["public"]["Enums"]["target_level"]
          target_month?: string
          target_type?: Database["public"]["Enums"]["target_type"]
          target_value?: number
          tenant_id?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "performance_targets_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "performance_targets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "performance_targets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      performance_warnings: {
        Row: {
          acknowledged_at: string | null
          created_at: string
          id: string
          issued_by: string
          issued_date: string
          pip_id: string | null
          reason: string
          tenant_id: string | null
          user_id: string
          warning_type: string
        }
        Insert: {
          acknowledged_at?: string | null
          created_at?: string
          id?: string
          issued_by: string
          issued_date: string
          pip_id?: string | null
          reason: string
          tenant_id?: string | null
          user_id: string
          warning_type: string
        }
        Update: {
          acknowledged_at?: string | null
          created_at?: string
          id?: string
          issued_by?: string
          issued_date?: string
          pip_id?: string | null
          reason?: string
          tenant_id?: string | null
          user_id?: string
          warning_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "performance_warnings_pip_id_fkey"
            columns: ["pip_id"]
            isOneToOne: false
            referencedRelation: "pip_records"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "performance_warnings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "performance_warnings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "performance_warnings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      period_incentive_records: {
        Row: {
          achieved_value: number | null
          approved_at: string | null
          approved_by: string | null
          carry_forward_amount: number | null
          created_at: string | null
          id: string
          incentive_amount: number | null
          paid_at: string | null
          payout_status:
            | Database["public"]["Enums"]["incentive_payout_status"]
            | null
          period_end: string
          period_start: string
          period_type: Database["public"]["Enums"]["incentive_period_type"]
          rule_id: string | null
          slab_achieved: string | null
          target_value: number | null
          tenant_id: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          achieved_value?: number | null
          approved_at?: string | null
          approved_by?: string | null
          carry_forward_amount?: number | null
          created_at?: string | null
          id?: string
          incentive_amount?: number | null
          paid_at?: string | null
          payout_status?:
            | Database["public"]["Enums"]["incentive_payout_status"]
            | null
          period_end: string
          period_start: string
          period_type: Database["public"]["Enums"]["incentive_period_type"]
          rule_id?: string | null
          slab_achieved?: string | null
          target_value?: number | null
          tenant_id?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          achieved_value?: number | null
          approved_at?: string | null
          approved_by?: string | null
          carry_forward_amount?: number | null
          created_at?: string | null
          id?: string
          incentive_amount?: number | null
          paid_at?: string | null
          payout_status?:
            | Database["public"]["Enums"]["incentive_payout_status"]
            | null
          period_end?: string
          period_start?: string
          period_type?: Database["public"]["Enums"]["incentive_period_type"]
          rule_id?: string | null
          slab_achieved?: string | null
          target_value?: number | null
          tenant_id?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "period_incentive_records_rule_id_fkey"
            columns: ["rule_id"]
            isOneToOne: false
            referencedRelation: "period_incentive_rules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "period_incentive_records_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      period_incentive_rules: {
        Row: {
          carry_forward_enabled: boolean | null
          carry_forward_percentage: number | null
          created_at: string | null
          id: string
          is_active: boolean | null
          period_type: Database["public"]["Enums"]["incentive_period_type"]
          rule_name: string
          slabs: Json | null
          target_type: string
          tenant_id: string | null
          updated_at: string | null
        }
        Insert: {
          carry_forward_enabled?: boolean | null
          carry_forward_percentage?: number | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          period_type: Database["public"]["Enums"]["incentive_period_type"]
          rule_name: string
          slabs?: Json | null
          target_type: string
          tenant_id?: string | null
          updated_at?: string | null
        }
        Update: {
          carry_forward_enabled?: boolean | null
          carry_forward_percentage?: number | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          period_type?: Database["public"]["Enums"]["incentive_period_type"]
          rule_name?: string
          slabs?: Json | null
          target_type?: string
          tenant_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "period_incentive_rules_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      permission_change_logs: {
        Row: {
          change_reason: string | null
          changed_by: string
          created_at: string | null
          entity_key: string | null
          id: string
          new_value: Json | null
          old_value: Json | null
          permission_type: string
          role_key: string | null
          tenant_id: string
          user_id: string | null
        }
        Insert: {
          change_reason?: string | null
          changed_by: string
          created_at?: string | null
          entity_key?: string | null
          id?: string
          new_value?: Json | null
          old_value?: Json | null
          permission_type: string
          role_key?: string | null
          tenant_id: string
          user_id?: string | null
        }
        Update: {
          change_reason?: string | null
          changed_by?: string
          created_at?: string | null
          entity_key?: string | null
          id?: string
          new_value?: Json | null
          old_value?: Json | null
          permission_type?: string
          role_key?: string | null
          tenant_id?: string
          user_id?: string | null
        }
        Relationships: []
      }
      permission_validation_rules: {
        Row: {
          created_at: string | null
          dependent_permission: string
          description: string | null
          error_message: string
          id: string
          is_active: boolean | null
          required_permission: string
          rule_key: string
          rule_name: string
        }
        Insert: {
          created_at?: string | null
          dependent_permission: string
          description?: string | null
          error_message: string
          id?: string
          is_active?: boolean | null
          required_permission: string
          rule_key: string
          rule_name: string
        }
        Update: {
          created_at?: string | null
          dependent_permission?: string
          description?: string | null
          error_message?: string
          id?: string
          is_active?: boolean | null
          required_permission?: string
          rule_key?: string
          rule_name?: string
        }
        Relationships: []
      }
      pip_records: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          created_at: string
          duration_days: number
          end_date: string
          exit_approved_at: string | null
          exit_approved_by: string | null
          id: string
          improvement_goals: string | null
          notes: string | null
          start_date: string
          status: Database["public"]["Enums"]["pip_status"] | null
          tenant_id: string | null
          trigger_reason: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          duration_days: number
          end_date: string
          exit_approved_at?: string | null
          exit_approved_by?: string | null
          id?: string
          improvement_goals?: string | null
          notes?: string | null
          start_date: string
          status?: Database["public"]["Enums"]["pip_status"] | null
          tenant_id?: string | null
          trigger_reason?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          duration_days?: number
          end_date?: string
          exit_approved_at?: string | null
          exit_approved_by?: string | null
          id?: string
          improvement_goals?: string | null
          notes?: string | null
          start_date?: string
          status?: Database["public"]["Enums"]["pip_status"] | null
          tenant_id?: string | null
          trigger_reason?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pip_records_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pip_records_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "pip_records_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      pipeline_stages: {
        Row: {
          created_at: string | null
          id: string
          pipeline_id: string | null
          position: number | null
          probability_percent: number | null
          stage_name: string
          tenant_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          pipeline_id?: string | null
          position?: number | null
          probability_percent?: number | null
          stage_name: string
          tenant_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          pipeline_id?: string | null
          position?: number | null
          probability_percent?: number | null
          stage_name?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pipeline_stages_pipeline_id_fkey"
            columns: ["pipeline_id"]
            isOneToOne: false
            referencedRelation: "pipelines"
            referencedColumns: ["id"]
          },
        ]
      }
      pipelines: {
        Row: {
          created_at: string | null
          id: string
          is_default: boolean | null
          name: string
          tenant_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_default?: boolean | null
          name: string
          tenant_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          is_default?: boolean | null
          name?: string
          tenant_id?: string
        }
        Relationships: []
      }
      plan_feature_mapping: {
        Row: {
          created_at: string
          feature_id: string
          id: string
          is_enabled: boolean
          limit_value: number | null
          plan_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          feature_id: string
          id?: string
          is_enabled?: boolean
          limit_value?: number | null
          plan_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          feature_id?: string
          id?: string
          is_enabled?: boolean
          limit_value?: number | null
          plan_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "plan_feature_mapping_feature_id_fkey"
            columns: ["feature_id"]
            isOneToOne: false
            referencedRelation: "plan_features_master"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plan_feature_mapping_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans_master"
            referencedColumns: ["id"]
          },
        ]
      }
      plan_features_master: {
        Row: {
          category: string
          created_at: string
          description: string | null
          display_order: number
          feature_key: string
          feature_name: string
          id: string
          is_active: boolean
          is_core_feature: boolean
          limit_type: string | null
          module_key: string | null
        }
        Insert: {
          category?: string
          created_at?: string
          description?: string | null
          display_order?: number
          feature_key: string
          feature_name: string
          id?: string
          is_active?: boolean
          is_core_feature?: boolean
          limit_type?: string | null
          module_key?: string | null
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          display_order?: number
          feature_key?: string
          feature_name?: string
          id?: string
          is_active?: boolean
          is_core_feature?: boolean
          limit_type?: string | null
          module_key?: string | null
        }
        Relationships: []
      }
      plans_master: {
        Row: {
          created_at: string
          description: string | null
          display_order: number
          id: string
          is_active: boolean
          max_ai_tokens: number | null
          max_projects: number | null
          max_storage_mb: number | null
          max_users: number
          monthly_price_per_user: number
          plan_key: string
          plan_name: string
          updated_at: string
          yearly_price_per_user: number
        }
        Insert: {
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          is_active?: boolean
          max_ai_tokens?: number | null
          max_projects?: number | null
          max_storage_mb?: number | null
          max_users?: number
          monthly_price_per_user?: number
          plan_key: string
          plan_name: string
          updated_at?: string
          yearly_price_per_user?: number
        }
        Update: {
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          is_active?: boolean
          max_ai_tokens?: number | null
          max_projects?: number | null
          max_storage_mb?: number | null
          max_users?: number
          monthly_price_per_user?: number
          plan_key?: string
          plan_name?: string
          updated_at?: string
          yearly_price_per_user?: number
        }
        Relationships: []
      }
      platform_gateway_config: {
        Row: {
          created_at: string
          id: string
          razorpay_key_id: string | null
          razorpay_key_secret: string | null
          stripe_publishable_key: string | null
          stripe_secret_key: string | null
          updated_at: string
          zoho_accounts_domain: string | null
          zoho_client_id: string | null
          zoho_client_secret: string | null
          zoho_org_id: string | null
          zoho_refresh_token: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          razorpay_key_id?: string | null
          razorpay_key_secret?: string | null
          stripe_publishable_key?: string | null
          stripe_secret_key?: string | null
          updated_at?: string
          zoho_accounts_domain?: string | null
          zoho_client_id?: string | null
          zoho_client_secret?: string | null
          zoho_org_id?: string | null
          zoho_refresh_token?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          razorpay_key_id?: string | null
          razorpay_key_secret?: string | null
          stripe_publishable_key?: string | null
          stripe_secret_key?: string | null
          updated_at?: string
          zoho_accounts_domain?: string | null
          zoho_client_id?: string | null
          zoho_client_secret?: string | null
          zoho_org_id?: string | null
          zoho_refresh_token?: string | null
        }
        Relationships: []
      }
      platform_pricing_config: {
        Row: {
          addon_prices: Json | null
          base_price_per_user: number
          currency: string
          id: string
          updated_at: string
          updated_by: string | null
          yearly_discount_percent: number
        }
        Insert: {
          addon_prices?: Json | null
          base_price_per_user?: number
          currency?: string
          id?: string
          updated_at?: string
          updated_by?: string | null
          yearly_discount_percent?: number
        }
        Update: {
          addon_prices?: Json | null
          base_price_per_user?: number
          currency?: string
          id?: string
          updated_at?: string
          updated_by?: string | null
          yearly_discount_percent?: number
        }
        Relationships: []
      }
      platform_settings: {
        Row: {
          allow_public_signup: boolean | null
          auto_suspend_after_days: number | null
          created_at: string | null
          default_addon_visibility: boolean | null
          grace_period_days: number | null
          id: string
          maintenance_mode: boolean | null
          max_ai_credits_per_tenant: number | null
          max_users_per_plan: number | null
          trial_duration_days: number | null
          updated_at: string | null
        }
        Insert: {
          allow_public_signup?: boolean | null
          auto_suspend_after_days?: number | null
          created_at?: string | null
          default_addon_visibility?: boolean | null
          grace_period_days?: number | null
          id?: string
          maintenance_mode?: boolean | null
          max_ai_credits_per_tenant?: number | null
          max_users_per_plan?: number | null
          trial_duration_days?: number | null
          updated_at?: string | null
        }
        Update: {
          allow_public_signup?: boolean | null
          auto_suspend_after_days?: number | null
          created_at?: string | null
          default_addon_visibility?: boolean | null
          grace_period_days?: number | null
          id?: string
          maintenance_mode?: boolean | null
          max_ai_credits_per_tenant?: number | null
          max_users_per_plan?: number | null
          trial_duration_days?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      po_approval_levels: {
        Row: {
          created_at: string | null
          id: string
          is_active: boolean | null
          level_name: string
          level_order: number
          max_amount: number | null
          min_amount: number | null
          required_role: string
          tenant_id: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          level_name?: string
          level_order?: number
          max_amount?: number | null
          min_amount?: number | null
          required_role?: string
          tenant_id: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          level_name?: string
          level_order?: number
          max_amount?: number | null
          min_amount?: number | null
          required_role?: string
          tenant_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "po_approval_levels_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      po_approvals: {
        Row: {
          acted_at: string | null
          approval_level_id: string | null
          approver_id: string | null
          comments: string | null
          created_at: string | null
          id: string
          level_order: number
          purchase_order_id: string
          status: string
          tenant_id: string
          updated_at: string | null
        }
        Insert: {
          acted_at?: string | null
          approval_level_id?: string | null
          approver_id?: string | null
          comments?: string | null
          created_at?: string | null
          id?: string
          level_order?: number
          purchase_order_id: string
          status?: string
          tenant_id: string
          updated_at?: string | null
        }
        Update: {
          acted_at?: string | null
          approval_level_id?: string | null
          approver_id?: string | null
          comments?: string | null
          created_at?: string | null
          id?: string
          level_order?: number
          purchase_order_id?: string
          status?: string
          tenant_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "po_approvals_approval_level_id_fkey"
            columns: ["approval_level_id"]
            isOneToOne: false
            referencedRelation: "po_approval_levels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "po_approvals_purchase_order_id_fkey"
            columns: ["purchase_order_id"]
            isOneToOne: false
            referencedRelation: "purchase_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "po_approvals_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      po_status_history: {
        Row: {
          changed_by: string | null
          comments: string | null
          created_at: string | null
          from_status: string | null
          id: string
          metadata: Json | null
          purchase_order_id: string
          tenant_id: string
          to_status: string
        }
        Insert: {
          changed_by?: string | null
          comments?: string | null
          created_at?: string | null
          from_status?: string | null
          id?: string
          metadata?: Json | null
          purchase_order_id: string
          tenant_id: string
          to_status: string
        }
        Update: {
          changed_by?: string | null
          comments?: string | null
          created_at?: string | null
          from_status?: string | null
          id?: string
          metadata?: Json | null
          purchase_order_id?: string
          tenant_id?: string
          to_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "po_status_history_purchase_order_id_fkey"
            columns: ["purchase_order_id"]
            isOneToOne: false
            referencedRelation: "purchase_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "po_status_history_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      po_templates: {
        Row: {
          created_at: string | null
          created_by: string | null
          description: string | null
          html_content: string | null
          id: string
          is_active: boolean | null
          is_default: boolean | null
          name: string
          structure: Json | null
          template_type: string
          tenant_id: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          html_content?: string | null
          id?: string
          is_active?: boolean | null
          is_default?: boolean | null
          name: string
          structure?: Json | null
          template_type?: string
          tenant_id?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          html_content?: string | null
          id?: string
          is_active?: boolean | null
          is_default?: boolean | null
          name?: string
          structure?: Json | null
          template_type?: string
          tenant_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "po_templates_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "po_templates_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "po_templates_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      procurement_inventory: {
        Row: {
          asset_id: string | null
          asset_linked: boolean
          assigned_entity_id: string | null
          assigned_to: string | null
          assigned_type: string | null
          category: string
          created_at: string
          created_by: string | null
          grn_id: string | null
          id: string
          item_description: string | null
          item_name: string
          location: string | null
          notes: string | null
          purchase_order_id: string | null
          quantity: number
          sku: string | null
          status: string
          tenant_id: string
          total_value: number | null
          unit: string
          unit_cost: number | null
          updated_at: string
          vendor_id: string | null
          warranty_expiry: string | null
        }
        Insert: {
          asset_id?: string | null
          asset_linked?: boolean
          assigned_entity_id?: string | null
          assigned_to?: string | null
          assigned_type?: string | null
          category?: string
          created_at?: string
          created_by?: string | null
          grn_id?: string | null
          id?: string
          item_description?: string | null
          item_name: string
          location?: string | null
          notes?: string | null
          purchase_order_id?: string | null
          quantity?: number
          sku?: string | null
          status?: string
          tenant_id: string
          total_value?: number | null
          unit?: string
          unit_cost?: number | null
          updated_at?: string
          vendor_id?: string | null
          warranty_expiry?: string | null
        }
        Update: {
          asset_id?: string | null
          asset_linked?: boolean
          assigned_entity_id?: string | null
          assigned_to?: string | null
          assigned_type?: string | null
          category?: string
          created_at?: string
          created_by?: string | null
          grn_id?: string | null
          id?: string
          item_description?: string | null
          item_name?: string
          location?: string | null
          notes?: string | null
          purchase_order_id?: string | null
          quantity?: number
          sku?: string | null
          status?: string
          tenant_id?: string
          total_value?: number | null
          unit?: string
          unit_cost?: number | null
          updated_at?: string
          vendor_id?: string | null
          warranty_expiry?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "procurement_inventory_grn_id_fkey"
            columns: ["grn_id"]
            isOneToOne: false
            referencedRelation: "goods_received_notes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "procurement_inventory_purchase_order_id_fkey"
            columns: ["purchase_order_id"]
            isOneToOne: false
            referencedRelation: "purchase_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "procurement_inventory_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "procurement_inventory_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "vendors"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_audit_logs: {
        Row: {
          action: string
          created_at: string
          field_changed: string | null
          id: string
          ip_address: string | null
          new_value: string | null
          old_value: string | null
          tenant_id: string | null
          user_id: string
        }
        Insert: {
          action: string
          created_at?: string
          field_changed?: string | null
          id?: string
          ip_address?: string | null
          new_value?: string | null
          old_value?: string | null
          tenant_id?: string | null
          user_id: string
        }
        Update: {
          action?: string
          created_at?: string
          field_changed?: string | null
          id?: string
          ip_address?: string | null
          new_value?: string | null
          old_value?: string | null
          tenant_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          branch_id: string | null
          city: string | null
          created_at: string
          deleted_at: string | null
          deleted_by: string | null
          department_id: string | null
          display_name: string | null
          email: string
          employee_status: Database["public"]["Enums"]["employee_status"] | null
          employee_title: string | null
          end_date: string | null
          full_name: string
          id: string
          is_active: boolean | null
          is_deleted: boolean | null
          last_active: string | null
          last_login_at: string | null
          lifecycle_changed_at: string | null
          lifecycle_changed_by: string | null
          lifecycle_state: string | null
          linkedin_url: string | null
          mobile: string | null
          notice_period_end: string | null
          notice_period_start: string | null
          password_changed_at: string | null
          pip_start_date: string | null
          pod: Database["public"]["Enums"]["business_pod"] | null
          preferred_language: string | null
          primary_team_id: string | null
          reports_to: string | null
          salary: number | null
          services_owned: string[] | null
          start_date: string | null
          team_id: string | null
          tenant_id: string | null
          timezone: string | null
          updated_at: string
          user_status: string | null
        }
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          branch_id?: string | null
          city?: string | null
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          department_id?: string | null
          display_name?: string | null
          email: string
          employee_status?:
            | Database["public"]["Enums"]["employee_status"]
            | null
          employee_title?: string | null
          end_date?: string | null
          full_name: string
          id: string
          is_active?: boolean | null
          is_deleted?: boolean | null
          last_active?: string | null
          last_login_at?: string | null
          lifecycle_changed_at?: string | null
          lifecycle_changed_by?: string | null
          lifecycle_state?: string | null
          linkedin_url?: string | null
          mobile?: string | null
          notice_period_end?: string | null
          notice_period_start?: string | null
          password_changed_at?: string | null
          pip_start_date?: string | null
          pod?: Database["public"]["Enums"]["business_pod"] | null
          preferred_language?: string | null
          primary_team_id?: string | null
          reports_to?: string | null
          salary?: number | null
          services_owned?: string[] | null
          start_date?: string | null
          team_id?: string | null
          tenant_id?: string | null
          timezone?: string | null
          updated_at?: string
          user_status?: string | null
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          branch_id?: string | null
          city?: string | null
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          department_id?: string | null
          display_name?: string | null
          email?: string
          employee_status?:
            | Database["public"]["Enums"]["employee_status"]
            | null
          employee_title?: string | null
          end_date?: string | null
          full_name?: string
          id?: string
          is_active?: boolean | null
          is_deleted?: boolean | null
          last_active?: string | null
          last_login_at?: string | null
          lifecycle_changed_at?: string | null
          lifecycle_changed_by?: string | null
          lifecycle_state?: string | null
          linkedin_url?: string | null
          mobile?: string | null
          notice_period_end?: string | null
          notice_period_start?: string | null
          password_changed_at?: string | null
          pip_start_date?: string | null
          pod?: Database["public"]["Enums"]["business_pod"] | null
          preferred_language?: string | null
          primary_team_id?: string | null
          reports_to?: string | null
          salary?: number | null
          services_owned?: string[] | null
          start_date?: string | null
          team_id?: string | null
          tenant_id?: string | null
          timezone?: string | null
          updated_at?: string
          user_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["branch_id"]
          },
          {
            foreignKeyName: "profiles_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_primary_team_id_fkey"
            columns: ["primary_team_id"]
            isOneToOne: false
            referencedRelation: "sales_teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_reports_to_fkey"
            columns: ["reports_to"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "profiles_reports_to_fkey"
            columns: ["reports_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      proforma_invoices: {
        Row: {
          amount: number
          business_name: string
          client_id: string | null
          closure_id: string | null
          contact_email: string | null
          contact_person: string | null
          contact_phone: string | null
          created_at: string | null
          created_by: string
          currency: string | null
          discount_amount: number | null
          id: string
          line_items: Json | null
          notes: string | null
          payment_link: string | null
          payment_link_type: string | null
          payment_received: number | null
          payment_status: string | null
          pdf_url: string | null
          proforma_number: number
          proforma_owner_id: string | null
          quotation_id: string | null
          share_with_client: boolean | null
          shared_at: string | null
          shared_via: string | null
          tax_amount: number | null
          tenant_id: string | null
          total_amount: number
          updated_at: string | null
          valid_till: string | null
        }
        Insert: {
          amount?: number
          business_name: string
          client_id?: string | null
          closure_id?: string | null
          contact_email?: string | null
          contact_person?: string | null
          contact_phone?: string | null
          created_at?: string | null
          created_by: string
          currency?: string | null
          discount_amount?: number | null
          id?: string
          line_items?: Json | null
          notes?: string | null
          payment_link?: string | null
          payment_link_type?: string | null
          payment_received?: number | null
          payment_status?: string | null
          pdf_url?: string | null
          proforma_number?: number
          proforma_owner_id?: string | null
          quotation_id?: string | null
          share_with_client?: boolean | null
          shared_at?: string | null
          shared_via?: string | null
          tax_amount?: number | null
          tenant_id?: string | null
          total_amount?: number
          updated_at?: string | null
          valid_till?: string | null
        }
        Update: {
          amount?: number
          business_name?: string
          client_id?: string | null
          closure_id?: string | null
          contact_email?: string | null
          contact_person?: string | null
          contact_phone?: string | null
          created_at?: string | null
          created_by?: string
          currency?: string | null
          discount_amount?: number | null
          id?: string
          line_items?: Json | null
          notes?: string | null
          payment_link?: string | null
          payment_link_type?: string | null
          payment_received?: number | null
          payment_status?: string | null
          pdf_url?: string | null
          proforma_number?: number
          proforma_owner_id?: string | null
          quotation_id?: string | null
          share_with_client?: boolean | null
          shared_at?: string | null
          shared_via?: string | null
          tax_amount?: number | null
          tenant_id?: string | null
          total_amount?: number
          updated_at?: string | null
          valid_till?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "proforma_invoices_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proforma_invoices_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_client_lifetime_value"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "proforma_invoices_closure_id_fkey"
            columns: ["closure_id"]
            isOneToOne: false
            referencedRelation: "closures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proforma_invoices_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "proforma_invoices_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proforma_invoices_proforma_owner_id_fkey"
            columns: ["proforma_owner_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "proforma_invoices_proforma_owner_id_fkey"
            columns: ["proforma_owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proforma_invoices_quotation_id_fkey"
            columns: ["quotation_id"]
            isOneToOne: false
            referencedRelation: "quotations"
            referencedColumns: ["id"]
          },
        ]
      }
      project_access_control: {
        Row: {
          access_level: Database["public"]["Enums"]["project_access_level"]
          granted_at: string
          granted_by: string | null
          id: string
          inherited_from_role: boolean
          project_id: string
          tenant_id: string
          user_id: string
        }
        Insert: {
          access_level?: Database["public"]["Enums"]["project_access_level"]
          granted_at?: string
          granted_by?: string | null
          id?: string
          inherited_from_role?: boolean
          project_id: string
          tenant_id: string
          user_id: string
        }
        Update: {
          access_level?: Database["public"]["Enums"]["project_access_level"]
          granted_at?: string
          granted_by?: string | null
          id?: string
          inherited_from_role?: boolean
          project_id?: string
          tenant_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_access_control_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_access_control_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "v_project_delivery_risk"
            referencedColumns: ["project_id"]
          },
          {
            foreignKeyName: "project_access_control_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "v_project_profitability"
            referencedColumns: ["project_id"]
          },
        ]
      }
      project_assignments: {
        Row: {
          assigned_at: string
          assigned_by: string | null
          id: string
          project_id: string
          tenant_id: string
          user_id: string
        }
        Insert: {
          assigned_at?: string
          assigned_by?: string | null
          id?: string
          project_id: string
          tenant_id: string
          user_id: string
        }
        Update: {
          assigned_at?: string
          assigned_by?: string | null
          id?: string
          project_id?: string
          tenant_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_assignments_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_assignments_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "v_project_delivery_risk"
            referencedColumns: ["project_id"]
          },
          {
            foreignKeyName: "project_assignments_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "v_project_profitability"
            referencedColumns: ["project_id"]
          },
        ]
      }
      project_categories: {
        Row: {
          created_at: string
          description: string | null
          display_order: number
          id: string
          is_active: boolean
          name: string
          slug: string
          tenant_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          is_active?: boolean
          name: string
          slug: string
          tenant_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          tenant_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      projects: {
        Row: {
          billable_type: Database["public"]["Enums"]["project_billable_type"]
          branch_id: string | null
          budget: number | null
          category_id: string | null
          client_id: string
          created_at: string
          created_by: string | null
          currency: string | null
          deal_id: string | null
          deleted_at: string | null
          deleted_by: string | null
          department_id: string | null
          description: string | null
          end_date: string | null
          estimated_hours: number | null
          id: string
          priority: string | null
          project_category: string | null
          project_manager_id: string
          project_name: string
          start_date: string | null
          status: Database["public"]["Enums"]["project_status"]
          tenant_id: string
          updated_at: string
        }
        Insert: {
          billable_type?: Database["public"]["Enums"]["project_billable_type"]
          branch_id?: string | null
          budget?: number | null
          category_id?: string | null
          client_id: string
          created_at?: string
          created_by?: string | null
          currency?: string | null
          deal_id?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          department_id?: string | null
          description?: string | null
          end_date?: string | null
          estimated_hours?: number | null
          id?: string
          priority?: string | null
          project_category?: string | null
          project_manager_id: string
          project_name: string
          start_date?: string | null
          status?: Database["public"]["Enums"]["project_status"]
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          billable_type?: Database["public"]["Enums"]["project_billable_type"]
          branch_id?: string | null
          budget?: number | null
          category_id?: string | null
          client_id?: string
          created_at?: string
          created_by?: string | null
          currency?: string | null
          deal_id?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          department_id?: string | null
          description?: string | null
          end_date?: string | null
          estimated_hours?: number | null
          id?: string
          priority?: string | null
          project_category?: string | null
          project_manager_id?: string
          project_name?: string
          start_date?: string | null
          status?: Database["public"]["Enums"]["project_status"]
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["branch_id"]
          },
          {
            foreignKeyName: "projects_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "project_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_client_lifetime_value"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "projects_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "projects_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "closures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_project_manager_id_fkey"
            columns: ["project_manager_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "projects_project_manager_id_fkey"
            columns: ["project_manager_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      proposal_approvals: {
        Row: {
          approval_level: number
          approved_at: string | null
          approver_id: string | null
          comments: string | null
          created_at: string
          id: string
          proposal_id: string
          rejected_at: string | null
          status: string
          tenant_id: string | null
          updated_at: string
        }
        Insert: {
          approval_level?: number
          approved_at?: string | null
          approver_id?: string | null
          comments?: string | null
          created_at?: string
          id?: string
          proposal_id: string
          rejected_at?: string | null
          status?: string
          tenant_id?: string | null
          updated_at?: string
        }
        Update: {
          approval_level?: number
          approved_at?: string | null
          approver_id?: string | null
          comments?: string | null
          created_at?: string
          id?: string
          proposal_id?: string
          rejected_at?: string | null
          status?: string
          tenant_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "proposal_approvals_proposal_id_fkey"
            columns: ["proposal_id"]
            isOneToOne: false
            referencedRelation: "proposals"
            referencedColumns: ["id"]
          },
        ]
      }
      proposal_audit_log: {
        Row: {
          action_by: string | null
          action_type: string
          created_at: string | null
          id: string
          new_values: Json | null
          notes: string | null
          old_values: Json | null
          proposal_id: string
          tenant_id: string | null
        }
        Insert: {
          action_by?: string | null
          action_type: string
          created_at?: string | null
          id?: string
          new_values?: Json | null
          notes?: string | null
          old_values?: Json | null
          proposal_id: string
          tenant_id?: string | null
        }
        Update: {
          action_by?: string | null
          action_type?: string
          created_at?: string | null
          id?: string
          new_values?: Json | null
          notes?: string | null
          old_values?: Json | null
          proposal_id?: string
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "proposal_audit_log_proposal_id_fkey"
            columns: ["proposal_id"]
            isOneToOne: false
            referencedRelation: "sales_proposals"
            referencedColumns: ["id"]
          },
        ]
      }
      proposal_esign: {
        Row: {
          created_at: string
          declined_at: string | null
          id: string
          ip_address: string | null
          otp_verified: boolean | null
          proposal_id: string
          sent_at: string | null
          sent_by: string | null
          signature_data: string | null
          signed_at: string | null
          signer_email: string
          signer_name: string | null
          status: string
          tenant_id: string | null
          viewed_at: string | null
        }
        Insert: {
          created_at?: string
          declined_at?: string | null
          id?: string
          ip_address?: string | null
          otp_verified?: boolean | null
          proposal_id: string
          sent_at?: string | null
          sent_by?: string | null
          signature_data?: string | null
          signed_at?: string | null
          signer_email: string
          signer_name?: string | null
          status?: string
          tenant_id?: string | null
          viewed_at?: string | null
        }
        Update: {
          created_at?: string
          declined_at?: string | null
          id?: string
          ip_address?: string | null
          otp_verified?: boolean | null
          proposal_id?: string
          sent_at?: string | null
          sent_by?: string | null
          signature_data?: string | null
          signed_at?: string | null
          signer_email?: string
          signer_name?: string | null
          status?: string
          tenant_id?: string | null
          viewed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "proposal_esign_proposal_id_fkey"
            columns: ["proposal_id"]
            isOneToOne: false
            referencedRelation: "proposals"
            referencedColumns: ["id"]
          },
        ]
      }
      proposal_templates: {
        Row: {
          about_company_template: string | null
          accent_color: string | null
          cover_template: string | null
          created_at: string | null
          created_by: string | null
          description: string | null
          executive_summary_template: string | null
          id: string
          is_active: boolean | null
          is_default: boolean | null
          primary_color: string | null
          scope_template: string | null
          template_name: string
          tenant_id: string | null
          terms_template: string | null
          updated_at: string | null
          why_us_template: string | null
        }
        Insert: {
          about_company_template?: string | null
          accent_color?: string | null
          cover_template?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          executive_summary_template?: string | null
          id?: string
          is_active?: boolean | null
          is_default?: boolean | null
          primary_color?: string | null
          scope_template?: string | null
          template_name: string
          tenant_id?: string | null
          terms_template?: string | null
          updated_at?: string | null
          why_us_template?: string | null
        }
        Update: {
          about_company_template?: string | null
          accent_color?: string | null
          cover_template?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          executive_summary_template?: string | null
          id?: string
          is_active?: boolean | null
          is_default?: boolean | null
          primary_color?: string | null
          scope_template?: string | null
          template_name?: string
          tenant_id?: string | null
          terms_template?: string | null
          updated_at?: string | null
          why_us_template?: string | null
        }
        Relationships: []
      }
      proposal_versions: {
        Row: {
          change_summary: string | null
          content_snapshot: Json
          created_at: string | null
          created_by: string | null
          id: string
          proposal_id: string
          tenant_id: string | null
          version_number: number
        }
        Insert: {
          change_summary?: string | null
          content_snapshot: Json
          created_at?: string | null
          created_by?: string | null
          id?: string
          proposal_id: string
          tenant_id?: string | null
          version_number: number
        }
        Update: {
          change_summary?: string | null
          content_snapshot?: Json
          created_at?: string | null
          created_by?: string | null
          id?: string
          proposal_id?: string
          tenant_id?: string | null
          version_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "proposal_versions_proposal_id_fkey"
            columns: ["proposal_id"]
            isOneToOne: false
            referencedRelation: "sales_proposals"
            referencedColumns: ["id"]
          },
        ]
      }
      proposals: {
        Row: {
          accepted_at: string | null
          amount: number
          approval_status: string | null
          base_currency: string | null
          closure_id: string | null
          content: Json | null
          created_at: string
          created_by: string
          currency: string | null
          discount_type: string | null
          discount_value: number | null
          esign_status: string | null
          exchange_rate: number | null
          id: string
          lead_id: string | null
          margin_percent: number | null
          pdf_url: string | null
          proposal_number: number
          sent_at: string | null
          status: string
          subtotal: number
          tax_amount: number
          tax_mode: string
          tax_rate: number
          tenant_id: string
          title: string
          updated_at: string
        }
        Insert: {
          accepted_at?: string | null
          amount: number
          approval_status?: string | null
          base_currency?: string | null
          closure_id?: string | null
          content?: Json | null
          created_at?: string
          created_by: string
          currency?: string | null
          discount_type?: string | null
          discount_value?: number | null
          esign_status?: string | null
          exchange_rate?: number | null
          id?: string
          lead_id?: string | null
          margin_percent?: number | null
          pdf_url?: string | null
          proposal_number?: number
          sent_at?: string | null
          status?: string
          subtotal?: number
          tax_amount?: number
          tax_mode?: string
          tax_rate?: number
          tenant_id?: string
          title: string
          updated_at?: string
        }
        Update: {
          accepted_at?: string | null
          amount?: number
          approval_status?: string | null
          base_currency?: string | null
          closure_id?: string | null
          content?: Json | null
          created_at?: string
          created_by?: string
          currency?: string | null
          discount_type?: string | null
          discount_value?: number | null
          esign_status?: string | null
          exchange_rate?: number | null
          id?: string
          lead_id?: string | null
          margin_percent?: number | null
          pdf_url?: string | null
          proposal_number?: number
          sent_at?: string | null
          status?: string
          subtotal?: number
          tax_amount?: number
          tax_mode?: string
          tax_rate?: number
          tenant_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "proposals_closure_id_fkey"
            columns: ["closure_id"]
            isOneToOne: false
            referencedRelation: "closures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proposals_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      prospect_assignments: {
        Row: {
          assigned_at: string
          assigned_by: string | null
          id: string
          prospect_id: string
          tenant_id: string | null
          user_id: string
        }
        Insert: {
          assigned_at?: string
          assigned_by?: string | null
          id?: string
          prospect_id: string
          tenant_id?: string | null
          user_id: string
        }
        Update: {
          assigned_at?: string
          assigned_by?: string | null
          id?: string
          prospect_id?: string
          tenant_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "prospect_assignments_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "prospect_assignments_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prospect_assignments_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "prospects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prospect_assignments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "prospect_assignments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      prospect_audit_logs: {
        Row: {
          action: string
          created_at: string
          entity_id: string
          entity_type: string
          id: string
          new_values: Json | null
          old_values: Json | null
          performed_by: string | null
          tenant_id: string
        }
        Insert: {
          action: string
          created_at?: string
          entity_id: string
          entity_type: string
          id?: string
          new_values?: Json | null
          old_values?: Json | null
          performed_by?: string | null
          tenant_id?: string
        }
        Update: {
          action?: string
          created_at?: string
          entity_id?: string
          entity_type?: string
          id?: string
          new_values?: Json | null
          old_values?: Json | null
          performed_by?: string | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "prospect_audit_logs_performed_by_fkey"
            columns: ["performed_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "prospect_audit_logs_performed_by_fkey"
            columns: ["performed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      prospect_call_history: {
        Row: {
          call_date: string
          call_log_id: string | null
          called_by: string | null
          created_at: string
          duration_seconds: number | null
          id: string
          notes: string | null
          outcome: string | null
          prospect_id: string
          tenant_id: string
        }
        Insert: {
          call_date?: string
          call_log_id?: string | null
          called_by?: string | null
          created_at?: string
          duration_seconds?: number | null
          id?: string
          notes?: string | null
          outcome?: string | null
          prospect_id: string
          tenant_id?: string
        }
        Update: {
          call_date?: string
          call_log_id?: string | null
          called_by?: string | null
          created_at?: string
          duration_seconds?: number | null
          id?: string
          notes?: string | null
          outcome?: string | null
          prospect_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "prospect_call_history_call_log_id_fkey"
            columns: ["call_log_id"]
            isOneToOne: false
            referencedRelation: "daily_call_logs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prospect_call_history_called_by_fkey"
            columns: ["called_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "prospect_call_history_called_by_fkey"
            columns: ["called_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prospect_call_history_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "prospects"
            referencedColumns: ["id"]
          },
        ]
      }
      prospect_comments: {
        Row: {
          content: string
          created_at: string | null
          id: string
          is_edited: boolean | null
          prospect_id: string
          tenant_id: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string | null
          id?: string
          is_edited?: boolean | null
          prospect_id: string
          tenant_id: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string | null
          id?: string
          is_edited?: boolean | null
          prospect_id?: string
          tenant_id?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "prospect_comments_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "ai_prospects"
            referencedColumns: ["id"]
          },
        ]
      }
      prospect_intelligence_logs: {
        Row: {
          created_at: string
          criteria: Json | null
          duplicates_skipped: number | null
          duration_ms: number | null
          errors: Json | null
          id: string
          prospects_discovered: number | null
          prospects_updated: number | null
          run_type: string
          status: string | null
          tenant_id: string
        }
        Insert: {
          created_at?: string
          criteria?: Json | null
          duplicates_skipped?: number | null
          duration_ms?: number | null
          errors?: Json | null
          id?: string
          prospects_discovered?: number | null
          prospects_updated?: number | null
          run_type: string
          status?: string | null
          tenant_id: string
        }
        Update: {
          created_at?: string
          criteria?: Json | null
          duplicates_skipped?: number | null
          duration_ms?: number | null
          errors?: Json | null
          id?: string
          prospects_discovered?: number | null
          prospects_updated?: number | null
          run_type?: string
          status?: string | null
          tenant_id?: string
        }
        Relationships: []
      }
      prospect_signals: {
        Row: {
          created_at: string
          detected_at: string
          expires_at: string | null
          id: string
          is_active: boolean | null
          prospect_id: string
          raw_data: Json | null
          score_impact: number | null
          signal_description: string | null
          signal_strength: number | null
          signal_title: string
          signal_type: string
          source: string | null
          source_url: string | null
          tenant_id: string
        }
        Insert: {
          created_at?: string
          detected_at?: string
          expires_at?: string | null
          id?: string
          is_active?: boolean | null
          prospect_id: string
          raw_data?: Json | null
          score_impact?: number | null
          signal_description?: string | null
          signal_strength?: number | null
          signal_title: string
          signal_type: string
          source?: string | null
          source_url?: string | null
          tenant_id: string
        }
        Update: {
          created_at?: string
          detected_at?: string
          expires_at?: string | null
          id?: string
          is_active?: boolean | null
          prospect_id?: string
          raw_data?: Json | null
          score_impact?: number | null
          signal_description?: string | null
          signal_strength?: number | null
          signal_title?: string
          signal_type?: string
          source?: string | null
          source_url?: string | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "prospect_signals_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "intelligence_prospects"
            referencedColumns: ["id"]
          },
        ]
      }
      prospect_unified_intent: {
        Row: {
          calculated_at: string | null
          confidence_percent: number | null
          created_at: string | null
          id: string
          intent_level: string
          job_portal_score: number | null
          job_portal_signals: Json | null
          last_signal_detected_at: string | null
          linkedin_score: number | null
          linkedin_signals: Json | null
          prospect_id: string
          signals_count: number | null
          tenant_id: string | null
          top_signals: Json | null
          unified_score: number
          updated_at: string | null
          website_score: number | null
          website_signals: Json | null
        }
        Insert: {
          calculated_at?: string | null
          confidence_percent?: number | null
          created_at?: string | null
          id?: string
          intent_level?: string
          job_portal_score?: number | null
          job_portal_signals?: Json | null
          last_signal_detected_at?: string | null
          linkedin_score?: number | null
          linkedin_signals?: Json | null
          prospect_id: string
          signals_count?: number | null
          tenant_id?: string | null
          top_signals?: Json | null
          unified_score?: number
          updated_at?: string | null
          website_score?: number | null
          website_signals?: Json | null
        }
        Update: {
          calculated_at?: string | null
          confidence_percent?: number | null
          created_at?: string | null
          id?: string
          intent_level?: string
          job_portal_score?: number | null
          job_portal_signals?: Json | null
          last_signal_detected_at?: string | null
          linkedin_score?: number | null
          linkedin_signals?: Json | null
          prospect_id?: string
          signals_count?: number | null
          tenant_id?: string | null
          top_signals?: Json | null
          unified_score?: number
          updated_at?: string | null
          website_score?: number | null
          website_signals?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "prospect_unified_intent_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: true
            referencedRelation: "ai_prospects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prospect_unified_intent_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      prospects: {
        Row: {
          ai_score: number | null
          assigned_sales_executive_id: string | null
          business_name: string
          call_attempt_count: number
          call_list_id: string | null
          city: string | null
          contact_person: string | null
          converted_at: string | null
          converted_lead_id: string | null
          created_at: string
          created_by_user_id: string | null
          deleted_at: string | null
          deleted_by: string | null
          description: string | null
          email: string | null
          id: string
          industry_id: string | null
          intent_signal: string | null
          is_converted: boolean | null
          is_locked: boolean
          last_call_date: string | null
          mobile: string
          next_callback_date: string | null
          notes: string | null
          prospect_number: number
          service_category: string | null
          source: Database["public"]["Enums"]["prospect_source"]
          source_detail: string | null
          status: Database["public"]["Enums"]["prospect_status"]
          tags: string[] | null
          tenant_id: string
          updated_at: string
        }
        Insert: {
          ai_score?: number | null
          assigned_sales_executive_id?: string | null
          business_name: string
          call_attempt_count?: number
          call_list_id?: string | null
          city?: string | null
          contact_person?: string | null
          converted_at?: string | null
          converted_lead_id?: string | null
          created_at?: string
          created_by_user_id?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          description?: string | null
          email?: string | null
          id?: string
          industry_id?: string | null
          intent_signal?: string | null
          is_converted?: boolean | null
          is_locked?: boolean
          last_call_date?: string | null
          mobile: string
          next_callback_date?: string | null
          notes?: string | null
          prospect_number?: number
          service_category?: string | null
          source?: Database["public"]["Enums"]["prospect_source"]
          source_detail?: string | null
          status?: Database["public"]["Enums"]["prospect_status"]
          tags?: string[] | null
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          ai_score?: number | null
          assigned_sales_executive_id?: string | null
          business_name?: string
          call_attempt_count?: number
          call_list_id?: string | null
          city?: string | null
          contact_person?: string | null
          converted_at?: string | null
          converted_lead_id?: string | null
          created_at?: string
          created_by_user_id?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          description?: string | null
          email?: string | null
          id?: string
          industry_id?: string | null
          intent_signal?: string | null
          is_converted?: boolean | null
          is_locked?: boolean
          last_call_date?: string | null
          mobile?: string
          next_callback_date?: string | null
          notes?: string | null
          prospect_number?: number
          service_category?: string | null
          source?: Database["public"]["Enums"]["prospect_source"]
          source_detail?: string | null
          status?: Database["public"]["Enums"]["prospect_status"]
          tags?: string[] | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "prospects_assigned_sales_executive_id_fkey"
            columns: ["assigned_sales_executive_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "prospects_assigned_sales_executive_id_fkey"
            columns: ["assigned_sales_executive_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prospects_call_list_id_fkey"
            columns: ["call_list_id"]
            isOneToOne: false
            referencedRelation: "call_lists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prospects_converted_lead_id_fkey"
            columns: ["converted_lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prospects_industry_id_fkey"
            columns: ["industry_id"]
            isOneToOne: false
            referencedRelation: "industries"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_activities: {
        Row: {
          activity_type: string
          assigned_to: string | null
          completed_at: string | null
          created_at: string
          created_by: string | null
          description: string | null
          due_date: string | null
          id: string
          is_timer_running: boolean
          priority: string
          purchase_order_id: string | null
          purchase_request_id: string | null
          remarks: string | null
          sla_breached: boolean
          sla_hours: number
          started_at: string | null
          status: string
          tenant_id: string | null
          time_spent_minutes: number
          timer_started_at: string | null
          title: string
          updated_at: string
          vendor_id: string | null
        }
        Insert: {
          activity_type?: string
          assigned_to?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          is_timer_running?: boolean
          priority?: string
          purchase_order_id?: string | null
          purchase_request_id?: string | null
          remarks?: string | null
          sla_breached?: boolean
          sla_hours?: number
          started_at?: string | null
          status?: string
          tenant_id?: string | null
          time_spent_minutes?: number
          timer_started_at?: string | null
          title: string
          updated_at?: string
          vendor_id?: string | null
        }
        Update: {
          activity_type?: string
          assigned_to?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          is_timer_running?: boolean
          priority?: string
          purchase_order_id?: string | null
          purchase_request_id?: string | null
          remarks?: string | null
          sla_breached?: boolean
          sla_hours?: number
          started_at?: string | null
          status?: string
          tenant_id?: string | null
          time_spent_minutes?: number
          timer_started_at?: string | null
          title?: string
          updated_at?: string
          vendor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "purchase_activities_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "purchase_activities_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_activities_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "purchase_activities_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_activities_purchase_order_id_fkey"
            columns: ["purchase_order_id"]
            isOneToOne: false
            referencedRelation: "purchase_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_activities_purchase_request_id_fkey"
            columns: ["purchase_request_id"]
            isOneToOne: false
            referencedRelation: "purchase_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_activities_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_activities_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "vendors"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_activity_attachments: {
        Row: {
          activity_id: string
          created_at: string
          file_name: string
          file_size: number | null
          file_type: string | null
          file_url: string
          id: string
          tenant_id: string | null
          uploaded_by: string | null
        }
        Insert: {
          activity_id: string
          created_at?: string
          file_name: string
          file_size?: number | null
          file_type?: string | null
          file_url: string
          id?: string
          tenant_id?: string | null
          uploaded_by?: string | null
        }
        Update: {
          activity_id?: string
          created_at?: string
          file_name?: string
          file_size?: number | null
          file_type?: string | null
          file_url?: string
          id?: string
          tenant_id?: string | null
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "purchase_activity_attachments_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "purchase_activities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_activity_attachments_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "purchase_activity_attachments_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_activity_comments: {
        Row: {
          activity_id: string
          content: string
          created_at: string
          edited_at: string | null
          id: string
          is_edited: boolean
          tenant_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          activity_id: string
          content: string
          created_at?: string
          edited_at?: string | null
          id?: string
          is_edited?: boolean
          tenant_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          activity_id?: string
          content?: string
          created_at?: string
          edited_at?: string | null
          id?: string
          is_edited?: boolean
          tenant_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "purchase_activity_comments_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "purchase_activities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_activity_comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "purchase_activity_comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_activity_history: {
        Row: {
          action: string
          activity_id: string
          created_at: string
          field_changed: string | null
          id: string
          new_value: string | null
          old_value: string | null
          performed_by: string | null
          tenant_id: string | null
        }
        Insert: {
          action: string
          activity_id: string
          created_at?: string
          field_changed?: string | null
          id?: string
          new_value?: string | null
          old_value?: string | null
          performed_by?: string | null
          tenant_id?: string | null
        }
        Update: {
          action?: string
          activity_id?: string
          created_at?: string
          field_changed?: string | null
          id?: string
          new_value?: string | null
          old_value?: string | null
          performed_by?: string | null
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "purchase_activity_history_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "purchase_activities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_activity_history_performed_by_fkey"
            columns: ["performed_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "purchase_activity_history_performed_by_fkey"
            columns: ["performed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_activity_subtasks: {
        Row: {
          activity_id: string
          assigned_to: string | null
          completed_at: string | null
          created_at: string
          created_by: string | null
          description: string | null
          due_date: string | null
          id: string
          priority: string
          sort_order: number
          status: string
          tenant_id: string | null
          title: string
          updated_at: string
        }
        Insert: {
          activity_id: string
          assigned_to?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          priority?: string
          sort_order?: number
          status?: string
          tenant_id?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          activity_id?: string
          assigned_to?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          priority?: string
          sort_order?: number
          status?: string
          tenant_id?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "purchase_activity_subtasks_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "purchase_activities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_activity_subtasks_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "purchase_activity_subtasks_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_activity_subtasks_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "purchase_activity_subtasks_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_approval_history: {
        Row: {
          action: string
          comments: string | null
          created_at: string
          from_status: string | null
          id: string
          performed_by: string
          purchase_request_id: string
          tenant_id: string | null
          to_status: string
        }
        Insert: {
          action: string
          comments?: string | null
          created_at?: string
          from_status?: string | null
          id?: string
          performed_by: string
          purchase_request_id: string
          tenant_id?: string | null
          to_status: string
        }
        Update: {
          action?: string
          comments?: string | null
          created_at?: string
          from_status?: string | null
          id?: string
          performed_by?: string
          purchase_request_id?: string
          tenant_id?: string | null
          to_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "purchase_approval_history_purchase_request_id_fkey"
            columns: ["purchase_request_id"]
            isOneToOne: false
            referencedRelation: "purchase_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_approval_history_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_approval_thresholds: {
        Row: {
          approval_level: number
          created_at: string
          id: string
          is_active: boolean
          max_amount: number | null
          min_amount: number
          required_role: string
          tenant_id: string
          updated_at: string
        }
        Insert: {
          approval_level?: number
          created_at?: string
          id?: string
          is_active?: boolean
          max_amount?: number | null
          min_amount?: number
          required_role?: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          approval_level?: number
          created_at?: string
          id?: string
          is_active?: boolean
          max_amount?: number | null
          min_amount?: number
          required_role?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "purchase_approval_thresholds_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_order_assignments: {
        Row: {
          assigned_at: string
          assigned_by: string | null
          id: string
          purchase_order_id: string
          tenant_id: string | null
          user_id: string
        }
        Insert: {
          assigned_at?: string
          assigned_by?: string | null
          id?: string
          purchase_order_id: string
          tenant_id?: string | null
          user_id: string
        }
        Update: {
          assigned_at?: string
          assigned_by?: string | null
          id?: string
          purchase_order_id?: string
          tenant_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "purchase_order_assignments_purchase_order_id_fkey"
            columns: ["purchase_order_id"]
            isOneToOne: false
            referencedRelation: "purchase_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_orders: {
        Row: {
          amc_details: Json | null
          approved_at: string | null
          approved_by: string | null
          created_at: string
          created_by: string
          currency: string | null
          custom_content: string | null
          delivery_address: string | null
          delivery_date: string | null
          discount_amount: number | null
          grand_total: number | null
          id: string
          items: Json
          notes: string | null
          payment_status: string | null
          payment_terms: string | null
          po_number: number
          purchase_request_id: string | null
          service_details: Json | null
          status: string | null
          tax_amount: number | null
          template_id: string | null
          template_type: string | null
          tenant_id: string
          total_amount: number | null
          updated_at: string
          vendor_id: string
        }
        Insert: {
          amc_details?: Json | null
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          created_by: string
          currency?: string | null
          custom_content?: string | null
          delivery_address?: string | null
          delivery_date?: string | null
          discount_amount?: number | null
          grand_total?: number | null
          id?: string
          items?: Json
          notes?: string | null
          payment_status?: string | null
          payment_terms?: string | null
          po_number?: number
          purchase_request_id?: string | null
          service_details?: Json | null
          status?: string | null
          tax_amount?: number | null
          template_id?: string | null
          template_type?: string | null
          tenant_id: string
          total_amount?: number | null
          updated_at?: string
          vendor_id: string
        }
        Update: {
          amc_details?: Json | null
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          created_by?: string
          currency?: string | null
          custom_content?: string | null
          delivery_address?: string | null
          delivery_date?: string | null
          discount_amount?: number | null
          grand_total?: number | null
          id?: string
          items?: Json
          notes?: string | null
          payment_status?: string | null
          payment_terms?: string | null
          po_number?: number
          purchase_request_id?: string | null
          service_details?: Json | null
          status?: string | null
          tax_amount?: number | null
          template_id?: string | null
          template_type?: string | null
          tenant_id?: string
          total_amount?: number | null
          updated_at?: string
          vendor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "purchase_orders_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "purchase_orders_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_orders_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "purchase_orders_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_orders_purchase_request_id_fkey"
            columns: ["purchase_request_id"]
            isOneToOne: false
            referencedRelation: "purchase_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_orders_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "po_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_orders_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_orders_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "vendors"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_payments: {
        Row: {
          balance_amount: number | null
          created_at: string
          created_by: string
          currency: string
          due_date: string | null
          grn_id: string | null
          id: string
          invoice_amount: number
          invoice_date: string | null
          invoice_number: string | null
          notes: string | null
          paid_amount: number
          payment_date: string | null
          payment_method: string | null
          payment_number: number
          payment_reference: string | null
          purchase_order_id: string | null
          status: string
          tenant_id: string
          updated_at: string
          vendor_id: string
        }
        Insert: {
          balance_amount?: number | null
          created_at?: string
          created_by: string
          currency?: string
          due_date?: string | null
          grn_id?: string | null
          id?: string
          invoice_amount?: number
          invoice_date?: string | null
          invoice_number?: string | null
          notes?: string | null
          paid_amount?: number
          payment_date?: string | null
          payment_method?: string | null
          payment_number?: number
          payment_reference?: string | null
          purchase_order_id?: string | null
          status?: string
          tenant_id: string
          updated_at?: string
          vendor_id: string
        }
        Update: {
          balance_amount?: number | null
          created_at?: string
          created_by?: string
          currency?: string
          due_date?: string | null
          grn_id?: string | null
          id?: string
          invoice_amount?: number
          invoice_date?: string | null
          invoice_number?: string | null
          notes?: string | null
          paid_amount?: number
          payment_date?: string | null
          payment_method?: string | null
          payment_number?: number
          payment_reference?: string | null
          purchase_order_id?: string | null
          status?: string
          tenant_id?: string
          updated_at?: string
          vendor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "purchase_payments_grn_id_fkey"
            columns: ["grn_id"]
            isOneToOne: false
            referencedRelation: "goods_received_notes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_payments_purchase_order_id_fkey"
            columns: ["purchase_order_id"]
            isOneToOne: false
            referencedRelation: "purchase_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_payments_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "vendors"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_request_assignments: {
        Row: {
          assigned_at: string
          assigned_by: string | null
          id: string
          purchase_request_id: string
          tenant_id: string | null
          user_id: string
        }
        Insert: {
          assigned_at?: string
          assigned_by?: string | null
          id?: string
          purchase_request_id: string
          tenant_id?: string | null
          user_id: string
        }
        Update: {
          assigned_at?: string
          assigned_by?: string | null
          id?: string
          purchase_request_id?: string
          tenant_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "purchase_request_assignments_purchase_request_id_fkey"
            columns: ["purchase_request_id"]
            isOneToOne: false
            referencedRelation: "purchase_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_requests: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          attachments: Json | null
          created_at: string
          currency: string | null
          department: string | null
          estimated_budget: number | null
          id: string
          item_description: string | null
          item_name: string
          notes: string | null
          priority: string | null
          quantity: number
          reason: string | null
          rejection_reason: string | null
          request_number: number
          requested_by: string
          required_date: string | null
          status: string | null
          tenant_id: string
          updated_at: string
          vendor_id: string | null
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          attachments?: Json | null
          created_at?: string
          currency?: string | null
          department?: string | null
          estimated_budget?: number | null
          id?: string
          item_description?: string | null
          item_name: string
          notes?: string | null
          priority?: string | null
          quantity?: number
          reason?: string | null
          rejection_reason?: string | null
          request_number?: number
          requested_by: string
          required_date?: string | null
          status?: string | null
          tenant_id: string
          updated_at?: string
          vendor_id?: string | null
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          attachments?: Json | null
          created_at?: string
          currency?: string | null
          department?: string | null
          estimated_budget?: number | null
          id?: string
          item_description?: string | null
          item_name?: string
          notes?: string | null
          priority?: string | null
          quantity?: number
          reason?: string | null
          rejection_reason?: string | null
          request_number?: number
          requested_by?: string
          required_date?: string | null
          status?: string | null
          tenant_id?: string
          updated_at?: string
          vendor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "purchase_requests_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "purchase_requests_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "purchase_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_requests_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_requests_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "vendors"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_task_assignments: {
        Row: {
          assigned_at: string
          assigned_by: string | null
          id: string
          purchase_activity_id: string
          tenant_id: string | null
          user_id: string
        }
        Insert: {
          assigned_at?: string
          assigned_by?: string | null
          id?: string
          purchase_activity_id: string
          tenant_id?: string | null
          user_id: string
        }
        Update: {
          assigned_at?: string
          assigned_by?: string | null
          id?: string
          purchase_activity_id?: string
          tenant_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "purchase_task_assignments_purchase_activity_id_fkey"
            columns: ["purchase_activity_id"]
            isOneToOne: false
            referencedRelation: "purchase_activities"
            referencedColumns: ["id"]
          },
        ]
      }
      quotation_acceptance_audit: {
        Row: {
          acceptance_id: string | null
          action_type: string
          actor_id: string | null
          actor_name: string | null
          actor_type: string | null
          created_at: string | null
          details: Json | null
          id: string
          ip_address: string | null
          new_status: string | null
          old_status: string | null
          quotation_id: string
          tenant_id: string | null
          user_agent: string | null
        }
        Insert: {
          acceptance_id?: string | null
          action_type: string
          actor_id?: string | null
          actor_name?: string | null
          actor_type?: string | null
          created_at?: string | null
          details?: Json | null
          id?: string
          ip_address?: string | null
          new_status?: string | null
          old_status?: string | null
          quotation_id: string
          tenant_id?: string | null
          user_agent?: string | null
        }
        Update: {
          acceptance_id?: string | null
          action_type?: string
          actor_id?: string | null
          actor_name?: string | null
          actor_type?: string | null
          created_at?: string | null
          details?: Json | null
          id?: string
          ip_address?: string | null
          new_status?: string | null
          old_status?: string | null
          quotation_id?: string
          tenant_id?: string | null
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "quotation_acceptance_audit_acceptance_id_fkey"
            columns: ["acceptance_id"]
            isOneToOne: false
            referencedRelation: "quotation_acceptances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotation_acceptance_audit_quotation_id_fkey"
            columns: ["quotation_id"]
            isOneToOne: false
            referencedRelation: "quotations"
            referencedColumns: ["id"]
          },
        ]
      }
      quotation_acceptances: {
        Row: {
          acceptance_token: string
          accepted_at: string | null
          change_request_details: string | null
          client_action: string | null
          client_comments: string | null
          client_email: string | null
          client_ip: string | null
          client_name: string | null
          created_at: string | null
          id: string
          last_reminder_at: string | null
          proposal_id: string | null
          quotation_id: string
          rejected_at: string | null
          rejection_reason: string | null
          reminder_count: number | null
          sent_at: string | null
          sent_by: string | null
          sent_via: string | null
          status: string | null
          tenant_id: string | null
          token_expires_at: string | null
          updated_at: string | null
          user_agent: string | null
        }
        Insert: {
          acceptance_token?: string
          accepted_at?: string | null
          change_request_details?: string | null
          client_action?: string | null
          client_comments?: string | null
          client_email?: string | null
          client_ip?: string | null
          client_name?: string | null
          created_at?: string | null
          id?: string
          last_reminder_at?: string | null
          proposal_id?: string | null
          quotation_id: string
          rejected_at?: string | null
          rejection_reason?: string | null
          reminder_count?: number | null
          sent_at?: string | null
          sent_by?: string | null
          sent_via?: string | null
          status?: string | null
          tenant_id?: string | null
          token_expires_at?: string | null
          updated_at?: string | null
          user_agent?: string | null
        }
        Update: {
          acceptance_token?: string
          accepted_at?: string | null
          change_request_details?: string | null
          client_action?: string | null
          client_comments?: string | null
          client_email?: string | null
          client_ip?: string | null
          client_name?: string | null
          created_at?: string | null
          id?: string
          last_reminder_at?: string | null
          proposal_id?: string | null
          quotation_id?: string
          rejected_at?: string | null
          rejection_reason?: string | null
          reminder_count?: number | null
          sent_at?: string | null
          sent_by?: string | null
          sent_via?: string | null
          status?: string | null
          tenant_id?: string | null
          token_expires_at?: string | null
          updated_at?: string | null
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "quotation_acceptances_proposal_id_fkey"
            columns: ["proposal_id"]
            isOneToOne: false
            referencedRelation: "sales_proposals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotation_acceptances_quotation_id_fkey"
            columns: ["quotation_id"]
            isOneToOne: false
            referencedRelation: "quotations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotation_acceptances_sent_by_fkey"
            columns: ["sent_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "quotation_acceptances_sent_by_fkey"
            columns: ["sent_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      quotation_approvals: {
        Row: {
          approval_status: string | null
          approval_type: string
          approved_at: string | null
          approver_id: string | null
          created_at: string | null
          discount_percent: number | null
          discounted_amount: number | null
          id: string
          notes: string | null
          original_amount: number | null
          quotation_id: string
          rejection_reason: string | null
          requested_at: string | null
          requested_by: string | null
          tenant_id: string | null
          version_number: number | null
        }
        Insert: {
          approval_status?: string | null
          approval_type: string
          approved_at?: string | null
          approver_id?: string | null
          created_at?: string | null
          discount_percent?: number | null
          discounted_amount?: number | null
          id?: string
          notes?: string | null
          original_amount?: number | null
          quotation_id: string
          rejection_reason?: string | null
          requested_at?: string | null
          requested_by?: string | null
          tenant_id?: string | null
          version_number?: number | null
        }
        Update: {
          approval_status?: string | null
          approval_type?: string
          approved_at?: string | null
          approver_id?: string | null
          created_at?: string | null
          discount_percent?: number | null
          discounted_amount?: number | null
          id?: string
          notes?: string | null
          original_amount?: number | null
          quotation_id?: string
          rejection_reason?: string | null
          requested_at?: string | null
          requested_by?: string | null
          tenant_id?: string | null
          version_number?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "quotation_approvals_approver_id_fkey"
            columns: ["approver_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "quotation_approvals_approver_id_fkey"
            columns: ["approver_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotation_approvals_quotation_id_fkey"
            columns: ["quotation_id"]
            isOneToOne: false
            referencedRelation: "quotations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotation_approvals_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "quotation_approvals_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      quotation_audit_log: {
        Row: {
          action_by: string
          action_type: string
          created_at: string | null
          id: string
          new_values: Json | null
          notes: string | null
          old_values: Json | null
          quotation_id: string
          tenant_id: string | null
        }
        Insert: {
          action_by: string
          action_type: string
          created_at?: string | null
          id?: string
          new_values?: Json | null
          notes?: string | null
          old_values?: Json | null
          quotation_id: string
          tenant_id?: string | null
        }
        Update: {
          action_by?: string
          action_type?: string
          created_at?: string | null
          id?: string
          new_values?: Json | null
          notes?: string | null
          old_values?: Json | null
          quotation_id?: string
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "quotation_audit_log_action_by_fkey"
            columns: ["action_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "quotation_audit_log_action_by_fkey"
            columns: ["action_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotation_audit_log_quotation_id_fkey"
            columns: ["quotation_id"]
            isOneToOne: false
            referencedRelation: "quotations"
            referencedColumns: ["id"]
          },
        ]
      }
      quotation_number_config: {
        Row: {
          company_code: string | null
          created_at: string | null
          id: string
          include_year: boolean | null
          is_active: boolean | null
          min_digits: number | null
          next_sequence: number | null
          prefix: string | null
          separator: string | null
          tenant_id: string | null
          updated_at: string | null
          year_format: string | null
        }
        Insert: {
          company_code?: string | null
          created_at?: string | null
          id?: string
          include_year?: boolean | null
          is_active?: boolean | null
          min_digits?: number | null
          next_sequence?: number | null
          prefix?: string | null
          separator?: string | null
          tenant_id?: string | null
          updated_at?: string | null
          year_format?: string | null
        }
        Update: {
          company_code?: string | null
          created_at?: string | null
          id?: string
          include_year?: boolean | null
          is_active?: boolean | null
          min_digits?: number | null
          next_sequence?: number | null
          prefix?: string | null
          separator?: string | null
          tenant_id?: string | null
          updated_at?: string | null
          year_format?: string | null
        }
        Relationships: []
      }
      quotation_pricing_violations: {
        Row: {
          approval_status: string | null
          approved_at: string | null
          approved_by: string | null
          created_at: string | null
          guardrail_price: number | null
          id: string
          notes: string | null
          quotation_id: string | null
          quoted_price: number | null
          requires_approval: boolean | null
          service_id: string | null
          tenant_id: string | null
          variance_percent: number | null
          violation_type: string
        }
        Insert: {
          approval_status?: string | null
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string | null
          guardrail_price?: number | null
          id?: string
          notes?: string | null
          quotation_id?: string | null
          quoted_price?: number | null
          requires_approval?: boolean | null
          service_id?: string | null
          tenant_id?: string | null
          variance_percent?: number | null
          violation_type: string
        }
        Update: {
          approval_status?: string | null
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string | null
          guardrail_price?: number | null
          id?: string
          notes?: string | null
          quotation_id?: string | null
          quoted_price?: number | null
          requires_approval?: boolean | null
          service_id?: string | null
          tenant_id?: string | null
          variance_percent?: number | null
          violation_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "quotation_pricing_violations_quotation_id_fkey"
            columns: ["quotation_id"]
            isOneToOne: false
            referencedRelation: "quotations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotation_pricing_violations_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      quotation_service_templates: {
        Row: {
          created_at: string | null
          created_by: string | null
          default_line_items: Json | null
          default_subject: string | null
          default_terms: string | null
          default_validity_days: number | null
          id: string
          is_active: boolean | null
          is_locked: boolean | null
          scope_wording: string | null
          service_id: string | null
          template_name: string
          tenant_id: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          default_line_items?: Json | null
          default_subject?: string | null
          default_terms?: string | null
          default_validity_days?: number | null
          id?: string
          is_active?: boolean | null
          is_locked?: boolean | null
          scope_wording?: string | null
          service_id?: string | null
          template_name: string
          tenant_id?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          default_line_items?: Json | null
          default_subject?: string | null
          default_terms?: string | null
          default_validity_days?: number | null
          id?: string
          is_active?: boolean | null
          is_locked?: boolean | null
          scope_wording?: string | null
          service_id?: string | null
          template_name?: string
          tenant_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "quotation_service_templates_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "quotation_service_templates_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotation_service_templates_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      quotation_sla_config: {
        Row: {
          created_at: string | null
          id: string
          is_active: boolean | null
          sla_hours: number
          stage_from: string
          stage_to: string
          tenant_id: string | null
          updated_at: string | null
          warning_hours: number
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          sla_hours?: number
          stage_from: string
          stage_to: string
          tenant_id?: string | null
          updated_at?: string | null
          warning_hours?: number
        }
        Update: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          sla_hours?: number
          stage_from?: string
          stage_to?: string
          tenant_id?: string | null
          updated_at?: string | null
          warning_hours?: number
        }
        Relationships: []
      }
      quotation_tc_templates: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          is_active: boolean
          is_default: boolean
          template_content: string
          template_name: string
          tenant_id: string | null
          updated_at: string
          version: number
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          is_default?: boolean
          template_content: string
          template_name: string
          tenant_id?: string | null
          updated_at?: string
          version?: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          is_default?: boolean
          template_content?: string
          template_name?: string
          tenant_id?: string | null
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "quotation_tc_templates_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "quotation_tc_templates_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      quotation_versions: {
        Row: {
          change_summary: string | null
          created_at: string | null
          created_by: string | null
          id: string
          is_current: boolean | null
          quotation_id: string
          snapshot_data: Json
          tenant_id: string | null
          version_number: number
        }
        Insert: {
          change_summary?: string | null
          created_at?: string | null
          created_by?: string | null
          id?: string
          is_current?: boolean | null
          quotation_id: string
          snapshot_data: Json
          tenant_id?: string | null
          version_number?: number
        }
        Update: {
          change_summary?: string | null
          created_at?: string | null
          created_by?: string | null
          id?: string
          is_current?: boolean | null
          quotation_id?: string
          snapshot_data?: Json
          tenant_id?: string | null
          version_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "quotation_versions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "quotation_versions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotation_versions_quotation_id_fkey"
            columns: ["quotation_id"]
            isOneToOne: false
            referencedRelation: "quotations"
            referencedColumns: ["id"]
          },
        ]
      }
      quotations: {
        Row: {
          acceptance_status: string | null
          accepted_at: string | null
          accepted_by_name: string | null
          amount: number
          approval_required_reason: string | null
          approval_status: string | null
          business_name: string
          client_address: string | null
          client_country: string | null
          client_id: string | null
          client_notes: string | null
          client_tax_id: string | null
          client_tax_type: string | null
          closure_id: string | null
          company_address: string | null
          company_gst: string | null
          company_logo_url: string | null
          company_name: string | null
          contact_email: string | null
          contact_person: string | null
          contact_phone: string | null
          created_at: string | null
          created_by: string
          currency: string | null
          current_stage_entered_at: string | null
          current_version: number | null
          discount_amount: number | null
          discount_approved: boolean | null
          discount_approved_at: string | null
          discount_approved_by: string | null
          discount_percent: number | null
          formatted_number: string | null
          id: string
          internal_notes: string | null
          is_client_data_local_copy: boolean | null
          lead_id: string | null
          line_items: Json | null
          line_items_total: number | null
          local_client_snapshot: Json | null
          payment_link: string | null
          payment_link_type: string | null
          quotation_number: number
          quotation_owner_id: string | null
          rejection_reason: string | null
          requires_approval: boolean | null
          service_template_id: string | null
          services: Json | null
          share_with_client: boolean | null
          shared_at: string | null
          shared_via: string | null
          sla_breach_sent: boolean | null
          sla_deadline: string | null
          sla_status: string | null
          sla_warning_sent: boolean | null
          status: Database["public"]["Enums"]["quotation_status"] | null
          subject: string | null
          subtotal_amount: number | null
          tax_amount: number | null
          tc_template_id: string | null
          tc_version: number | null
          tenant_id: string
          terms_conditions: string | null
          title: string | null
          total_amount: number
          updated_at: string | null
          valid_from: string | null
          valid_till: string | null
        }
        Insert: {
          acceptance_status?: string | null
          accepted_at?: string | null
          accepted_by_name?: string | null
          amount?: number
          approval_required_reason?: string | null
          approval_status?: string | null
          business_name: string
          client_address?: string | null
          client_country?: string | null
          client_id?: string | null
          client_notes?: string | null
          client_tax_id?: string | null
          client_tax_type?: string | null
          closure_id?: string | null
          company_address?: string | null
          company_gst?: string | null
          company_logo_url?: string | null
          company_name?: string | null
          contact_email?: string | null
          contact_person?: string | null
          contact_phone?: string | null
          created_at?: string | null
          created_by: string
          currency?: string | null
          current_stage_entered_at?: string | null
          current_version?: number | null
          discount_amount?: number | null
          discount_approved?: boolean | null
          discount_approved_at?: string | null
          discount_approved_by?: string | null
          discount_percent?: number | null
          formatted_number?: string | null
          id?: string
          internal_notes?: string | null
          is_client_data_local_copy?: boolean | null
          lead_id?: string | null
          line_items?: Json | null
          line_items_total?: number | null
          local_client_snapshot?: Json | null
          payment_link?: string | null
          payment_link_type?: string | null
          quotation_number?: number
          quotation_owner_id?: string | null
          rejection_reason?: string | null
          requires_approval?: boolean | null
          service_template_id?: string | null
          services?: Json | null
          share_with_client?: boolean | null
          shared_at?: string | null
          shared_via?: string | null
          sla_breach_sent?: boolean | null
          sla_deadline?: string | null
          sla_status?: string | null
          sla_warning_sent?: boolean | null
          status?: Database["public"]["Enums"]["quotation_status"] | null
          subject?: string | null
          subtotal_amount?: number | null
          tax_amount?: number | null
          tc_template_id?: string | null
          tc_version?: number | null
          tenant_id: string
          terms_conditions?: string | null
          title?: string | null
          total_amount?: number
          updated_at?: string | null
          valid_from?: string | null
          valid_till?: string | null
        }
        Update: {
          acceptance_status?: string | null
          accepted_at?: string | null
          accepted_by_name?: string | null
          amount?: number
          approval_required_reason?: string | null
          approval_status?: string | null
          business_name?: string
          client_address?: string | null
          client_country?: string | null
          client_id?: string | null
          client_notes?: string | null
          client_tax_id?: string | null
          client_tax_type?: string | null
          closure_id?: string | null
          company_address?: string | null
          company_gst?: string | null
          company_logo_url?: string | null
          company_name?: string | null
          contact_email?: string | null
          contact_person?: string | null
          contact_phone?: string | null
          created_at?: string | null
          created_by?: string
          currency?: string | null
          current_stage_entered_at?: string | null
          current_version?: number | null
          discount_amount?: number | null
          discount_approved?: boolean | null
          discount_approved_at?: string | null
          discount_approved_by?: string | null
          discount_percent?: number | null
          formatted_number?: string | null
          id?: string
          internal_notes?: string | null
          is_client_data_local_copy?: boolean | null
          lead_id?: string | null
          line_items?: Json | null
          line_items_total?: number | null
          local_client_snapshot?: Json | null
          payment_link?: string | null
          payment_link_type?: string | null
          quotation_number?: number
          quotation_owner_id?: string | null
          rejection_reason?: string | null
          requires_approval?: boolean | null
          service_template_id?: string | null
          services?: Json | null
          share_with_client?: boolean | null
          shared_at?: string | null
          shared_via?: string | null
          sla_breach_sent?: boolean | null
          sla_deadline?: string | null
          sla_status?: string | null
          sla_warning_sent?: boolean | null
          status?: Database["public"]["Enums"]["quotation_status"] | null
          subject?: string | null
          subtotal_amount?: number | null
          tax_amount?: number | null
          tc_template_id?: string | null
          tc_version?: number | null
          tenant_id?: string
          terms_conditions?: string | null
          title?: string | null
          total_amount?: number
          updated_at?: string | null
          valid_from?: string | null
          valid_till?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "quotations_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotations_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_client_lifetime_value"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "quotations_closure_id_fkey"
            columns: ["closure_id"]
            isOneToOne: false
            referencedRelation: "closures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotations_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "quotations_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotations_discount_approved_by_fkey"
            columns: ["discount_approved_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "quotations_discount_approved_by_fkey"
            columns: ["discount_approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotations_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotations_quotation_owner_id_fkey"
            columns: ["quotation_owner_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "quotations_quotation_owner_id_fkey"
            columns: ["quotation_owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotations_service_template_id_fkey"
            columns: ["service_template_id"]
            isOneToOne: false
            referencedRelation: "quotation_service_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotations_tc_template_id_fkey"
            columns: ["tc_template_id"]
            isOneToOne: false
            referencedRelation: "quotation_tc_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      rate_limit_buckets: {
        Row: {
          bucket_key: string
          id: string
          last_refill_at: string
          max_tokens: number
          refill_rate: number
          request_count: number
          tenant_id: string
          tokens_remaining: number
          updated_at: string
          user_id: string | null
          window_start: string
        }
        Insert: {
          bucket_key: string
          id?: string
          last_refill_at?: string
          max_tokens?: number
          refill_rate?: number
          request_count?: number
          tenant_id: string
          tokens_remaining?: number
          updated_at?: string
          user_id?: string | null
          window_start?: string
        }
        Update: {
          bucket_key?: string
          id?: string
          last_refill_at?: string
          max_tokens?: number
          refill_rate?: number
          request_count?: number
          tenant_id?: string
          tokens_remaining?: number
          updated_at?: string
          user_id?: string | null
          window_start?: string
        }
        Relationships: []
      }
      rate_limits: {
        Row: {
          action_count: number | null
          action_type: string
          created_at: string
          id: string
          tenant_id: string | null
          user_id: string
          window_start: string
        }
        Insert: {
          action_count?: number | null
          action_type: string
          created_at?: string
          id?: string
          tenant_id?: string | null
          user_id: string
          window_start?: string
        }
        Update: {
          action_count?: number | null
          action_type?: string
          created_at?: string
          id?: string
          tenant_id?: string | null
          user_id?: string
          window_start?: string
        }
        Relationships: []
      }
      recurring_commissions: {
        Row: {
          affiliate_id: string
          commission_amount: number | null
          conversion_id: string
          created_at: string | null
          id: string
          paid_at: string | null
          period_end: string
          period_start: string
          status: string | null
          subscription_amount: number | null
          tenant_id: string | null
        }
        Insert: {
          affiliate_id: string
          commission_amount?: number | null
          conversion_id: string
          created_at?: string | null
          id?: string
          paid_at?: string | null
          period_end: string
          period_start: string
          status?: string | null
          subscription_amount?: number | null
          tenant_id?: string | null
        }
        Update: {
          affiliate_id?: string
          commission_amount?: number | null
          conversion_id?: string
          created_at?: string | null
          id?: string
          paid_at?: string | null
          period_end?: string
          period_start?: string
          status?: string | null
          subscription_amount?: number | null
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "recurring_commissions_affiliate_id_fkey"
            columns: ["affiliate_id"]
            isOneToOne: false
            referencedRelation: "affiliates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recurring_commissions_conversion_id_fkey"
            columns: ["conversion_id"]
            isOneToOne: false
            referencedRelation: "referral_conversions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recurring_commissions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      reference_tracking: {
        Row: {
          conversion_rate: number | null
          created_at: string
          deals_count: number | null
          id: string
          internal_referrer_id: string | null
          last_activity_at: string | null
          leads_count: number | null
          reference_company: string | null
          reference_email: string | null
          reference_mobile: string | null
          reference_name: string | null
          reference_type: string
          tenant_id: string | null
          total_revenue: number | null
          updated_at: string
        }
        Insert: {
          conversion_rate?: number | null
          created_at?: string
          deals_count?: number | null
          id?: string
          internal_referrer_id?: string | null
          last_activity_at?: string | null
          leads_count?: number | null
          reference_company?: string | null
          reference_email?: string | null
          reference_mobile?: string | null
          reference_name?: string | null
          reference_type: string
          tenant_id?: string | null
          total_revenue?: number | null
          updated_at?: string
        }
        Update: {
          conversion_rate?: number | null
          created_at?: string
          deals_count?: number | null
          id?: string
          internal_referrer_id?: string | null
          last_activity_at?: string | null
          leads_count?: number | null
          reference_company?: string | null
          reference_email?: string | null
          reference_mobile?: string | null
          reference_name?: string | null
          reference_type?: string
          tenant_id?: string | null
          total_revenue?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reference_tracking_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      reference_type_config: {
        Row: {
          created_at: string
          display_label: string
          display_order: number | null
          id: string
          is_active: boolean | null
          name: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          display_label: string
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_label?: string
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      referral_clicks: {
        Row: {
          affiliate_id: string
          country_code: string | null
          created_at: string | null
          id: string
          ip_address: string | null
          is_unique: boolean | null
          landing_page: string | null
          referrer_url: string | null
          user_agent: string | null
        }
        Insert: {
          affiliate_id: string
          country_code?: string | null
          created_at?: string | null
          id?: string
          ip_address?: string | null
          is_unique?: boolean | null
          landing_page?: string | null
          referrer_url?: string | null
          user_agent?: string | null
        }
        Update: {
          affiliate_id?: string
          country_code?: string | null
          created_at?: string | null
          id?: string
          ip_address?: string | null
          is_unique?: boolean | null
          landing_page?: string | null
          referrer_url?: string | null
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "referral_clicks_affiliate_id_fkey"
            columns: ["affiliate_id"]
            isOneToOne: false
            referencedRelation: "affiliates"
            referencedColumns: ["id"]
          },
        ]
      }
      referral_conversions: {
        Row: {
          affiliate_id: string
          click_id: string | null
          commission_amount: number | null
          commission_type: string | null
          conversion_type: string | null
          converted_email: string | null
          created_at: string | null
          fraud_flags: Json | null
          id: string
          order_amount: number | null
          rejection_reason: string | null
          status: string
          tenant_id: string | null
          validated_at: string | null
          validated_by: string | null
        }
        Insert: {
          affiliate_id: string
          click_id?: string | null
          commission_amount?: number | null
          commission_type?: string | null
          conversion_type?: string | null
          converted_email?: string | null
          created_at?: string | null
          fraud_flags?: Json | null
          id?: string
          order_amount?: number | null
          rejection_reason?: string | null
          status?: string
          tenant_id?: string | null
          validated_at?: string | null
          validated_by?: string | null
        }
        Update: {
          affiliate_id?: string
          click_id?: string | null
          commission_amount?: number | null
          commission_type?: string | null
          conversion_type?: string | null
          converted_email?: string | null
          created_at?: string | null
          fraud_flags?: Json | null
          id?: string
          order_amount?: number | null
          rejection_reason?: string | null
          status?: string
          tenant_id?: string | null
          validated_at?: string | null
          validated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "referral_conversions_affiliate_id_fkey"
            columns: ["affiliate_id"]
            isOneToOne: false
            referencedRelation: "affiliates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referral_conversions_click_id_fkey"
            columns: ["click_id"]
            isOneToOne: false
            referencedRelation: "referral_clicks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referral_conversions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      renewal_blocks: {
        Row: {
          approval_notes: string | null
          approved_at: string | null
          approved_by: string | null
          block_details: Json | null
          block_reason: string
          client_id: string
          created_at: string | null
          id: string
          is_active: boolean | null
          requires_approval_from: string | null
          service_id: string | null
          tenant_id: string | null
          updated_at: string | null
        }
        Insert: {
          approval_notes?: string | null
          approved_at?: string | null
          approved_by?: string | null
          block_details?: Json | null
          block_reason: string
          client_id: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          requires_approval_from?: string | null
          service_id?: string | null
          tenant_id?: string | null
          updated_at?: string | null
        }
        Update: {
          approval_notes?: string | null
          approved_at?: string | null
          approved_by?: string | null
          block_details?: Json | null
          block_reason?: string
          client_id?: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          requires_approval_from?: string | null
          service_id?: string | null
          tenant_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "renewal_blocks_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "renewal_blocks_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_client_lifetime_value"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "renewal_blocks_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "renewal_blocks_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      restore_logs: {
        Row: {
          backup_id: string
          completed_at: string | null
          created_at: string | null
          error_message: string | null
          id: string
          modules_restored: Json | null
          records_restored: Json | null
          restore_mode: Database["public"]["Enums"]["restore_mode"]
          restored_by: string
          started_at: string | null
          status: string
          tenant_id: string | null
        }
        Insert: {
          backup_id: string
          completed_at?: string | null
          created_at?: string | null
          error_message?: string | null
          id?: string
          modules_restored?: Json | null
          records_restored?: Json | null
          restore_mode: Database["public"]["Enums"]["restore_mode"]
          restored_by: string
          started_at?: string | null
          status?: string
          tenant_id?: string | null
        }
        Update: {
          backup_id?: string
          completed_at?: string | null
          created_at?: string | null
          error_message?: string | null
          id?: string
          modules_restored?: Json | null
          records_restored?: Json | null
          restore_mode?: Database["public"]["Enums"]["restore_mode"]
          restored_by?: string
          started_at?: string | null
          status?: string
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "restore_logs_backup_id_fkey"
            columns: ["backup_id"]
            isOneToOne: false
            referencedRelation: "backup_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "restore_logs_restored_by_fkey"
            columns: ["restored_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "restore_logs_restored_by_fkey"
            columns: ["restored_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      revenue_forecast: {
        Row: {
          actual_closed_amount: number | null
          created_at: string | null
          forecast_amount: number | null
          id: string
          month: string
          tenant_id: string
          weighted_pipeline_amount: number | null
        }
        Insert: {
          actual_closed_amount?: number | null
          created_at?: string | null
          forecast_amount?: number | null
          id?: string
          month: string
          tenant_id: string
          weighted_pipeline_amount?: number | null
        }
        Update: {
          actual_closed_amount?: number | null
          created_at?: string | null
          forecast_amount?: number | null
          id?: string
          month?: string
          tenant_id?: string
          weighted_pipeline_amount?: number | null
        }
        Relationships: []
      }
      revenue_leakage_alerts: {
        Row: {
          acknowledged_at: string | null
          acknowledged_by: string | null
          alert_type: string
          created_at: string | null
          currency: string | null
          details: Json | null
          entity_id: string
          entity_reference: string | null
          entity_type: string
          estimated_value: number | null
          id: string
          is_acknowledged: boolean | null
          is_resolved: boolean | null
          message: string
          owner_user_id: string | null
          resolution_notes: string | null
          resolved_at: string | null
          resolved_by: string | null
          severity: string
          tenant_id: string | null
          updated_at: string | null
        }
        Insert: {
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          alert_type: string
          created_at?: string | null
          currency?: string | null
          details?: Json | null
          entity_id: string
          entity_reference?: string | null
          entity_type: string
          estimated_value?: number | null
          id?: string
          is_acknowledged?: boolean | null
          is_resolved?: boolean | null
          message: string
          owner_user_id?: string | null
          resolution_notes?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          severity?: string
          tenant_id?: string | null
          updated_at?: string | null
        }
        Update: {
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          alert_type?: string
          created_at?: string | null
          currency?: string | null
          details?: Json | null
          entity_id?: string
          entity_reference?: string | null
          entity_type?: string
          estimated_value?: number | null
          id?: string
          is_acknowledged?: boolean | null
          is_resolved?: boolean | null
          message?: string
          owner_user_id?: string | null
          resolution_notes?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          severity?: string
          tenant_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      role_ai_access: {
        Row: {
          capability_key: string
          created_at: string | null
          daily_usage_limit: number | null
          id: string
          is_enabled: boolean | null
          monthly_usage_limit: number | null
          role_key: string
          tenant_id: string
          updated_at: string | null
        }
        Insert: {
          capability_key: string
          created_at?: string | null
          daily_usage_limit?: number | null
          id?: string
          is_enabled?: boolean | null
          monthly_usage_limit?: number | null
          role_key: string
          tenant_id: string
          updated_at?: string | null
        }
        Update: {
          capability_key?: string
          created_at?: string | null
          daily_usage_limit?: number | null
          id?: string
          is_enabled?: boolean | null
          monthly_usage_limit?: number | null
          role_key?: string
          tenant_id?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      role_feature_access: {
        Row: {
          created_at: string | null
          feature_key: string
          id: string
          is_enabled: boolean | null
          role_key: string
          tenant_id: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          feature_key: string
          id?: string
          is_enabled?: boolean | null
          role_key: string
          tenant_id: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          feature_key?: string
          id?: string
          is_enabled?: boolean | null
          role_key?: string
          tenant_id?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      role_feature_permissions: {
        Row: {
          can_approve: boolean | null
          can_create: boolean | null
          can_delete: boolean | null
          can_edit: boolean | null
          can_export: boolean | null
          can_view: boolean | null
          created_at: string | null
          feature_key: string
          feature_name: string
          id: string
          role_id: string
          tenant_id: string | null
          updated_at: string | null
        }
        Insert: {
          can_approve?: boolean | null
          can_create?: boolean | null
          can_delete?: boolean | null
          can_edit?: boolean | null
          can_export?: boolean | null
          can_view?: boolean | null
          created_at?: string | null
          feature_key: string
          feature_name: string
          id?: string
          role_id: string
          tenant_id?: string | null
          updated_at?: string | null
        }
        Update: {
          can_approve?: boolean | null
          can_create?: boolean | null
          can_delete?: boolean | null
          can_edit?: boolean | null
          can_export?: boolean | null
          can_view?: boolean | null
          created_at?: string | null
          feature_key?: string
          feature_name?: string
          id?: string
          role_id?: string
          tenant_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "role_feature_permissions_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "custom_roles"
            referencedColumns: ["id"]
          },
        ]
      }
      role_field_visibility: {
        Row: {
          created_at: string | null
          entity_type: string
          field_key: string
          field_label: string
          id: string
          is_editable: boolean | null
          is_hidden: boolean | null
          is_visible: boolean | null
          role_id: string
          tenant_id: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          entity_type: string
          field_key: string
          field_label: string
          id?: string
          is_editable?: boolean | null
          is_hidden?: boolean | null
          is_visible?: boolean | null
          role_id: string
          tenant_id?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          entity_type?: string
          field_key?: string
          field_label?: string
          id?: string
          is_editable?: boolean | null
          is_hidden?: boolean | null
          is_visible?: boolean | null
          role_id?: string
          tenant_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "role_field_visibility_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "custom_roles"
            referencedColumns: ["id"]
          },
        ]
      }
      role_governance_audit: {
        Row: {
          action_type: string
          actor_id: string
          actor_name: string | null
          created_at: string | null
          entity_id: string | null
          entity_type: string
          id: string
          metadata: Json | null
          new_values: Json | null
          old_values: Json | null
          reason: string | null
          tenant_id: string | null
        }
        Insert: {
          action_type: string
          actor_id: string
          actor_name?: string | null
          created_at?: string | null
          entity_id?: string | null
          entity_type: string
          id?: string
          metadata?: Json | null
          new_values?: Json | null
          old_values?: Json | null
          reason?: string | null
          tenant_id?: string | null
        }
        Update: {
          action_type?: string
          actor_id?: string
          actor_name?: string | null
          created_at?: string | null
          entity_id?: string | null
          entity_type?: string
          id?: string
          metadata?: Json | null
          new_values?: Json | null
          old_values?: Json | null
          reason?: string | null
          tenant_id?: string | null
        }
        Relationships: []
      }
      role_inheritance: {
        Row: {
          child_role_key: string
          created_at: string
          id: string
          is_active: boolean
          parent_role_key: string
          tenant_id: string
        }
        Insert: {
          child_role_key: string
          created_at?: string
          id?: string
          is_active?: boolean
          parent_role_key: string
          tenant_id: string
        }
        Update: {
          child_role_key?: string
          created_at?: string
          id?: string
          is_active?: boolean
          parent_role_key?: string
          tenant_id?: string
        }
        Relationships: []
      }
      role_module_access: {
        Row: {
          can_approve: boolean | null
          can_bulk_update: boolean | null
          can_create: boolean | null
          can_delete: boolean | null
          can_edit: boolean | null
          can_execute_ai: boolean | null
          can_export: boolean | null
          can_manage_access: boolean
          can_view: boolean | null
          created_at: string | null
          id: string
          module_key: string
          role_key: string
          tenant_id: string
          updated_at: string | null
        }
        Insert: {
          can_approve?: boolean | null
          can_bulk_update?: boolean | null
          can_create?: boolean | null
          can_delete?: boolean | null
          can_edit?: boolean | null
          can_execute_ai?: boolean | null
          can_export?: boolean | null
          can_manage_access?: boolean
          can_view?: boolean | null
          created_at?: string | null
          id?: string
          module_key: string
          role_key: string
          tenant_id: string
          updated_at?: string | null
        }
        Update: {
          can_approve?: boolean | null
          can_bulk_update?: boolean | null
          can_create?: boolean | null
          can_delete?: boolean | null
          can_edit?: boolean | null
          can_execute_ai?: boolean | null
          can_export?: boolean | null
          can_manage_access?: boolean
          can_view?: boolean | null
          created_at?: string | null
          id?: string
          module_key?: string
          role_key?: string
          tenant_id?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      role_module_permissions: {
        Row: {
          can_approve: boolean
          can_bulk_update: boolean
          can_create: boolean
          can_delete: boolean
          can_edit: boolean
          can_execute_ai: boolean
          can_export: boolean
          can_view: boolean
          created_at: string
          id: string
          module_key: string
          module_label: string
          role_id: string
          tenant_id: string | null
          updated_at: string
        }
        Insert: {
          can_approve?: boolean
          can_bulk_update?: boolean
          can_create?: boolean
          can_delete?: boolean
          can_edit?: boolean
          can_execute_ai?: boolean
          can_export?: boolean
          can_view?: boolean
          created_at?: string
          id?: string
          module_key: string
          module_label: string
          role_id: string
          tenant_id?: string | null
          updated_at?: string
        }
        Update: {
          can_approve?: boolean
          can_bulk_update?: boolean
          can_create?: boolean
          can_delete?: boolean
          can_edit?: boolean
          can_execute_ai?: boolean
          can_export?: boolean
          can_view?: boolean
          created_at?: string
          id?: string
          module_key?: string
          module_label?: string
          role_id?: string
          tenant_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "role_module_permissions_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "custom_roles"
            referencedColumns: ["id"]
          },
        ]
      }
      role_templates: {
        Row: {
          created_at: string | null
          created_by: string | null
          default_feature_permissions: Json | null
          default_field_visibility: Json | null
          default_module_access: Json | null
          description: string | null
          display_order: number | null
          id: string
          is_active: boolean | null
          role_type: string
          template_key: string
          template_name: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          default_feature_permissions?: Json | null
          default_field_visibility?: Json | null
          default_module_access?: Json | null
          description?: string | null
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          role_type?: string
          template_key: string
          template_name: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          default_feature_permissions?: Json | null
          default_field_visibility?: Json | null
          default_module_access?: Json | null
          description?: string | null
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          role_type?: string
          template_key?: string
          template_name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      role_theme_permissions: {
        Row: {
          can_change_accent: boolean
          can_change_dashboard_layout: boolean
          can_change_font_size: boolean
          can_change_sidebar: boolean
          can_change_theme_mode: boolean
          can_use_presets: boolean
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
        }
        Insert: {
          can_change_accent?: boolean
          can_change_dashboard_layout?: boolean
          can_change_font_size?: boolean
          can_change_sidebar?: boolean
          can_change_theme_mode?: boolean
          can_use_presets?: boolean
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Update: {
          can_change_accent?: boolean
          can_change_dashboard_layout?: boolean
          can_change_font_size?: boolean
          can_change_sidebar?: boolean
          can_change_theme_mode?: boolean
          can_use_presets?: boolean
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Relationships: []
      }
      sales_proposals: {
        Row: {
          about_company: string | null
          approved_at: string | null
          approved_by: string | null
          client_country: string | null
          client_id: string | null
          client_industry: string | null
          client_name: string
          closure_id: string | null
          commercials_summary: string | null
          contact_email: string | null
          contact_person: string | null
          cover_title: string | null
          created_at: string | null
          created_by: string | null
          currency: string | null
          current_version: number | null
          custom_logo_url: string | null
          deliverables: string | null
          delivery_timeline: string | null
          discount_amount: number | null
          executive_summary: string | null
          id: string
          installation_scope: string | null
          lead_id: string | null
          line_items: Json | null
          proposal_number: string
          quotation_id: string | null
          scope_of_services: string | null
          sent_at: string | null
          sent_via: string | null
          status: string | null
          subtotal: number | null
          tax_amount: number | null
          tax_mode: string | null
          tax_rate: number | null
          tenant_id: string | null
          terms_and_next_steps: string | null
          timeline: string | null
          total_amount: number | null
          updated_at: string | null
          use_company_branding: boolean | null
          valid_till: string | null
          warranty_details: string | null
          why_us: string | null
        }
        Insert: {
          about_company?: string | null
          approved_at?: string | null
          approved_by?: string | null
          client_country?: string | null
          client_id?: string | null
          client_industry?: string | null
          client_name: string
          closure_id?: string | null
          commercials_summary?: string | null
          contact_email?: string | null
          contact_person?: string | null
          cover_title?: string | null
          created_at?: string | null
          created_by?: string | null
          currency?: string | null
          current_version?: number | null
          custom_logo_url?: string | null
          deliverables?: string | null
          delivery_timeline?: string | null
          discount_amount?: number | null
          executive_summary?: string | null
          id?: string
          installation_scope?: string | null
          lead_id?: string | null
          line_items?: Json | null
          proposal_number: string
          quotation_id?: string | null
          scope_of_services?: string | null
          sent_at?: string | null
          sent_via?: string | null
          status?: string | null
          subtotal?: number | null
          tax_amount?: number | null
          tax_mode?: string | null
          tax_rate?: number | null
          tenant_id?: string | null
          terms_and_next_steps?: string | null
          timeline?: string | null
          total_amount?: number | null
          updated_at?: string | null
          use_company_branding?: boolean | null
          valid_till?: string | null
          warranty_details?: string | null
          why_us?: string | null
        }
        Update: {
          about_company?: string | null
          approved_at?: string | null
          approved_by?: string | null
          client_country?: string | null
          client_id?: string | null
          client_industry?: string | null
          client_name?: string
          closure_id?: string | null
          commercials_summary?: string | null
          contact_email?: string | null
          contact_person?: string | null
          cover_title?: string | null
          created_at?: string | null
          created_by?: string | null
          currency?: string | null
          current_version?: number | null
          custom_logo_url?: string | null
          deliverables?: string | null
          delivery_timeline?: string | null
          discount_amount?: number | null
          executive_summary?: string | null
          id?: string
          installation_scope?: string | null
          lead_id?: string | null
          line_items?: Json | null
          proposal_number?: string
          quotation_id?: string | null
          scope_of_services?: string | null
          sent_at?: string | null
          sent_via?: string | null
          status?: string | null
          subtotal?: number | null
          tax_amount?: number | null
          tax_mode?: string | null
          tax_rate?: number | null
          tenant_id?: string | null
          terms_and_next_steps?: string | null
          timeline?: string | null
          total_amount?: number | null
          updated_at?: string | null
          use_company_branding?: boolean | null
          valid_till?: string | null
          warranty_details?: string | null
          why_us?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sales_proposals_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_proposals_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_client_lifetime_value"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "sales_proposals_closure_id_fkey"
            columns: ["closure_id"]
            isOneToOne: false
            referencedRelation: "closures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_proposals_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_proposals_quotation_id_fkey"
            columns: ["quotation_id"]
            isOneToOne: false
            referencedRelation: "quotations"
            referencedColumns: ["id"]
          },
        ]
      }
      sales_targets: {
        Row: {
          created_at: string | null
          id: string
          month: string | null
          target_amount: number | null
          tenant_id: string
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          month?: string | null
          target_amount?: number | null
          tenant_id: string
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          month?: string | null
          target_amount?: number | null
          tenant_id?: string
          user_id?: string | null
        }
        Relationships: []
      }
      sales_team_members: {
        Row: {
          created_at: string | null
          custom_percentage: number | null
          id: string
          is_active: boolean | null
          joined_at: string | null
          team_id: string
          tenant_id: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          custom_percentage?: number | null
          id?: string
          is_active?: boolean | null
          joined_at?: string | null
          team_id: string
          tenant_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          custom_percentage?: number | null
          id?: string
          is_active?: boolean | null
          joined_at?: string | null
          team_id?: string
          tenant_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sales_team_members_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "sales_teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_team_members_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      sales_teams: {
        Row: {
          created_at: string | null
          created_by: string | null
          description: string | null
          id: string
          is_active: boolean | null
          name: string
          pod: string | null
          services_owned: string[] | null
          team_lead_id: string | null
          tenant_id: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          pod?: string | null
          services_owned?: string[] | null
          team_lead_id?: string | null
          tenant_id?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          pod?: string | null
          services_owned?: string[] | null
          team_lead_id?: string | null
          tenant_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      saved_views: {
        Row: {
          created_at: string
          filters: Json
          id: string
          is_default: boolean | null
          is_global: boolean | null
          module: string
          sort_config: Json | null
          tenant_id: string | null
          updated_at: string
          user_id: string
          view_name: string
        }
        Insert: {
          created_at?: string
          filters?: Json
          id?: string
          is_default?: boolean | null
          is_global?: boolean | null
          module: string
          sort_config?: Json | null
          tenant_id?: string | null
          updated_at?: string
          user_id: string
          view_name: string
        }
        Update: {
          created_at?: string
          filters?: Json
          id?: string
          is_default?: boolean | null
          is_global?: boolean | null
          module?: string
          sort_config?: Json | null
          tenant_id?: string | null
          updated_at?: string
          user_id?: string
          view_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_views_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "saved_views_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      search_analytics: {
        Row: {
          created_at: string
          filters_applied: Json | null
          id: string
          no_results: boolean | null
          result_count: number | null
          search_module: string | null
          search_query: string
          search_type: string | null
          tenant_id: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string
          filters_applied?: Json | null
          id?: string
          no_results?: boolean | null
          result_count?: number | null
          search_module?: string | null
          search_query: string
          search_type?: string | null
          tenant_id?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          filters_applied?: Json | null
          id?: string
          no_results?: boolean | null
          result_count?: number | null
          search_module?: string | null
          search_query?: string
          search_type?: string | null
          tenant_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "search_analytics_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "search_analytics_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      security_alerts: {
        Row: {
          acknowledged_at: string | null
          acknowledged_by: string | null
          alert_type: string
          created_at: string
          description: string | null
          id: string
          metadata: Json | null
          module_key: string | null
          resolved_at: string | null
          resolved_by: string | null
          severity: string
          source_ip: string | null
          status: string
          tenant_id: string | null
          title: string
          user_id: string | null
        }
        Insert: {
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          alert_type: string
          created_at?: string
          description?: string | null
          id?: string
          metadata?: Json | null
          module_key?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          severity?: string
          source_ip?: string | null
          status?: string
          tenant_id?: string | null
          title: string
          user_id?: string | null
        }
        Update: {
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          alert_type?: string
          created_at?: string
          description?: string | null
          id?: string
          metadata?: Json | null
          module_key?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          severity?: string
          source_ip?: string | null
          status?: string
          tenant_id?: string | null
          title?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "security_alerts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      security_audit_logs: {
        Row: {
          created_at: string | null
          event_category: string
          event_type: string
          failure_reason: string | null
          id: string
          ip_address: string | null
          metadata: Json | null
          success: boolean | null
          tenant_id: string | null
          user_agent: string | null
          user_email: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          event_category: string
          event_type: string
          failure_reason?: string | null
          id?: string
          ip_address?: string | null
          metadata?: Json | null
          success?: boolean | null
          tenant_id?: string | null
          user_agent?: string | null
          user_email?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          event_category?: string
          event_type?: string
          failure_reason?: string | null
          id?: string
          ip_address?: string | null
          metadata?: Json | null
          success?: boolean | null
          tenant_id?: string | null
          user_agent?: string | null
          user_email?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "security_audit_logs_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      service_performance: {
        Row: {
          actual_revenue: number | null
          created_at: string
          id: string
          month: string
          notes: string | null
          owner_id: string | null
          pod: Database["public"]["Enums"]["business_pod"]
          service_id: string
          status_tag: Database["public"]["Enums"]["service_status_tag"] | null
          target_revenue: number | null
          tenant_id: string | null
          updated_at: string
        }
        Insert: {
          actual_revenue?: number | null
          created_at?: string
          id?: string
          month: string
          notes?: string | null
          owner_id?: string | null
          pod: Database["public"]["Enums"]["business_pod"]
          service_id: string
          status_tag?: Database["public"]["Enums"]["service_status_tag"] | null
          target_revenue?: number | null
          tenant_id?: string | null
          updated_at?: string
        }
        Update: {
          actual_revenue?: number | null
          created_at?: string
          id?: string
          month?: string
          notes?: string | null
          owner_id?: string | null
          pod?: Database["public"]["Enums"]["business_pod"]
          service_id?: string
          status_tag?: Database["public"]["Enums"]["service_status_tag"] | null
          target_revenue?: number | null
          tenant_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_performance_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "service_performance_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_performance_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_performance_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      service_pricing_guardrails: {
        Row: {
          approval_role: string | null
          created_at: string | null
          currency: string
          id: string
          is_active: boolean | null
          maximum_price: number | null
          minimum_price: number
          recommended_max: number | null
          recommended_min: number | null
          requires_approval_below_min: boolean | null
          service_id: string | null
          tenant_id: string | null
          updated_at: string | null
        }
        Insert: {
          approval_role?: string | null
          created_at?: string | null
          currency?: string
          id?: string
          is_active?: boolean | null
          maximum_price?: number | null
          minimum_price: number
          recommended_max?: number | null
          recommended_min?: number | null
          requires_approval_below_min?: boolean | null
          service_id?: string | null
          tenant_id?: string | null
          updated_at?: string | null
        }
        Update: {
          approval_role?: string | null
          created_at?: string | null
          currency?: string
          id?: string
          is_active?: boolean | null
          maximum_price?: number | null
          minimum_price?: number
          recommended_max?: number | null
          recommended_min?: number | null
          requires_approval_below_min?: boolean | null
          service_id?: string | null
          tenant_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "service_pricing_guardrails_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      service_requests: {
        Row: {
          assigned_team_id: string | null
          assigned_user_id: string | null
          client_id: string | null
          created_at: string
          description: string | null
          id: string
          priority: string
          request_number: number
          request_source: string
          requested_by: string | null
          status: string
          tenant_id: string
          title: string
          updated_at: string
          work_order_id: string | null
        }
        Insert: {
          assigned_team_id?: string | null
          assigned_user_id?: string | null
          client_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          priority?: string
          request_number?: number
          request_source?: string
          requested_by?: string | null
          status?: string
          tenant_id: string
          title: string
          updated_at?: string
          work_order_id?: string | null
        }
        Update: {
          assigned_team_id?: string | null
          assigned_user_id?: string | null
          client_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          priority?: string
          request_number?: number
          request_source?: string
          requested_by?: string | null
          status?: string
          tenant_id?: string
          title?: string
          updated_at?: string
          work_order_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "service_requests_assigned_team_id_fkey"
            columns: ["assigned_team_id"]
            isOneToOne: false
            referencedRelation: "delivery_teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_requests_assigned_user_id_fkey"
            columns: ["assigned_user_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "service_requests_assigned_user_id_fkey"
            columns: ["assigned_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_requests_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_requests_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_client_lifetime_value"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "service_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "service_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_requests_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_requests_work_order_id_fkey"
            columns: ["work_order_id"]
            isOneToOne: false
            referencedRelation: "work_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      service_work_items: {
        Row: {
          assigned_at: string | null
          assigned_by: string | null
          assigned_team: string | null
          assigned_to: string | null
          created_at: string | null
          created_by: string | null
          csat_sent: boolean | null
          csat_sent_at: string | null
          description: string | null
          escalated_at: string | null
          escalated_by: string | null
          escalation_reason: string | null
          id: string
          is_escalated: boolean | null
          last_escalation_level: number | null
          linked_client_id: string | null
          linked_deal_id: string | null
          linked_delivery_id: string | null
          linked_entity_id: string | null
          linked_entity_type: string | null
          next_escalation_at: string | null
          priority: Database["public"]["Enums"]["work_item_priority"]
          rca_completed: boolean | null
          requires_rca: boolean | null
          resolution_notes: string | null
          resolved_at: string | null
          resolved_by: string | null
          service_id: string | null
          severity: Database["public"]["Enums"]["itil_severity"] | null
          severity_sla_hours: number | null
          sla_breached: boolean | null
          sla_deadline: string | null
          sla_hours: number | null
          sla_risk: Database["public"]["Enums"]["sla_risk_level"] | null
          source_id: string | null
          source_type: string | null
          status: Database["public"]["Enums"]["work_item_status"]
          tenant_id: string | null
          title: string
          updated_at: string | null
          work_item_number: string
          work_item_type: Database["public"]["Enums"]["work_item_type"]
        }
        Insert: {
          assigned_at?: string | null
          assigned_by?: string | null
          assigned_team?: string | null
          assigned_to?: string | null
          created_at?: string | null
          created_by?: string | null
          csat_sent?: boolean | null
          csat_sent_at?: string | null
          description?: string | null
          escalated_at?: string | null
          escalated_by?: string | null
          escalation_reason?: string | null
          id?: string
          is_escalated?: boolean | null
          last_escalation_level?: number | null
          linked_client_id?: string | null
          linked_deal_id?: string | null
          linked_delivery_id?: string | null
          linked_entity_id?: string | null
          linked_entity_type?: string | null
          next_escalation_at?: string | null
          priority?: Database["public"]["Enums"]["work_item_priority"]
          rca_completed?: boolean | null
          requires_rca?: boolean | null
          resolution_notes?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          service_id?: string | null
          severity?: Database["public"]["Enums"]["itil_severity"] | null
          severity_sla_hours?: number | null
          sla_breached?: boolean | null
          sla_deadline?: string | null
          sla_hours?: number | null
          sla_risk?: Database["public"]["Enums"]["sla_risk_level"] | null
          source_id?: string | null
          source_type?: string | null
          status?: Database["public"]["Enums"]["work_item_status"]
          tenant_id?: string | null
          title: string
          updated_at?: string | null
          work_item_number: string
          work_item_type?: Database["public"]["Enums"]["work_item_type"]
        }
        Update: {
          assigned_at?: string | null
          assigned_by?: string | null
          assigned_team?: string | null
          assigned_to?: string | null
          created_at?: string | null
          created_by?: string | null
          csat_sent?: boolean | null
          csat_sent_at?: string | null
          description?: string | null
          escalated_at?: string | null
          escalated_by?: string | null
          escalation_reason?: string | null
          id?: string
          is_escalated?: boolean | null
          last_escalation_level?: number | null
          linked_client_id?: string | null
          linked_deal_id?: string | null
          linked_delivery_id?: string | null
          linked_entity_id?: string | null
          linked_entity_type?: string | null
          next_escalation_at?: string | null
          priority?: Database["public"]["Enums"]["work_item_priority"]
          rca_completed?: boolean | null
          requires_rca?: boolean | null
          resolution_notes?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          service_id?: string | null
          severity?: Database["public"]["Enums"]["itil_severity"] | null
          severity_sla_hours?: number | null
          sla_breached?: boolean | null
          sla_deadline?: string | null
          sla_hours?: number | null
          sla_risk?: Database["public"]["Enums"]["sla_risk_level"] | null
          source_id?: string | null
          source_type?: string | null
          status?: Database["public"]["Enums"]["work_item_status"]
          tenant_id?: string | null
          title?: string
          updated_at?: string | null
          work_item_number?: string
          work_item_type?: Database["public"]["Enums"]["work_item_type"]
        }
        Relationships: [
          {
            foreignKeyName: "service_work_items_linked_client_id_fkey"
            columns: ["linked_client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_work_items_linked_client_id_fkey"
            columns: ["linked_client_id"]
            isOneToOne: false
            referencedRelation: "v_client_lifetime_value"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "service_work_items_linked_deal_id_fkey"
            columns: ["linked_deal_id"]
            isOneToOne: false
            referencedRelation: "closures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_work_items_linked_delivery_id_fkey"
            columns: ["linked_delivery_id"]
            isOneToOne: false
            referencedRelation: "delivery_sla"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_work_items_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_work_items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      services: {
        Row: {
          created_at: string
          default_sla_hours: number | null
          description: string | null
          display_order: number | null
          id: string
          is_active: boolean | null
          name: string
          tenant_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          default_sla_hours?: number | null
          description?: string | null
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          name: string
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          default_sla_hours?: number | null
          description?: string | null
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          name?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      severity_change_log: {
        Row: {
          change_reason: string | null
          changed_by: string | null
          created_at: string | null
          id: string
          new_severity: Database["public"]["Enums"]["itil_severity"]
          old_severity: Database["public"]["Enums"]["itil_severity"] | null
          tenant_id: string | null
          work_item_id: string | null
        }
        Insert: {
          change_reason?: string | null
          changed_by?: string | null
          created_at?: string | null
          id?: string
          new_severity: Database["public"]["Enums"]["itil_severity"]
          old_severity?: Database["public"]["Enums"]["itil_severity"] | null
          tenant_id?: string | null
          work_item_id?: string | null
        }
        Update: {
          change_reason?: string | null
          changed_by?: string | null
          created_at?: string | null
          id?: string
          new_severity?: Database["public"]["Enums"]["itil_severity"]
          old_severity?: Database["public"]["Enums"]["itil_severity"] | null
          tenant_id?: string | null
          work_item_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "severity_change_log_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "severity_change_log_work_item_id_fkey"
            columns: ["work_item_id"]
            isOneToOne: false
            referencedRelation: "service_work_items"
            referencedColumns: ["id"]
          },
        ]
      }
      severity_sla_config: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          is_active: boolean | null
          severity: Database["public"]["Enums"]["itil_severity"]
          sla_hours: number
          tenant_id: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          severity: Database["public"]["Enums"]["itil_severity"]
          sla_hours: number
          tenant_id?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          severity?: Database["public"]["Enums"]["itil_severity"]
          sla_hours?: number
          tenant_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "severity_sla_config_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      signal_types_master: {
        Row: {
          ai_category: string
          color: string | null
          display_order: number | null
          icon: string | null
          id: string
          is_active: boolean
          signal_description: string | null
          signal_key: string
          signal_name: string
          weight: number
        }
        Insert: {
          ai_category: string
          color?: string | null
          display_order?: number | null
          icon?: string | null
          id?: string
          is_active?: boolean
          signal_description?: string | null
          signal_key: string
          signal_name: string
          weight?: number
        }
        Update: {
          ai_category?: string
          color?: string | null
          display_order?: number | null
          icon?: string | null
          id?: string
          is_active?: boolean
          signal_description?: string | null
          signal_key?: string
          signal_name?: string
          weight?: number
        }
        Relationships: []
      }
      sla_alerts: {
        Row: {
          acknowledged_at: string | null
          acknowledged_by: string | null
          alert_type: string
          created_at: string
          delivery_sla_id: string
          id: string
          is_acknowledged: boolean | null
          message: string
          severity: string
          tenant_id: string
        }
        Insert: {
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          alert_type: string
          created_at?: string
          delivery_sla_id: string
          id?: string
          is_acknowledged?: boolean | null
          message: string
          severity: string
          tenant_id?: string
        }
        Update: {
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          alert_type?: string
          created_at?: string
          delivery_sla_id?: string
          id?: string
          is_acknowledged?: boolean | null
          message?: string
          severity?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sla_alerts_delivery_sla_id_fkey"
            columns: ["delivery_sla_id"]
            isOneToOne: false
            referencedRelation: "delivery_sla"
            referencedColumns: ["id"]
          },
        ]
      }
      sla_definitions: {
        Row: {
          created_at: string
          escalate_to: string | null
          escalation_after_hours: number | null
          id: string
          is_active: boolean
          priority: string
          resolution_hours: number
          response_hours: number
          service_type: string
          tenant_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          escalate_to?: string | null
          escalation_after_hours?: number | null
          id?: string
          is_active?: boolean
          priority?: string
          resolution_hours?: number
          response_hours?: number
          service_type: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          escalate_to?: string | null
          escalation_after_hours?: number | null
          id?: string
          is_active?: boolean
          priority?: string
          resolution_hours?: number
          response_hours?: number
          service_type?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sla_definitions_escalate_to_fkey"
            columns: ["escalate_to"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "sla_definitions_escalate_to_fkey"
            columns: ["escalate_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sla_definitions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      social_provider_settings: {
        Row: {
          display_name: string | null
          display_order: number | null
          id: string
          is_enabled: boolean
          provider: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          display_name?: string | null
          display_order?: number | null
          id: string
          is_enabled?: boolean
          provider: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          display_name?: string | null
          display_order?: number | null
          id?: string
          is_enabled?: boolean
          provider?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      sprint_burndown_daily: {
        Row: {
          completed_points: number
          created_at: string
          id: string
          ideal_remaining: number
          remaining_points: number
          snapshot_date: string
          sprint_id: string
          stories_done: number
          stories_total: number
          tenant_id: string
          time_logged_minutes: number
          total_points: number
        }
        Insert: {
          completed_points?: number
          created_at?: string
          id?: string
          ideal_remaining?: number
          remaining_points?: number
          snapshot_date: string
          sprint_id: string
          stories_done?: number
          stories_total?: number
          tenant_id: string
          time_logged_minutes?: number
          total_points?: number
        }
        Update: {
          completed_points?: number
          created_at?: string
          id?: string
          ideal_remaining?: number
          remaining_points?: number
          snapshot_date?: string
          sprint_id?: string
          stories_done?: number
          stories_total?: number
          tenant_id?: string
          time_logged_minutes?: number
          total_points?: number
        }
        Relationships: [
          {
            foreignKeyName: "sprint_burndown_daily_sprint_id_fkey"
            columns: ["sprint_id"]
            isOneToOne: false
            referencedRelation: "sprints"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sprint_burndown_daily_sprint_id_fkey"
            columns: ["sprint_id"]
            isOneToOne: false
            referencedRelation: "v_sprint_burndown"
            referencedColumns: ["sprint_id"]
          },
          {
            foreignKeyName: "sprint_burndown_daily_sprint_id_fkey"
            columns: ["sprint_id"]
            isOneToOne: false
            referencedRelation: "v_sprint_performance"
            referencedColumns: ["sprint_id"]
          },
          {
            foreignKeyName: "sprint_burndown_daily_sprint_id_fkey"
            columns: ["sprint_id"]
            isOneToOne: false
            referencedRelation: "v_sprint_velocity"
            referencedColumns: ["sprint_id"]
          },
        ]
      }
      sprints: {
        Row: {
          created_at: string
          end_date: string
          id: string
          project_id: string
          sprint_goal: string | null
          sprint_name: string
          sprint_status: Database["public"]["Enums"]["sprint_status"]
          start_date: string
          tenant_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          end_date: string
          id?: string
          project_id: string
          sprint_goal?: string | null
          sprint_name: string
          sprint_status?: Database["public"]["Enums"]["sprint_status"]
          start_date: string
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          end_date?: string
          id?: string
          project_id?: string
          sprint_goal?: string | null
          sprint_name?: string
          sprint_status?: Database["public"]["Enums"]["sprint_status"]
          start_date?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sprints_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sprints_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "v_project_delivery_risk"
            referencedColumns: ["project_id"]
          },
          {
            foreignKeyName: "sprints_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "v_project_profitability"
            referencedColumns: ["project_id"]
          },
        ]
      }
      stories: {
        Row: {
          blocked_reason: string | null
          created_at: string
          description: string | null
          due_date: string | null
          epic_id: string | null
          id: string
          is_blocked: boolean
          owner_id: string | null
          priority: string
          project_id: string
          sprint_id: string | null
          status: Database["public"]["Enums"]["story_status"]
          story_points: number | null
          tenant_id: string
          title: string
          updated_at: string
        }
        Insert: {
          blocked_reason?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          epic_id?: string | null
          id?: string
          is_blocked?: boolean
          owner_id?: string | null
          priority?: string
          project_id: string
          sprint_id?: string | null
          status?: Database["public"]["Enums"]["story_status"]
          story_points?: number | null
          tenant_id?: string
          title: string
          updated_at?: string
        }
        Update: {
          blocked_reason?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          epic_id?: string | null
          id?: string
          is_blocked?: boolean
          owner_id?: string | null
          priority?: string
          project_id?: string
          sprint_id?: string | null
          status?: Database["public"]["Enums"]["story_status"]
          story_points?: number | null
          tenant_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "stories_epic_id_fkey"
            columns: ["epic_id"]
            isOneToOne: false
            referencedRelation: "epics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stories_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "stories_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stories_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stories_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "v_project_delivery_risk"
            referencedColumns: ["project_id"]
          },
          {
            foreignKeyName: "stories_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "v_project_profitability"
            referencedColumns: ["project_id"]
          },
          {
            foreignKeyName: "stories_sprint_id_fkey"
            columns: ["sprint_id"]
            isOneToOne: false
            referencedRelation: "sprints"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stories_sprint_id_fkey"
            columns: ["sprint_id"]
            isOneToOne: false
            referencedRelation: "v_sprint_burndown"
            referencedColumns: ["sprint_id"]
          },
          {
            foreignKeyName: "stories_sprint_id_fkey"
            columns: ["sprint_id"]
            isOneToOne: false
            referencedRelation: "v_sprint_performance"
            referencedColumns: ["sprint_id"]
          },
          {
            foreignKeyName: "stories_sprint_id_fkey"
            columns: ["sprint_id"]
            isOneToOne: false
            referencedRelation: "v_sprint_velocity"
            referencedColumns: ["sprint_id"]
          },
        ]
      }
      subscription_invoices: {
        Row: {
          amount: number | null
          created_at: string | null
          id: string
          invoice_date: string | null
          invoice_status: string | null
          paid_date: string | null
          subscription_id: string | null
          tax_amount: number | null
          tenant_id: string
          total_amount: number | null
        }
        Insert: {
          amount?: number | null
          created_at?: string | null
          id?: string
          invoice_date?: string | null
          invoice_status?: string | null
          paid_date?: string | null
          subscription_id?: string | null
          tax_amount?: number | null
          tenant_id: string
          total_amount?: number | null
        }
        Update: {
          amount?: number | null
          created_at?: string | null
          id?: string
          invoice_date?: string | null
          invoice_status?: string | null
          paid_date?: string | null
          subscription_id?: string | null
          tax_amount?: number | null
          tenant_id?: string
          total_amount?: number | null
        }
        Relationships: []
      }
      subscription_usage: {
        Row: {
          active_users: number | null
          calculated_amount: number | null
          created_at: string | null
          id: string
          month: string | null
          overage_users: number | null
          purchased_users: number | null
          tenant_id: string
        }
        Insert: {
          active_users?: number | null
          calculated_amount?: number | null
          created_at?: string | null
          id?: string
          month?: string | null
          overage_users?: number | null
          purchased_users?: number | null
          tenant_id: string
        }
        Update: {
          active_users?: number | null
          calculated_amount?: number | null
          created_at?: string | null
          id?: string
          month?: string | null
          overage_users?: number | null
          purchased_users?: number | null
          tenant_id?: string
        }
        Relationships: []
      }
      subtasks: {
        Row: {
          assigned_to: string | null
          completed_at: string | null
          created_at: string
          created_by: string | null
          description: string | null
          due_date: string | null
          estimated_hours: number | null
          id: string
          is_billable: boolean | null
          priority: string
          sort_order: number | null
          status: string
          task_id: string
          tenant_id: string | null
          title: string
          updated_at: string
        }
        Insert: {
          assigned_to?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          estimated_hours?: number | null
          id?: string
          is_billable?: boolean | null
          priority?: string
          sort_order?: number | null
          status?: string
          task_id: string
          tenant_id?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          estimated_hours?: number | null
          id?: string
          is_billable?: boolean | null
          priority?: string
          sort_order?: number | null
          status?: string
          task_id?: string
          tenant_id?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subtasks_assigned_to_profiles_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "subtasks_assigned_to_profiles_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subtasks_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      super_admin_audit_log: {
        Row: {
          action_type: string
          admin_user_id: string
          created_at: string
          entity_type: string
          id: string
          metadata: Json | null
          new_values: Json | null
          old_values: Json | null
          target_tenant_id: string | null
          target_user_id: string | null
        }
        Insert: {
          action_type: string
          admin_user_id: string
          created_at?: string
          entity_type: string
          id?: string
          metadata?: Json | null
          new_values?: Json | null
          old_values?: Json | null
          target_tenant_id?: string | null
          target_user_id?: string | null
        }
        Update: {
          action_type?: string
          admin_user_id?: string
          created_at?: string
          entity_type?: string
          id?: string
          metadata?: Json | null
          new_values?: Json | null
          old_values?: Json | null
          target_tenant_id?: string | null
          target_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "super_admin_audit_log_target_tenant_id_fkey"
            columns: ["target_tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      support_tickets: {
        Row: {
          assigned_to: string | null
          client_id: string | null
          closure_id: string | null
          created_at: string | null
          description: string | null
          id: string
          priority: Database["public"]["Enums"]["ticket_priority"] | null
          raised_by: string
          raised_by_type: string | null
          resolution_notes: string | null
          resolved_at: string | null
          resolved_by: string | null
          service_id: string | null
          sla_breached: boolean | null
          sla_deadline: string | null
          sla_hours: number | null
          status: Database["public"]["Enums"]["ticket_status"] | null
          subject: string
          tenant_id: string | null
          ticket_number: string
          updated_at: string | null
        }
        Insert: {
          assigned_to?: string | null
          client_id?: string | null
          closure_id?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          priority?: Database["public"]["Enums"]["ticket_priority"] | null
          raised_by: string
          raised_by_type?: string | null
          resolution_notes?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          service_id?: string | null
          sla_breached?: boolean | null
          sla_deadline?: string | null
          sla_hours?: number | null
          status?: Database["public"]["Enums"]["ticket_status"] | null
          subject: string
          tenant_id?: string | null
          ticket_number: string
          updated_at?: string | null
        }
        Update: {
          assigned_to?: string | null
          client_id?: string | null
          closure_id?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          priority?: Database["public"]["Enums"]["ticket_priority"] | null
          raised_by?: string
          raised_by_type?: string | null
          resolution_notes?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          service_id?: string | null
          sla_breached?: boolean | null
          sla_deadline?: string | null
          sla_hours?: number | null
          status?: Database["public"]["Enums"]["ticket_status"] | null
          subject?: string
          tenant_id?: string | null
          ticket_number?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "support_tickets_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_tickets_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_client_lifetime_value"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "support_tickets_closure_id_fkey"
            columns: ["closure_id"]
            isOneToOne: false
            referencedRelation: "closures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_tickets_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      system_error_logs: {
        Row: {
          created_at: string
          error_details: Json | null
          error_message: string
          id: string
          module: string
          resolved: boolean | null
          severity: string
          tenant_id: string | null
        }
        Insert: {
          created_at?: string
          error_details?: Json | null
          error_message: string
          id?: string
          module: string
          resolved?: boolean | null
          severity?: string
          tenant_id?: string | null
        }
        Update: {
          created_at?: string
          error_details?: Json | null
          error_message?: string
          id?: string
          module?: string
          resolved?: boolean | null
          severity?: string
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "system_error_logs_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      system_roles: {
        Row: {
          created_at: string | null
          description: string | null
          display_order: number | null
          id: string
          is_editable: boolean | null
          role_name: string
          role_type: string
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          id?: string
          is_editable?: boolean | null
          role_name: string
          role_type?: string
        }
        Update: {
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          id?: string
          is_editable?: boolean | null
          role_name?: string
          role_type?: string
        }
        Relationships: []
      }
      tags: {
        Row: {
          color: string
          created_at: string | null
          created_by: string | null
          description: string | null
          id: string
          is_global: boolean | null
          name: string
          tenant_id: string | null
          updated_at: string | null
        }
        Insert: {
          color?: string
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          is_global?: boolean | null
          name: string
          tenant_id?: string | null
          updated_at?: string | null
        }
        Update: {
          color?: string
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          is_global?: boolean | null
          name?: string
          tenant_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      target_audit_log: {
        Row: {
          change_reason: string | null
          changed_by: string
          created_at: string
          id: string
          new_value: number | null
          old_value: number | null
          target_id: string | null
          tenant_id: string | null
        }
        Insert: {
          change_reason?: string | null
          changed_by: string
          created_at?: string
          id?: string
          new_value?: number | null
          old_value?: number | null
          target_id?: string | null
          tenant_id?: string | null
        }
        Update: {
          change_reason?: string | null
          changed_by?: string
          created_at?: string
          id?: string
          new_value?: number | null
          old_value?: number | null
          target_id?: string | null
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "target_audit_log_target_id_fkey"
            columns: ["target_id"]
            isOneToOne: false
            referencedRelation: "performance_targets"
            referencedColumns: ["id"]
          },
        ]
      }
      task_activity: {
        Row: {
          action_type: string
          created_at: string
          field_name: string | null
          id: string
          metadata: Json | null
          new_value: string | null
          old_value: string | null
          subtask_id: string | null
          task_id: string
          tenant_id: string | null
          user_id: string
        }
        Insert: {
          action_type: string
          created_at?: string
          field_name?: string | null
          id?: string
          metadata?: Json | null
          new_value?: string | null
          old_value?: string | null
          subtask_id?: string | null
          task_id: string
          tenant_id?: string | null
          user_id: string
        }
        Update: {
          action_type?: string
          created_at?: string
          field_name?: string | null
          id?: string
          metadata?: Json | null
          new_value?: string | null
          old_value?: string | null
          subtask_id?: string | null
          task_id?: string
          tenant_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_activity_subtask_id_fkey"
            columns: ["subtask_id"]
            isOneToOne: false
            referencedRelation: "subtasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_activity_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_activity_user_id_profiles_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "task_activity_user_id_profiles_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      task_assignments: {
        Row: {
          assigned_at: string
          assigned_by: string | null
          id: string
          task_id: string
          tenant_id: string | null
          user_id: string
        }
        Insert: {
          assigned_at?: string
          assigned_by?: string | null
          id?: string
          task_id: string
          tenant_id?: string | null
          user_id: string
        }
        Update: {
          assigned_at?: string
          assigned_by?: string | null
          id?: string
          task_id?: string
          tenant_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_assignments_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_assignments_user_id_profiles_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "task_assignments_user_id_profiles_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      task_attachments: {
        Row: {
          created_at: string | null
          file_name: string
          file_size: number | null
          file_type: string | null
          file_url: string
          id: string
          task_id: string
          tenant_id: string | null
          uploaded_by: string
        }
        Insert: {
          created_at?: string | null
          file_name: string
          file_size?: number | null
          file_type?: string | null
          file_url: string
          id?: string
          task_id: string
          tenant_id?: string | null
          uploaded_by: string
        }
        Update: {
          created_at?: string | null
          file_name?: string
          file_size?: number | null
          file_type?: string | null
          file_url?: string
          id?: string
          task_id?: string
          tenant_id?: string | null
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_attachments_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_attachments_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "task_attachments_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      task_automation_rules: {
        Row: {
          created_at: string | null
          id: string
          is_active: boolean | null
          task_template: Json
          tenant_id: string | null
          trigger_conditions: Json | null
          trigger_type: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          task_template: Json
          tenant_id?: string | null
          trigger_conditions?: Json | null
          trigger_type: string
        }
        Update: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          task_template?: Json
          tenant_id?: string | null
          trigger_conditions?: Json | null
          trigger_type?: string
        }
        Relationships: []
      }
      task_comments: {
        Row: {
          content: string
          created_at: string
          edited_at: string | null
          id: string
          is_edited: boolean | null
          subtask_id: string | null
          task_id: string
          tenant_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          edited_at?: string | null
          id?: string
          is_edited?: boolean | null
          subtask_id?: string | null
          task_id: string
          tenant_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          edited_at?: string | null
          id?: string
          is_edited?: boolean | null
          subtask_id?: string | null
          task_id?: string
          tenant_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_comments_subtask_id_fkey"
            columns: ["subtask_id"]
            isOneToOne: false
            referencedRelation: "subtasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_comments_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "task_comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      task_dependencies: {
        Row: {
          created_at: string
          created_by: string | null
          dependency_type: string
          depends_on_task_id: string
          id: string
          task_id: string
          tenant_id: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          dependency_type?: string
          depends_on_task_id: string
          id?: string
          task_id: string
          tenant_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          dependency_type?: string
          depends_on_task_id?: string
          id?: string
          task_id?: string
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "task_dependencies_depends_on_task_id_fkey"
            columns: ["depends_on_task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_dependencies_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          assigned_by: string | null
          auto_trigger_type: string | null
          completed_at: string | null
          created_at: string | null
          deleted_at: string | null
          deleted_by: string | null
          dependency_status: string | null
          dependency_task_id: string | null
          description: string | null
          due_date: string | null
          estimated_hours: number | null
          id: string
          is_auto_created: boolean | null
          is_billable: boolean | null
          is_reminder_sent: boolean | null
          linked_entity_id: string | null
          linked_entity_type: string | null
          notes: string | null
          owner_id: string
          parent_task_id: string | null
          priority: Database["public"]["Enums"]["task_priority"] | null
          progress_percent: number | null
          project_id: string | null
          reminder_at: string | null
          snooze_until: string | null
          sort_order: number | null
          status: Database["public"]["Enums"]["task_status"] | null
          tenant_id: string
          title: string
          updated_at: string | null
          work_order_id: string | null
        }
        Insert: {
          assigned_by?: string | null
          auto_trigger_type?: string | null
          completed_at?: string | null
          created_at?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          dependency_status?: string | null
          dependency_task_id?: string | null
          description?: string | null
          due_date?: string | null
          estimated_hours?: number | null
          id?: string
          is_auto_created?: boolean | null
          is_billable?: boolean | null
          is_reminder_sent?: boolean | null
          linked_entity_id?: string | null
          linked_entity_type?: string | null
          notes?: string | null
          owner_id: string
          parent_task_id?: string | null
          priority?: Database["public"]["Enums"]["task_priority"] | null
          progress_percent?: number | null
          project_id?: string | null
          reminder_at?: string | null
          snooze_until?: string | null
          sort_order?: number | null
          status?: Database["public"]["Enums"]["task_status"] | null
          tenant_id?: string
          title: string
          updated_at?: string | null
          work_order_id?: string | null
        }
        Update: {
          assigned_by?: string | null
          auto_trigger_type?: string | null
          completed_at?: string | null
          created_at?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          dependency_status?: string | null
          dependency_task_id?: string | null
          description?: string | null
          due_date?: string | null
          estimated_hours?: number | null
          id?: string
          is_auto_created?: boolean | null
          is_billable?: boolean | null
          is_reminder_sent?: boolean | null
          linked_entity_id?: string | null
          linked_entity_type?: string | null
          notes?: string | null
          owner_id?: string
          parent_task_id?: string | null
          priority?: Database["public"]["Enums"]["task_priority"] | null
          progress_percent?: number | null
          project_id?: string | null
          reminder_at?: string | null
          snooze_until?: string | null
          sort_order?: number | null
          status?: Database["public"]["Enums"]["task_status"] | null
          tenant_id?: string
          title?: string
          updated_at?: string | null
          work_order_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tasks_dependency_task_id_fkey"
            columns: ["dependency_task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "tasks_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_parent_task_id_fkey"
            columns: ["parent_task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "v_project_delivery_risk"
            referencedColumns: ["project_id"]
          },
          {
            foreignKeyName: "tasks_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "v_project_profitability"
            referencedColumns: ["project_id"]
          },
          {
            foreignKeyName: "tasks_work_order_id_fkey"
            columns: ["work_order_id"]
            isOneToOne: false
            referencedRelation: "work_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      team_incentive_distribution: {
        Row: {
          achieved_amount: number | null
          achievement_percentage: number | null
          created_at: string | null
          distribution_logic: string | null
          id: string
          payout_status: string | null
          period_end: string
          period_start: string
          team_id: string | null
          tenant_id: string
          total_team_incentive: number | null
          updated_at: string | null
        }
        Insert: {
          achieved_amount?: number | null
          achievement_percentage?: number | null
          created_at?: string | null
          distribution_logic?: string | null
          id?: string
          payout_status?: string | null
          period_end: string
          period_start: string
          team_id?: string | null
          tenant_id: string
          total_team_incentive?: number | null
          updated_at?: string | null
        }
        Update: {
          achieved_amount?: number | null
          achievement_percentage?: number | null
          created_at?: string | null
          distribution_logic?: string | null
          id?: string
          payout_status?: string | null
          period_end?: string
          period_start?: string
          team_id?: string | null
          tenant_id?: string
          total_team_incentive?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "team_incentive_distribution_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "team_targets"
            referencedColumns: ["id"]
          },
        ]
      }
      team_incentive_records: {
        Row: {
          achieved_value: number
          approved_at: string | null
          approved_by: string | null
          created_at: string | null
          id: string
          paid_at: string | null
          payout_status:
            | Database["public"]["Enums"]["incentive_payout_status"]
            | null
          period_end: string
          period_start: string
          rule_id: string | null
          target_met: boolean | null
          target_value: number
          team_id: string
          tenant_id: string
          total_incentive: number | null
          updated_at: string | null
        }
        Insert: {
          achieved_value?: number
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string | null
          id?: string
          paid_at?: string | null
          payout_status?:
            | Database["public"]["Enums"]["incentive_payout_status"]
            | null
          period_end: string
          period_start: string
          rule_id?: string | null
          target_met?: boolean | null
          target_value: number
          team_id: string
          tenant_id?: string
          total_incentive?: number | null
          updated_at?: string | null
        }
        Update: {
          achieved_value?: number
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string | null
          id?: string
          paid_at?: string | null
          payout_status?:
            | Database["public"]["Enums"]["incentive_payout_status"]
            | null
          period_end?: string
          period_start?: string
          rule_id?: string | null
          target_met?: boolean | null
          target_value?: number
          team_id?: string
          tenant_id?: string
          total_incentive?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "team_incentive_records_rule_id_fkey"
            columns: ["rule_id"]
            isOneToOne: false
            referencedRelation: "team_incentive_rules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_incentive_records_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "sales_teams"
            referencedColumns: ["id"]
          },
        ]
      }
      team_incentive_rules: {
        Row: {
          created_at: string | null
          distribution_type:
            | Database["public"]["Enums"]["team_distribution_type"]
            | null
          id: string
          incentive_type: string
          incentive_value: number
          is_active: boolean | null
          period_type:
            | Database["public"]["Enums"]["incentive_period_type"]
            | null
          target_type: string
          target_value: number
          team_id: string
          tenant_id: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          distribution_type?:
            | Database["public"]["Enums"]["team_distribution_type"]
            | null
          id?: string
          incentive_type: string
          incentive_value: number
          is_active?: boolean | null
          period_type?:
            | Database["public"]["Enums"]["incentive_period_type"]
            | null
          target_type: string
          target_value: number
          team_id: string
          tenant_id?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          distribution_type?:
            | Database["public"]["Enums"]["team_distribution_type"]
            | null
          id?: string
          incentive_type?: string
          incentive_value?: number
          is_active?: boolean | null
          period_type?:
            | Database["public"]["Enums"]["incentive_period_type"]
            | null
          target_type?: string
          target_value?: number
          team_id?: string
          tenant_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "team_incentive_rules_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "sales_teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_incentive_rules_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      team_member_distributions: {
        Row: {
          amount: number
          created_at: string | null
          distribution_percentage: number
          id: string
          team_record_id: string
          tenant_id: string | null
          user_id: string
        }
        Insert: {
          amount?: number
          created_at?: string | null
          distribution_percentage: number
          id?: string
          team_record_id: string
          tenant_id?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string | null
          distribution_percentage?: number
          id?: string
          team_record_id?: string
          tenant_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_member_distributions_team_record_id_fkey"
            columns: ["team_record_id"]
            isOneToOne: false
            referencedRelation: "team_incentive_records"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_member_distributions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      team_targets: {
        Row: {
          created_at: string | null
          created_by: string | null
          id: string
          is_active: boolean | null
          manager_id: string | null
          period_end: string
          period_start: string
          target_amount: number
          target_type: string | null
          team_name: string
          tenant_id: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          id?: string
          is_active?: boolean | null
          manager_id?: string | null
          period_end: string
          period_start: string
          target_amount?: number
          target_type?: string | null
          team_name: string
          tenant_id: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          id?: string
          is_active?: boolean | null
          manager_id?: string | null
          period_end?: string
          period_start?: string
          target_amount?: number
          target_type?: string | null
          team_name?: string
          tenant_id?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      teams: {
        Row: {
          branch_id: string | null
          created_at: string
          department_id: string | null
          id: string
          is_active: boolean
          team_lead_id: string | null
          team_name: string
          tenant_id: string
          updated_at: string
        }
        Insert: {
          branch_id?: string | null
          created_at?: string
          department_id?: string | null
          id?: string
          is_active?: boolean
          team_lead_id?: string | null
          team_name: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          branch_id?: string | null
          created_at?: string
          department_id?: string | null
          id?: string
          is_active?: boolean
          team_lead_id?: string | null
          team_name?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "teams_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teams_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["branch_id"]
          },
          {
            foreignKeyName: "teams_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
      temporary_role_assignments: {
        Row: {
          created_at: string | null
          created_by: string | null
          end_datetime: string
          expired_at: string | null
          id: string
          is_active: boolean | null
          original_role_key: string
          reason: string | null
          reverted_by: string | null
          start_datetime: string
          temporary_role_id: string
          tenant_id: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          end_datetime: string
          expired_at?: string | null
          id?: string
          is_active?: boolean | null
          original_role_key: string
          reason?: string | null
          reverted_by?: string | null
          start_datetime: string
          temporary_role_id: string
          tenant_id?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          end_datetime?: string
          expired_at?: string | null
          id?: string
          is_active?: boolean | null
          original_role_key?: string
          reason?: string | null
          reverted_by?: string | null
          start_datetime?: string
          temporary_role_id?: string
          tenant_id?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "temporary_role_assignments_temporary_role_id_fkey"
            columns: ["temporary_role_id"]
            isOneToOne: false
            referencedRelation: "custom_roles"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_addons: {
        Row: {
          addon_key: string
          created_at: string
          disabled_at: string | null
          enabled_at: string | null
          id: string
          is_enabled: boolean
          price_per_user: number
          tenant_id: string
          trial_included: boolean
          updated_at: string
        }
        Insert: {
          addon_key: string
          created_at?: string
          disabled_at?: string | null
          enabled_at?: string | null
          id?: string
          is_enabled?: boolean
          price_per_user?: number
          tenant_id: string
          trial_included?: boolean
          updated_at?: string
        }
        Update: {
          addon_key?: string
          created_at?: string
          disabled_at?: string | null
          enabled_at?: string | null
          id?: string
          is_enabled?: boolean
          price_per_user?: number
          tenant_id?: string
          trial_included?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tenant_addons_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_api_keys: {
        Row: {
          api_key_hash: string
          api_key_prefix: string
          created_at: string | null
          created_by: string
          expires_at: string | null
          id: string
          is_active: boolean | null
          key_name: string
          last_used_at: string | null
          permissions: Json | null
          rate_limit_per_day: number | null
          rate_limit_per_minute: number | null
          tenant_id: string
          updated_at: string | null
          usage_count: number | null
        }
        Insert: {
          api_key_hash: string
          api_key_prefix: string
          created_at?: string | null
          created_by: string
          expires_at?: string | null
          id?: string
          is_active?: boolean | null
          key_name: string
          last_used_at?: string | null
          permissions?: Json | null
          rate_limit_per_day?: number | null
          rate_limit_per_minute?: number | null
          tenant_id: string
          updated_at?: string | null
          usage_count?: number | null
        }
        Update: {
          api_key_hash?: string
          api_key_prefix?: string
          created_at?: string | null
          created_by?: string
          expires_at?: string | null
          id?: string
          is_active?: boolean | null
          key_name?: string
          last_used_at?: string | null
          permissions?: Json | null
          rate_limit_per_day?: number | null
          rate_limit_per_minute?: number | null
          tenant_id?: string
          updated_at?: string | null
          usage_count?: number | null
        }
        Relationships: []
      }
      tenant_audit_logs: {
        Row: {
          action: string
          created_at: string | null
          entity_id: string | null
          entity_type: string | null
          id: string
          ip_address: string | null
          new_values: Json | null
          old_values: Json | null
          tenant_id: string
          user_id: string | null
        }
        Insert: {
          action: string
          created_at?: string | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          ip_address?: string | null
          new_values?: Json | null
          old_values?: Json | null
          tenant_id: string
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          ip_address?: string | null
          new_values?: Json | null
          old_values?: Json | null
          tenant_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tenant_audit_logs_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_deletion_requests: {
        Row: {
          cancelled_at: string | null
          created_at: string
          grace_period_days: number
          id: string
          purged_at: string | null
          reason: string | null
          requested_by: string
          scheduled_purge_at: string | null
          status: string
          tenant_id: string
        }
        Insert: {
          cancelled_at?: string | null
          created_at?: string
          grace_period_days?: number
          id?: string
          purged_at?: string | null
          reason?: string | null
          requested_by: string
          scheduled_purge_at?: string | null
          status?: string
          tenant_id: string
        }
        Update: {
          cancelled_at?: string | null
          created_at?: string
          grace_period_days?: number
          id?: string
          purged_at?: string | null
          reason?: string | null
          requested_by?: string
          scheduled_purge_at?: string | null
          status?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tenant_deletion_requests_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_integrations: {
        Row: {
          access_token: string | null
          connection_status: string | null
          created_at: string | null
          created_by: string | null
          credentials: Json | null
          error_message: string | null
          id: string
          integration_id: string
          is_enabled: boolean | null
          last_synced_at: string | null
          refresh_token: string | null
          sync_frequency: string | null
          tenant_id: string
          token_expiry: string | null
          updated_at: string | null
          webhook_url: string | null
        }
        Insert: {
          access_token?: string | null
          connection_status?: string | null
          created_at?: string | null
          created_by?: string | null
          credentials?: Json | null
          error_message?: string | null
          id?: string
          integration_id: string
          is_enabled?: boolean | null
          last_synced_at?: string | null
          refresh_token?: string | null
          sync_frequency?: string | null
          tenant_id: string
          token_expiry?: string | null
          updated_at?: string | null
          webhook_url?: string | null
        }
        Update: {
          access_token?: string | null
          connection_status?: string | null
          created_at?: string | null
          created_by?: string | null
          credentials?: Json | null
          error_message?: string | null
          id?: string
          integration_id?: string
          is_enabled?: boolean | null
          last_synced_at?: string | null
          refresh_token?: string | null
          sync_frequency?: string | null
          tenant_id?: string
          token_expiry?: string | null
          updated_at?: string | null
          webhook_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tenant_integrations_integration_id_fkey"
            columns: ["integration_id"]
            isOneToOne: false
            referencedRelation: "integrations_master"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_invoices: {
        Row: {
          amount: number
          billing_address: Json | null
          billing_period_end: string | null
          billing_period_start: string | null
          country_code: string | null
          created_at: string
          currency: string
          due_date: string
          id: string
          invoice_date: string
          invoice_number: string
          invoice_pdf_url: string | null
          invoice_type: string | null
          line_items: Json | null
          notes: string | null
          paid_at: string | null
          payment_id: string | null
          payment_provider: string | null
          plan_type: string | null
          selected_addons: Json | null
          status: string
          subscription_id: string | null
          subtotal: number | null
          tax_amount: number | null
          tax_id: string | null
          tax_name: string | null
          tax_rate: number | null
          tenant_id: string
          total_amount: number | null
          updated_at: string | null
          user_count: number | null
        }
        Insert: {
          amount: number
          billing_address?: Json | null
          billing_period_end?: string | null
          billing_period_start?: string | null
          country_code?: string | null
          created_at?: string
          currency?: string
          due_date?: string
          id?: string
          invoice_date?: string
          invoice_number: string
          invoice_pdf_url?: string | null
          invoice_type?: string | null
          line_items?: Json | null
          notes?: string | null
          paid_at?: string | null
          payment_id?: string | null
          payment_provider?: string | null
          plan_type?: string | null
          selected_addons?: Json | null
          status?: string
          subscription_id?: string | null
          subtotal?: number | null
          tax_amount?: number | null
          tax_id?: string | null
          tax_name?: string | null
          tax_rate?: number | null
          tenant_id: string
          total_amount?: number | null
          updated_at?: string | null
          user_count?: number | null
        }
        Update: {
          amount?: number
          billing_address?: Json | null
          billing_period_end?: string | null
          billing_period_start?: string | null
          country_code?: string | null
          created_at?: string
          currency?: string
          due_date?: string
          id?: string
          invoice_date?: string
          invoice_number?: string
          invoice_pdf_url?: string | null
          invoice_type?: string | null
          line_items?: Json | null
          notes?: string | null
          paid_at?: string | null
          payment_id?: string | null
          payment_provider?: string | null
          plan_type?: string | null
          selected_addons?: Json | null
          status?: string
          subscription_id?: string | null
          subtotal?: number | null
          tax_amount?: number | null
          tax_id?: string | null
          tax_name?: string | null
          tax_rate?: number | null
          tenant_id?: string
          total_amount?: number | null
          updated_at?: string | null
          user_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "tenant_invoices_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "tenant_subscriptions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tenant_invoices_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_memberships: {
        Row: {
          id: string
          is_active: boolean
          is_owner: boolean
          joined_at: string
          tenant_id: string
          user_id: string
        }
        Insert: {
          id?: string
          is_active?: boolean
          is_owner?: boolean
          joined_at?: string
          tenant_id: string
          user_id: string
        }
        Update: {
          id?: string
          is_active?: boolean
          is_owner?: boolean
          joined_at?: string
          tenant_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tenant_memberships_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_organization_profile: {
        Row: {
          address_line1: string | null
          address_line2: string | null
          brand_color_primary: string | null
          brand_color_secondary: string | null
          city: string | null
          company_name: string
          company_size: string | null
          country: string | null
          created_at: string
          created_by: string | null
          currency: string | null
          fiscal_year_start_month: number | null
          gst_number: string | null
          id: string
          industry: string | null
          legal_name: string | null
          logo_url: string | null
          postal_code: string | null
          primary_email: string | null
          primary_phone: string | null
          state: string | null
          sub_industry: string | null
          tax_id: string | null
          tenant_id: string
          time_zone: string | null
          updated_at: string
          updated_by: string | null
          website: string | null
        }
        Insert: {
          address_line1?: string | null
          address_line2?: string | null
          brand_color_primary?: string | null
          brand_color_secondary?: string | null
          city?: string | null
          company_name: string
          company_size?: string | null
          country?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string | null
          fiscal_year_start_month?: number | null
          gst_number?: string | null
          id?: string
          industry?: string | null
          legal_name?: string | null
          logo_url?: string | null
          postal_code?: string | null
          primary_email?: string | null
          primary_phone?: string | null
          state?: string | null
          sub_industry?: string | null
          tax_id?: string | null
          tenant_id: string
          time_zone?: string | null
          updated_at?: string
          updated_by?: string | null
          website?: string | null
        }
        Update: {
          address_line1?: string | null
          address_line2?: string | null
          brand_color_primary?: string | null
          brand_color_secondary?: string | null
          city?: string | null
          company_name?: string
          company_size?: string | null
          country?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string | null
          fiscal_year_start_month?: number | null
          gst_number?: string | null
          id?: string
          industry?: string | null
          legal_name?: string | null
          logo_url?: string | null
          postal_code?: string | null
          primary_email?: string | null
          primary_phone?: string | null
          state?: string | null
          sub_industry?: string | null
          tax_id?: string | null
          tenant_id?: string
          time_zone?: string | null
          updated_at?: string
          updated_by?: string | null
          website?: string | null
        }
        Relationships: []
      }
      tenant_organization_settings: {
        Row: {
          auto_assign_leads: boolean | null
          created_at: string
          default_currency: string | null
          default_pipeline_id: string | null
          default_tax_percent: number | null
          enable_ai: boolean | null
          enable_integrations: boolean | null
          enable_notifications: boolean | null
          enable_partner_portal: boolean | null
          enable_workflows: boolean | null
          id: string
          invoice_prefix: string | null
          lead_assignment_strategy: string | null
          max_users: number | null
          quotation_prefix: string | null
          storage_limit_mb: number | null
          tenant_id: string
          updated_at: string
        }
        Insert: {
          auto_assign_leads?: boolean | null
          created_at?: string
          default_currency?: string | null
          default_pipeline_id?: string | null
          default_tax_percent?: number | null
          enable_ai?: boolean | null
          enable_integrations?: boolean | null
          enable_notifications?: boolean | null
          enable_partner_portal?: boolean | null
          enable_workflows?: boolean | null
          id?: string
          invoice_prefix?: string | null
          lead_assignment_strategy?: string | null
          max_users?: number | null
          quotation_prefix?: string | null
          storage_limit_mb?: number | null
          tenant_id: string
          updated_at?: string
        }
        Update: {
          auto_assign_leads?: boolean | null
          created_at?: string
          default_currency?: string | null
          default_pipeline_id?: string | null
          default_tax_percent?: number | null
          enable_ai?: boolean | null
          enable_integrations?: boolean | null
          enable_notifications?: boolean | null
          enable_partner_portal?: boolean | null
          enable_workflows?: boolean | null
          id?: string
          invoice_prefix?: string | null
          lead_assignment_strategy?: string | null
          max_users?: number | null
          quotation_prefix?: string | null
          storage_limit_mb?: number | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      tenant_pricing_overrides: {
        Row: {
          addon_price_overrides: Json | null
          core_price_override: number | null
          created_at: string | null
          discount_override: number | null
          id: string
          is_locked: boolean | null
          reason: string | null
          tenant_id: string
          updated_at: string | null
        }
        Insert: {
          addon_price_overrides?: Json | null
          core_price_override?: number | null
          created_at?: string | null
          discount_override?: number | null
          id?: string
          is_locked?: boolean | null
          reason?: string | null
          tenant_id: string
          updated_at?: string | null
        }
        Update: {
          addon_price_overrides?: Json | null
          core_price_override?: number | null
          created_at?: string | null
          discount_override?: number | null
          id?: string
          is_locked?: boolean | null
          reason?: string | null
          tenant_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tenant_pricing_overrides_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_rate_limits: {
        Row: {
          ai_rpm: number
          ai_this_minute: number
          ai_this_month: number
          ai_tpm: number
          api_rpd: number
          api_rpm: number
          api_this_minute: number
          api_today: number
          day_window_start: string | null
          id: string
          max_bulk_records: number
          max_integrations: number
          max_webhooks: number
          minute_window_start: string | null
          month_window_start: string | null
          plan: string
          tenant_id: string
          updated_at: string
        }
        Insert: {
          ai_rpm?: number
          ai_this_minute?: number
          ai_this_month?: number
          ai_tpm?: number
          api_rpd?: number
          api_rpm?: number
          api_this_minute?: number
          api_today?: number
          day_window_start?: string | null
          id?: string
          max_bulk_records?: number
          max_integrations?: number
          max_webhooks?: number
          minute_window_start?: string | null
          month_window_start?: string | null
          plan?: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          ai_rpm?: number
          ai_this_minute?: number
          ai_this_month?: number
          ai_tpm?: number
          api_rpd?: number
          api_rpm?: number
          api_this_minute?: number
          api_today?: number
          day_window_start?: string | null
          id?: string
          max_bulk_records?: number
          max_integrations?: number
          max_webhooks?: number
          minute_window_start?: string | null
          month_window_start?: string | null
          plan?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      tenant_roles: {
        Row: {
          created_at: string | null
          description: string | null
          display_order: number | null
          id: string
          is_active: boolean | null
          is_system_role: boolean | null
          role_key: string
          role_name: string
          tenant_id: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          is_system_role?: boolean | null
          role_key: string
          role_name: string
          tenant_id: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          is_system_role?: boolean | null
          role_key?: string
          role_name?: string
          tenant_id?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      tenant_subscriptions: {
        Row: {
          active_users: number
          addon_keys: string[] | null
          ai_token_limit: number | null
          billing_interval: Database["public"]["Enums"]["billing_interval"]
          cancelled_at: string | null
          created_at: string
          currency: string
          current_period_end: string | null
          current_period_start: string | null
          discount_percent: number | null
          grace_period_days: number
          id: string
          is_active: boolean
          payment_provider: string | null
          plan_id: string | null
          plan_name: string
          price_per_user: number
          razorpay_subscription_id: string | null
          status: string | null
          storage_limit_mb: number | null
          stripe_subscription_id: string | null
          tenant_id: string
          updated_at: string
          user_limit: number | null
          zoho_customer_id: string | null
          zoho_subscription_id: string | null
        }
        Insert: {
          active_users?: number
          addon_keys?: string[] | null
          ai_token_limit?: number | null
          billing_interval?: Database["public"]["Enums"]["billing_interval"]
          cancelled_at?: string | null
          created_at?: string
          currency?: string
          current_period_end?: string | null
          current_period_start?: string | null
          discount_percent?: number | null
          grace_period_days?: number
          id?: string
          is_active?: boolean
          payment_provider?: string | null
          plan_id?: string | null
          plan_name?: string
          price_per_user?: number
          razorpay_subscription_id?: string | null
          status?: string | null
          storage_limit_mb?: number | null
          stripe_subscription_id?: string | null
          tenant_id: string
          updated_at?: string
          user_limit?: number | null
          zoho_customer_id?: string | null
          zoho_subscription_id?: string | null
        }
        Update: {
          active_users?: number
          addon_keys?: string[] | null
          ai_token_limit?: number | null
          billing_interval?: Database["public"]["Enums"]["billing_interval"]
          cancelled_at?: string | null
          created_at?: string
          currency?: string
          current_period_end?: string | null
          current_period_start?: string | null
          discount_percent?: number | null
          grace_period_days?: number
          id?: string
          is_active?: boolean
          payment_provider?: string | null
          plan_id?: string | null
          plan_name?: string
          price_per_user?: number
          razorpay_subscription_id?: string | null
          status?: string | null
          storage_limit_mb?: number | null
          stripe_subscription_id?: string | null
          tenant_id?: string
          updated_at?: string
          user_limit?: number | null
          zoho_customer_id?: string | null
          zoho_subscription_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tenant_subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans_master"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tenant_subscriptions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenants: {
        Row: {
          company_domain: string | null
          country: string
          created_at: string | null
          currency: string
          id: string
          is_read_only: boolean
          logo_url: string | null
          max_users: number
          name: string
          plan: Database["public"]["Enums"]["tenant_plan"] | null
          primary_admin_id: string | null
          settings: Json | null
          slug: string
          status: Database["public"]["Enums"]["tenant_status"] | null
          subdomain: string | null
          trial_expires_at: string | null
          trial_starts_at: string | null
          updated_at: string | null
          user_limit: number | null
        }
        Insert: {
          company_domain?: string | null
          country?: string
          created_at?: string | null
          currency?: string
          id?: string
          is_read_only?: boolean
          logo_url?: string | null
          max_users?: number
          name: string
          plan?: Database["public"]["Enums"]["tenant_plan"] | null
          primary_admin_id?: string | null
          settings?: Json | null
          slug: string
          status?: Database["public"]["Enums"]["tenant_status"] | null
          subdomain?: string | null
          trial_expires_at?: string | null
          trial_starts_at?: string | null
          updated_at?: string | null
          user_limit?: number | null
        }
        Update: {
          company_domain?: string | null
          country?: string
          created_at?: string | null
          currency?: string
          id?: string
          is_read_only?: boolean
          logo_url?: string | null
          max_users?: number
          name?: string
          plan?: Database["public"]["Enums"]["tenant_plan"] | null
          primary_admin_id?: string | null
          settings?: Json | null
          slug?: string
          status?: Database["public"]["Enums"]["tenant_status"] | null
          subdomain?: string | null
          trial_expires_at?: string | null
          trial_starts_at?: string | null
          updated_at?: string | null
          user_limit?: number | null
        }
        Relationships: []
      }
      theme_presets: {
        Row: {
          accent_color: string
          created_at: string
          created_by: string | null
          description: string | null
          font_family: string
          id: string
          is_dark: boolean
          is_enabled: boolean
          is_system_preset: boolean
          name: string
          preset_key: string
          primary_color: string
          secondary_color: string
          updated_at: string
        }
        Insert: {
          accent_color: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          font_family?: string
          id?: string
          is_dark?: boolean
          is_enabled?: boolean
          is_system_preset?: boolean
          name: string
          preset_key: string
          primary_color: string
          secondary_color: string
          updated_at?: string
        }
        Update: {
          accent_color?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          font_family?: string
          id?: string
          is_dark?: boolean
          is_enabled?: boolean
          is_system_preset?: boolean
          name?: string
          preset_key?: string
          primary_color?: string
          secondary_color?: string
          updated_at?: string
        }
        Relationships: []
      }
      ticket_comments: {
        Row: {
          attachments: Json | null
          author_id: string
          content: string
          created_at: string | null
          id: string
          is_internal: boolean | null
          tenant_id: string | null
          ticket_id: string
        }
        Insert: {
          attachments?: Json | null
          author_id: string
          content: string
          created_at?: string | null
          id?: string
          is_internal?: boolean | null
          tenant_id?: string | null
          ticket_id: string
        }
        Update: {
          attachments?: Json | null
          author_id?: string
          content?: string
          created_at?: string | null
          id?: string
          is_internal?: boolean | null
          tenant_id?: string | null
          ticket_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ticket_comments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ticket_comments_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "support_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      time_entries: {
        Row: {
          approval_status: Database["public"]["Enums"]["approval_status"]
          approved_at: string | null
          approved_by: string | null
          cost_rate: number | null
          created_at: string
          department: string | null
          duration_minutes: number | null
          end_time: string | null
          entry_date: string
          hourly_rate: number | null
          id: string
          is_billable: boolean
          is_manual: boolean
          is_running: boolean
          manual_reason: string | null
          module_type: string | null
          notes: string | null
          project_id: string | null
          rejection_reason: string | null
          related_record_id: string | null
          related_record_name: string | null
          sprint_id: string | null
          start_time: string
          story_id: string | null
          task_id: string | null
          tenant_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          approval_status?: Database["public"]["Enums"]["approval_status"]
          approved_at?: string | null
          approved_by?: string | null
          cost_rate?: number | null
          created_at?: string
          department?: string | null
          duration_minutes?: number | null
          end_time?: string | null
          entry_date?: string
          hourly_rate?: number | null
          id?: string
          is_billable?: boolean
          is_manual?: boolean
          is_running?: boolean
          manual_reason?: string | null
          module_type?: string | null
          notes?: string | null
          project_id?: string | null
          rejection_reason?: string | null
          related_record_id?: string | null
          related_record_name?: string | null
          sprint_id?: string | null
          start_time: string
          story_id?: string | null
          task_id?: string | null
          tenant_id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          approval_status?: Database["public"]["Enums"]["approval_status"]
          approved_at?: string | null
          approved_by?: string | null
          cost_rate?: number | null
          created_at?: string
          department?: string | null
          duration_minutes?: number | null
          end_time?: string | null
          entry_date?: string
          hourly_rate?: number | null
          id?: string
          is_billable?: boolean
          is_manual?: boolean
          is_running?: boolean
          manual_reason?: string | null
          module_type?: string | null
          notes?: string | null
          project_id?: string | null
          rejection_reason?: string | null
          related_record_id?: string | null
          related_record_name?: string | null
          sprint_id?: string | null
          start_time?: string
          story_id?: string | null
          task_id?: string | null
          tenant_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "time_entries_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "time_entries_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "time_entries_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "time_entries_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "v_project_delivery_risk"
            referencedColumns: ["project_id"]
          },
          {
            foreignKeyName: "time_entries_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "v_project_profitability"
            referencedColumns: ["project_id"]
          },
          {
            foreignKeyName: "time_entries_sprint_id_fkey"
            columns: ["sprint_id"]
            isOneToOne: false
            referencedRelation: "sprints"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "time_entries_sprint_id_fkey"
            columns: ["sprint_id"]
            isOneToOne: false
            referencedRelation: "v_sprint_burndown"
            referencedColumns: ["sprint_id"]
          },
          {
            foreignKeyName: "time_entries_sprint_id_fkey"
            columns: ["sprint_id"]
            isOneToOne: false
            referencedRelation: "v_sprint_performance"
            referencedColumns: ["sprint_id"]
          },
          {
            foreignKeyName: "time_entries_sprint_id_fkey"
            columns: ["sprint_id"]
            isOneToOne: false
            referencedRelation: "v_sprint_velocity"
            referencedColumns: ["sprint_id"]
          },
          {
            foreignKeyName: "time_entries_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "stories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "time_entries_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "time_entries_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "time_entries_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      time_entry_audit: {
        Row: {
          action: string
          changed_by: string
          created_at: string
          id: string
          new_values: Json | null
          old_values: Json | null
          tenant_id: string | null
          time_entry_id: string
        }
        Insert: {
          action: string
          changed_by: string
          created_at?: string
          id?: string
          new_values?: Json | null
          old_values?: Json | null
          tenant_id?: string | null
          time_entry_id: string
        }
        Update: {
          action?: string
          changed_by?: string
          created_at?: string
          id?: string
          new_values?: Json | null
          old_values?: Json | null
          tenant_id?: string | null
          time_entry_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "time_entry_audit_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "time_entry_audit_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      time_entry_audit_log: {
        Row: {
          action: string
          created_at: string
          id: string
          new_values: Json | null
          old_values: Json | null
          performed_by: string
          tenant_id: string
          time_entry_id: string
        }
        Insert: {
          action: string
          created_at?: string
          id?: string
          new_values?: Json | null
          old_values?: Json | null
          performed_by: string
          tenant_id?: string
          time_entry_id: string
        }
        Update: {
          action?: string
          created_at?: string
          id?: string
          new_values?: Json | null
          old_values?: Json | null
          performed_by?: string
          tenant_id?: string
          time_entry_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "time_entry_audit_log_time_entry_id_fkey"
            columns: ["time_entry_id"]
            isOneToOne: false
            referencedRelation: "time_entries"
            referencedColumns: ["id"]
          },
        ]
      }
      usage_analytics: {
        Row: {
          action: string | null
          created_at: string | null
          device_type: string | null
          event_category: string | null
          event_type: string
          id: string
          metadata: Json | null
          module_name: string | null
          session_id: string | null
          tenant_id: string | null
          user_id: string | null
        }
        Insert: {
          action?: string | null
          created_at?: string | null
          device_type?: string | null
          event_category?: string | null
          event_type: string
          id?: string
          metadata?: Json | null
          module_name?: string | null
          session_id?: string | null
          tenant_id?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string | null
          created_at?: string | null
          device_type?: string | null
          event_category?: string | null
          event_type?: string
          id?: string
          metadata?: Json | null
          module_name?: string | null
          session_id?: string | null
          tenant_id?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      usage_limit_alerts: {
        Row: {
          acknowledged: boolean | null
          acknowledged_at: string | null
          acknowledged_by: string | null
          alert_type: string
          created_at: string
          current_usage: number
          feature_key: string
          id: string
          limit_value: number
          tenant_id: string
          threshold_percent: number
        }
        Insert: {
          acknowledged?: boolean | null
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          alert_type?: string
          created_at?: string
          current_usage?: number
          feature_key: string
          id?: string
          limit_value: number
          tenant_id: string
          threshold_percent: number
        }
        Update: {
          acknowledged?: boolean | null
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          alert_type?: string
          created_at?: string
          current_usage?: number
          feature_key?: string
          id?: string
          limit_value?: number
          tenant_id?: string
          threshold_percent?: number
        }
        Relationships: [
          {
            foreignKeyName: "usage_limit_alerts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      user_badges: {
        Row: {
          achievement_data: Json | null
          badge_id: string
          created_at: string | null
          earned_at: string | null
          id: string
          period_reference: string | null
          tenant_id: string | null
          user_id: string
        }
        Insert: {
          achievement_data?: Json | null
          badge_id: string
          created_at?: string | null
          earned_at?: string | null
          id?: string
          period_reference?: string | null
          tenant_id?: string | null
          user_id: string
        }
        Update: {
          achievement_data?: Json | null
          badge_id?: string
          created_at?: string | null
          earned_at?: string | null
          id?: string
          period_reference?: string | null
          tenant_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_badges_badge_id_fkey"
            columns: ["badge_id"]
            isOneToOne: false
            referencedRelation: "badges"
            referencedColumns: ["id"]
          },
        ]
      }
      user_capacity: {
        Row: {
          cost_rate: number | null
          created_at: string
          hourly_rate: number | null
          id: string
          tenant_id: string
          updated_at: string
          user_id: string
          weekly_capacity_hours: number
        }
        Insert: {
          cost_rate?: number | null
          created_at?: string
          hourly_rate?: number | null
          id?: string
          tenant_id?: string
          updated_at?: string
          user_id: string
          weekly_capacity_hours?: number
        }
        Update: {
          cost_rate?: number | null
          created_at?: string
          hourly_rate?: number | null
          id?: string
          tenant_id?: string
          updated_at?: string
          user_id?: string
          weekly_capacity_hours?: number
        }
        Relationships: [
          {
            foreignKeyName: "user_capacity_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "user_capacity_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_consent_logs: {
        Row: {
          accepted: boolean
          accepted_at: string
          consent_type: string
          consent_version: string
          created_at: string
          id: string
          ip_address: string | null
          user_agent: string | null
          user_id: string
        }
        Insert: {
          accepted?: boolean
          accepted_at?: string
          consent_type?: string
          consent_version?: string
          created_at?: string
          id?: string
          ip_address?: string | null
          user_agent?: string | null
          user_id: string
        }
        Update: {
          accepted?: boolean
          accepted_at?: string
          consent_type?: string
          consent_version?: string
          created_at?: string
          id?: string
          ip_address?: string | null
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_cookie_preferences: {
        Row: {
          analytics_enabled: boolean
          consent_given_at: string
          functional_enabled: boolean
          id: string
          marketing_enabled: boolean
          session_id: string | null
          updated_at: string
          user_id: string | null
        }
        Insert: {
          analytics_enabled?: boolean
          consent_given_at?: string
          functional_enabled?: boolean
          id?: string
          marketing_enabled?: boolean
          session_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          analytics_enabled?: boolean
          consent_given_at?: string
          functional_enabled?: boolean
          id?: string
          marketing_enabled?: boolean
          session_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      user_dashboard_widgets: {
        Row: {
          created_at: string
          display_order: number
          id: string
          is_visible: boolean
          tenant_id: string | null
          updated_at: string
          user_id: string
          widget_key: string
          widget_size: string | null
        }
        Insert: {
          created_at?: string
          display_order?: number
          id?: string
          is_visible?: boolean
          tenant_id?: string | null
          updated_at?: string
          user_id: string
          widget_key: string
          widget_size?: string | null
        }
        Update: {
          created_at?: string
          display_order?: number
          id?: string
          is_visible?: boolean
          tenant_id?: string | null
          updated_at?: string
          user_id?: string
          widget_key?: string
          widget_size?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "user_dashboard_widgets_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      user_email_preferences: {
        Row: {
          created_at: string
          id: string
          marketing_emails: boolean
          product_updates: boolean
          security_alerts: boolean
          updated_at: string
          user_id: string
          weekly_digest: boolean
        }
        Insert: {
          created_at?: string
          id?: string
          marketing_emails?: boolean
          product_updates?: boolean
          security_alerts?: boolean
          updated_at?: string
          user_id: string
          weekly_digest?: boolean
        }
        Update: {
          created_at?: string
          id?: string
          marketing_emails?: boolean
          product_updates?: boolean
          security_alerts?: boolean
          updated_at?: string
          user_id?: string
          weekly_digest?: boolean
        }
        Relationships: []
      }
      user_incentive_assignments: {
        Row: {
          assigned_by: string | null
          created_at: string | null
          custom_percentage_override: number | null
          custom_target: number | null
          effective_from: string
          effective_until: string | null
          id: string
          is_active: boolean | null
          plan_id: string | null
          tenant_id: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          assigned_by?: string | null
          created_at?: string | null
          custom_percentage_override?: number | null
          custom_target?: number | null
          effective_from?: string
          effective_until?: string | null
          id?: string
          is_active?: boolean | null
          plan_id?: string | null
          tenant_id?: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          assigned_by?: string | null
          created_at?: string | null
          custom_percentage_override?: number | null
          custom_target?: number | null
          effective_from?: string
          effective_until?: string | null
          id?: string
          is_active?: boolean | null
          plan_id?: string | null
          tenant_id?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_incentive_assignments_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "user_incentive_assignments_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_incentive_assignments_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "enterprise_incentive_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_incentive_assignments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "user_incentive_assignments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_incentive_tracking: {
        Row: {
          achieved_amount: number | null
          achievement_percentage: number | null
          calculated_at: string | null
          calculated_incentive: number | null
          calculation_reason: string | null
          id: string
          incentive_status: string | null
          period_end: string
          period_start: string
          plan_id: string | null
          slab_label: string | null
          target_id: string | null
          tenant_id: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          achieved_amount?: number | null
          achievement_percentage?: number | null
          calculated_at?: string | null
          calculated_incentive?: number | null
          calculation_reason?: string | null
          id?: string
          incentive_status?: string | null
          period_end: string
          period_start: string
          plan_id?: string | null
          slab_label?: string | null
          target_id?: string | null
          tenant_id: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          achieved_amount?: number | null
          achievement_percentage?: number | null
          calculated_at?: string | null
          calculated_incentive?: number | null
          calculation_reason?: string | null
          id?: string
          incentive_status?: string | null
          period_end?: string
          period_start?: string
          plan_id?: string | null
          slab_label?: string | null
          target_id?: string | null
          tenant_id?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_incentive_tracking_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "enterprise_incentive_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_incentive_tracking_target_id_fkey"
            columns: ["target_id"]
            isOneToOne: false
            referencedRelation: "user_sales_targets"
            referencedColumns: ["id"]
          },
        ]
      }
      user_invite_tokens: {
        Row: {
          accepted_at: string | null
          created_at: string | null
          email: string
          expires_at: string
          id: string
          invite_status: string
          invited_by: string | null
          last_resent_at: string | null
          resent_count: number | null
          tenant_id: string | null
          token_hash: string
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          accepted_at?: string | null
          created_at?: string | null
          email: string
          expires_at: string
          id?: string
          invite_status?: string
          invited_by?: string | null
          last_resent_at?: string | null
          resent_count?: number | null
          tenant_id?: string | null
          token_hash: string
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          accepted_at?: string | null
          created_at?: string | null
          email?: string
          expires_at?: string
          id?: string
          invite_status?: string
          invited_by?: string | null
          last_resent_at?: string | null
          resent_count?: number | null
          tenant_id?: string | null
          token_hash?: string
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      user_milestone_progress: {
        Row: {
          achieved: boolean | null
          achieved_at: string | null
          created_at: string | null
          current_value: number | null
          id: string
          milestone_id: string
          reward_claimed: boolean | null
          tenant_id: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          achieved?: boolean | null
          achieved_at?: string | null
          created_at?: string | null
          current_value?: number | null
          id?: string
          milestone_id: string
          reward_claimed?: boolean | null
          tenant_id?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          achieved?: boolean | null
          achieved_at?: string | null
          created_at?: string | null
          current_value?: number | null
          id?: string
          milestone_id?: string
          reward_claimed?: boolean | null
          tenant_id?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_milestone_progress_milestone_id_fkey"
            columns: ["milestone_id"]
            isOneToOne: false
            referencedRelation: "milestone_rewards"
            referencedColumns: ["id"]
          },
        ]
      }
      user_notification_preferences: {
        Row: {
          created_at: string | null
          email_enabled: boolean | null
          id: string
          in_app_enabled: boolean | null
          is_mandatory: boolean | null
          notification_type: string
          tenant_id: string | null
          updated_at: string | null
          user_id: string
          whatsapp_enabled: boolean | null
        }
        Insert: {
          created_at?: string | null
          email_enabled?: boolean | null
          id?: string
          in_app_enabled?: boolean | null
          is_mandatory?: boolean | null
          notification_type: string
          tenant_id?: string | null
          updated_at?: string | null
          user_id: string
          whatsapp_enabled?: boolean | null
        }
        Update: {
          created_at?: string | null
          email_enabled?: boolean | null
          id?: string
          in_app_enabled?: boolean | null
          is_mandatory?: boolean | null
          notification_type?: string
          tenant_id?: string | null
          updated_at?: string | null
          user_id?: string
          whatsapp_enabled?: boolean | null
        }
        Relationships: []
      }
      user_role_mapping: {
        Row: {
          assigned_at: string | null
          assigned_by: string | null
          id: string
          is_active: boolean | null
          role_key: string
          role_source: string
          tenant_id: string
          user_id: string
        }
        Insert: {
          assigned_at?: string | null
          assigned_by?: string | null
          id?: string
          is_active?: boolean | null
          role_key: string
          role_source?: string
          tenant_id: string
          user_id: string
        }
        Update: {
          assigned_at?: string | null
          assigned_by?: string | null
          id?: string
          is_active?: boolean | null
          role_key?: string
          role_source?: string
          tenant_id?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          tenant_id: string | null
          user_id: string
        }
        Insert: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          tenant_id?: string | null
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          tenant_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_sales_targets: {
        Row: {
          created_at: string | null
          created_by: string | null
          id: string
          is_active: boolean | null
          notes: string | null
          target_amount: number
          target_end_date: string
          target_period: string
          target_start_date: string
          target_type: string
          tenant_id: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          id?: string
          is_active?: boolean | null
          notes?: string | null
          target_amount?: number
          target_end_date: string
          target_period: string
          target_start_date: string
          target_type: string
          tenant_id: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          id?: string
          is_active?: boolean | null
          notes?: string | null
          target_amount?: number
          target_end_date?: string
          target_period?: string
          target_start_date?: string
          target_type?: string
          tenant_id?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_secondary_roles: {
        Row: {
          created_at: string | null
          created_by: string | null
          id: string
          role_id: string
          tenant_id: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          id?: string
          role_id: string
          tenant_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          id?: string
          role_id?: string
          tenant_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_secondary_roles_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "custom_roles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_sessions: {
        Row: {
          created_at: string | null
          device_info: string | null
          id: string
          ip_address: string | null
          is_active: boolean | null
          last_active: string | null
          tenant_id: string
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          device_info?: string | null
          id?: string
          ip_address?: string | null
          is_active?: boolean | null
          last_active?: string | null
          tenant_id: string
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          device_info?: string | null
          id?: string
          ip_address?: string | null
          is_active?: boolean | null
          last_active?: string | null
          tenant_id?: string
          user_id?: string | null
        }
        Relationships: []
      }
      user_shortcut_preferences: {
        Row: {
          created_at: string
          custom_shortcuts: Json | null
          id: string
          shortcuts_enabled: boolean | null
          tenant_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          custom_shortcuts?: Json | null
          id?: string
          shortcuts_enabled?: boolean | null
          tenant_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          custom_shortcuts?: Json | null
          id?: string
          shortcuts_enabled?: boolean | null
          tenant_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_shortcut_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "user_shortcut_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_status: {
        Row: {
          id: string
          last_seen_at: string
          status: string
          tenant_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          id?: string
          last_seen_at?: string
          status?: string
          tenant_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          id?: string
          last_seen_at?: string
          status?: string
          tenant_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_status_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      user_theme_preferences: {
        Row: {
          accent_color: string | null
          border_radius: string
          created_at: string
          dashboard_layout: Database["public"]["Enums"]["dashboard_layout"]
          density_mode: string
          font_size: Database["public"]["Enums"]["font_size"]
          high_contrast: boolean
          id: string
          primary_color: string | null
          reduced_motion: boolean
          sidebar_mode: Database["public"]["Enums"]["sidebar_mode"]
          sidebar_style: string
          theme_mode: Database["public"]["Enums"]["theme_mode"]
          ui_scale: string
          updated_at: string
          user_id: string
        }
        Insert: {
          accent_color?: string | null
          border_radius?: string
          created_at?: string
          dashboard_layout?: Database["public"]["Enums"]["dashboard_layout"]
          density_mode?: string
          font_size?: Database["public"]["Enums"]["font_size"]
          high_contrast?: boolean
          id?: string
          primary_color?: string | null
          reduced_motion?: boolean
          sidebar_mode?: Database["public"]["Enums"]["sidebar_mode"]
          sidebar_style?: string
          theme_mode?: Database["public"]["Enums"]["theme_mode"]
          ui_scale?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          accent_color?: string | null
          border_radius?: string
          created_at?: string
          dashboard_layout?: Database["public"]["Enums"]["dashboard_layout"]
          density_mode?: string
          font_size?: Database["public"]["Enums"]["font_size"]
          high_contrast?: boolean
          id?: string
          primary_color?: string | null
          reduced_motion?: boolean
          sidebar_mode?: Database["public"]["Enums"]["sidebar_mode"]
          sidebar_style?: string
          theme_mode?: Database["public"]["Enums"]["theme_mode"]
          ui_scale?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      vendor_assignments: {
        Row: {
          assigned_at: string
          assigned_by: string | null
          id: string
          tenant_id: string | null
          user_id: string
          vendor_id: string
        }
        Insert: {
          assigned_at?: string
          assigned_by?: string | null
          id?: string
          tenant_id?: string | null
          user_id: string
          vendor_id: string
        }
        Update: {
          assigned_at?: string
          assigned_by?: string | null
          id?: string
          tenant_id?: string | null
          user_id?: string
          vendor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vendor_assignments_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "vendors"
            referencedColumns: ["id"]
          },
        ]
      }
      vendors: {
        Row: {
          address: string | null
          bank_details: Json | null
          category: string | null
          city: string | null
          contact_person: string | null
          country: string | null
          created_at: string
          created_by: string | null
          email: string | null
          gst_number: string | null
          id: string
          is_active: boolean | null
          notes: string | null
          pan_number: string | null
          payment_terms: string | null
          phone: string | null
          rating: number | null
          tenant_id: string
          updated_at: string
          vendor_name: string
        }
        Insert: {
          address?: string | null
          bank_details?: Json | null
          category?: string | null
          city?: string | null
          contact_person?: string | null
          country?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          gst_number?: string | null
          id?: string
          is_active?: boolean | null
          notes?: string | null
          pan_number?: string | null
          payment_terms?: string | null
          phone?: string | null
          rating?: number | null
          tenant_id: string
          updated_at?: string
          vendor_name: string
        }
        Update: {
          address?: string | null
          bank_details?: Json | null
          category?: string | null
          city?: string | null
          contact_person?: string | null
          country?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          gst_number?: string | null
          id?: string
          is_active?: boolean | null
          notes?: string | null
          pan_number?: string | null
          payment_terms?: string | null
          phone?: string | null
          rating?: number | null
          tenant_id?: string
          updated_at?: string
          vendor_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "vendors_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "vendors_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendors_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      webhook_delivery_logs: {
        Row: {
          attempt_number: number
          created_at: string
          delivered_at: string | null
          error_message: string | null
          event_type: string
          id: string
          payload: Json | null
          response_body: string | null
          response_status: number | null
          tenant_id: string
          webhook_id: string | null
        }
        Insert: {
          attempt_number?: number
          created_at?: string
          delivered_at?: string | null
          error_message?: string | null
          event_type: string
          id?: string
          payload?: Json | null
          response_body?: string | null
          response_status?: number | null
          tenant_id: string
          webhook_id?: string | null
        }
        Update: {
          attempt_number?: number
          created_at?: string
          delivered_at?: string | null
          error_message?: string | null
          event_type?: string
          id?: string
          payload?: Json | null
          response_body?: string | null
          response_status?: number | null
          tenant_id?: string
          webhook_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "webhook_delivery_logs_webhook_id_fkey"
            columns: ["webhook_id"]
            isOneToOne: false
            referencedRelation: "webhook_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      webhook_logs: {
        Row: {
          attempt_number: number | null
          created_at: string | null
          error_message: string | null
          event_type: string
          id: string
          payload: Json
          response_body: string | null
          response_status: number | null
          status: string | null
          subscription_id: string | null
          tenant_id: string | null
        }
        Insert: {
          attempt_number?: number | null
          created_at?: string | null
          error_message?: string | null
          event_type: string
          id?: string
          payload: Json
          response_body?: string | null
          response_status?: number | null
          status?: string | null
          subscription_id?: string | null
          tenant_id?: string | null
        }
        Update: {
          attempt_number?: number | null
          created_at?: string | null
          error_message?: string | null
          event_type?: string
          id?: string
          payload?: Json
          response_body?: string | null
          response_status?: number | null
          status?: string | null
          subscription_id?: string | null
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "webhook_logs_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "webhook_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      webhook_subscriptions: {
        Row: {
          created_at: string | null
          created_by: string
          endpoint_url: string
          event_type: string
          failure_count: number | null
          headers: Json | null
          id: string
          is_active: boolean | null
          last_triggered_at: string | null
          retry_count: number | null
          secret_hash: string | null
          tenant_id: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by: string
          endpoint_url: string
          event_type: string
          failure_count?: number | null
          headers?: Json | null
          id?: string
          is_active?: boolean | null
          last_triggered_at?: string | null
          retry_count?: number | null
          secret_hash?: string | null
          tenant_id: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string
          endpoint_url?: string
          event_type?: string
          failure_count?: number | null
          headers?: Json | null
          id?: string
          is_active?: boolean | null
          last_triggered_at?: string | null
          retry_count?: number | null
          secret_hash?: string | null
          tenant_id?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      website_leads: {
        Row: {
          company: string | null
          created_at: string
          email: string
          id: string
          interest: string | null
          message: string | null
          name: string
          phone: string | null
          source_page: string | null
          utm_campaign: string | null
          utm_medium: string | null
          utm_source: string | null
        }
        Insert: {
          company?: string | null
          created_at?: string
          email: string
          id?: string
          interest?: string | null
          message?: string | null
          name: string
          phone?: string | null
          source_page?: string | null
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
        }
        Update: {
          company?: string | null
          created_at?: string
          email?: string
          id?: string
          interest?: string | null
          message?: string | null
          name?: string
          phone?: string | null
          source_page?: string | null
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
        }
        Relationships: []
      }
      weekly_action_items: {
        Row: {
          action_text: string
          completed_at: string | null
          created_at: string
          due_date: string | null
          id: string
          owner_id: string | null
          review_id: string | null
          status: string | null
          tenant_id: string
          updated_at: string
        }
        Insert: {
          action_text: string
          completed_at?: string | null
          created_at?: string
          due_date?: string | null
          id?: string
          owner_id?: string | null
          review_id?: string | null
          status?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          action_text?: string
          completed_at?: string | null
          created_at?: string
          due_date?: string | null
          id?: string
          owner_id?: string | null
          review_id?: string | null
          status?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "weekly_action_items_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "weekly_action_items_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "weekly_action_items_review_id_fkey"
            columns: ["review_id"]
            isOneToOne: false
            referencedRelation: "weekly_reviews"
            referencedColumns: ["id"]
          },
        ]
      }
      weekly_performance: {
        Row: {
          achievement_percentage: number | null
          actual_value: number | null
          consecutive_amber_weeks: number | null
          consecutive_red_weeks: number | null
          created_at: string
          id: string
          notes: string | null
          pod: Database["public"]["Enums"]["business_pod"] | null
          service_id: string | null
          status: Database["public"]["Enums"]["performance_status"] | null
          target_value: number | null
          tenant_id: string
          updated_at: string
          user_id: string | null
          week_start: string
        }
        Insert: {
          achievement_percentage?: number | null
          actual_value?: number | null
          consecutive_amber_weeks?: number | null
          consecutive_red_weeks?: number | null
          created_at?: string
          id?: string
          notes?: string | null
          pod?: Database["public"]["Enums"]["business_pod"] | null
          service_id?: string | null
          status?: Database["public"]["Enums"]["performance_status"] | null
          target_value?: number | null
          tenant_id?: string
          updated_at?: string
          user_id?: string | null
          week_start: string
        }
        Update: {
          achievement_percentage?: number | null
          actual_value?: number | null
          consecutive_amber_weeks?: number | null
          consecutive_red_weeks?: number | null
          created_at?: string
          id?: string
          notes?: string | null
          pod?: Database["public"]["Enums"]["business_pod"] | null
          service_id?: string | null
          status?: Database["public"]["Enums"]["performance_status"] | null
          target_value?: number | null
          tenant_id?: string
          updated_at?: string
          user_id?: string | null
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "weekly_performance_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "weekly_performance_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "weekly_performance_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      weekly_reviews: {
        Row: {
          created_at: string
          decisions: string | null
          founder_notes: string | null
          global_revenue: number | null
          id: string
          india_revenue: number | null
          review_date: string
          status: string | null
          tenant_id: string
          total_revenue: number | null
          updated_at: string
          week_start: string
        }
        Insert: {
          created_at?: string
          decisions?: string | null
          founder_notes?: string | null
          global_revenue?: number | null
          id?: string
          india_revenue?: number | null
          review_date: string
          status?: string | null
          tenant_id?: string
          total_revenue?: number | null
          updated_at?: string
          week_start: string
        }
        Update: {
          created_at?: string
          decisions?: string | null
          founder_notes?: string | null
          global_revenue?: number | null
          id?: string
          india_revenue?: number | null
          review_date?: string
          status?: string | null
          tenant_id?: string
          total_revenue?: number | null
          updated_at?: string
          week_start?: string
        }
        Relationships: []
      }
      work_item_comments: {
        Row: {
          attachments: Json | null
          author_id: string
          content: string
          created_at: string | null
          id: string
          is_internal: boolean | null
          tenant_id: string | null
          work_item_id: string
        }
        Insert: {
          attachments?: Json | null
          author_id: string
          content: string
          created_at?: string | null
          id?: string
          is_internal?: boolean | null
          tenant_id?: string | null
          work_item_id: string
        }
        Update: {
          attachments?: Json | null
          author_id?: string
          content?: string
          created_at?: string | null
          id?: string
          is_internal?: boolean | null
          tenant_id?: string | null
          work_item_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "work_item_comments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_item_comments_work_item_id_fkey"
            columns: ["work_item_id"]
            isOneToOne: false
            referencedRelation: "service_work_items"
            referencedColumns: ["id"]
          },
        ]
      }
      work_item_escalations: {
        Row: {
          acknowledged_at: string | null
          acknowledged_by: string | null
          created_at: string | null
          escalated_at: string | null
          escalated_to_role: string
          escalated_to_user_id: string | null
          escalation_level: number
          id: string
          notes: string | null
          tenant_id: string | null
          work_item_id: string | null
        }
        Insert: {
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          created_at?: string | null
          escalated_at?: string | null
          escalated_to_role: string
          escalated_to_user_id?: string | null
          escalation_level: number
          id?: string
          notes?: string | null
          tenant_id?: string | null
          work_item_id?: string | null
        }
        Update: {
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          created_at?: string | null
          escalated_at?: string | null
          escalated_to_role?: string
          escalated_to_user_id?: string | null
          escalation_level?: number
          id?: string
          notes?: string | null
          tenant_id?: string | null
          work_item_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "work_item_escalations_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_item_escalations_work_item_id_fkey"
            columns: ["work_item_id"]
            isOneToOne: false
            referencedRelation: "service_work_items"
            referencedColumns: ["id"]
          },
        ]
      }
      work_item_rca: {
        Row: {
          completed_at: string | null
          corrective_action: string
          created_at: string | null
          created_by: string | null
          id: string
          preventive_action: string | null
          rca_owner_id: string | null
          root_cause_category: Database["public"]["Enums"]["rca_category"]
          root_cause_description: string
          status: string | null
          target_completion_date: string | null
          tenant_id: string | null
          updated_at: string | null
          work_item_id: string | null
        }
        Insert: {
          completed_at?: string | null
          corrective_action: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          preventive_action?: string | null
          rca_owner_id?: string | null
          root_cause_category: Database["public"]["Enums"]["rca_category"]
          root_cause_description: string
          status?: string | null
          target_completion_date?: string | null
          tenant_id?: string | null
          updated_at?: string | null
          work_item_id?: string | null
        }
        Update: {
          completed_at?: string | null
          corrective_action?: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          preventive_action?: string | null
          rca_owner_id?: string | null
          root_cause_category?: Database["public"]["Enums"]["rca_category"]
          root_cause_description?: string
          status?: string | null
          target_completion_date?: string | null
          tenant_id?: string | null
          updated_at?: string | null
          work_item_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "work_item_rca_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_item_rca_work_item_id_fkey"
            columns: ["work_item_id"]
            isOneToOne: true
            referencedRelation: "service_work_items"
            referencedColumns: ["id"]
          },
        ]
      }
      work_item_satisfaction: {
        Row: {
          client_id: string | null
          created_at: string | null
          csat_score: number | null
          feedback_comment: string | null
          follow_up_created: boolean | null
          id: string
          nps_score: number | null
          sent_at: string | null
          submitted_at: string | null
          survey_token: string | null
          tenant_id: string | null
          work_item_id: string | null
        }
        Insert: {
          client_id?: string | null
          created_at?: string | null
          csat_score?: number | null
          feedback_comment?: string | null
          follow_up_created?: boolean | null
          id?: string
          nps_score?: number | null
          sent_at?: string | null
          submitted_at?: string | null
          survey_token?: string | null
          tenant_id?: string | null
          work_item_id?: string | null
        }
        Update: {
          client_id?: string | null
          created_at?: string | null
          csat_score?: number | null
          feedback_comment?: string | null
          follow_up_created?: boolean | null
          id?: string
          nps_score?: number | null
          sent_at?: string | null
          submitted_at?: string | null
          survey_token?: string | null
          tenant_id?: string | null
          work_item_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "work_item_satisfaction_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_item_satisfaction_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_client_lifetime_value"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "work_item_satisfaction_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_item_satisfaction_work_item_id_fkey"
            columns: ["work_item_id"]
            isOneToOne: true
            referencedRelation: "service_work_items"
            referencedColumns: ["id"]
          },
        ]
      }
      work_orders: {
        Row: {
          assigned_team_id: string | null
          assigned_user_id: string | null
          client_id: string | null
          completed_at: string | null
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          linked_amc_id: string | null
          linked_asset_id: string | null
          linked_project_id: string | null
          order_number: number
          priority: string
          sla_deadline: string | null
          sla_hours: number | null
          started_at: string | null
          status: string
          tenant_id: string
          title: string
          updated_at: string
          work_type: string
        }
        Insert: {
          assigned_team_id?: string | null
          assigned_user_id?: string | null
          client_id?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          linked_amc_id?: string | null
          linked_asset_id?: string | null
          linked_project_id?: string | null
          order_number?: number
          priority?: string
          sla_deadline?: string | null
          sla_hours?: number | null
          started_at?: string | null
          status?: string
          tenant_id: string
          title: string
          updated_at?: string
          work_type?: string
        }
        Update: {
          assigned_team_id?: string | null
          assigned_user_id?: string | null
          client_id?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          linked_amc_id?: string | null
          linked_asset_id?: string | null
          linked_project_id?: string | null
          order_number?: number
          priority?: string
          sla_deadline?: string | null
          sla_hours?: number | null
          started_at?: string | null
          status?: string
          tenant_id?: string
          title?: string
          updated_at?: string
          work_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "work_orders_assigned_team_id_fkey"
            columns: ["assigned_team_id"]
            isOneToOne: false
            referencedRelation: "delivery_teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_orders_assigned_user_id_fkey"
            columns: ["assigned_user_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "work_orders_assigned_user_id_fkey"
            columns: ["assigned_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_orders_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_orders_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_client_lifetime_value"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "work_orders_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "work_orders_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_orders_linked_amc_id_fkey"
            columns: ["linked_amc_id"]
            isOneToOne: false
            referencedRelation: "amc_contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_orders_linked_asset_id_fkey"
            columns: ["linked_asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_orders_linked_project_id_fkey"
            columns: ["linked_project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_orders_linked_project_id_fkey"
            columns: ["linked_project_id"]
            isOneToOne: false
            referencedRelation: "v_project_delivery_risk"
            referencedColumns: ["project_id"]
          },
          {
            foreignKeyName: "work_orders_linked_project_id_fkey"
            columns: ["linked_project_id"]
            isOneToOne: false
            referencedRelation: "v_project_profitability"
            referencedColumns: ["project_id"]
          },
          {
            foreignKeyName: "work_orders_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      workflow_actions: {
        Row: {
          action_payload: Json | null
          action_type: string | null
          id: string
          tenant_id: string
          workflow_id: string | null
        }
        Insert: {
          action_payload?: Json | null
          action_type?: string | null
          id?: string
          tenant_id: string
          workflow_id?: string | null
        }
        Update: {
          action_payload?: Json | null
          action_type?: string | null
          id?: string
          tenant_id?: string
          workflow_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "workflow_actions_workflow_id_fkey"
            columns: ["workflow_id"]
            isOneToOne: false
            referencedRelation: "workflows"
            referencedColumns: ["id"]
          },
        ]
      }
      workflow_conditions: {
        Row: {
          field_name: string | null
          id: string
          operator: string | null
          tenant_id: string
          value: string | null
          workflow_id: string | null
        }
        Insert: {
          field_name?: string | null
          id?: string
          operator?: string | null
          tenant_id: string
          value?: string | null
          workflow_id?: string | null
        }
        Update: {
          field_name?: string | null
          id?: string
          operator?: string | null
          tenant_id?: string
          value?: string | null
          workflow_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "workflow_conditions_workflow_id_fkey"
            columns: ["workflow_id"]
            isOneToOne: false
            referencedRelation: "workflows"
            referencedColumns: ["id"]
          },
        ]
      }
      workflows: {
        Row: {
          created_at: string | null
          id: string
          is_active: boolean | null
          name: string
          tenant_id: string
          trigger_event: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          tenant_id: string
          trigger_event: string
        }
        Update: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          tenant_id?: string
          trigger_event?: string
        }
        Relationships: []
      }
      zoho_billing_logs: {
        Row: {
          created_at: string
          error_message: string | null
          event_type: string
          id: string
          payload: Json | null
          processed_at: string | null
          status: string | null
          tenant_id: string | null
          zoho_customer_id: string | null
          zoho_plan_code: string | null
          zoho_subscription_id: string | null
        }
        Insert: {
          created_at?: string
          error_message?: string | null
          event_type: string
          id?: string
          payload?: Json | null
          processed_at?: string | null
          status?: string | null
          tenant_id?: string | null
          zoho_customer_id?: string | null
          zoho_plan_code?: string | null
          zoho_subscription_id?: string | null
        }
        Update: {
          created_at?: string
          error_message?: string | null
          event_type?: string
          id?: string
          payload?: Json | null
          processed_at?: string | null
          status?: string | null
          tenant_id?: string | null
          zoho_customer_id?: string | null
          zoho_plan_code?: string | null
          zoho_subscription_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "zoho_billing_logs_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      zoho_settings: {
        Row: {
          access_token: string | null
          created_at: string
          id: string
          is_connected: boolean | null
          last_sync_at: string | null
          organization_id: string | null
          refresh_token: string | null
          tenant_id: string | null
          token_expires_at: string | null
          updated_at: string
        }
        Insert: {
          access_token?: string | null
          created_at?: string
          id?: string
          is_connected?: boolean | null
          last_sync_at?: string | null
          organization_id?: string | null
          refresh_token?: string | null
          tenant_id?: string | null
          token_expires_at?: string | null
          updated_at?: string
        }
        Update: {
          access_token?: string | null
          created_at?: string
          id?: string
          is_connected?: boolean | null
          last_sync_at?: string | null
          organization_id?: string | null
          refresh_token?: string | null
          tenant_id?: string | null
          token_expires_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "zoho_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      performance_leaderboard: {
        Row: {
          avatar_url: string | null
          branch_id: string | null
          branch_name: string | null
          daily_target_met: boolean | null
          full_name: string | null
          monthly_deals_count: number | null
          monthly_leads_count: number | null
          role: Database["public"]["Enums"]["app_role"] | null
          today_calls_count: number | null
          today_deals_count: number | null
          user_id: string | null
        }
        Relationships: []
      }
      v_client_lifetime_value: {
        Row: {
          business_name: string | null
          client_id: string | null
          first_deal_date: string | null
          last_deal_date: string | null
          lifetime_value: number | null
          paid_value: number | null
          tenant_id: string | null
          total_deals: number | null
        }
        Relationships: []
      }
      v_lead_conversion_funnel: {
        Row: {
          callback_leads: number | null
          closed_leads: number | null
          conversion_rate: number | null
          converted_leads: number | null
          converted_to_deal_leads: number | null
          customer_not_responding_leads: number | null
          interested_leads: number | null
          lost_leads: number | null
          not_connected_leads: number | null
          proposal_required_leads: number | null
          requirement_discussion_leads: number | null
          tenant_id: string | null
          total_leads: number | null
        }
        Relationships: []
      }
      v_mrr_tracking: {
        Row: {
          active_tenants: number | null
          country_code: string | null
          currency: string | null
          month: string | null
          mrr: number | null
        }
        Relationships: []
      }
      v_project_delivery_health: {
        Row: {
          active_count: number | null
          cancelled_count: number | null
          completed_count: number | null
          on_hold_count: number | null
          overdue_count: number | null
          tenant_id: string | null
          total_budget: number | null
          total_projects: number | null
        }
        Relationships: []
      }
      v_project_delivery_risk: {
        Row: {
          billable_minutes: number | null
          overdue_percent: number | null
          overdue_tasks: number | null
          profit_margin_percent: number | null
          project_id: string | null
          project_name: string | null
          project_status: Database["public"]["Enums"]["project_status"] | null
          risk_level: string | null
          tenant_id: string | null
          total_cost: number | null
          total_minutes: number | null
          total_revenue: number | null
          total_tasks: number | null
        }
        Relationships: []
      }
      v_project_profitability: {
        Row: {
          billable_minutes: number | null
          billable_ratio: number | null
          estimated_budget: number | null
          estimated_hours: number | null
          non_billable_minutes: number | null
          profit: number | null
          profit_margin_percent: number | null
          project_id: string | null
          project_name: string | null
          tenant_id: string | null
          total_cost: number | null
          total_minutes: number | null
          total_revenue: number | null
        }
        Relationships: []
      }
      v_revenue_by_country: {
        Row: {
          country_code: string | null
          currency: string | null
          current_month_revenue: number | null
          invoice_count: number | null
          total_revenue: number | null
          total_tax: number | null
        }
        Relationships: []
      }
      v_revenue_summary: {
        Row: {
          avg_deal_size: number | null
          collected_revenue: number | null
          month: string | null
          paid_deals: number | null
          pending_revenue: number | null
          tenant_id: string | null
          total_deals: number | null
          total_revenue: number | null
        }
        Relationships: []
      }
      v_sales_executive_performance: {
        Row: {
          avg_deal_value: number | null
          collected_revenue: number | null
          full_name: string | null
          paid_deals: number | null
          tenant_id: string | null
          total_deals: number | null
          total_revenue: number | null
          user_id: string | null
        }
        Relationships: []
      }
      v_sprint_burndown: {
        Row: {
          blocked_stories: number | null
          completed_points: number | null
          completed_stories: number | null
          completion_percent: number | null
          elapsed_days: number | null
          end_date: string | null
          in_progress_stories: number | null
          project_id: string | null
          remaining_days: number | null
          remaining_points: number | null
          review_stories: number | null
          sprint_id: string | null
          sprint_name: string | null
          sprint_status: Database["public"]["Enums"]["sprint_status"] | null
          start_date: string | null
          tenant_id: string | null
          total_days: number | null
          total_points: number | null
          total_stories: number | null
        }
        Relationships: [
          {
            foreignKeyName: "sprints_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sprints_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "v_project_delivery_risk"
            referencedColumns: ["project_id"]
          },
          {
            foreignKeyName: "sprints_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "v_project_profitability"
            referencedColumns: ["project_id"]
          },
        ]
      }
      v_sprint_performance: {
        Row: {
          billable_time_minutes: number | null
          completed_points: number | null
          completed_stories: number | null
          end_date: string | null
          in_progress_stories: number | null
          project_id: string | null
          project_name: string | null
          remaining_points: number | null
          sprint_id: string | null
          sprint_name: string | null
          sprint_status: Database["public"]["Enums"]["sprint_status"] | null
          start_date: string | null
          tenant_id: string | null
          total_points: number | null
          total_stories: number | null
          total_time_minutes: number | null
        }
        Relationships: [
          {
            foreignKeyName: "sprints_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sprints_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "v_project_delivery_risk"
            referencedColumns: ["project_id"]
          },
          {
            foreignKeyName: "sprints_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "v_project_profitability"
            referencedColumns: ["project_id"]
          },
        ]
      }
      v_sprint_velocity: {
        Row: {
          committed_points: number | null
          completed_stories: number | null
          end_date: string | null
          project_id: string | null
          spillover_points: number | null
          spillover_stories: number | null
          sprint_id: string | null
          sprint_name: string | null
          sprint_status: Database["public"]["Enums"]["sprint_status"] | null
          start_date: string | null
          tenant_id: string | null
          total_stories: number | null
          velocity: number | null
        }
        Relationships: [
          {
            foreignKeyName: "sprints_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sprints_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "v_project_delivery_risk"
            referencedColumns: ["project_id"]
          },
          {
            foreignKeyName: "sprints_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "v_project_profitability"
            referencedColumns: ["project_id"]
          },
        ]
      }
      v_time_summary: {
        Row: {
          approval_status: string | null
          billable_minutes: number | null
          cost: number | null
          entry_date: string | null
          non_billable_minutes: number | null
          project_id: string | null
          project_name: string | null
          revenue: number | null
          tenant_id: string | null
          total_minutes: number | null
          user_id: string | null
          user_name: string | null
        }
        Relationships: [
          {
            foreignKeyName: "time_entries_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "time_entries_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "v_project_delivery_risk"
            referencedColumns: ["project_id"]
          },
          {
            foreignKeyName: "time_entries_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "v_project_profitability"
            referencedColumns: ["project_id"]
          },
          {
            foreignKeyName: "time_entries_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "time_entries_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      v_user_target_achievement: {
        Row: {
          achieved_amount: number | null
          achievement_percentage: number | null
          deals_closed: number | null
          is_active: boolean | null
          target_amount: number | null
          target_end_date: string | null
          target_period: string | null
          target_start_date: string | null
          tenant_id: string | null
          user_id: string | null
        }
        Relationships: []
      }
      v_user_utilization: {
        Row: {
          billable_minutes: number | null
          entry_date: string | null
          full_name: string | null
          month_start: string | null
          non_billable_minutes: number | null
          tenant_id: string | null
          total_minutes: number | null
          user_id: string | null
          week_start: string | null
          weekly_capacity_hours: number | null
        }
        Relationships: [
          {
            foreignKeyName: "time_entries_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "performance_leaderboard"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "time_entries_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      archive_entity: {
        Args: { p_entity_id: string; p_entity_type: string; p_user_id: string }
        Returns: boolean
      }
      auto_assign_delivery_user: {
        Args: { closure_id_input: string; service_ids: string[] }
        Returns: string
      }
      calculate_ai_prospect_lead_score: {
        Args: { p_prospect_id: string }
        Returns: number
      }
      calculate_client_clv: { Args: { p_client_id: string }; Returns: Json }
      calculate_it_prospect_score: {
        Args: { p_prospect_id: string }
        Returns: number
      }
      calculate_performance_status: {
        Args: { achievement: number }
        Returns: Database["public"]["Enums"]["performance_status"]
      }
      calculate_unified_intent_score: {
        Args: { p_prospect_id: string }
        Returns: Json
      }
      can_access_client: {
        Args: { p_client_id: string; p_user_id: string }
        Returns: boolean
      }
      can_access_closure: {
        Args: {
          p_closure_delivery_owner_id?: string
          p_closure_sales_exec_id: string
          p_user_id: string
        }
        Returns: boolean
      }
      can_access_lead: {
        Args: {
          p_lead_sales_exec_id: string
          p_lead_secondary_user_id?: string
          p_user_id: string
        }
        Returns: boolean
      }
      can_edit_entity: {
        Args: { p_entity_id: string; p_entity_type: string; p_user_id: string }
        Returns: boolean
      }
      can_manage_automations: {
        Args: { p_scope: string; p_scope_id?: string; p_user_id: string }
        Returns: boolean
      }
      can_view_all_data: { Args: { p_user_id: string }; Returns: boolean }
      check_ai_access: {
        Args: { p_access_type: string; p_user_id: string }
        Returns: boolean
      }
      check_call_log_edit_permission: {
        Args: { p_call_log_id: string; p_is_admin: boolean; p_user_id: string }
        Returns: Json
      }
      check_discount_approval: {
        Args: { p_discount_percent: number; p_tenant_id: string }
        Returns: {
          approver_role: string
          auto_approve: boolean
          requires_approval: boolean
          requires_justification: boolean
        }[]
      }
      check_downgrade_eligibility: {
        Args: { _target_plan: string; _tenant_id: string }
        Returns: Json
      }
      check_duplicate_lead: { Args: { mobile_number: string }; Returns: string }
      check_duplicate_prospect: {
        Args: { p_call_list_id: string; p_mobile: string }
        Returns: string
      }
      check_industry_dependencies: {
        Args: { p_industry_id: string }
        Returns: {
          entity_count: number
          entity_type: string
          sample_ids: string[]
        }[]
      }
      check_linkedin_rate_limit: {
        Args: { p_tenant_id: string; p_user_id: string }
        Returns: Json
      }
      check_plan_feature: {
        Args: { _feature_key: string; _tenant_id: string }
        Returns: boolean
      }
      check_plan_feature_access: {
        Args: { _feature_key: string; _tenant_id: string }
        Returns: boolean
      }
      check_rate_limit:
        | {
            Args: {
              _bucket_key: string
              _max_tokens?: number
              _refill_rate?: number
              _tenant_id: string
              _user_id: string
            }
            Returns: boolean
          }
        | {
            Args: {
              p_action_type: string
              p_max_requests: number
              p_user_id: string
              p_window_seconds: number
            }
            Returns: boolean
          }
      check_rate_limit_v2: {
        Args: {
          p_action_type: string
          p_identifier: string
          p_max_requests: number
          p_window_seconds: number
        }
        Returns: boolean
      }
      check_renewal_blocks: {
        Args: { p_client_id: string; p_tenant_id: string }
        Returns: Json
      }
      check_revenue_leakage: { Args: never; Returns: undefined }
      check_service_dependencies: {
        Args: { p_service_id: string }
        Returns: {
          entity_count: number
          entity_type: string
          sample_ids: string[]
        }[]
      }
      check_tenant_user_limit: { Args: { _tenant_id: string }; Returns: Json }
      check_trial_expiry_and_grace: { Args: never; Returns: undefined }
      convert_ai_prospect_to_lead: {
        Args: {
          p_business_name: string
          p_city?: string
          p_client_category?: string
          p_contact_person: string
          p_email?: string
          p_expected_amount?: number
          p_force_convert?: boolean
          p_industry_id?: string
          p_interested_services?: string[]
          p_lead_score?: number
          p_lead_source?: string
          p_mobile: string
          p_prospect_id: string
          p_remarks?: string
          p_user_id: string
        }
        Returns: Json
      }
      convert_prospect_to_lead: {
        Args: { p_prospect_id: string; p_user_id: string }
        Returns: string
      }
      create_notification: {
        Args: {
          p_message: string
          p_module_source?: string
          p_priority?: string
          p_related_entity_id?: string
          p_related_entity_type?: string
          p_tenant_id?: string
          p_title: string
          p_type: string
          p_user_id: string
        }
        Returns: undefined
      }
      current_user_tenant_id: { Args: never; Returns: string }
      decrypt_sensitive: {
        Args: { cipher_data: string; encryption_key: string }
        Returns: string
      }
      detect_duplicate_clients: {
        Args: { p_tenant_id?: string }
        Returns: {
          client_a_id: string
          client_a_name: string
          client_b_id: string
          client_b_name: string
          confidence: number
          match_reason: string
        }[]
      }
      dispatch_feature_event: {
        Args: {
          _event_type: string
          _payload?: Json
          _source_entity_id?: string
          _source_entity_type?: string
          _source_module: string
          _target_modules?: Json
          _tenant_id: string
        }
        Returns: string
      }
      encrypt_sensitive: {
        Args: { encryption_key: string; plain_text: string }
        Returns: string
      }
      expire_old_invite_tokens: { Args: never; Returns: undefined }
      expire_temporary_roles: { Args: never; Returns: undefined }
      find_lookalike_prospects: {
        Args: {
          p_limit?: number
          p_source_client_id?: string
          p_source_prospect_id?: string
        }
        Returns: {
          company_name: string
          prospect_id: string
          similarity_reasons: Json
          similarity_score: number
        }[]
      }
      get_ai_usage_status: { Args: { p_user_id: string }; Returns: Json }
      get_compliance_audit_logs: {
        Args: {
          p_action_type?: string
          p_category?: string
          p_from_date?: string
          p_limit?: number
          p_offset?: number
          p_to_date?: string
          p_user_filter?: string
        }
        Returns: {
          action_category: string
          action_type: string
          created_at: string
          description: string
          id: string
          ip_address: string
          metadata: Json
          tenant_id: string
          user_agent: string
          user_email: string
          user_id: string
          user_name: string
        }[]
      }
      get_current_tenant_id: { Args: never; Returns: string }
      get_feature_usage_current: {
        Args: { _feature_key: string; _period?: string; _tenant_id: string }
        Returns: number
      }
      get_my_app_role: { Args: never; Returns: string }
      get_my_tenant_id: { Args: never; Returns: string }
      get_next_sales_executive: { Args: never; Returns: string }
      get_or_create_entity_chat: {
        Args: {
          p_creator_id: string
          p_entity_id: string
          p_entity_name: string
          p_entity_type: string
          p_participant_ids?: string[]
        }
        Returns: string
      }
      get_plan_feature_limit: {
        Args: { _feature_key: string; _tenant_id: string }
        Returns: number
      }
      get_report_activity_summary: { Args: never; Returns: Json }
      get_report_automations_summary: { Args: never; Returns: Json }
      get_report_client_health_summary: { Args: never; Returns: Json }
      get_report_communications_summary: { Args: never; Returns: Json }
      get_report_incentives_summary: { Args: never; Returns: Json }
      get_report_projects_summary: { Args: never; Returns: Json }
      get_report_security_summary: { Args: never; Returns: Json }
      get_report_tasks_summary: { Args: never; Returns: Json }
      get_report_top_performers: {
        Args: { p_days?: number }
        Returns: {
          closed_leads: number
          conv_rate: number
          full_name: string
          total_leads: number
          total_revenue: number
          user_id: string
        }[]
      }
      get_tenant_data_counts: { Args: { p_tenant_id?: string }; Returns: Json }
      get_user_branch_id: { Args: { p_user_id?: string }; Returns: string }
      get_user_department_id: { Args: { p_user_id?: string }; Returns: string }
      get_user_effective_role: { Args: { p_user_id: string }; Returns: string }
      get_user_role: {
        Args: { _user_id: string }
        Returns: Database["public"]["Enums"]["app_role"]
      }
      get_user_team_id: { Args: { _user_id?: string }; Returns: string }
      get_user_tenant_id:
        | { Args: never; Returns: string }
        | { Args: { p_user_id: string }; Returns: string }
      has_ai_access: {
        Args: { p_ai_module: string; p_user_id: string }
        Returns: boolean
      }
      has_feature_permission: {
        Args: { p_action: string; p_feature_key: string; p_user_id: string }
        Returns: boolean
      }
      has_module_access: {
        Args: { p_module_key: string; p_user_id: string }
        Returns: boolean
      }
      has_project_access: {
        Args: { _project_id: string; _user_id: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      has_tenant_access: {
        Args: { p_tenant_id: string; p_user_id: string }
        Returns: boolean
      }
      increment_ai_usage: { Args: { p_user_id: string }; Returns: boolean }
      is_assigned_to_project: {
        Args: { p_project_id: string; p_user_id: string }
        Returns: boolean
      }
      is_branch_manager_role: { Args: { p_user_id: string }; Returns: boolean }
      is_chat_participant: {
        Args: { _room_id: string; _user_id: string }
        Returns: boolean
      }
      is_chat_room_admin: {
        Args: { _room_id: string; _user_id: string }
        Returns: boolean
      }
      is_field_visible: {
        Args: { p_entity_type: string; p_field_key: string; p_user_id: string }
        Returns: boolean
      }
      is_manager_role: { Args: { _user_id: string }; Returns: boolean }
      is_project_manager: {
        Args: { _project_id: string; _user_id: string }
        Returns: boolean
      }
      is_project_member: {
        Args: { _project_id: string; _user_id: string }
        Returns: boolean
      }
      is_prospect_assignee: {
        Args: { _prospect_id: string; _user_id: string }
        Returns: boolean
      }
      is_super_admin: { Args: { p_user_id: string }; Returns: boolean }
      is_task_assignee: {
        Args: { _task_id: string; _user_id: string }
        Returns: boolean
      }
      is_team_lead: {
        Args: { _team_id: string; _user_id: string }
        Returns: boolean
      }
      is_team_member: {
        Args: { _team_id: string; _user_id: string }
        Returns: boolean
      }
      is_tenant_member: {
        Args: { _tenant_id: string; _user_id: string }
        Returns: boolean
      }
      is_tenant_owner: {
        Args: { _tenant_id: string; _user_id: string }
        Returns: boolean
      }
      log_chat_action: {
        Args: {
          p_action_type: string
          p_details?: Json
          p_message_id: string
          p_room_id: string
        }
        Returns: string
      }
      log_tenant_event: {
        Args: {
          p_action: string
          p_entity_id?: string
          p_entity_type?: string
          p_new_values?: Json
          p_old_values?: Json
          p_tenant_id: string
        }
        Returns: string
      }
      migrate_support_tickets_to_work_items: { Args: never; Returns: undefined }
      migrate_tasks_to_work_items: { Args: never; Returns: undefined }
      parse_ai_search_query: { Args: { p_query: string }; Returns: Json }
      process_work_item_escalation: {
        Args: { p_work_item_id: string }
        Returns: Json
      }
      reset_automation_daily_counts: { Args: never; Returns: undefined }
      resolve_role_inheritance: {
        Args: { _role_key: string; _tenant_id: string }
        Returns: string[]
      }
      run_data_integrity_check: {
        Args: never
        Returns: {
          affected_count: number
          check_name: string
          details: string
          status: string
        }[]
      }
      tenant_has_addon: {
        Args: { _addon_key: string; _tenant_id: string }
        Returns: boolean
      }
      tenant_has_feature: {
        Args: { p_feature_key: string; p_tenant_id: string }
        Returns: boolean
      }
      update_last_active: { Args: never; Returns: undefined }
      update_overdue_tasks: { Args: never; Returns: undefined }
    }
    Enums: {
      ai_insight_status:
        | "generated"
        | "viewed"
        | "actioned"
        | "dismissed"
        | "overridden"
      ai_insight_type:
        | "sales_performance"
        | "service_profitability"
        | "weekly_summary"
        | "pipeline_risk"
        | "exit_risk"
        | "general"
      ai_prospect_status:
        | "new"
        | "enriching"
        | "enriched"
        | "contacted"
        | "qualified"
        | "converted"
        | "disqualified"
        | "stale"
      alert_severity: "critical" | "high" | "medium" | "low" | "info"
      alert_status_it: "active" | "acknowledged" | "resolved" | "auto_resolved"
      allocation_type: "client" | "employee"
      amc_status: "active" | "expired" | "pending_renewal" | "cancelled"
      app_role:
        | "admin"
        | "sales_executive"
        | "delivery"
        | "branch_manager"
        | "client"
        | "super_admin"
        | "founder"
        | "accounts"
        | "lead_partner"
        | "tenant_admin"
        | "sales_manager"
        | "delivery_manager"
        | "lead_generator"
        | "project_manager"
        | "technical_engineer"
        | "finance"
        | "digital_marketing"
        | "support_itsm"
        | "hr_executive"
        | "purchase_manager"
        | "purchase_executive"
        | "finance_manager"
        | "accounts_executive"
        | "operations_manager"
        | "operations_executive"
        | "marketing_manager"
      approval_status: "pending" | "approved" | "rejected"
      asset_category:
        | "desktop"
        | "laptop"
        | "server"
        | "network_device"
        | "software"
        | "peripheral"
        | "mobile"
        | "other"
      asset_condition: "new" | "good" | "fair" | "poor" | "damaged"
      asset_status:
        | "available"
        | "allocated"
        | "under_maintenance"
        | "retired"
        | "disposed"
        | "lost"
      backup_status: "pending" | "in_progress" | "completed" | "failed"
      backup_type: "manual" | "scheduled"
      badge_type:
        | "top_closer"
        | "consistency_star"
        | "team_player"
        | "milestone"
        | "custom"
      billing_interval: "monthly" | "yearly"
      business_pod: "india" | "global"
      button_style: "rounded" | "sharp"
      call_conversion_status:
        | "pending"
        | "converted_to_lead"
        | "converted_to_deal"
        | "no_conversion"
      call_list_priority: "low" | "medium" | "high" | "urgent"
      call_outcome:
        | "not_reachable"
        | "busy"
        | "call_back"
        | "interested"
        | "not_interested"
        | "already_client"
      call_status:
        | "new"
        | "not_connected"
        | "contacted"
        | "interested"
        | "not_interested"
        | "qualified"
        | "follow_up"
        | "proposal_sent"
        | "negotiation"
        | "won"
        | "lost"
        | "customer_not_responding"
        | "requirement_discussion"
        | "proposal_required"
        | "converted_to_deal"
      call_type: "cold_call" | "follow_up" | "reference"
      card_style: "flat" | "elevated"
      clear_scope: "transactional" | "full_reset"
      client_category:
        | "local_service"
        | "clinic"
        | "real_estate"
        | "restaurant"
        | "coaching"
        | "manufacturer"
      custom_field_type:
        | "text"
        | "number"
        | "dropdown"
        | "date"
        | "currency"
        | "boolean"
        | "textarea"
        | "email"
        | "phone"
      customizable_entity:
        | "lead"
        | "closure"
        | "daily_call_log"
        | "performance_target"
        | "performance_review"
        | "incentive"
      dashboard_layout: "dense" | "visual"
      deal_status_enum:
        | "open"
        | "negotiation"
        | "closed_won"
        | "closed_lost"
        | "on_hold"
      density_mode: "compact" | "comfortable"
      email_queue_status:
        | "queued"
        | "processing"
        | "sent"
        | "failed"
        | "cancelled"
      employee_status: "active" | "pip" | "exit" | "inactive"
      enrichment_status:
        | "pending"
        | "in_progress"
        | "completed"
        | "failed"
        | "stale"
      entity_status: "active" | "archived" | "locked" | "sync_failed"
      font_size: "small" | "medium" | "large"
      incentive_payout_status: "calculated" | "approved" | "paid"
      incentive_period_type: "monthly" | "quarterly" | "yearly"
      incentive_status_enum:
        | "locked"
        | "unlocked"
        | "approved"
        | "paid"
        | "disputed"
      integrity_check_status: "passed" | "failed" | "warning"
      intent_level: "low" | "medium" | "high"
      intent_type:
        | "hiring"
        | "tech_adoption"
        | "expansion"
        | "cost_saving"
        | "vendor_change"
        | "funding"
        | "general"
        | "cloud_devops"
        | "cybersecurity"
        | "it_manager_hiring"
        | "office_expansion"
        | "tech_migration"
      itil_severity: "sev_1" | "sev_2" | "sev_3" | "sev_4"
      lead_classification: "cold" | "warm" | "hot"
      lead_source:
        | "google_ads"
        | "meta"
        | "telecalling"
        | "whatsapp"
        | "referral"
        | "linkedin"
        | "website"
        | "custom_api"
        | "calling"
      maintenance_type: "preventive" | "corrective" | "emergency" | "upgrade"
      monitor_status: "healthy" | "warning" | "critical" | "offline" | "unknown"
      notification_type:
        | "deal_closed"
        | "payment_received"
        | "website_live"
        | "sla_warning"
        | "sla_breach"
        | "wrong_commitment"
        | "target_met"
        | "task_assigned"
        | "task_updated"
        | "task_overdue"
        | "task_comment"
        | "task_deadline"
        | "lead_assigned"
        | "deal_updated"
        | "purchase_approved"
        | "hr_update"
        | "invoice_update"
        | "reminder"
        | "general"
      payment_mode: "upi" | "bank" | "cash"
      payment_status: "pending" | "received" | "partial" | "paid"
      performance_status: "green" | "amber" | "red"
      pip_status: "active" | "completed" | "extended" | "exit_approved"
      project_access_level: "view" | "edit" | "manage"
      project_billable_type: "fixed" | "time_and_material"
      project_status:
        | "draft"
        | "active"
        | "on_hold"
        | "at_risk"
        | "delayed"
        | "completed"
        | "cancelled"
      prospect_data_source:
        | "manual_import"
        | "web_search"
        | "api_enrichment"
        | "ai_discovery"
        | "crm_lead"
      prospect_source:
        | "excel_upload"
        | "manual"
        | "campaign"
        | "api"
        | "ai_auto_discovery"
        | "chrome_extension"
        | "csv_upload"
      prospect_status:
        | "not_called"
        | "call_attempted"
        | "connected"
        | "not_reachable"
        | "interested"
        | "not_interested"
        | "callback_scheduled"
        | "converted_to_lead"
        | "do_not_call"
        | "contacted"
        | "mail_sent"
        | "follow_up_required"
        | "meeting_scheduled"
        | "proposal_sent"
        | "requirement_received"
        | "nurturing"
      quotation_approval_status:
        | "draft"
        | "pending_approval"
        | "approved"
        | "rejected"
        | "sent_to_client"
        | "revised"
        | "expired"
        | "converted"
      quotation_status:
        | "draft"
        | "sent"
        | "revised"
        | "approved"
        | "rejected"
        | "expired"
        | "pending_approval"
        | "in_review"
        | "sent_to_client"
      rca_category: "process" | "technology" | "people" | "external"
      reference_type:
        | "existing_client"
        | "employee"
        | "channel_partner"
        | "vendor"
        | "friend_personal"
        | "marketing_campaign"
        | "other"
      research_depth: "quick" | "deep"
      research_job_status: "queued" | "processing" | "completed" | "failed"
      restore_mode: "full" | "partial"
      sequence_status: "active" | "paused" | "completed" | "stopped"
      service_status_tag: "kill" | "scale" | "maintain"
      service_visit_status:
        | "scheduled"
        | "in_progress"
        | "completed"
        | "cancelled"
        | "missed"
      sidebar_mode: "compact" | "expanded"
      sla_risk_level: "on_track" | "at_risk" | "breached"
      sla_status: "pending" | "on_time" | "delayed"
      sprint_status: "planned" | "active" | "completed"
      story_status: "todo" | "in_progress" | "review" | "done"
      target_level: "person" | "service" | "pod"
      target_type:
        | "revenue"
        | "leads"
        | "closures"
        | "pipeline_value"
        | "mrr"
        | "renewals"
        | "lead_generation"
        | "mql"
        | "conversion_rate"
        | "campaign_leads"
        | "cost_per_lead"
      task_priority: "low" | "medium" | "high" | "urgent"
      task_status: "open" | "in_progress" | "done" | "overdue" | "cancelled"
      team_distribution_type: "equal" | "performance_weighted" | "custom"
      template_type:
        | "deal_closed"
        | "payment_received"
        | "website_live"
        | "interested_followup"
        | "visit_reminder_engineer"
        | "visit_reminder_client"
        | "visit_started"
        | "visit_completed"
        | "introduction"
        | "follow_up"
        | "proposal"
        | "meeting_request"
        | "second_follow_up"
        | "demo_offer"
        | "re_engagement"
        | "service_pitch"
        | "closing_push"
        | "thank_you"
        | "post_meeting"
      tenant_plan:
        | "free"
        | "starter"
        | "professional"
        | "enterprise"
        | "trial"
        | "growth"
      tenant_status:
        | "active"
        | "suspended"
        | "trial"
        | "churned"
        | "past_due"
        | "locked"
        | "cancelled"
      theme_mode: "light" | "dark" | "system"
      ticket_priority: "low" | "medium" | "high" | "critical"
      ticket_status:
        | "open"
        | "in_progress"
        | "waiting_customer"
        | "resolved"
        | "closed"
      work_item_priority: "low" | "medium" | "high" | "critical"
      work_item_status:
        | "open"
        | "in_progress"
        | "waiting"
        | "escalated"
        | "completed"
        | "cancelled"
      work_item_type:
        | "support_issue"
        | "delivery_task"
        | "sla_milestone"
        | "client_request"
        | "internal_followup"
      workflow_execution_status:
        | "running"
        | "completed"
        | "failed"
        | "cancelled"
      workflow_status: "draft" | "active" | "paused" | "archived"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      ai_insight_status: [
        "generated",
        "viewed",
        "actioned",
        "dismissed",
        "overridden",
      ],
      ai_insight_type: [
        "sales_performance",
        "service_profitability",
        "weekly_summary",
        "pipeline_risk",
        "exit_risk",
        "general",
      ],
      ai_prospect_status: [
        "new",
        "enriching",
        "enriched",
        "contacted",
        "qualified",
        "converted",
        "disqualified",
        "stale",
      ],
      alert_severity: ["critical", "high", "medium", "low", "info"],
      alert_status_it: ["active", "acknowledged", "resolved", "auto_resolved"],
      allocation_type: ["client", "employee"],
      amc_status: ["active", "expired", "pending_renewal", "cancelled"],
      app_role: [
        "admin",
        "sales_executive",
        "delivery",
        "branch_manager",
        "client",
        "super_admin",
        "founder",
        "accounts",
        "lead_partner",
        "tenant_admin",
        "sales_manager",
        "delivery_manager",
        "lead_generator",
        "project_manager",
        "technical_engineer",
        "finance",
        "digital_marketing",
        "support_itsm",
        "hr_executive",
        "purchase_manager",
        "purchase_executive",
        "finance_manager",
        "accounts_executive",
        "operations_manager",
        "operations_executive",
        "marketing_manager",
      ],
      approval_status: ["pending", "approved", "rejected"],
      asset_category: [
        "desktop",
        "laptop",
        "server",
        "network_device",
        "software",
        "peripheral",
        "mobile",
        "other",
      ],
      asset_condition: ["new", "good", "fair", "poor", "damaged"],
      asset_status: [
        "available",
        "allocated",
        "under_maintenance",
        "retired",
        "disposed",
        "lost",
      ],
      backup_status: ["pending", "in_progress", "completed", "failed"],
      backup_type: ["manual", "scheduled"],
      badge_type: [
        "top_closer",
        "consistency_star",
        "team_player",
        "milestone",
        "custom",
      ],
      billing_interval: ["monthly", "yearly"],
      business_pod: ["india", "global"],
      button_style: ["rounded", "sharp"],
      call_conversion_status: [
        "pending",
        "converted_to_lead",
        "converted_to_deal",
        "no_conversion",
      ],
      call_list_priority: ["low", "medium", "high", "urgent"],
      call_outcome: [
        "not_reachable",
        "busy",
        "call_back",
        "interested",
        "not_interested",
        "already_client",
      ],
      call_status: [
        "new",
        "not_connected",
        "contacted",
        "interested",
        "not_interested",
        "qualified",
        "follow_up",
        "proposal_sent",
        "negotiation",
        "won",
        "lost",
        "customer_not_responding",
        "requirement_discussion",
        "proposal_required",
        "converted_to_deal",
      ],
      call_type: ["cold_call", "follow_up", "reference"],
      card_style: ["flat", "elevated"],
      clear_scope: ["transactional", "full_reset"],
      client_category: [
        "local_service",
        "clinic",
        "real_estate",
        "restaurant",
        "coaching",
        "manufacturer",
      ],
      custom_field_type: [
        "text",
        "number",
        "dropdown",
        "date",
        "currency",
        "boolean",
        "textarea",
        "email",
        "phone",
      ],
      customizable_entity: [
        "lead",
        "closure",
        "daily_call_log",
        "performance_target",
        "performance_review",
        "incentive",
      ],
      dashboard_layout: ["dense", "visual"],
      deal_status_enum: [
        "open",
        "negotiation",
        "closed_won",
        "closed_lost",
        "on_hold",
      ],
      density_mode: ["compact", "comfortable"],
      email_queue_status: [
        "queued",
        "processing",
        "sent",
        "failed",
        "cancelled",
      ],
      employee_status: ["active", "pip", "exit", "inactive"],
      enrichment_status: [
        "pending",
        "in_progress",
        "completed",
        "failed",
        "stale",
      ],
      entity_status: ["active", "archived", "locked", "sync_failed"],
      font_size: ["small", "medium", "large"],
      incentive_payout_status: ["calculated", "approved", "paid"],
      incentive_period_type: ["monthly", "quarterly", "yearly"],
      incentive_status_enum: [
        "locked",
        "unlocked",
        "approved",
        "paid",
        "disputed",
      ],
      integrity_check_status: ["passed", "failed", "warning"],
      intent_level: ["low", "medium", "high"],
      intent_type: [
        "hiring",
        "tech_adoption",
        "expansion",
        "cost_saving",
        "vendor_change",
        "funding",
        "general",
        "cloud_devops",
        "cybersecurity",
        "it_manager_hiring",
        "office_expansion",
        "tech_migration",
      ],
      itil_severity: ["sev_1", "sev_2", "sev_3", "sev_4"],
      lead_classification: ["cold", "warm", "hot"],
      lead_source: [
        "google_ads",
        "meta",
        "telecalling",
        "whatsapp",
        "referral",
        "linkedin",
        "website",
        "custom_api",
        "calling",
      ],
      maintenance_type: ["preventive", "corrective", "emergency", "upgrade"],
      monitor_status: ["healthy", "warning", "critical", "offline", "unknown"],
      notification_type: [
        "deal_closed",
        "payment_received",
        "website_live",
        "sla_warning",
        "sla_breach",
        "wrong_commitment",
        "target_met",
        "task_assigned",
        "task_updated",
        "task_overdue",
        "task_comment",
        "task_deadline",
        "lead_assigned",
        "deal_updated",
        "purchase_approved",
        "hr_update",
        "invoice_update",
        "reminder",
        "general",
      ],
      payment_mode: ["upi", "bank", "cash"],
      payment_status: ["pending", "received", "partial", "paid"],
      performance_status: ["green", "amber", "red"],
      pip_status: ["active", "completed", "extended", "exit_approved"],
      project_access_level: ["view", "edit", "manage"],
      project_billable_type: ["fixed", "time_and_material"],
      project_status: [
        "draft",
        "active",
        "on_hold",
        "at_risk",
        "delayed",
        "completed",
        "cancelled",
      ],
      prospect_data_source: [
        "manual_import",
        "web_search",
        "api_enrichment",
        "ai_discovery",
        "crm_lead",
      ],
      prospect_source: [
        "excel_upload",
        "manual",
        "campaign",
        "api",
        "ai_auto_discovery",
        "chrome_extension",
        "csv_upload",
      ],
      prospect_status: [
        "not_called",
        "call_attempted",
        "connected",
        "not_reachable",
        "interested",
        "not_interested",
        "callback_scheduled",
        "converted_to_lead",
        "do_not_call",
        "contacted",
        "mail_sent",
        "follow_up_required",
        "meeting_scheduled",
        "proposal_sent",
        "requirement_received",
        "nurturing",
      ],
      quotation_approval_status: [
        "draft",
        "pending_approval",
        "approved",
        "rejected",
        "sent_to_client",
        "revised",
        "expired",
        "converted",
      ],
      quotation_status: [
        "draft",
        "sent",
        "revised",
        "approved",
        "rejected",
        "expired",
        "pending_approval",
        "in_review",
        "sent_to_client",
      ],
      rca_category: ["process", "technology", "people", "external"],
      reference_type: [
        "existing_client",
        "employee",
        "channel_partner",
        "vendor",
        "friend_personal",
        "marketing_campaign",
        "other",
      ],
      research_depth: ["quick", "deep"],
      research_job_status: ["queued", "processing", "completed", "failed"],
      restore_mode: ["full", "partial"],
      sequence_status: ["active", "paused", "completed", "stopped"],
      service_status_tag: ["kill", "scale", "maintain"],
      service_visit_status: [
        "scheduled",
        "in_progress",
        "completed",
        "cancelled",
        "missed",
      ],
      sidebar_mode: ["compact", "expanded"],
      sla_risk_level: ["on_track", "at_risk", "breached"],
      sla_status: ["pending", "on_time", "delayed"],
      sprint_status: ["planned", "active", "completed"],
      story_status: ["todo", "in_progress", "review", "done"],
      target_level: ["person", "service", "pod"],
      target_type: [
        "revenue",
        "leads",
        "closures",
        "pipeline_value",
        "mrr",
        "renewals",
        "lead_generation",
        "mql",
        "conversion_rate",
        "campaign_leads",
        "cost_per_lead",
      ],
      task_priority: ["low", "medium", "high", "urgent"],
      task_status: ["open", "in_progress", "done", "overdue", "cancelled"],
      team_distribution_type: ["equal", "performance_weighted", "custom"],
      template_type: [
        "deal_closed",
        "payment_received",
        "website_live",
        "interested_followup",
        "visit_reminder_engineer",
        "visit_reminder_client",
        "visit_started",
        "visit_completed",
        "introduction",
        "follow_up",
        "proposal",
        "meeting_request",
        "second_follow_up",
        "demo_offer",
        "re_engagement",
        "service_pitch",
        "closing_push",
        "thank_you",
        "post_meeting",
      ],
      tenant_plan: [
        "free",
        "starter",
        "professional",
        "enterprise",
        "trial",
        "growth",
      ],
      tenant_status: [
        "active",
        "suspended",
        "trial",
        "churned",
        "past_due",
        "locked",
        "cancelled",
      ],
      theme_mode: ["light", "dark", "system"],
      ticket_priority: ["low", "medium", "high", "critical"],
      ticket_status: [
        "open",
        "in_progress",
        "waiting_customer",
        "resolved",
        "closed",
      ],
      work_item_priority: ["low", "medium", "high", "critical"],
      work_item_status: [
        "open",
        "in_progress",
        "waiting",
        "escalated",
        "completed",
        "cancelled",
      ],
      work_item_type: [
        "support_issue",
        "delivery_task",
        "sla_milestone",
        "client_request",
        "internal_followup",
      ],
      workflow_execution_status: [
        "running",
        "completed",
        "failed",
        "cancelled",
      ],
      workflow_status: ["draft", "active", "paused", "archived"],
    },
  },
} as const
