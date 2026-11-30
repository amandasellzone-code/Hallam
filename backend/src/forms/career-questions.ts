import { BadRequestException } from '@nestjs/common';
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

export function validateQuestions(value: unknown): CareerQuestion[] {
  if (!Array.isArray(value) || value.length > 30) throw new BadRequestException('Use at most 30 application questions.');
  const ids = new Set<string>();
  return value.map(q => {
    if (!q || typeof q !== 'object' || typeof q.id !== 'string' || !/^(country|phone|availability|experience|q_[a-zA-Z0-9_-]{1,64})$/.test(q.id) || ids.has(q.id)) throw new BadRequestException('Invalid or duplicate question identifier.');
    ids.add(q.id);
    if (typeof q.label !== 'string' || !q.label.trim() || q.label.length > 200 || !['text', 'textarea', 'select'].includes(q.type) || typeof q.required !== 'boolean') throw new BadRequestException('Each question needs a label, type and required setting.');
    for (const key of ['labelFr', 'placeholder', 'placeholderFr']) if (q[key] !== undefined && (typeof q[key] !== 'string' || q[key].length > 300)) throw new BadRequestException('Question text is too long or invalid.');
    let options: string[] | undefined;
    if (q.type === 'select') {
      if (!Array.isArray(q.options) || q.options.length < 1 || q.options.length > 30 || q.options.some(o => typeof o !== 'string' || !o.trim() || o.length > questionLimit(q.id))) throw new BadRequestException('Provide between 1 and 30 nonempty choices.');
      options = q.options.map(o => o.trim());
      if (new Set(options).size !== options.length) throw new BadRequestException('Choices must be unique.');
    }
    return { id: q.id, label: q.label.trim(), type: q.type, required: q.required, labelFr: q.labelFr?.trim(), placeholder: q.placeholder?.trim(), placeholderFr: q.placeholderFr?.trim(), ...(options ? { options } : {}) };
  });
}

export function validateAnswers(questions: CareerQuestion[], input: Record<string, unknown>, answers: Record<string, unknown> = {}) {
  if (!answers || typeof answers !== 'object' || Array.isArray(answers) || Object.keys(answers).length > 30) throw new BadRequestException('Invalid application answers.');
  const customIds = questions.filter(q => q.id.startsWith('q_')).map(q => q.id);
  if (Object.keys(answers).some(id => !customIds.includes(id))) throw new BadRequestException('The application form changed. Reload the page and try again.');
  return questions.map(q => {
    const raw = q.id.startsWith('q_') ? answers[q.id] : input[q.id];
    if (raw !== undefined && typeof raw !== 'string') throw new BadRequestException(`Invalid answer: ${q.label}`);
    const answer = ((raw as string) || '').trim();
    if ((q.required && !answer) || answer.length > questionLimit(q.id) || (answer && q.type !== 'select' && answer.length < questionMinimum(q.id)) || (answer && q.type === 'select' && !q.options?.includes(answer))) throw new BadRequestException(`Please check your answer: ${q.label}`);
    return { ...q, answer };
  });
}
