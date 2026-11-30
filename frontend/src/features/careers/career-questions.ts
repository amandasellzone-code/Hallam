export type CareerQuestion = {
  id: string;
  label: string;
  labelFr?: string;
  type: 'text' | 'textarea' | 'select';
  required: boolean;
  placeholder?: string;
  placeholderFr?: string;
  options?: string[];
};

export const DEFAULT_CAREER_QUESTIONS: CareerQuestion[] = [
  { id: 'country', label: 'Country of residence', labelFr: 'Pays de résidence', type: 'text', required: true },
  { id: 'phone', label: 'Phone', labelFr: 'Téléphone', type: 'text', required: false },
  { id: 'availability', label: 'Availability', labelFr: 'Disponibilité', type: 'text', required: true, placeholder: 'Your preferred hours, timezone and possible start date', placeholderFr: 'Horaires souhaités, fuseau horaire et date de début possible' },
  { id: 'experience', label: 'Tell us about your relevant experience', labelFr: 'Présentez votre expérience pertinente', type: 'textarea', required: true, placeholder: 'What interests you about the role? What would you bring to the team?', placeholderFr: 'Pourquoi ce poste vous intéresse-t-il ? Que pourriez-vous apporter à l’équipe ?' },
];

export const questionLimit = (id: string) => (({ country: 100, phone: 40, availability: 200, experience: 4000 } as Record<string, number>)[id] || 4000);
export const questionMinimum = (id: string) => id === 'experience' ? 20 : ['country', 'availability'].includes(id) ? 2 : 1;
