import React from 'react';
import { useFieldPermissions } from '@/hooks/useFieldPermissions';

interface FieldGuardProps {
  entityType: 'lead' | 'closure';
  fieldKey: string;
  mode?: 'view' | 'edit';
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

/**
 * Conditionally renders field content based on field-level permissions.
 * - mode='view': checks canViewField
 * - mode='edit': checks canEditField, falls back to read-only view
 */
const FieldGuard: React.FC<FieldGuardProps> = ({
  entityType,
  fieldKey,
  mode = 'view',
  children,
  fallback = null,
}) => {
  const { canViewField, canEditField, isFieldHidden } = useFieldPermissions(entityType);

  if (isFieldHidden(fieldKey)) return null;

  if (mode === 'view' && !canViewField(fieldKey)) return <>{fallback}</>;
  if (mode === 'edit' && !canEditField(fieldKey)) {
    // Show read-only version or fallback
    return <>{fallback || <div className="opacity-50 pointer-events-none">{children}</div>}</>;
  }

  return <>{children}</>;
};

export default FieldGuard;
