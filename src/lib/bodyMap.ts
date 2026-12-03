import type { DoseLog, InjectionSite, Profile } from '../store';

export type Figure = 'female' | 'male';

/** The body map follows the user's sex; anyone who hasn't said sees the female figure. */
export function figureFor(sex: Profile['sex']): Figure {
  return sex === 'male' ? 'male' : 'female';
}

type Box = { x: number; y: number; w: number; h: number };

/**
 * Front-view geometry of react-native-body-highlighter's figures: the view box its artwork is drawn
 * in, and the centre of each injection site in those units. Belly dots sit either side of the navel,
 * clear of the midline; thigh and arm dots sit on the middle of the front thigh and the outer upper arm.
 * On a front view the person's left is on the viewer's right.
 */
export const FIGURES: Record<Figure, { box: Box; sites: Record<InjectionSite, [number, number]> }> = {
  female: {
    box: { x: -50, y: -40, w: 734, h: 1538 },
    sites: {
      'belly-l': [382.5, 590],
      'belly-r': [258.5, 590],
      'thigh-l': [392.7, 795.4],
      'thigh-r': [248.2, 795.4],
      'arm-l': [454.4, 463.5],
      'arm-r': [186.6, 463.6],
    },
  },
  male: {
    box: { x: 0, y: 0, w: 724, h: 1448 },
    sites: {
      'belly-l': [426.1, 600],
      'belly-r': [302.1, 600],
      'thigh-l': [444.4, 807.3],
      'thigh-r': [283.8, 807.5],
      'arm-l': [502.3, 449.6],
      'arm-r': [226.1, 449.6],
    },
  },
};

/** Which highlighter body part and side draws each site's zone. */
export const SITE_PART: Record<InjectionSite, [string, 'left' | 'right']> = {
  'belly-l': ['abs', 'right'],
  'belly-r': ['abs', 'left'],
  'thigh-l': ['quadriceps', 'right'],
  'thigh-r': ['quadriceps', 'left'],
  'arm-l': ['triceps', 'right'],
  'arm-r': ['triceps', 'left'],
};

/** Width of the drawn figure for a given height. */
export function figureWidth(figure: Figure, height: number): number {
  const { box } = FIGURES[figure];
  return (height * box.w) / box.h;
}

/** Where a site's dot sits, in points from the top left of a figure drawn `height` points tall. */
export function sitePoint(figure: Figure, site: InjectionSite, height: number): { x: number; y: number } {
  const { box, sites } = FIGURES[figure];
  const k = height / box.h;
  const [cx, cy] = sites[site];
  return { x: (cx - box.x) * k, y: (cy - box.y) * k };
}

/** The site nearest a tap, or null when the tap is further than `reach` points from every dot. */
export function siteAt(figure: Figure, height: number, x: number, y: number, reach = 30): InjectionSite | null {
  let best: InjectionSite | null = null;
  let bestD = reach;
  for (const site of Object.keys(FIGURES[figure].sites) as InjectionSite[]) {
    const p = sitePoint(figure, site, height);
    const d = Math.hypot(p.x - x, p.y - y);
    if (d <= bestD) {
      best = site;
      bestD = d;
    }
  }
  return best;
}

/** Other sites used in the shots before the latest one, newest first, as far back as `count` shots. */
export function recentSites(logs: DoseLog[], count = 4): InjectionSite[] {
  const withSite = [...logs].filter((d) => d.site).sort((a, b) => b.at - a.at);
  const latest = withSite[0]?.site;
  const out: InjectionSite[] = [];
  for (const d of withSite.slice(1, count)) if (d.site && d.site !== latest && !out.includes(d.site)) out.push(d.site);
  return out;
}
