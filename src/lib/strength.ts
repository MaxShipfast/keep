/** Sessions a week the 2025 GLP-1 nutrition advisory recommends; also the Muscle Guard target. */
export const WEEKLY_LIFT_TARGET = 3;

export type Place = 'home' | 'gym';
export type Level = 1 | 2 | 3;
export type WorkoutKey = 'A' | 'B';
/** Where someone trains and at which level. The workouts never change on their own. */
export type StrengthPlan = { where: Place; level: Level };

export const DEFAULT_PLAN: StrengthPlan = { where: 'home', level: 1 };

/** Which of RepDB's two pictures shows the starting position; single-picture moves are holds. */
type Frames = ['start', 'peak'] | ['peak', 'start'] | ['main'];

export type Exercise = {
  name: string;
  /** Short label for the equipment chips. */
  gear: string;
  /** Longer "what you need" line. */
  kit: string;
  steps: [string, string, string];
  easier: string;
  frames: Frames;
};

/** Every move in the plans, keyed by its RepDB id (also the image file name). */
export const EXERCISES: Record<string, Exercise> = {
  // Home
  'box-squat': {
    name: 'Sit to stand',
    gear: 'Chair',
    kit: 'Sturdy chair',
    steps: [
      'Sit tall near the front of a sturdy chair, feet flat and hip-width apart.',
      'Lean forward a little and push through your heels to stand up tall.',
      'Sit back down slowly, taking about 3 seconds.',
    ],
    easier: 'Use a higher seat, or push off your thighs with your hands.',
    // RepDB's box squat starts standing; sitting down first reads as "sit to stand".
    frames: ['peak', 'start'],
  },
  'wall-push-ups': {
    name: 'Wall push-up',
    gear: 'Wall',
    kit: 'A clear wall',
    steps: [
      "Stand an arm's length from a wall, hands on it at shoulder height.",
      'Bend your elbows to bring your chest toward the wall, body in a straight line.',
      'Push back until your arms are straight.',
    ],
    easier: 'Stand a little closer to the wall.',
    frames: ['start', 'peak'],
  },
  'glute-bridge': {
    name: 'Glute bridge',
    gear: 'Mat',
    kit: 'Floor or mat',
    steps: [
      'Lie on your back with knees bent and feet flat, hip-width apart.',
      'Squeeze your glutes and lift your hips until your body is straight from shoulders to knees.',
      'Hold for a second at the top, then lower slowly.',
    ],
    easier: 'Lift your hips halfway and hold for a second.',
    frames: ['start', 'peak'],
  },
  'band-pull-apart': {
    name: 'Band pull-apart',
    gear: 'Band (optional)',
    kit: 'Resistance band or towel',
    steps: [
      'Hold a band in front of your chest at shoulder height, arms straight.',
      'Pull your hands out to the sides, squeezing your shoulder blades together.',
      'Return slowly with control.',
    ],
    easier: 'Hold the band wider apart. No band? Pull hard on a rolled towel for 5 seconds each rep.',
    frames: ['start', 'peak'],
  },
  'bodyweight-calf-raise': {
    name: 'Calf raise',
    gear: 'Wall',
    kit: 'Wall or chair for balance',
    steps: [
      'Stand tall with feet hip-width apart, a hand on a wall or chair for balance.',
      'Rise up onto the balls of your feet as high as you can.',
      'Pause, then lower your heels slowly.',
    ],
    easier: 'Lean more weight on your hands, or make the lifts smaller.',
    frames: ['start', 'peak'],
  },
  'bird-dog': {
    name: 'Bird dog',
    gear: 'Mat',
    kit: 'Floor or mat',
    steps: [
      'Start on hands and knees, hands under shoulders and knees under hips.',
      'Reach one arm forward and the opposite leg back until both are level with your body.',
      'Hold for a second, return, and switch sides.',
    ],
    easier: 'Move only your leg, keeping both hands on the floor.',
    frames: ['start', 'peak'],
  },
  'split-squat': {
    name: 'Split squat',
    gear: 'Chair',
    kit: 'Chair for balance',
    steps: [
      'Stand in a long stride, one foot forward, holding a chair for balance.',
      'Bend both knees to lower your back knee toward the floor.',
      'Push through your front foot to rise. Finish all reps, then switch legs.',
    ],
    easier: 'Lower only halfway, and hold the chair with both hands.',
    frames: ['start', 'peak'],
  },
  'dead-bug': {
    name: 'Dead bug',
    gear: 'Mat',
    kit: 'Floor or mat',
    steps: [
      'Lie on your back, arms up and knees bent over your hips.',
      'Keep your lower back pressed down as you lower one arm and the opposite leg toward the floor.',
      'Bring them back and switch sides.',
    ],
    easier: 'Move only your legs, one at a time, arms resting on the floor.',
    frames: ['start', 'peak'],
  },
  'banded-squat': {
    name: 'Band squat',
    gear: 'Loop band',
    kit: 'Loop band',
    steps: [
      'Stand with a loop band just above your knees, feet shoulder-width apart.',
      'Sit your hips back and down, pushing your knees out against the band.',
      'Stand up tall, squeezing your glutes.',
    ],
    easier: 'Squat down to a chair and stand back up.',
    frames: ['start', 'peak'],
  },
  'incline-push-ups': {
    name: 'Incline push-up',
    gear: 'Counter',
    kit: 'Kitchen counter or sturdy table',
    steps: [
      'Put your hands on the edge of a counter, a little wider than your shoulders.',
      'Walk your feet back until your body is straight, then lower your chest to the edge.',
      'Push back up until your arms are straight.',
    ],
    easier: 'Use a higher surface, or do wall push-ups.',
    frames: ['start', 'peak'],
  },
  'banded-glute-bridge': {
    name: 'Band glute bridge',
    gear: 'Loop band',
    kit: 'Loop band and a mat',
    steps: [
      'Lie on your back with a loop band above your knees, knees bent and feet flat.',
      'Press your knees out against the band and lift your hips.',
      'Hold for a second at the top, then lower slowly.',
    ],
    easier: 'Do it without the band.',
    frames: ['start', 'peak'],
  },
  'bodyweight-reverse-lunge': {
    name: 'Reverse lunge',
    gear: 'Chair',
    kit: 'Chair for balance',
    steps: [
      'Stand tall, holding a chair for balance if you need it.',
      'Step one foot back and lower until both knees are bent.',
      'Push through your front foot to step back up. Alternate legs.',
    ],
    easier: 'Take a shorter step and lower only halfway.',
    frames: ['start', 'peak'],
  },
  'bodyweight-squat': {
    name: 'Squat',
    gear: 'None',
    kit: 'Nothing',
    steps: [
      'Stand with feet shoulder-width apart, arms in front for balance.',
      'Sit your hips back and down as far as is comfortable, chest up.',
      'Push through your heels to stand.',
    ],
    easier: 'Squat down to a chair, like sit to stand.',
    frames: ['start', 'peak'],
  },
  'knee-push-ups': {
    name: 'Knee push-up',
    gear: 'Mat',
    kit: 'Floor or mat',
    steps: [
      'Start on your knees with hands a little wider than your shoulders.',
      'Keep a straight line from knees to head as you lower your chest toward the floor.',
      'Push back up until your arms are straight.',
    ],
    easier: 'Do incline push-ups on a counter.',
    frames: ['start', 'peak'],
  },
  'banded-good-morning': {
    name: 'Band good morning',
    gear: 'Loop band',
    kit: 'Loop band',
    steps: [
      'Stand on a band with feet hip-width apart, holding the top of it at your shoulders.',
      'With a slight knee bend, push your hips back and hinge forward, back flat.',
      'Squeeze your glutes to stand tall.',
    ],
    easier: 'Do it without the band, hands on your hips.',
    frames: ['start', 'peak'],
  },
  'step-ups': {
    name: 'Step-up',
    gear: 'Step',
    kit: 'Sturdy step or stair',
    steps: [
      'Stand facing a low, sturdy step, holding a rail if there is one.',
      'Step up with one foot and push through it to stand tall on the step.',
      'Step back down slowly. Finish all reps, then switch legs.',
    ],
    easier: 'Use a lower step.',
    frames: ['start', 'peak'],
  },
  plank: {
    name: 'Plank',
    gear: 'Mat',
    kit: 'Floor or mat',
    steps: [
      'Rest on your forearms and toes, elbows under your shoulders.',
      'Keep a straight line from head to heels, tummy tight.',
      'Breathe steadily and hold.',
    ],
    easier: 'Hold it on your knees.',
    frames: ['main'],
  },
  'push-up': {
    name: 'Push-up',
    gear: 'Mat',
    kit: 'Floor or mat',
    steps: [
      'Start in a high plank, hands a little wider than your shoulders.',
      'Lower your chest toward the floor, body in one straight line.',
      'Push back up until your arms are straight.',
    ],
    easier: 'Drop to your knees, or push up from a counter.',
    // RepDB's push-up starts at the bottom; people start at the top.
    frames: ['peak', 'start'],
  },
  'single-leg-glute-bridge': {
    name: 'Single-leg bridge',
    gear: 'Mat',
    kit: 'Floor or mat',
    steps: [
      'Lie on your back, knees bent, and lift one foot off the floor.',
      'Push through the other heel to lift your hips.',
      'Lower slowly. Finish all reps, then switch legs.',
    ],
    easier: 'Do regular glute bridges with both feet down.',
    frames: ['start', 'peak'],
  },
  'wall-sit': {
    name: 'Wall sit',
    gear: 'Wall',
    kit: 'A clear wall',
    steps: [
      'Lean your back against a wall and walk your feet forward.',
      'Slide down until your knees are bent, as low as is comfortable.',
      'Hold, keeping your back flat against the wall.',
    ],
    easier: 'Slide down less, so your knees are only slightly bent.',
    frames: ['main'],
  },
  'side-plank': {
    name: 'Side plank',
    gear: 'Mat',
    kit: 'Floor or mat',
    steps: [
      'Lie on your side, propped on your forearm, elbow under your shoulder.',
      'Lift your hips so your body is in a straight line.',
      'Hold, then switch sides.',
    ],
    easier: 'Keep your bottom knee on the floor.',
    frames: ['main'],
  },
  'banded-romanian-deadlift': {
    name: 'Band Romanian deadlift',
    gear: 'Loop band',
    kit: 'Loop band',
    steps: [
      'Stand on a band, holding it in both hands in front of your thighs.',
      'With soft knees, push your hips back and slide your hands down your legs, back flat.',
      'Squeeze your glutes to stand tall.',
    ],
    easier: 'Hinge only halfway, or skip the band.',
    frames: ['start', 'peak'],
  },
  superman: {
    name: 'Superman',
    gear: 'Mat',
    kit: 'Floor or mat',
    steps: [
      'Lie face down with your arms stretched out in front.',
      'Lift your arms, chest and legs a few inches off the floor.',
      'Hold for a second, then lower slowly.',
    ],
    easier: 'Lift only your arms, or only your legs.',
    frames: ['start', 'peak'],
  },
  'walking-lunge': {
    name: 'Walking lunge',
    gear: 'Space',
    kit: 'Room to walk a few steps',
    steps: [
      'Stand tall with room to walk forward.',
      'Step forward and lower until both knees are bent.',
      'Push up and bring your back foot through into the next step.',
    ],
    easier: 'Do reverse lunges holding a chair.',
    frames: ['start', 'peak'],
  },
  // Gym
  'horizontal-leg-press': {
    name: 'Leg press',
    gear: 'Machine',
    kit: 'Leg press machine',
    steps: [
      'Sit with your back flat on the pad, feet hip-width apart on the platform.',
      'Push the platform away until your legs are almost straight, without locking your knees.',
      'Bend your knees slowly to bring it back.',
    ],
    easier: 'Lower the weight and use a shorter range.',
    frames: ['start', 'peak'],
  },
  'chest-press-machine': {
    name: 'Chest press',
    gear: 'Machine',
    kit: 'Chest press machine',
    steps: [
      'Adjust the seat so the handles are level with your chest.',
      'Push the handles forward until your arms are almost straight.',
      'Return slowly until you feel a light stretch across your chest.',
    ],
    easier: 'Lower the weight.',
    frames: ['start', 'peak'],
  },
  'seated-cable-row': {
    name: 'Seated row',
    gear: 'Cable',
    kit: 'Cable row station',
    steps: [
      'Sit tall, feet on the platform, holding the handle with straight arms.',
      'Pull the handle to your lower ribs, squeezing your shoulder blades together.',
      'Let your arms straighten slowly.',
    ],
    easier: 'Lower the weight and keep the pull short.',
    frames: ['start', 'peak'],
  },
  'dumbbell-romanian-deadlift': {
    name: 'Romanian deadlift',
    gear: 'Dumbbells',
    kit: 'A pair of dumbbells',
    steps: [
      'Stand tall holding dumbbells in front of your thighs.',
      'With soft knees, push your hips back and slide the weights down your legs, back flat.',
      'Squeeze your glutes to stand back up.',
    ],
    easier: 'Use lighter weights and hinge only halfway.',
    frames: ['start', 'peak'],
  },
  'lat-pulldown': {
    name: 'Lat pulldown',
    gear: 'Cable',
    kit: 'Lat pulldown machine',
    steps: [
      'Sit with your thighs under the pad and hold the bar a little wider than your shoulders.',
      'Pull the bar down to your upper chest, elbows down and back.',
      'Let the bar rise slowly until your arms are straight.',
    ],
    easier: 'Lower the weight.',
    frames: ['start', 'peak'],
  },
  'goblet-squat': {
    name: 'Goblet squat',
    gear: 'Kettlebell',
    kit: 'Kettlebell or dumbbell',
    steps: [
      'Hold a weight at your chest, feet shoulder-width apart.',
      'Sit your hips back and down, keeping your chest up.',
      'Push through your heels to stand.',
    ],
    easier: 'Squat down to a bench, or use a lighter weight.',
    frames: ['start', 'peak'],
  },
  'machine-shoulder-press': {
    name: 'Shoulder press',
    gear: 'Machine',
    kit: 'Shoulder press machine',
    steps: [
      'Adjust the seat so the handles start at shoulder height.',
      'Press the handles up until your arms are almost straight.',
      'Lower slowly back to shoulder height.',
    ],
    easier: 'Lower the weight.',
    frames: ['start', 'peak'],
  },
  'seated-leg-curl': {
    name: 'Seated leg curl',
    gear: 'Machine',
    kit: 'Leg curl machine',
    steps: [
      'Sit with the pad behind your lower legs and the thigh pad snug.',
      'Curl your heels down and back as far as is comfortable.',
      'Return slowly.',
    ],
    easier: 'Lower the weight.',
    frames: ['start', 'peak'],
  },
  'chest-supported-db-row': {
    name: 'Chest-supported row',
    gear: 'Bench',
    kit: 'Incline bench and dumbbells',
    steps: [
      'Lie face down on an incline bench, a dumbbell in each hand.',
      'Pull the weights up toward your hips, squeezing your shoulder blades.',
      'Lower slowly until your arms are straight.',
    ],
    easier: 'Use lighter dumbbells.',
    frames: ['start', 'peak'],
  },
  'leg-extension': {
    name: 'Leg extension',
    gear: 'Machine',
    kit: 'Leg extension machine',
    steps: [
      'Sit with the pad on the front of your lower legs.',
      'Straighten your knees to lift the pad.',
      'Lower slowly.',
    ],
    easier: 'Lower the weight.',
    frames: ['start', 'peak'],
  },
  'db-lunge': {
    name: 'Dumbbell lunge',
    gear: 'Dumbbells',
    kit: 'A pair of dumbbells',
    steps: [
      'Stand tall with a dumbbell in each hand.',
      'Step forward and lower until both knees are bent.',
      'Push back to standing. Alternate legs.',
    ],
    easier: 'Do it without weights, holding onto something for balance.',
    frames: ['start', 'peak'],
  },
  'cable-pallof-press': {
    name: 'Pallof press',
    gear: 'Cable',
    kit: 'Cable machine',
    steps: [
      'Stand side-on to a cable machine, holding the handle at your chest.',
      "Press the handle straight out and hold it there, without letting it pull you around.",
      'Bring it back to your chest. Finish all reps, then face the other way.',
    ],
    easier: 'Lower the weight, or stand a little closer to the machine.',
    frames: ['start', 'peak'],
  },
  'db-bench-press': {
    name: 'Dumbbell bench press',
    gear: 'Bench',
    kit: 'Flat bench and dumbbells',
    steps: [
      'Lie on a flat bench with a dumbbell in each hand at chest level.',
      'Press the weights up until your arms are straight.',
      'Lower slowly back to your chest.',
    ],
    easier: 'Use lighter dumbbells, or the chest press machine.',
    frames: ['start', 'peak'],
  },
  'single-arm-db-row': {
    name: 'One-arm row',
    gear: 'Bench',
    kit: 'Bench and a dumbbell',
    steps: [
      'Put one hand and knee on a bench, holding a dumbbell in the other hand.',
      'Pull the weight up to your hip, elbow close to your side.',
      'Lower slowly. Finish all reps, then switch arms.',
    ],
    easier: 'Use a lighter dumbbell.',
    frames: ['start', 'peak'],
  },
  'bulgarian-split-squat': {
    name: 'Bulgarian split squat',
    gear: 'Bench',
    kit: 'Bench and dumbbells',
    steps: [
      'Stand in front of a bench with the top of one foot resting on it behind you.',
      'Lower your back knee toward the floor, keeping your chest up.',
      'Push through your front foot to rise. Finish all reps, then switch legs.',
    ],
    easier: 'Skip the weights, or do split squats with both feet on the floor.',
    frames: ['start', 'peak'],
  },
  'dumbbell-shoulder-press': {
    name: 'Dumbbell shoulder press',
    gear: 'Dumbbells',
    kit: 'A pair of dumbbells',
    steps: [
      'Sit or stand with dumbbells at shoulder height.',
      'Press the weights overhead until your arms are straight.',
      'Lower slowly back to your shoulders.',
    ],
    easier: 'Use lighter dumbbells, or the shoulder press machine.',
    frames: ['start', 'peak'],
  },
  'dumbbell-hip-thrust': {
    name: 'Hip thrust',
    gear: 'Bench',
    kit: 'Bench and a dumbbell',
    steps: [
      'Sit on the floor with your upper back against a bench and a dumbbell on your hips.',
      'Push through your heels to lift your hips until your body is flat from shoulders to knees.',
      'Squeeze at the top, then lower slowly.',
    ],
    easier: 'Do glute bridges on the floor.',
    frames: ['start', 'peak'],
  },
  'dumbbell-farmers-walk': {
    name: "Farmer's carry",
    gear: 'Dumbbells',
    kit: 'A pair of heavy dumbbells',
    steps: [
      'Hold a heavy dumbbell in each hand at your sides.',
      'Stand tall, shoulders back, and walk with short, steady steps.',
      'Keep walking for the time, then set the weights down carefully.',
    ],
    easier: 'Use lighter dumbbells.',
    frames: ['main'],
  },
};

/** One move in a workout: how many reps (or seconds), and whether that's per leg, side or arm. */
export type Rx = { ex: string; reps: number; unit?: 'reps' | 'sec'; each?: 'leg' | 'side' | 'arm' };

export type PlanDef = {
  title: string;
  sub: string;
  sets: 2 | 3;
  restSec: number;
  minutes: number;
  workouts: Record<WorkoutKey, Rx[]>;
};

const r = (ex: string, reps: number, each?: Rx['each']): Rx => ({ ex, reps, each });
const hold = (ex: string, sec: number, each?: Rx['each']): Rx => ({ ex, reps: sec, unit: 'sec', each });

/** The six standard plans. Each has two fixed workouts, A and B, done 3 times a week. */
export const PLANS: Record<Place, Record<Level, PlanDef>> = {
  home: {
    1: {
      title: 'Starting out',
      sub: 'Bodyweight and a chair. 6 moves, 2 sets each.',
      sets: 2,
      restSec: 45,
      minutes: 20,
      workouts: {
        A: [r('box-squat', 10), r('wall-push-ups', 8), r('glute-bridge', 12), r('band-pull-apart', 12), r('bodyweight-calf-raise', 12), r('bird-dog', 6, 'side')],
        B: [r('box-squat', 10), r('wall-push-ups', 8), r('glute-bridge', 12), r('band-pull-apart', 12), r('split-squat', 6, 'leg'), r('dead-bug', 8, 'side')],
      },
    },
    2: {
      title: 'Building',
      sub: 'Add a loop band. 6 moves, 3 sets each.',
      sets: 3,
      restSec: 45,
      minutes: 25,
      workouts: {
        A: [r('banded-squat', 10), r('incline-push-ups', 8), r('banded-glute-bridge', 12), r('band-pull-apart', 15), r('bodyweight-reverse-lunge', 6, 'leg'), r('dead-bug', 10, 'side')],
        B: [r('bodyweight-squat', 12), r('knee-push-ups', 8), r('banded-good-morning', 10), r('band-pull-apart', 15), r('step-ups', 8, 'leg'), hold('plank', 20)],
      },
    },
    3: {
      title: 'Stronger',
      sub: 'Harder versions, like full push-ups. 3 sets each.',
      sets: 3,
      restSec: 60,
      minutes: 25,
      workouts: {
        A: [r('split-squat', 8, 'leg'), r('push-up', 8), r('single-leg-glute-bridge', 8, 'leg'), r('band-pull-apart', 15), hold('wall-sit', 30), hold('side-plank', 20, 'side')],
        B: [r('banded-squat', 15), r('push-up', 10), r('banded-romanian-deadlift', 12), r('superman', 10), r('walking-lunge', 8, 'leg'), hold('plank', 40)],
      },
    },
  },
  gym: {
    1: {
      title: 'Starting out',
      sub: 'Machines that guide the movement. 2 sets each.',
      sets: 2,
      restSec: 60,
      minutes: 25,
      workouts: {
        A: [r('horizontal-leg-press', 12), r('chest-press-machine', 10), r('seated-cable-row', 12), r('dumbbell-romanian-deadlift', 10), r('lat-pulldown', 10), hold('plank', 30)],
        B: [r('goblet-squat', 10), r('machine-shoulder-press', 10), r('seated-leg-curl', 12), r('chest-supported-db-row', 10), r('leg-extension', 12), r('dead-bug', 8, 'side')],
      },
    },
    2: {
      title: 'Building',
      sub: 'The same machines, 3 sets each.',
      sets: 3,
      restSec: 60,
      minutes: 30,
      workouts: {
        A: [r('horizontal-leg-press', 10), r('chest-press-machine', 10), r('seated-cable-row', 10), r('dumbbell-romanian-deadlift', 10), r('lat-pulldown', 10), hold('plank', 40)],
        B: [r('goblet-squat', 10), r('machine-shoulder-press', 10), r('seated-leg-curl', 12), r('chest-supported-db-row', 10), r('db-lunge', 8, 'leg'), r('cable-pallof-press', 10, 'side')],
      },
    },
    3: {
      title: 'Stronger',
      sub: 'Free weights: dumbbells and a bench. 3 sets each.',
      sets: 3,
      restSec: 75,
      minutes: 35,
      workouts: {
        A: [r('goblet-squat', 12), r('db-bench-press', 8), r('single-arm-db-row', 10, 'arm'), r('dumbbell-romanian-deadlift', 8), r('lat-pulldown', 8), hold('side-plank', 30, 'side')],
        B: [r('bulgarian-split-squat', 8, 'leg'), r('dumbbell-shoulder-press', 8), r('dumbbell-hip-thrust', 10), r('seated-cable-row', 10), hold('dumbbell-farmers-walk', 30), r('cable-pallof-press', 10, 'side')],
      },
    },
  },
};

export function planDef(p: StrengthPlan): PlanDef {
  return PLANS[p.where][p.level];
}

/** "Home plan · level 1" */
export function planName(p: StrengthPlan): string {
  return `${p.where === 'home' ? 'Home' : 'Gym'} plan · level ${p.level}`;
}

/** "Full body A" */
export function workoutName(w: WorkoutKey): string {
  return `Full body ${w}`;
}

/** "10", "30 sec"; with `each`, "6 each leg". */
export function rxAmount(rx: Rx): string {
  const base = rx.unit === 'sec' ? `${rx.reps} sec` : `${rx.reps}`;
  return rx.each ? `${base} each ${rx.each}` : base;
}

/** "2 × 10", "3 × 20 sec each side" */
export function rxLine(rx: Rx, sets: number): string {
  return `${sets} × ${rxAmount(rx)}`;
}

/** Equipment chips for a workout, in the order the moves need them. */
export function workoutGear(moves: Rx[]): string[] {
  const out: string[] = [];
  for (const m of moves) {
    const g = EXERCISES[m.ex].gear;
    if (g !== 'None' && !out.includes(g)) out.push(g);
  }
  return out;
}

/** One finished workout. `workout` is 'own' for a session logged without the guided plan. */
export type Session = {
  id: string;
  at: number;
  where: Place;
  level: Level;
  workout: WorkoutKey | 'own';
  minutes: number;
  sets: number;
  moves: number;
};

/** A after B and B after A; A to begin with. Own workouts don't change the order. */
export function nextWorkout(sessions: Session[]): WorkoutKey {
  const last = [...sessions].filter((s) => s.workout !== 'own').sort((a, b) => b.at - a.at)[0];
  return last?.workout === 'A' ? 'B' : 'A';
}

/**
 * Sessions in the last 7 days (today and the 6 days before), oldest first: the same window as the
 * Muscle Guard score and the Today tab.
 */
export function sessionsLast7(sessions: Session[], now: Date = new Date()): Session[] {
  const from = new Date(now);
  from.setHours(0, 0, 0, 0);
  from.setDate(from.getDate() - 6);
  return sessions.filter((s) => s.at >= from.getTime() && s.at <= now.getTime()).sort((a, b) => a.at - b.at);
}
