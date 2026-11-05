/**
 * DataForge Form Validation Engine
 * 
 * Reusable, schema-driven validation for all 8 supported field types:
 * - Text, Number, Email, Date, Select (Dropdown), Radio, Rating, Textarea
 * 
 * Pure functions with zero side-effects:
 * - Evaluates required constraints (rejecting whitespace-only values)
 * - Evaluates numeric min/max/step limits
 * - Evaluates email syntax
 * - Evaluates option membership (select & radio)
 * - Evaluates rating bounds
 */

import { fieldErrors, calendarDate, present } from './field-rules.js';
import { validateSchema } from './schema.js';
import { FIELD_TYPES } from './schema.js';

// Standard RFC 5322 compatible email pattern for client-side forms
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Validate a single field's value against its schema configuration.
 * 
 * @param {Object} field - Schema field definition
 * @param {any} rawValue - Raw user input value
 * @returns {{ valid: boolean, error: string|null }}
 */
export function validateFieldValue(field, rawValue) {
  if (fieldErrors(field).length) return { valid: false, error: 'Invalid field configuration.' };
  if (rawValue != null && !['string', 'number'].includes(typeof rawValue)) return { valid: false, error: 'Invalid answer type.' };

  const label = field.label || 'This field';
  const valStr = rawValue !== undefined && rawValue !== null ? String(rawValue).trim() : '';

  // 1. Required Check
  if (field.required) {
    if (rawValue === undefined || rawValue === null || valStr === '') {
      return { valid: false, error: `${label} is required.` };
    }
    // For radio/select with empty value
    if (field.type === FIELD_TYPES.SELECT && rawValue === '') {
      return { valid: false, error: `Please select an option for ${label}.` };
    }
  }

  // If not required and empty, it is valid
  if (!field.required && (rawValue === undefined || rawValue === null || valStr === '')) {
    return { valid: true, error: null };
  }

  // 2. Type-Specific Validation
  switch (field.type) {
    case FIELD_TYPES.TEXT:
    case FIELD_TYPES.TEXTAREA: {
      // Check maximum length if defined
      if (present(field.maxLength) && String(rawValue).length > field.maxLength) {
        return { valid: false, error: `${label} must not exceed ${field.maxLength} characters.` };
      }
      return { valid: true, error: null };
    }

    case FIELD_TYPES.NUMBER: {
      const num = Number(rawValue);
      if (!Number.isFinite(num) || !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(valStr)) {
        return { valid: false, error: `${label} must be a valid number.` };
      }

      if (field.min !== null && field.min !== undefined && field.min !== '') {
        const minVal = Number(field.min);
        if (!isNaN(minVal) && num < minVal) {
          return { valid: false, error: `${label} must be at least ${minVal}.` };
        }
      }

      if (field.max !== null && field.max !== undefined && field.max !== '') {
        const maxVal = Number(field.max);
        if (!isNaN(maxVal) && num > maxVal) {
          return { valid: false, error: `${label} must be at most ${maxVal}.` };
        }
      }

      if (present(field.step) && field.step !== 'any') {
        const steps = (num - (present(field.min) ? Number(field.min) : 0)) / Number(field.step);
        if (Math.abs(steps - Math.round(steps)) > 1e-8) return { valid: false, error: `${label} does not match the allowed step.` };
      }
      return { valid: true, error: null };
    }

    case FIELD_TYPES.EMAIL: {
      if (!EMAIL_REGEX.test(valStr)) {
        return { valid: false, error: 'Please enter a valid email address (e.g. name@example.com).' };
      }
      return { valid: true, error: null };
    }

    case FIELD_TYPES.DATE: {
      // Expect valid date format YYYY-MM-DD
      const timestamp = Date.parse(valStr);
      if (!calendarDate(valStr) || (present(field.min) && valStr < field.min) || (present(field.max) && valStr > field.max)) {
        return { valid: false, error: 'Please enter a valid calendar date.' };
      }
      return { valid: true, error: null };
    }

    case FIELD_TYPES.SELECT: {
      const options = Array.isArray(field.options) ? field.options : [];
      if (!options.includes(rawValue)) {
        return { valid: false, error: `Please choose a valid option from the list.` };
      }
      return { valid: true, error: null };
    }

    case FIELD_TYPES.RADIO: {
      const options = Array.isArray(field.options) ? field.options : [];
      if (!options.includes(rawValue)) {
        return { valid: false, error: `Please choose one of the available choices.` };
      }
      return { valid: true, error: null };
    }

    case FIELD_TYPES.RATING: {
      const rating = Number(rawValue);
      const min = Number(field.min) || 1;
      const max = Number(field.max) || 5;

      if (isNaN(rating) || !Number.isInteger(rating) || rating < min || rating > max) {
        return { valid: false, error: `Rating must be an integer between ${min} and ${max}.` };
      }
      return { valid: true, error: null };
    }

    default:
      return { valid: true, error: null };
  }
}

/**
 * Validate an entire form data submission against its schema.
 * 
 * @param {Object} schema - Form schema containing fields array
 * @param {Record<string, any>} formData - Map of values keyed by field ID
 * @returns {{ isValid: boolean, errors: Record<string, string>, firstInvalidFieldId: string|null }}
 */
export function validateFormData(schema, formData = {}) {
  const errors = {};
  let firstInvalidFieldId = null;

  if (!validateSchema(schema).valid || !formData || typeof formData !== 'object' || Array.isArray(formData)) {
    return { isValid: false, errors: { _form: 'Invalid form schema.' }, firstInvalidFieldId: null };
  }

  if (Object.keys(formData).some(key => !schema.fields.some(field => field.id === key))) errors._form = 'Unknown answer field.';

  for (const field of schema.fields) {
    const value = formData[field.id];
    const result = validateFieldValue(field, value);

    if (!result.valid) {
      errors[field.id] = result.error;
      if (!firstInvalidFieldId) {
        firstInvalidFieldId = field.id;
      }
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    firstInvalidFieldId
  };
}

