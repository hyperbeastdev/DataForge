// Plain schema definitions shared by templates and the protected presentation examples.
const field = (id, label, type, rules = {}) => ({ id, label, type, required: true, ...rules });
const name = () => field('name', 'Your name', 'text', { maxLength: 80 });
const email = () => field('email', 'Email address', 'email', { required: false });
const notes = label => field('notes', label, 'textarea', { required: false, maxLength: 500, rows: 3 });
const choice = (id, label, options, type = 'select') => field(id, label, type, { options });
const rating = label => field('rating', label, 'rating', { min: 1, max: 5 });
const date = () => field('date', 'Date', 'date');

export const TEMPLATE_CATALOG = [
  {
    id: 'template_campus_event', name: 'Campus Event Registration', category: 'Events',
    description: 'Register for a campus learning day. Choose a session and tell the organisers how you plan to attend.',
    fields: [name(), email(), choice('department', 'Department', ['Computing', 'Business', 'Design', 'Engineering']),
      choice('session', 'Preferred session', ['Morning', 'Afternoon', 'Evening']),
      choice('attendance', 'Attendance preference', ['In person', 'Online'], 'radio'), notes('Access requirements')]
  },
  {
    id: 'template_hostel_competition', name: 'Inter-hostel Competition', category: 'Events',
    description: 'Choose your sport and hostel for the annual inter-hostel competition. New registrations are saved on this device.',
    fields: [name(), field('registration', 'Registration number', 'text', { maxLength: 30 }),
      choice('hostel', 'Hostel', ['Cedar', 'Maple', 'Pine', 'Oak']),
      choice('sport', 'Sport', ['Football', 'Badminton', 'Basketball', 'Table tennis', 'Chess']),
      choice('category', 'Participation category', ['Beginner', 'Open'], 'radio'), notes('Team or access notes')]
  },
  {
    id: 'template_feedback', name: 'Workshop Feedback', category: 'Feedback',
    description: 'Help improve the next workshop. Rate the session and share what worked well or could be improved.',
    fields: [choice('workshop', 'Workshop', ['Web fundamentals', 'Design essentials', 'Public speaking']),
      rating('Overall experience'), choice('pace', 'Session pace', ['Too slow', 'About right', 'Too fast'], 'radio'),
      choice('recommend', 'Would you recommend it?', ['Yes', 'Maybe', 'No'], 'radio'),
      notes('What should we improve?')]
  },
  {
    id: 'template_expense_tracker', name: 'Student Expense Tracker', category: 'Personal',
    description: 'Record everyday student expenses in Indian rupees. Review spending by category and payment method.',
    fields: [field('amount', 'Amount (INR)', 'number', { min: 0, step: 0.01 }),
      choice('category', 'Category', ['Food', 'Travel', 'Study materials', 'Entertainment', 'Essentials']),
      date(), choice('payment', 'Payment method', ['UPI', 'Cash', 'Card'], 'radio'),
      field('description', 'What was it for?', 'text', { required: false, maxLength: 150 })]
  },
  {
    id: 'template_study_log', name: 'Study Session Log', category: 'Personal',
    description: 'Record a focused study session. Compare time spent across subjects and reflect on the difficulty of each session.',
    fields: [choice('subject', 'Subject', ['HTML & CSS', 'JavaScript', 'Mathematics', 'Communication']),
      field('hours', 'Duration (hours)', 'number', { min: 0.5, max: 12, step: 0.5 }), date(),
      choice('difficulty', 'Difficulty', ['Easy', 'Moderate', 'Challenging'], 'radio'),
      field('topic', 'Topic covered', 'text', { maxLength: 150 }), notes('Reflection')]
  },
  {
    id: 'template_library', name: 'Library Visit Survey', category: 'Feedback',
    description: 'Tell us about your library visit. Your answers help illustrate how visit patterns and satisfaction can be understood together.',
    fields: [date(), choice('purpose', 'Purpose of visit', ['Quiet study', 'Group work', 'Borrowing books', 'Research']),
      choice('frequency', 'How often do you visit?', ['Daily', 'Weekly', 'Monthly'], 'radio'),
      field('minutes', 'Visit duration (minutes)', 'number', { min: 0, max: 720, step: 5 }),
      rating('Satisfaction'), notes('Suggestions')]
  },
  {
    id: 'template_facilities', name: 'Campus Facilities Feedback', category: 'Feedback',
    description: 'Review a campus facility and describe your experience. The example collection illustrates several common feedback categories.',
    fields: [choice('facility', 'Facility', ['Classrooms', 'Sports centre', 'Cafeteria', 'Study spaces']),
      choice('category', 'Feedback category', ['Cleanliness', 'Equipment', 'Accessibility', 'Service']),
      rating('Overall satisfaction'), choice('priority', 'Priority', ['Routine', 'Important', 'Urgent'], 'radio'),
      notes('Describe your experience'), date()]
  },
  {
    id: 'template_volunteer', name: 'Volunteer Registration', category: 'Events',
    description: 'Find a role at the next campus event. Share your interests and availability so the team can plan assignments.',
    fields: [name(), email(), choice('interest', 'Area of interest', ['Welcome desk', 'Logistics', 'Photography', 'Community outreach']),
      choice('availability', 'Availability', ['Morning', 'Afternoon', 'Full day'], 'radio'),
      field('hours', 'Hours available', 'number', { min: 1, max: 12, step: 1 }),
      choice('experience', 'Previous experience', ['First time', 'Some experience', 'Experienced']),
      notes('Anything we should know?')]
  }
];
