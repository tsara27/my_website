// Conversion helpers
const M_TO_MILES = 0.000621371;
const KM_TO_MILES = 0.621371;
const MILES_TO_KM = 1.60934;

/**
 * Balke 15-Minute Run Test VO2 Max Formula:
 * VO2max = (((Distance in meters / 15) - 133) * 0.172) + 33.3
 */
function calculateBalkeVO2(distanceMeters) {
  if (distanceMeters < 1200) distanceMeters = 1200;
  const speedMperMin = distanceMeters / 15.0;
  let vo2 = ((speedMperMin - 133) * 0.172) + 33.3;
  if (vo2 < 20) vo2 = 20;
  return vo2;
}

// Categorize VO2 Max based on population standards
function getFitnessTier(vo2) {
  if (vo2 >= 58) return { label: 'Superior / Elite', badgeClass: 'text-pink-400 bg-pink-500/20 border-pink-500/40', pct: 95 };
  if (vo2 >= 50) return { label: 'Excellent', badgeClass: 'text-magenta-400 bg-magenta-500/20 border-magenta-500/40', pct: 85 };
  if (vo2 >= 42) return { label: 'Good', badgeClass: 'text-emerald-400 bg-emerald-500/20 border-emerald-500/40', pct: 65 };
  if (vo2 >= 35) return { label: 'Fair / Average', badgeClass: 'text-yellow-400 bg-yellow-500/20 border-yellow-500/40', pct: 45 };
  return { label: 'Novice Foundation', badgeClass: 'text-gray-300 bg-gray-500/20 border-gray-500/40', pct: 25 };
}

/**
 * Calculate Recommended Weekly Mileage (peak of a normal build, in km)
 *
 * Experience level + event set the volume RANGE, because orthopedic durability
 * (tendons, bone) adapts more slowly than the cardiovascular system and is the
 * main limiter of safe volume. Ranges are calibrated to the peak weekly volume
 * of widely used plans (Higdon novice/intermediate, Pfitzinger 18/55–18/85,
 * Daniels 2Q, elite group norms).
 *
 * VO2max then positions the runner INSIDE that range, relative to the VO2
 * typical for their level. A talented beginner reaches the top of the beginner
 * range but is not pushed into intermediate volume.
 */
const VOLUME_RANGES_KM = {
  '5k':     { beginner: [20, 35], intermediate: [35, 55], advanced: [55, 85],  elite: [90, 140] },
  half:     { beginner: [25, 45], intermediate: [40, 65], advanced: [65, 100], elite: [100, 160] },
  marathon: { beginner: [40, 60], intermediate: [55, 85], advanced: [85, 130], elite: [130, 200] },
  base:     { beginner: [20, 40], intermediate: [35, 60], advanced: [60, 90],  elite: [90, 150] }
};

// VO2max (ml/kg/min) spanning the bottom → top of each level's volume range
const LEVEL_VO2_BANDS = {
  beginner:     [30, 45],
  intermediate: [38, 52],
  advanced:     [45, 60],
  elite:        [55, 75]
};

function calculateWeeklyMileage(vo2, level, event, modifier) {
  const ranges = VOLUME_RANGES_KM[event] || VOLUME_RANGES_KM.base;
  const [volLo, volHi] = ranges[level] || ranges.intermediate;
  const [vo2Lo, vo2Hi] = LEVEL_VO2_BANDS[level] || LEVEL_VO2_BANDS.intermediate;

  const position = Math.min(Math.max((vo2 - vo2Lo) / (vo2Hi - vo2Lo), 0), 1);
  const targetKm = Math.max(15, (volLo + position * (volHi - volLo)) * modifier);

  return {
    target: Math.round(targetKm),
    min: Math.round(targetKm * 0.85),
    max: Math.round(targetKm * 1.15),
    range: [volLo, volHi],
    position
  };
}

/**
 * Calculate training paces (sec per km or sec per mile) from 15-minute speed
 */
function calculatePaces(distanceMeters) {
  // 15-min pace = distance in meters / 15 minutes
  // Velocity in km/h:
  const vKmh = (distanceMeters / 1000) / (15 / 60);
  // Velocity in meters/sec:
  const vMs = distanceMeters / (15 * 60);

  // Pace for 100% vVO2 (sec per km)
  const secPerKmVO2 = 1000 / vMs;

  // Training zones as fraction of vVO2 velocity:
  // Interval: 95% - 100%
  // Threshold: 85% - 90%
  // Marathon: 75% - 84%
  // Easy: 65% - 75%
  const paceIntervalLow = secPerKmVO2 / 1.00;
  const paceIntervalHigh = secPerKmVO2 / 0.95;

  const paceThresholdLow = secPerKmVO2 / 0.90;
  const paceThresholdHigh = secPerKmVO2 / 0.85;

  const paceMarathonLow = secPerKmVO2 / 0.84;
  const paceMarathonHigh = secPerKmVO2 / 0.75;

  const paceEasyLow = secPerKmVO2 / 0.74;
  const paceEasyHigh = secPerKmVO2 / 0.65;

  return {
    vKmh,
    easy: [paceEasyLow, paceEasyHigh],
    marathon: [paceMarathonLow, paceMarathonHigh],
    threshold: [paceThresholdLow, paceThresholdHigh],
    interval: [paceIntervalLow, paceIntervalHigh]
  };
}

function formatPace(seconds, toMiles = false) {
  if (toMiles) {
    seconds = seconds * MILES_TO_KM;
  }
  const mins = Math.floor(seconds / 60);
  const secs = Math.round(seconds % 60);
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

/**
 * Generate 7-day schedule distribution according to number of running days
 */
function generateWeeklySchedule(totalVol, days, unit) {
  // Proportions for day assignments based on running days (3 to 7 days)
  const templates = {
    3: [
      { day: 'Monday', name: 'Rest / Active Mobility', type: 'Rest', share: 0, desc: 'Full recovery or light stretching' },
      { day: 'Tuesday', name: 'Aerobic Base Run', type: 'Easy', share: 0.28, desc: 'Conversational rhythm + 4x 20s strides' },
      { day: 'Wednesday', name: 'Rest / Cross-Training', type: 'Rest', share: 0, desc: 'Rest or low impact cycle/swim' },
      { day: 'Thursday', name: 'Lactate Threshold Tempo', type: 'Quality', share: 0.28, desc: 'Warmup + 20-30 min sustained threshold tempo' },
      { day: 'Friday', name: 'Rest / Core Work', type: 'Rest', share: 0, desc: 'Rest & restorative nutrition' },
      { day: 'Saturday', name: 'Long Aerobic Run', type: 'Long', share: 0.44, desc: 'Steady endurance run in Zone 1/2' },
      { day: 'Sunday', name: 'Rest / Recovery Walk', type: 'Rest', share: 0, desc: 'Full restoration before new week' }
    ],
    4: [
      { day: 'Monday', name: 'Rest / Cross-Training', type: 'Rest', share: 0, desc: 'Rest or mobility yoga' },
      { day: 'Tuesday', name: 'Aerobic Foundation Run', type: 'Easy', share: 0.22, desc: 'Zone 2 aerobic running' },
      { day: 'Wednesday', name: 'VO₂ Max Interval Session', type: 'Interval', share: 0.20, desc: 'Warmup + 5x 800m intervals w/ 2m jog' },
      { day: 'Thursday', name: 'Rest / Core Strength', type: 'Rest', share: 0, desc: 'Strength training & recovery' },
      { day: 'Friday', name: 'Recovery Flush Run', type: 'Recovery', share: 0.18, desc: 'Ultra-easy flush run' },
      { day: 'Saturday', name: 'Progression Long Run', type: 'Long', share: 0.40, desc: 'Endurance volume finishing at marathon pace' },
      { day: 'Sunday', name: 'Rest / Complete Restoration', type: 'Rest', share: 0, desc: 'Rest' }
    ],
    5: [
      { day: 'Monday', name: 'Rest or Mobility Work', type: 'Rest', share: 0, desc: 'Complete recovery day' },
      { day: 'Tuesday', name: 'Easy Aerobic + Strides', type: 'Easy', share: 0.18, desc: 'Aerobic base + 5x 100m neuromuscular strides' },
      { day: 'Wednesday', name: 'Lactate Threshold Cruise Intervals', type: 'Quality', share: 0.20, desc: 'Warmup + 3x 2km @ Threshold pace' },
      { day: 'Thursday', name: 'Recovery Base Run', type: 'Recovery', share: 0.14, desc: 'Relaxed aerobic run' },
      { day: 'Friday', name: 'Rest / Dynamic Mobility', type: 'Rest', share: 0, desc: 'Rest before weekend sessions' },
      { day: 'Saturday', name: 'Long Aerobic Run', type: 'Long', share: 0.33, desc: 'Cornerstone aerobic endurance session' },
      { day: 'Sunday', name: 'Easy Aerobic Flush', type: 'Easy', share: 0.15, desc: 'Light conversational run to clear fatigue' }
    ],
    6: [
      { day: 'Monday', name: 'Recovery Flush Run', type: 'Recovery', share: 0.12, desc: 'Easy recovery effort' },
      { day: 'Tuesday', name: 'Threshold / Tempo Session', type: 'Quality', share: 0.20, desc: 'Warmup + continuous tempo at Zone 3' },
      { day: 'Wednesday', name: 'Aerobic Foundation Run', type: 'Easy', share: 0.15, desc: 'Standard Zone 2 aerobic mileage' },
      { day: 'Thursday', name: 'VO₂ Max Interval Day', type: 'Interval', share: 0.15, desc: 'Warmup + 6x 600m hard w/ equal jog' },
      { day: 'Friday', name: 'Rest or Light Shakeout', type: 'Rest', share: 0, desc: 'Full rest day' },
      { day: 'Saturday', name: 'Signature Long Run', type: 'Long', share: 0.26, desc: 'Long endurance block' },
      { day: 'Sunday', name: 'Aerobic Recovery Run', type: 'Easy', share: 0.12, desc: 'Conversational aerobic recovery' }
    ],
    7: [
      { day: 'Monday', name: 'Recovery Flush Jog', type: 'Recovery', share: 0.10, desc: 'Gentle recovery shakeout' },
      { day: 'Tuesday', name: 'Lactate Threshold Workout', type: 'Quality', share: 0.18, desc: 'Structured tempo intervals' },
      { day: 'Wednesday', name: 'Aerobic Base Run', type: 'Easy', share: 0.15, desc: 'Pure aerobic mileage' },
      { day: 'Thursday', name: 'VO₂ Max Speed Repeats', type: 'Interval', share: 0.14, desc: 'Fast intervals with full recovery' },
      { day: 'Friday', name: 'Recovery Run + Form Drill', type: 'Recovery', share: 0.11, desc: 'Easy aerobic + running mechanics' },
      { day: 'Saturday', name: 'Long Endurance Run', type: 'Long', share: 0.22, desc: 'Overload volume session' },
      { day: 'Sunday', name: 'Aerobic Base Maintenance', type: 'Easy', share: 0.10, desc: 'Light aerobic maintenance run' }
    ]
  };

  const plan = templates[days] || templates[5];
  return plan.map(item => {
    const itemDist = item.share > 0 ? (totalVol * item.share) : 0;
    return {
      ...item,
      distanceFormatted: itemDist > 0 ? `${itemDist.toFixed(1)} ${unit}` : 'Rest'
    };
  });
}


/* ------------------------------------------------------------------
 * AEROBIC BASE BUILDER
 * ------------------------------------------------------------------
 * Heart rate (Karvonen / heart-rate reserve method):
 *   HRmax  = measured value if provided, else 208 - 0.7 × age (Tanaka et al., 2001)
 *   HRR    = HRmax - resting HR
 *   Target = resting HR + %intensity × HRR  (Zone 2 = 60–70% HRR)
 *   MAF    = 180 - age                      (Maffetone ceiling, age mode only)
 *
 * Pace (tied to the same intensity as the HR zone):
 *   %HRR ≈ %VO2 reserve                     (Swain & Leutholtz, 1997)
 *   VO2  = 0.2 × v + 3.5  (v in m/min)      (ACSM running equation)
 *   => v = f × (VO2max - 3.5) / 0.2
 *
 * Volume: 3:1 build/deload mesocycles. Build rate, absolute step cap and deload depth
 * depend on experience (see BASE_LEVEL_RULES). Capped at prescribed volume.
 * ------------------------------------------------------------------ */

// Intensity bands shared by HR and pace (fraction of HR reserve ≈ fraction of VO2 reserve)
const AEROBIC_ZONES = {
  z1:     { name: 'Zone 1 · Recovery',     short: 'Z1',     hrr: [0.50, 0.60] },
  z2:     { name: 'Zone 2 · Aerobic Base', short: 'Z2',     hrr: [0.60, 0.70] },
  z2hi:   { name: 'Upper Zone 2',          short: 'Z2+',    hrr: [0.65, 0.70] },
  steady: { name: 'Steady · Low Zone 3',   short: 'Steady', hrr: [0.70, 0.78] }
};

// Pass either age (HRmax estimated) or measuredMaxHr (used directly), not both.
function calculateHeartRateZones({ age = null, measuredMaxHr = null, restingHr }) {
  const isMeasured = measuredMaxHr != null;
  const hrMax = isMeasured ? Math.round(measuredMaxHr) : Math.round(208 - 0.7 * age);
  const maf = isMeasured ? null : 180 - age;
  const rhr = (restingHr && restingHr >= 30 && restingHr < hrMax) ? restingHr : 60;
  const hrr = hrMax - rhr;
  const zones = {};
  Object.entries(AEROBIC_ZONES).forEach(([key, z]) => {
    zones[key] = z.hrr.map(f => Math.round(rhr + f * hrr));
  });
  return {
    hrMax, maf, restingHr: rhr, hrr, zones,
    hrMaxSource: isMeasured ? 'measured' : 'age',
    method: 'Karvonen (% HR reserve)',
    z2: zones.z2,
    steady: zones.steady
  };
}

// Pace in sec/km for each zone: [fast, slow]
function calculateAerobicPaces(vo2max) {
  const secPerKm = f => 60000 / ((f * (vo2max - 3.5)) / 0.2);
  const paces = {};
  Object.entries(AEROBIC_ZONES).forEach(([key, z]) => {
    paces[key] = [secPerKm(z.hrr[1]), secPerKm(z.hrr[0])];
  });
  return paces;
}

/**
 * Level rules for the base phase.
 *  growth     – weekly build rate. Novices: keep ≤ ~10%/wk (Nielsen 2014: >30% over 2 wks ↑ injury).
 *               Elites build slower in % terms: they already train near their ceiling.
 *  maxStepKm  – absolute weekly increase cap, so high-volume runners don't add 10+ km at once.
 *  deload     – recovery-week volume vs previous build week. Less experienced runners need deeper deloads.
 *  longRunCapMin – time cap (Daniels: long run ≤ ~150 min for most runners).
 */
const BASE_LEVEL_RULES = {
  beginner:     { growth: 1.06, maxStepKm: 3,  deload: 0.70, longRunCapMin: 90,  steadyMaxMin: 20 },
  intermediate: { growth: 1.08, maxStepKm: 5,  deload: 0.75, longRunCapMin: 120, steadyMaxMin: 30 },
  advanced:     { growth: 1.10, maxStepKm: 8,  deload: 0.80, longRunCapMin: 150, steadyMaxMin: 40 },
  elite:        { growth: 1.07, maxStepKm: 10, deload: 0.85, longRunCapMin: 165, steadyMaxMin: 45 }
};

// Long run share of weekly volume by run days. Fewer days → bigger share, but always
// clearly longer than an easy run (Daniels: ~25–30% of weekly volume at 5–6 days).
const LONG_RUN_SHARE_BY_DAYS = { 3: 0.40, 4: 0.33, 5: 0.28, 6: 0.25, 7: 0.22 };

const midPace = r => (r[0] + r[1]) / 2;

/**
 * Progression run prescriptions.
 *  - Development: "Zone 2 progression" on an easy day. Run the first 2/3 in Z2,
 *    then drift to the top of Z2 for the final third. Teaches pacing without leaving the aerobic zone.
 *  - Aerobic Strength: "Steady-finish long run". The steady block grows each build week
 *    (15 → 20 → 25 → … min, capped by level and at 35% of the long run) to raise aerobic threshold.
 */
function buildZ2Progression(km, paces) {
  const finishKm = km / 3;
  return {
    kind: 'progression', title: 'Z2 Progression Run', km,
    segments: [
      { zone: 'z2',   km: km - finishKm, label: 'Settle in: low–mid Zone 2' },
      { zone: 'z2hi', km: finishKm,      label: 'Final third: drift to top of Zone 2' }
    ],
    note: 'Pace rises, effort stays aerobic. Never cross into Steady HR.'
  };
}

function buildSteadyFinishLongRun(km, steadyMin, paces) {
  const steadyKm = Math.min((steadyMin * 60) / midPace(paces.steady), km * 0.35);
  const warmKm = Math.min(2, km * 0.15);
  return {
    kind: 'progression', title: 'Steady-Finish Progression Long Run', km, steadyMin,
    segments: [
      { zone: 'z1',     km: warmKm,                  label: 'Warm-up: easy jog' },
      { zone: 'z2',     km: km - warmKm - steadyKm,  label: 'Aerobic block: steady Zone 2' },
      { zone: 'steady', km: steadyKm,                label: `Finish: ~${Math.round(steadyKm * midPace(paces.steady) / 60)} min at Steady` }
    ],
    note: 'Only progress if HR in the Zone 2 block stayed stable. Stop the steady block if form breaks.'
  };
}

/**
 * Build a week-by-week aerobic base plan (all volumes in km). Every session carries its HR zone(s).
 */
function generateAerobicBasePlan({ startKm, peakKm, weeks, level, days, vo2max }) {
  const rules = BASE_LEVEL_RULES[level] || BASE_LEVEL_RULES.intermediate;
  const paces = calculateAerobicPaces(vo2max);
  const z2MidSecPerKm = midPace(paces.z2);
  const longRunCapKm = (rules.longRunCapMin * 60) / z2MidSecPerKm;

  startKm = Math.max(10, startKm);
  peakKm = Math.max(startKm, peakKm);

  const phaseOf = w => {
    const third = weeks / 3;
    if (w <= third) return 'Foundation';
    if (w <= third * 2) return 'Development';
    return 'Aerobic Strength';
  };

  const keySession = {
    'Foundation': 'All runs in Zone 2. Add 4–6 × 20s relaxed strides after 2 easy runs.',
    'Development': 'Zone 2 + 6–10 × 10s flat-road sprints once a week. One Z2 progression run.',
    'Aerobic Strength': 'Long run becomes a steady-finish progression run. Keep flat sprints + strides.',
    'Recovery': `Deload: −${Math.round((1 - rules.deload) * 100)}% volume, strides only. Let adaptations consolidate.`
  };

  const plan = [];
  let buildVol = startKm;
  let strengthBuildWeeks = 0;
  for (let w = 1; w <= weeks; w++) {
    const isDeload = w % 4 === 0;
    let vol;
    if (isDeload) {
      vol = buildVol * rules.deload;
    } else {
      if (w > 1) buildVol = Math.min(peakKm, buildVol * rules.growth, buildVol + rules.maxStepKm);
      vol = buildVol;
    }

    const longShare = LONG_RUN_SHARE_BY_DAYS[days] || 0.28;
    const longRun = Math.min(vol * longShare, longRunCapKm);
    const easyCount = Math.max(days - 1, 1);
    const easyRun = (vol - longRun) / easyCount;
    const phase = isDeload ? 'Recovery' : phaseOf(w);

    // Long run
    const sessions = [];
    let progressionText = '';
    if (phase === 'Aerobic Strength') {
      const steadyMin = Math.min(15 + strengthBuildWeeks * 5, rules.steadyMaxMin);
      strengthBuildWeeks++;
      const lr = buildSteadyFinishLongRun(longRun, steadyMin, paces);
      sessions.push(lr);
      const s = lr.segments;
      progressionText = `Progression long run: ${s[0].km.toFixed(1)} km Z1 → ${s[1].km.toFixed(1)} km Z2 → ${s[2].km.toFixed(1)} km Steady (~${steadyMin} min).`;
    } else {
      sessions.push({
        kind: 'long', title: 'Long Aerobic Run', km: longRun,
        segments: [{ zone: 'z2', km: longRun, label: 'Even Zone 2 throughout' }]
      });
    }

    // Easy days
    for (let i = 0; i < easyCount; i++) {
      if (phase === 'Development' && i === 0 && easyCount >= 2) {
        const pr = buildZ2Progression(easyRun, paces);
        sessions.push(pr);
        progressionText = `Z2 progression run: ${pr.segments[0].km.toFixed(1)} km Z2 → ${pr.segments[1].km.toFixed(1)} km upper Z2.`;
      } else if ((phase === 'Development' || phase === 'Aerobic Strength') && i === easyCount - 1) {
        sessions.push({
          kind: 'easy', title: 'Easy Run + Flat Sprints', km: easyRun,
          segments: [{ zone: 'z2', km: easyRun, label: 'Zone 2, then 6–10 × 10s flat-road sprints @ ~95% effort, 2 min walk recovery (effort-based)' }]
        });
      } else if (phase === 'Recovery' && i === 0) {
        sessions.push({
          kind: 'recovery', title: 'Recovery Run', km: easyRun,
          segments: [{ zone: 'z1', km: easyRun, label: 'Very easy, nasal-breathing effort' }]
        });
      } else {
        const strides = i < 2 && phase !== 'Development';
        sessions.push({
          kind: 'easy', title: strides ? 'Easy Run + Strides' : 'Easy Aerobic Run', km: easyRun,
          segments: [{ zone: 'z2', km: easyRun, label: strides ? 'Zone 2, then 4–6 × 20s strides' : 'Conversational Zone 2' }]
        });
      }
    }

    let session = keySession[phase];
    if (progressionText) session += ' ' + progressionText;
    if (w === weeks) session += ' Re-test Balke 15-min run at the end of this week.';

    plan.push({
      week: w,
      phase,
      volumeKm: vol,
      longRunKm: longRun,
      easyRunKm: easyRun,
      minutes: Math.round(sessions.reduce((t, ss) =>
        t + ss.segments.reduce((a, seg) => a + seg.km * midPace(paces[seg.zone]), 0), 0) / 60),
      session,
      sessions
    });
  }
  return { plan, paces, longRunCapMin: rules.longRunCapMin, steadyMaxMin: rules.steadyMaxMin };
}

// Treadmill speed (km/h) for a pace range [fast, slow] in sec/km → "slow–fast" ascending
function formatKphRange(range) {
  const kph = sec => (3600 / sec).toFixed(1);
  return `${kph(range[1])}–${kph(range[0])}`;
}

function formatDuration(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m < 10 ? '0' : ''}${m}m` : `${m}m`;
}
