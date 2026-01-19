import React from 'react';
import { FormField, FormItem, FormLabel, FormControl, FormMessage, FormDescription } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { UseFormReturn } from 'react-hook-form';

interface FieldDefinition {
  id: string;
  field_key: string;
  field_label: string;
  field_type: string;
  is_required: boolean;
  dropdown_options: any[] | null;
  default_value: string | null;
  help_text: string | null;
}

interface CustomFieldRendererProps {
  field: FieldDefinition;
  form: UseFormReturn<any>;
  disabled?: boolean;
}

export const CustomFieldRenderer: React.FC<CustomFieldRendererProps> = ({
  field,
  form,
  disabled = false,
}) => {
  const fieldName = `custom_fields.${field.field_key}`;

  const renderFieldControl = () => {
    switch (field.field_type) {
      case 'text':
        return (
          <FormField
            control={form.control}
            name={fieldName}
            render={({ field: formField }) => (
              <FormItem>
                <FormLabel>
                  {field.field_label}
                  {field.is_required && <span className="text-destructive ml-1">*</span>}
                </FormLabel>
                <FormControl>
                  <Input
                    {...formField}
                    disabled={disabled}
                    placeholder={`Enter ${field.field_label.toLowerCase()}`}
                  />
                </FormControl>
                {field.help_text && <FormDescription>{field.help_text}</FormDescription>}
                <FormMessage />
              </FormItem>
            )}
          />
        );

      case 'number':
        return (
          <FormField
            control={form.control}
            name={fieldName}
            render={({ field: formField }) => (
              <FormItem>
                <FormLabel>
                  {field.field_label}
                  {field.is_required && <span className="text-destructive ml-1">*</span>}
                </FormLabel>
                <FormControl>
                  <Input
                    {...formField}
                    type="number"
                    disabled={disabled}
                    onChange={e => formField.onChange(e.target.valueAsNumber || '')}
                  />
                </FormControl>
                {field.help_text && <FormDescription>{field.help_text}</FormDescription>}
                <FormMessage />
              </FormItem>
            )}
          />
        );

      case 'textarea':
        return (
          <FormField
            control={form.control}
            name={fieldName}
            render={({ field: formField }) => (
              <FormItem>
                <FormLabel>
                  {field.field_label}
                  {field.is_required && <span className="text-destructive ml-1">*</span>}
                </FormLabel>
                <FormControl>
                  <Textarea
                    {...formField}
                    disabled={disabled}
                    placeholder={`Enter ${field.field_label.toLowerCase()}`}
                  />
                </FormControl>
                {field.help_text && <FormDescription>{field.help_text}</FormDescription>}
                <FormMessage />
              </FormItem>
            )}
          />
        );

      case 'boolean':
        return (
          <FormField
            control={form.control}
            name={fieldName}
            render={({ field: formField }) => (
              <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                <FormControl>
                  <Checkbox
                    checked={formField.value}
                    onCheckedChange={formField.onChange}
                    disabled={disabled}
                  />
                </FormControl>
                <div className="space-y-1 leading-none">
                  <FormLabel>{field.field_label}</FormLabel>
                  {field.help_text && <FormDescription>{field.help_text}</FormDescription>}
                </div>
              </FormItem>
            )}
          />
        );

      case 'date':
        return (
          <FormField
            control={form.control}
            name={fieldName}
            render={({ field: formField }) => (
              <FormItem>
                <FormLabel>
                  {field.field_label}
                  {field.is_required && <span className="text-destructive ml-1">*</span>}
                </FormLabel>
                <FormControl>
                  <Input
                    {...formField}
                    type="date"
                    disabled={disabled}
                  />
                </FormControl>
                {field.help_text && <FormDescription>{field.help_text}</FormDescription>}
                <FormMessage />
              </FormItem>
            )}
          />
        );

      case 'dropdown':
        const options = field.dropdown_options || [];
        return (
          <FormField
            control={form.control}
            name={fieldName}
            render={({ field: formField }) => (
              <FormItem>
                <FormLabel>
                  {field.field_label}
                  {field.is_required && <span className="text-destructive ml-1">*</span>}
                </FormLabel>
                <Select 
                  onValueChange={formField.onChange} 
                  value={formField.value}
                  disabled={disabled}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder={`Select ${field.field_label.toLowerCase()}`} />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {options.map((opt: any, idx: number) => (
                      <SelectItem 
                        key={idx} 
                        value={typeof opt === 'string' ? opt : opt.value}
                      >
                        {typeof opt === 'string' ? opt : opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {field.help_text && <FormDescription>{field.help_text}</FormDescription>}
                <FormMessage />
              </FormItem>
            )}
          />
        );

      default:
        return null;
    }
  };

  return renderFieldControl();
};

interface CustomFieldsSectionProps {
  entityType: 'lead' | 'closure';
  form: UseFormReturn<any>;
  fields: FieldDefinition[];
  disabled?: boolean;
}

export const CustomFieldsSection: React.FC<CustomFieldsSectionProps> = ({
  entityType,
  form,
  fields,
  disabled = false,
}) => {
  if (fields.length === 0) return null;

  return (
    <div className="space-y-4">
      <div className="border-t pt-4">
        <h4 className="font-medium text-sm text-muted-foreground mb-3">
          Additional Fields
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {fields.map((field) => (
            <CustomFieldRenderer
              key={field.id}
              field={field}
              form={form}
              disabled={disabled}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
