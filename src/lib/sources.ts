/**
 * Where Keep's health guidance comes from. App Store guideline 1.4.1 asks apps with medical
 * information to cite their sources where people can find them, so every tip links here
 * (SourcesLink) and Settings lists it all. Each URL was checked to load and to say what the app says.
 */

export type Source = {
  id: string;
  title: string;
  /** Authors or publisher, and where it was published. */
  by: string;
  year: number;
  url: string;
};

export type TopicId =
  | 'shot'
  | 'pills'
  | 'side-effects'
  | 'injection-sites'
  | 'protein'
  | 'calories'
  | 'lean-mass'
  | 'strength'
  | 'maintenance'
  | 'muscle-check';

export type Topic = {
  id: TopicId;
  title: string;
  /** What in the app this topic backs up. */
  covers: string;
  sources: string[];
};

const LABEL = 'FDA-approved prescribing information';

export const SOURCES: Record<string, Source> = Object.fromEntries(
  (
    [
      ['zepbound', 'Zepbound (tirzepatide) prescribing information and Medication Guide', `Eli Lilly, ${LABEL}`, 2026, 'https://pi.lilly.com/us/zepbound-uspi.pdf'],
      ['mounjaro', 'Mounjaro (tirzepatide) prescribing information', `Eli Lilly, ${LABEL}`, 2026, 'https://pi.lilly.com/us/mounjaro-uspi.pdf'],
      ['wegovy', 'Wegovy (semaglutide) injection and tablets prescribing information and Medication Guide', `Novo Nordisk, ${LABEL}`, 2026, 'https://www.novo-pi.com/wegovy.pdf'],
      ['ozempic', 'Ozempic (semaglutide) prescribing information', `Novo Nordisk, ${LABEL}`, 2026, 'https://www.novo-pi.com/ozempic.pdf'],
      ['foundayo', 'Foundayo (orforglipron) prescribing information', `Eli Lilly, ${LABEL}`, 2026, 'https://pi.lilly.com/us/foundayo-uspi.pdf'],
      [
        'advisory',
        'Nutritional priorities to support GLP-1 therapy for obesity: a joint advisory from the ACLM, ASN, OMA and The Obesity Society',
        'Mozaffarian D, et al., Obesity',
        2025,
        'https://pmc.ncbi.nlm.nih.gov/articles/PMC12304835/',
      ],
      [
        'wharton',
        'Managing the gastrointestinal side effects of GLP-1 receptor agonists in obesity: recommendations for clinical practice',
        'Wharton S, et al., Postgraduate Medicine',
        2022,
        'https://doi.org/10.1080/00325481.2021.2002616',
      ],
      ['nhsNausea', 'Feeling sick (nausea)', 'NHS', 2023, 'https://www.nhs.uk/symptoms/feeling-sick-nausea/'],
      ['nhsVomiting', 'Diarrhoea and vomiting', 'NHS', 2023, 'https://www.nhs.uk/symptoms/diarrhoea-and-vomiting/'],
      ['nhsDehydration', 'Dehydration', 'NHS', 2026, 'https://www.nhs.uk/conditions/dehydration/'],
      ['nhsConstipation', 'Constipation', 'NHS', 2026, 'https://www.nhs.uk/conditions/constipation/'],
      ['nhsReflux', 'Heartburn and acid reflux', 'NHS', 2023, 'https://www.nhs.uk/conditions/heartburn-and-acid-reflux/'],
      ['nhsBloating', 'Bloating', 'NHS', 2026, 'https://www.nhs.uk/conditions/bloating/'],
      ['nhsHeadaches', 'Headaches', 'NHS', 2024, 'https://www.nhs.uk/conditions/headaches/'],
      ['nhsLowBp', 'Low blood pressure (hypotension)', 'NHS', 2023, 'https://www.nhs.uk/conditions/low-blood-pressure-hypotension/'],
      ['medlineNausea', 'Nausea and vomiting, adults', 'MedlinePlus, US National Library of Medicine', 2025, 'https://medlineplus.gov/ency/article/003117.htm'],
      [
        'morton',
        'A systematic review, meta-analysis and meta-regression of the effect of protein supplementation on resistance training-induced gains in muscle mass and strength in healthy adults',
        'Morton RW, et al., British Journal of Sports Medicine',
        2018,
        'https://doi.org/10.1136/bjsports-2017-097608',
      ],
      [
        'mifflin',
        'A new predictive equation for resting energy expenditure in healthy individuals',
        'Mifflin MD, et al., American Journal of Clinical Nutrition',
        1990,
        'https://doi.org/10.1093/ajcn/51.2.241',
      ],
      [
        'aha2013',
        '2013 AHA/ACC/TOS guideline for the management of overweight and obesity in adults',
        'Jensen MD, et al., Circulation',
        2014,
        'https://pmc.ncbi.nlm.nih.gov/articles/PMC5819889/',
      ],
      [
        'nhlbi',
        'The practical guide: identification, evaluation, and treatment of overweight and obesity in adults',
        'National Heart, Lung, and Blood Institute',
        2000,
        'https://www.nhlbi.nih.gov/files/docs/guidelines/prctgd_c.pdf',
      ],
      [
        'weinsier',
        'Medically safe rate of weight loss for the treatment of obesity: a guideline based on risk of gallstone formation',
        'Weinsier RL, et al., American Journal of Medicine',
        1995,
        'https://pubmed.ncbi.nlm.nih.gov/7847427/',
      ],
      ['cdcBmi', 'Adult BMI categories', 'Centers for Disease Control and Prevention', 2024, 'https://www.cdc.gov/bmi/adult-calculator/bmi-categories.html'],
      ['surmount1', 'Tirzepatide once weekly for the treatment of obesity (SURMOUNT-1)', 'Jastreboff AM, et al., New England Journal of Medicine', 2022, 'https://doi.org/10.1056/NEJMoa2206038'],
      [
        'look',
        'Body composition changes during weight reduction with tirzepatide in the SURMOUNT-1 study of adults with obesity or overweight',
        'Look M, et al., Diabetes, Obesity and Metabolism',
        2025,
        'https://pmc.ncbi.nlm.nih.gov/articles/PMC11965027/',
      ],
      ['step1', 'Once-weekly semaglutide in adults with overweight or obesity (STEP 1)', 'Wilding JPH, et al., New England Journal of Medicine', 2021, 'https://doi.org/10.1056/NEJMoa2032183'],
      [
        'step1Dxa',
        'Impact of semaglutide on body composition in adults with overweight or obesity: exploratory analysis of the STEP 1 study',
        'Wilding J, et al., Journal of the Endocrine Society',
        2021,
        'https://pmc.ncbi.nlm.nih.gov/articles/PMC8089287/',
      ],
      ['heymsfield', 'Proportion of caloric restriction-induced weight loss as skeletal muscle', 'Heymsfield SB, et al., Obesity', 2024, 'https://doi.org/10.1002/oby.23910'],
      [
        'eco2026',
        'AI-based monitoring reveals protein deficiencies in people taking GLP-1 receptor agonists for weight loss',
        'San Raffaele Hospital, European Congress on Obesity abstract, via EurekAlert!',
        2026,
        'https://www.eurekalert.org/news-releases/1123350',
      ],
      [
        'sardeli',
        'Resistance training prevents muscle loss induced by caloric restriction in obese elderly individuals: a systematic review and meta-analysis',
        'Sardeli AV, et al., Nutrients',
        2018,
        'https://doi.org/10.3390/nu10040423',
      ],
      [
        'surmount4',
        'Continued treatment with tirzepatide for maintenance of weight reduction in adults with obesity: the SURMOUNT-4 randomized clinical trial',
        'Aronne LJ, et al., JAMA',
        2024,
        'https://pmc.ncbi.nlm.nih.gov/articles/PMC10714284/',
      ],
      ['cdcChairStand', 'Assessment: 30-Second Chair Stand (STEADI)', 'Centers for Disease Control and Prevention', 2017, 'https://stacks.cdc.gov/view/cdc/157303'],
      [
        'jones',
        'A 30-s chair-stand test as a measure of lower body strength in community-residing older adults',
        'Jones CJ, Rikli RE, Beam WC, Research Quarterly for Exercise and Sport',
        1999,
        'https://doi.org/10.1080/02701367.1999.10608028',
      ],
    ] as const
  ).map(([id, title, by, year, url]) => [id, { id, title, by, year, url }])
);

export const TOPICS: Topic[] = [
  {
    id: 'shot',
    title: 'Shot days and appetite',
    covers:
      'Your medicine peaks within about 3 days of each shot (the medicine labels). If you are less hungry then, small, frequent, protein-rich meals help (2025 nutrition advisory).',
    sources: ['zepbound', 'mounjaro', 'wegovy', 'ozempic', 'advisory'],
  },
  {
    id: 'pills',
    title: 'Taking a GLP-1 pill',
    covers:
      'The Wegovy pill: first thing on an empty stomach, with up to 4 oz of plain water, then wait at least 30 minutes before food, drinks or other medicines. Foundayo can be taken with or without food.',
    sources: ['wegovy', 'foundayo'],
  },
  {
    id: 'side-effects',
    title: 'Side effects and when to get help',
    covers:
      'The tips for nausea, vomiting, constipation and other side effects; why they are most common when a dose goes up; and the signs that need medical help right away, such as pancreatitis.',
    sources: [
      'zepbound',
      'wegovy',
      'foundayo',
      'wharton',
      'advisory',
      'nhsNausea',
      'nhsVomiting',
      'nhsDehydration',
      'nhsConstipation',
      'nhsReflux',
      'nhsBloating',
      'nhsHeadaches',
      'nhsLowBp',
      'medlineNausea',
    ],
  },
  {
    id: 'injection-sites',
    title: 'Injection sites',
    covers: 'Inject in the belly, thigh or upper arm and change the spot each week. On Zepbound or Mounjaro, someone else should give upper-arm shots.',
    sources: ['zepbound', 'mounjaro', 'wegovy', 'ozempic'],
  },
  {
    id: 'protein',
    title: 'Your protein goal',
    covers:
      "Keep sets 1.4 to 1.6 g of protein per kg a day, inside the 1.2 to 1.6 g/kg range the 2025 advisory describes during weight loss. Raising it with strength training and adjusting for height at higher weights are Keep's own method.",
    sources: ['advisory', 'morton'],
  },
  {
    id: 'calories',
    title: 'Calories and a healthy weight',
    covers:
      'Your calorie target uses the Mifflin-St Jeor equation: about 500 under what you burn, for roughly 1 lb a week at first, and never below 1,200 for women or 1,800 for men. Goal weights stay at or above a healthy BMI of 18.5. Losing weight fast can raise the risk of gallstones and muscle loss.',
    sources: ['mifflin', 'aha2013', 'nhlbi', 'advisory', 'cdcBmi', 'weinsier', 'wegovy'],
  },
  {
    id: 'lean-mass',
    title: 'Lean mass and weight loss',
    covers:
      'About 1 in 4 lb lost on tirzepatide (SURMOUNT-1) and nearly 2 in 5 on semaglutide (STEP 1) was lean mass. Without strength training, models suggest muscle is a bigger share of weight lost for men than women. In a 2026 study, most GLP-1 users logged less protein than recommended.',
    sources: ['look', 'surmount1', 'step1Dxa', 'step1', 'advisory', 'heymsfield', 'eco2026'],
  },
  {
    id: 'strength',
    title: 'Strength training',
    covers:
      'Strength training at least 3 times a week (2025 advisory). In 6 trials in older adults with obesity, lifting while dieting prevented most of the lean mass loss (Sardeli 2018).',
    sources: ['advisory', 'sardeli'],
  },
  {
    id: 'maintenance',
    title: 'Stopping or tapering',
    covers: 'In SURMOUNT-4, after 36 weeks on tirzepatide, people switched to placebo saw their weight rise 14% on average over the next year.',
    sources: ['surmount4'],
  },
  {
    id: 'muscle-check',
    title: 'The muscle check',
    covers: 'The 30-second chair stand is a standard test of leg strength. Keep compares you with your own earlier checks, not with age norms.',
    sources: ['cdcChairStand', 'jones'],
  },
];

/** The topic's sources, in the order listed; unknown ids are skipped. */
export function sourcesFor(topic: Topic): Source[] {
  return topic.sources.map((id) => SOURCES[id]).filter((x): x is Source => Boolean(x));
}

/** All topics, with the one a tip linked from first. */
export function topicsFirst(first?: TopicId): Topic[] {
  if (!first) return TOPICS;
  const pinned = TOPICS.find((t) => t.id === first);
  return pinned ? [pinned, ...TOPICS.filter((t) => t !== pinned)] : TOPICS;
}
