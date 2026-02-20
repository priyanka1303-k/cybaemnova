import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { AppRole } from '@/types/crm';

export type CustomFieldType = 'text' | 'number' | 'dropdown' | 'date' | 'currency' | 'boolean' | 'textarea' | 'email' | 'phone';
export type CustomizableEntity = 'lead' | 'closure' | 'daily_call_log' | 'performance_target' | 'performance_review' | 'incentive';

export interface CustomFieldDefinition {
  id: string;
  entity_type: CustomizableEntity;
  field_key: string;
  field_label: string;
  field_type: CustomFieldType;
  is_required: boolean;
  is_active: boolean;
  default_value: string | null;
  validation_rules: Record<string, unknown> | null;
  dropdown_options: string[] | null;
  display_order: number;
  help_text: string | null;
  created_at: string;
}

export interface FieldPermission {
  id: string;
  field_definition_id: string;
  role: AppRole;
  can_view: boolean;
  can_edit: boolean;
  is_hidden: boolean;
}

export const useCustomFields = (entityType?: CustomizableEntity) => {
  const queryClient = useQueryClient();

  const { data: fields = [], isLoading } = useQuery({
    queryKey: ['custom-fields', entityType],
    queryFn: async () => {
      let query = supabase
        .from('custom_field_definitions')
        .select('*')
        .eq('is_active', true)
        .order('display_order');

      if (entityType) {
        query = query.eq('entity_type', entityType);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as CustomFieldDefinition[];
    },
  });

  const createField = useMutation({
    mutationFn: async (data: Omit<CustomFieldDefinition, 'id' | 'created_at'>) => {
      const { data: { user } } = await supabase.auth.getUser();
      const { error } = await supabase
        .from('custom_field_definitions')
        .insert([{
          entity_type: data.entity_type,
          field_key: data.field_key,
          field_label: data.field_label,
          field_type: data.field_type,
          is_required: data.is_required,
          is_active: data.is_active,
          default_value: data.default_value,
          display_order: data.display_order,
          help_text: data.help_text,
          dropdown_options: data.dropdown_options,
          created_by: user?.id,
        }]);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['custom-fields'] });
      toast.success('Field created');
    },
    onError: (error) => {
      toast.error('Failed to create field: ' + error.message);
    },
  });

  const updateField = useMutation({
    mutationFn: async (data: { id: string } & Partial<Omit<CustomFieldDefinition, 'validation_rules'>>) => {
      const { id, ...updates } = data;
      const { error } = await supabase
        .from('custom_field_definitions')
        .update(updates)
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['custom-fields'] });
      toast.success('Field updated');
    },
    onError: (error) => {
      toast.error('Failed to update field: ' + error.message);
    },
  });

  const deleteField = useMutation({
    mutationFn: async (id: string) => {
      // Soft delete by setting is_active to false
      const { error } = await supabase
        .from('custom_field_definitions')
        .update({ is_active: false })
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['custom-fields'] });
      toast.success('Field removed');
    },
    onError: (error) => {
      toast.error('Failed to remove field: ' + error.message);
    },
  });

  return {
    fields,
    isLoading,
    createField,
    updateField,
    deleteField,
  };
};

export const useFieldPermissions = (fieldId?: string) => {
  const queryClient = useQueryClient();

  const { data: permissions = [], isLoading } = useQuery({
    queryKey: ['field-permissions', fieldId],
    queryFn: async () => {
      let query = supabase.from('field_permissions').select('*');

      if (fieldId) {
        query = query.eq('field_definition_id', fieldId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as FieldPermission[];
    },
    enabled: !!fieldId || fieldId === undefined,
  });

  const updatePermission = useMutation({
    mutationFn: async (data: { field_definition_id: string; role: AppRole; can_view: boolean; can_edit: boolean; is_hidden: boolean }) => {
      const { error } = await supabase
        .from('field_permissions')
        .upsert(data as any, { onConflict: 'field_definition_id,role' });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['field-permissions'] });
      toast.success('Permissions updated');
    },
    onError: (error) => {
      toast.error('Failed to update permissions: ' + error.message);
    },
  });

  return { permissions, isLoading, updatePermission };
};

export const useCustomFieldValues = (entityType: CustomizableEntity, entityId: string) => {
  const queryClient = useQueryClient();

  const { data: values = [], isLoading } = useQuery({
    queryKey: ['custom-field-values', entityType, entityId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('custom_field_values')
        .select('*, custom_field_definitions(*)')
        .eq('entity_type', entityType)
        .eq('entity_id', entityId);

      if (error) throw error;
      return data;
    },
    enabled: !!entityId,
  });

  const saveValue = useMutation({
    mutationFn: async (data: { field_definition_id: string; field_value: string }) => {
      const { error } = await supabase
        .from('custom_field_values')
        .upsert({
          ...data,
          entity_type: entityType,
          entity_id: entityId,
        }, { onConflict: 'field_definition_id,entity_id' });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['custom-field-values', entityType, entityId] });
    },
  });

  return { values, isLoading, saveValue };
};

export const FIELD_TYPE_LABELS: Record<CustomFieldType, string> = {
  text: 'Text',
  number: 'Number',
  dropdown: 'Dropdown',
  date: 'Date',
  currency: 'Currency',
  boolean: 'Yes/No',
  textarea: 'Long Text',
  email: 'Email',
  phone: 'Phone',
};

export const ENTITY_TYPE_LABELS: Record<CustomizableEntity, string> = {
  lead: 'Leads',
  closure: 'Deals',
  daily_call_log: 'Calling Tracker',
  performance_target: 'Targets',
  performance_review: 'Performance Reviews',
  incentive: 'Incentives',
};
