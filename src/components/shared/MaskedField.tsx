import React from 'react';
import { useDataMasking } from '@/hooks/useDataMasking';

interface MaskedFieldProps {
  entityType: string;
  fieldKey: string;
  value: string | null | undefined;
  className?: string;
}

/**
 * Renders a field value with automatic masking based on tenant rules and user role.
 * Admins and exempt roles see the real value; others see masked data.
 */
const MaskedField: React.FC<MaskedFieldProps> = ({ entityType, fieldKey, value, className }) => {
  const { maskValue, isMasked } = useDataMasking(entityType);
  const displayValue = maskValue(fieldKey, value, entityType);

  return (
    <span className={`${className || ''} ${isMasked(fieldKey, entityType) ? 'select-none' : ''}`}>
      {displayValue}
    </span>
  );
};

export default MaskedField;
