import type { Symptom } from '../store';

export const SYMPTOMS: Array<{ id: Symptom; label: string }> = [
  { id: 'nausea', label: 'Nausea' },
  { id: 'tired', label: 'Tired' },
  { id: 'constipation', label: 'Constipation' },
  { id: 'diarrhea', label: 'Diarrhea' },
  { id: 'reflux', label: 'Reflux' },
  { id: 'vomiting', label: 'Vomiting' },
  { id: 'headache', label: 'Headache' },
  { id: 'bloating', label: 'Bloating' },
  { id: 'low-appetite', label: 'Low appetite' },
  { id: 'dizzy', label: 'Dizzy' },
  { id: 'other', label: 'Other' },
];

export const SYMPTOM_LABEL = Object.fromEntries(SYMPTOMS.map((s) => [s.id, s.label])) as Record<Symptom, string>;

export const SEVERITY_LABEL = { 1: 'Mild', 2: 'Moderate', 3: 'Severe' } as const;

/** General comfort tips per symptom. Informational only; the screen also points to the prescriber. */
export const TIPS: Record<Symptom, string[]> = {
  nausea: [
    'Eat small meals and stop at the first sign of fullness.',
    'Choose lower-fat foods today; greasy meals sit heavier.',
    'Sip cold drinks, and skip hot, fried or greasy food for now.',
    'Sip water slowly through the day.',
  ],
  vomiting: [
    'Sip small amounts of water or an electrolyte drink often.',
    'Eat again when you feel able: start small and avoid fatty or spicy food.',
  ],
  constipation: [
    'Add fiber slowly: berries, oats, beans or chia.',
    'Drink water through the day.',
    'A daily walk can help things move.',
  ],
  diarrhea: ['Sip fluids with electrolytes through the day.', 'Eat when you feel able, and go easy on fatty or spicy food.'],
  reflux: ['Eat smaller, more frequent meals, and stop eating 3 to 4 hours before bed.', 'Go easy on fatty or spicy food, and anything that sets it off.'],
  tired: [
    'Have a small breakfast, then small meals every 3 to 4 hours.',
    'Try not to skip meals or go long without food.',
    'If tiredness is new or strong, tell your prescriber.',
  ],
  'low-appetite': [
    'Start every meal with the protein.',
    'Drinks count: a protein shake, kefir or milk.',
    'Small portions every 3 to 4 hours are easier than big meals.',
  ],
  bloating: ['Choose smaller, more frequent meals.', 'Go easy on fizzy drinks and fatty food.'],
  headache: ['Drink water through the day.', 'Try not to skip meals.'],
  dizzy: ['Stand up slowly and drink some water.', "Eat something if it's been a long time since your last meal."],
  other: ['Note what you notice so you can share it with your prescriber.'],
};

export const PRESCRIBER_NOTE = 'Tell your prescriber about side effects that are severe or don’t settle.';

export const URGENT_NOTE =
  "Get medical help now if you have severe stomach pain that won't go away, with or without vomiting. It can spread to your back and can be a sign of pancreatitis, so stop your medicine and call your prescriber. Also get help if vomiting won't stop or you can't keep fluids down.";
