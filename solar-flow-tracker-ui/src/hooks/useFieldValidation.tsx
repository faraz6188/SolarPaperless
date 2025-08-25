
import { useState, useEffect } from 'react';

interface ValidationRule {
  field: string;
  required: boolean;
  label: string;
}

interface UseFieldValidationProps {
  rules: ValidationRule[];
  data: Record<string, any>;
  sectionName: string;
}

export const useFieldValidation = ({ rules, data, sectionName }: UseFieldValidationProps) => {
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [fieldStatuses, setFieldStatuses] = useState<Record<string, 'valid' | 'invalid' | 'empty'>>({});

  useEffect(() => {
    const errors: string[] = [];
    const statuses: Record<string, 'valid' | 'invalid' | 'empty'> = {};

    rules.forEach(rule => {
      const value = data[rule.field];
      const isEmpty = value === '' || value === undefined || value === null || value === false;
      
      if (rule.required) {
        if (isEmpty) {
          // Create specific error messages for each field
          errors.push(`Failed at ${sectionName} at ${rule.label}`);
          statuses[rule.field] = 'invalid';
        } else {
          statuses[rule.field] = 'valid';
        }
      } else {
        statuses[rule.field] = isEmpty ? 'empty' : 'valid';
      }
    });

    setValidationErrors(errors);
    setFieldStatuses(statuses);
  }, [data, rules, sectionName]);

  const getFieldClassName = (fieldName: string) => {
    const status = fieldStatuses[fieldName];
    switch (status) {
      case 'valid':
        return 'border-green-300 bg-green-50 focus:border-green-500 focus:ring-green-200';
      case 'invalid':
        return 'border-red-300 bg-red-50 focus:border-red-500 focus:ring-red-200';
      default:
        return 'border-solar-200 focus:border-solar-500 focus:ring-solar-200';
    }
  };

  return {
    validationErrors,
    fieldStatuses,
    getFieldClassName,
    isValid: validationErrors.length === 0
  };
};
