import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface FieldPermission {
  id: string;
  field_definition_id: string;
  role: string;
  can_view: boolean;
  can_edit: boolean;
  is_hidden: boolean;
}

interface FieldDefinition {
  id: string;
  entity_type: string;
  field_key: string;
  field_label: string;
  field_type: string;
  is_required: boolean;
  is_active: boolean;
  dropdown_options: any[] | null;
  default_value: string | null;
  help_text: string | null;
  display_order: number;
  validation_rules: Record<string, any> | null;
}

export const useFieldPermissions = (entityType: 'lead' | 'closure') => {
  const { user, role } = useAuth();

  const { data: fieldDefinitions = [] } = useQuery({
    queryKey: ['custom-field-definitions', entityType],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('custom_field_definitions')
        .select('*')
        .eq('entity_type', entityType)
        .eq('is_active', true)
        .order('display_order');

      if (error) throw error;
      return data as FieldDefinition[];
    },
    enabled: !!user,
  });

  const { data: permissions = [] } = useQuery({
    queryKey: ['field-permissions', entityType, role],
    queryFn: async () => {
      if (!role) return [];
      
      const fieldIds = fieldDefinitions.map(f => f.id);
      if (fieldIds.length === 0) return [];

      const { data, error } = await supabase
        .from('field_permissions')
        .select('*')
        .eq('role', role as any)
        .in('field_definition_id', fieldIds);

      if (error) throw error;
      return data as FieldPermission[];
    },
    enabled: !!role && fieldDefinitions.length > 0,
  });

  const permissionMap = useMemo(() => {
    const map: Record<string, { canView: boolean; canEdit: boolean; isHidden: boolean }> = {};
    
    // Default: all fields visible and editable for admins
    fieldDefinitions.forEach(field => {
      const permission = permissions.find(p => p.field_definition_id === field.id);
      
      if (role === 'admin') {
        map[field.field_key] = { canView: true, canEdit: true, isHidden: false };
      } else if (permission) {
        map[field.field_key] = {
          canView: permission.can_view,
          canEdit: permission.can_edit,
          isHidden: permission.is_hidden,
        };
      } else {
        // Default permissions for non-admin without explicit permission
        map[field.field_key] = { canView: true, canEdit: true, isHidden: false };
      }
    });
    
    return map;
  }, [fieldDefinitions, permissions, role]);

  const visibleFields = useMemo(() => {
    return fieldDefinitions.filter(field => {
      const perm = permissionMap[field.field_key];
      return perm && perm.canView && !perm.isHidden;
    });
  }, [fieldDefinitions, permissionMap]);

  const editableFields = useMemo(() => {
    return fieldDefinitions.filter(field => {
      const perm = permissionMap[field.field_key];
      return perm && perm.canEdit;
    });
  }, [fieldDefinitions, permissionMap]);

  const canViewField = (fieldKey: string): boolean => {
    const perm = permissionMap[fieldKey];
    return perm ? perm.canView && !perm.isHidden : true;
  };

  const canEditField = (fieldKey: string): boolean => {
    const perm = permissionMap[fieldKey];
    return perm ? perm.canEdit : true;
  };

  const isFieldHidden = (fieldKey: string): boolean => {
    const perm = permissionMap[fieldKey];
    return perm ? perm.isHidden : false;
  };

  return {
    fieldDefinitions,
    visibleFields,
    editableFields,
    permissionMap,
    canViewField,
    canEditField,
    isFieldHidden,
  };
};
