import { fieldErrors } from './field-rules.js';
/**
 * DataForge Schema Layer & Template Registry
 * 
 * Provides:
 * - Default schema generator for user-created forms
 * - Built-in template schemas (Expense Tracker, Study Log, Feedback Survey)
 * - Supported field types and validation rule definitions
 * 
 * All forms in DataForge share the same underlying schema-driven model:
 * WORKSPACE -> Schema -> Fields -> Records
 */

export { TEMPLATE_CATALOG as BUILTIN_TEMPLATES } from './template-catalog.js';
import { TEMPLATE_CATALOG as BUILTIN_TEMPLATES } from './template-catalog.js';

/**
 * Supported field type metadata (exactly 8 types per Blueprint & M6 specification).
 */
export const FIELD_TYPES = {
  TEXT: 'text',
  NUMBER: 'number',
  EMAIL: 'email',
  DATE: 'date',
  SELECT: 'select', // Displayed as Dropdown in UI
  RADIO: 'radio',
  RATING: 'rating',
  TEXTAREA: 'textarea'
};

export const SUPPORTED_FIELD_TYPES = Object.values(FIELD_TYPES);

/**
 * Generate a unique, stable form ID.
 * @returns {string}
 */
export function generateFormId() {
  return 'form_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 6);
}

/**
 * Generate a unique, stable field ID.
 * @returns {string}
 */
export function generateFieldId() {
  return 'field_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 4);
}

/**
 * Instantiate a new default field by type with standard properties.
 * @param {string} type
 * @returns {Object}
 */
export function createDefaultField(type) {
  if (!SUPPORTED_FIELD_TYPES.includes(type)) {
    throw new Error(`Unsupported field type: ${type}`);
  }
  const id = generateFieldId();
  switch (type) {
    case FIELD_TYPES.TEXT:
      return { id, type: 'text', label: 'Single Line Text', placeholder: 'Enter text...', required: false };
    case FIELD_TYPES.NUMBER:
      return { id, type: 'number', label: 'Number', placeholder: '0', required: false, min: null, max: null, step: 1 };
    case FIELD_TYPES.EMAIL:
      return { id, type: 'email', label: 'Email Address', placeholder: 'name@example.com', required: false };
    case FIELD_TYPES.DATE:
      return { id, type: 'date', label: 'Date', required: false };
    case FIELD_TYPES.SELECT:
      return { id, type: 'select', label: 'Dropdown Selection', required: false, options: ['Option 1', 'Option 2', 'Option 3'] };
    case FIELD_TYPES.RADIO:
      return { id, type: 'radio', label: 'Multiple Choice', required: false, options: ['Option 1', 'Option 2', 'Option 3'] };
    case FIELD_TYPES.RATING:
      return { id, type: 'rating', label: 'Rating', required: false, min: 1, max: 5 };
    case FIELD_TYPES.TEXTAREA:
      return { id, type: 'textarea', label: 'Long Text', placeholder: 'Enter detailed notes...', required: false, rows: 3 };
    default:
      return { id, type: 'text', label: 'New Field', required: false };
  }
}

/**
 * Deep-clone an individual field with a fresh unique ID.
 * @param {Object} field
 * @returns {Object|null}
 */
export function duplicateField(field) {
  if (!field || typeof field !== 'object') return null;
  const cloned = JSON.parse(JSON.stringify(field));
  cloned.id = generateFieldId();
  cloned.label = `${field.label || 'Field'} (Copy)`;
  return cloned;
}

/**
 * Validate a form schema before persistence.
 * @param {Object} schema
 * @returns {{ valid: boolean, errors: Array<string> }}
 */
export function validateSchema(schema) {
  const errors = [];
  if (!schema || typeof schema !== 'object') {
    return { valid: false, errors: ['Schema must be an object.'] };
  }
  if (!schema.name || typeof schema.name !== 'string' || !schema.name.trim()) {
    errors.push('Form title is required.');
  }
  if (!Array.isArray(schema.fields)) {
    errors.push('Fields must be an array.');
  } else {
    const ids = new Set();
    schema.fields.forEach(field => {
      errors.push(...fieldErrors(field));
      if (field && ids.has(field.id)) errors.push('Duplicate field identifier.');
      if (field) ids.add(field.id);
    });
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Create a valid initial form schema for user-created workspaces.
 * @param {string} name - Form name
 * @param {string} [description=''] - Optional description
 * @param {Array<Object>} [initialFields=[]] - Optional initial fields
 * @returns {Object} Valid DataForge schema
 */
export function createDefaultSchema(name, description = '', initialFields = []) {
  const now = new Date().toISOString();
  return {
    id: generateFormId(),
    name: name.trim(),
    description: (description || '').trim(),
    fields: Array.isArray(initialFields) ? initialFields : [],
    createdAt: now,
    updatedAt: now
  };
}

/**
 * Instantiate a new workspace form from a built-in template.
 * @param {string} templateId
 * @returns {Object|null}
 */
export function instantiateTemplate(templateId) {
  const template = BUILTIN_TEMPLATES.find(t => t.id === templateId);
  if (!template) return null;

  const now = new Date().toISOString();
  return {
    id: generateFormId(),
    templateId: template.id,
    name: template.name,
    description: template.description,
    fields: JSON.parse(JSON.stringify(template.fields)),
    createdAt: now,
    updatedAt: now
  };
}

/**
 * Duplicate an existing form schema.
 * Generates a new unique form ID and fresh unique field IDs for all fields
 * to prevent field-ID collisions between original and duplicated schemas.
 * Does not copy response records.
 * 
 * @param {Object} originalForm - Original form schema
 * @returns {Object|null} Cloned schema
 */
export function duplicateSchema(originalForm) {
  if (!originalForm || typeof originalForm !== 'object') return null;

  const now = new Date().toISOString();
  const newFormId = generateFormId();

  // Clone fields with fresh unique field IDs to prevent ID collisions
  const clonedFields = Array.isArray(originalForm.fields)
    ? originalForm.fields.map(field => {
        return {
          ...field,
          id: generateFieldId(),
          options: Array.isArray(field.options) ? [...field.options] : field.options
        };
      })
    : [];

  const baseName = (originalForm.name || 'Untitled Form').trim();
  const copyName = `${baseName} (Copy)`;

  return {
    id: newFormId,
    name: copyName,
    description: (originalForm.description || '').trim(),
    fields: clonedFields,
    createdAt: now,
    updatedAt: now
  };
}


