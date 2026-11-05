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

/**
 * Built-in template registry.
 * Exactly 3 calibrated templates according to the project blueprint.
 * These demonstrate system reuse and are distinct from user-created forms.
 */
export const BUILTIN_TEMPLATES = [
  {
    id: 'template_expense_tracker',
    name: 'Expense Tracker',
    description: 'Track daily expenses, categorize transactions, and monitor spending habits.',
    category: 'Finance',
    fields: [
      {
        id: 'f_amount',
        label: 'Amount',
        type: 'number',
        required: true,
        placeholder: '0.00',
        min: 0,
        step: 0.01
      },
      {
        id: 'f_category',
        label: 'Category',
        type: 'select',
        required: true,
        options: ['Food & Dining', 'Transportation', 'Shopping', 'Bills & Utilities', 'Entertainment', 'Health', 'Other']
      },
      {
        id: 'f_date',
        label: 'Date',
        type: 'date',
        required: true
      },
      {
        id: 'f_payment_method',
        label: 'Payment Method',
        type: 'radio',
        required: true,
        options: ['UPI', 'Credit Card', 'Debit Card', 'Cash', 'Net Banking']
      },
      {
        id: 'f_description',
        label: 'Description',
        type: 'text',
        required: false,
        placeholder: 'What was this expense for?'
      }
    ]
  },
  {
    id: 'template_study_log',
    name: 'Study Log',
    description: 'Record focused study sessions, subjects, durations, and learning difficulty.',
    category: 'Education',
    fields: [
      {
        id: 'f_subject',
        label: 'Subject',
        type: 'text',
        required: true,
        placeholder: 'e.g. Data Structures, Physics'
      },
      {
        id: 'f_hours',
        label: 'Duration (Hours)',
        type: 'number',
        required: true,
        placeholder: '1.5',
        min: 0.1,
        step: 0.5
      },
      {
        id: 'f_date',
        label: 'Date',
        type: 'date',
        required: true
      },
      {
        id: 'f_topic',
        label: 'Topic Covered',
        type: 'text',
        required: false,
        placeholder: 'e.g. Binary Search Trees'
      },
      {
        id: 'f_difficulty',
        label: 'Difficulty',
        type: 'select',
        required: true,
        options: ['Easy', 'Medium', 'Hard']
      }
    ]
  },
  {
    id: 'template_feedback',
    name: 'Feedback Survey',
    description: 'Gather user ratings, feedback categories, written comments, and recommendations.',
    category: 'Product',
    fields: [
      {
        id: 'f_rating',
        label: 'Overall Rating',
        type: 'rating',
        required: true,
        min: 1,
        max: 5
      },
      {
        id: 'f_category',
        label: 'Feedback Category',
        type: 'select',
        required: true,
        options: ['General Experience', 'User Interface', 'Feature Request', 'Bug Report', 'Performance']
      },
      {
        id: 'f_comment',
        label: 'Comments & Suggestions',
        type: 'textarea',
        required: true,
        placeholder: 'Share your thoughts or suggestions...'
      },
      {
        id: 'f_recommend',
        label: 'Would you recommend this to others?',
        type: 'radio',
        required: true,
        options: ['Definitely', 'Maybe', 'Not likely']
      }
    ]
  }
];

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
    schema.fields.forEach((field, idx) => {
      if (!field.label || typeof field.label !== 'string' || !field.label.trim()) {
        errors.push(`Field #${idx + 1} must have a label.`);
      }
      if (!SUPPORTED_FIELD_TYPES.includes(field.type)) {
        errors.push(`Field "${field.label || idx + 1}" has unsupported type "${field.type}".`);
      }
      if ((field.type === 'select' || field.type === 'radio')) {
        if (!Array.isArray(field.options) || field.options.length === 0) {
          errors.push(`Field "${field.label}" must have at least one option.`);
        }
      }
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


