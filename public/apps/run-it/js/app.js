// State management
const state = {
  unit: 'km', // 'km' or 'mi'
  balkeDistanceMeters: 3400,
  runnerLevel: 'intermediate',
  targetEvent: 'half',
  trainingDays: 5,
  intensityModifier: 1.0,
  athleteName: 'Jane Doe',
  targetDate: 'Upcoming Season',
  planMode: 'race', // 'race' or 'base'
  age: 30,
  hrMaxSource: 'age', // 'age' or 'measured'
  maxHr: null,
  restingHr: 60,
  baseCurrentKm: 25,
  baseWeeks: 12
};

const MODE_ACTIVE_CLASS = 'py-2 rounded-lg font-semibold transition-all bg-magenta-600 text-white shadow-sm';
const MODE_INACTIVE_CLASS = 'py-2 rounded-lg font-semibold transition-all text-gray-400 hover:text-white';

// Progression run templates shown in the dashboard and the PDF
function getProgressionGuide(base) {
  return [
    {
      title: 'Z2 Progression Run',
      when: 'Development phase · 1× per week on an easy day',
      steps: [
        { zone: 'z2',   text: 'First 2/3: settle into low–mid Zone 2' },
        { zone: 'z2hi', text: 'Final 1/3: let pace drift up to the top of Zone 2' }
      ],
      rules: [
        'Increase pace, not effort. HR must never reach Steady.',
        'Breathing stays conversational the whole run.'
      ]
    },
    {
      title: 'Steady-Finish Long Run',
      when: 'Aerobic Strength phase · replaces the long run',
      steps: [
        { zone: 'z1',     text: 'Warm-up: 10–15 min (≤2 km) easy jog' },
        { zone: 'z2',     text: 'Aerobic block: even Zone 2' },
        { zone: 'steady', text: `Finish: 15 min, +5 min each build week (max ${base.steadyMaxMin} min)` }
      ],
      rules: [
        'Only add time if Zone 2 HR stayed stable (drift < 5%) in the aerobic block.',
        'Steady block ≤ 35% of the long run. Cut it short if form breaks.',
        'Deload weeks revert to a plain Zone 2 long run.'
      ]
    }
  ];
}

// Single source for the aerobic base plan so the dashboard and the report stay in sync
function computeBasePlan() {
  const vo2 = calculateBalkeVO2(state.balkeDistanceMeters);
  const mileage = calculateWeeklyMileage(vo2, state.runnerLevel, state.targetEvent, state.intensityModifier);
  const hr = state.hrMaxSource === 'measured' && state.maxHr
    ? calculateHeartRateZones({ measuredMaxHr: state.maxHr, restingHr: state.restingHr })
    : calculateHeartRateZones({ age: state.age, restingHr: state.restingHr });
  const base = generateAerobicBasePlan({
    startKm: state.baseCurrentKm,
    peakKm: mileage.target,
    weeks: state.baseWeeks,
    level: state.runnerLevel,
    days: state.trainingDays,
    vo2max: vo2
  });
  return { ...base, hr, peakKm: mileage.target };
}

// DOM Elements
const inputDistance = document.getElementById('test-distance');
const distanceUnitLabel = document.getElementById('distance-unit-label');
const selectRunnerLevel = document.getElementById('runner-level');
const selectTargetEvent = document.getElementById('target-event');
const inputDays = document.getElementById('input-days');
const daysDisplay = document.getElementById('days-display');
const intensitySlider = document.getElementById('intensity-slider');
const intensityPercentLabel = document.getElementById('intensity-percent-label');
const btnUnitKm = document.getElementById('unit-km');
const btnUnitMi = document.getElementById('unit-mi');
const btnExportPdf = document.getElementById('btn-export-pdf');
const athleteNameInput = document.getElementById('athlete-name');
const targetDateInput = document.getElementById('target-date');

// Helper Modal Elements
const btnTrackHelper = document.getElementById('btn-track-helper');
const trackHelperPanel = document.getElementById('track-helper-panel');
const btnCloseHelper = document.getElementById('btn-close-helper');
const btnApplyLaps = document.getElementById('btn-apply-laps');
const inputLaps = document.getElementById('input-laps');
const inputExtraMeters = document.getElementById('input-extra-meters');

// PDF Modal Elements
const pdfModal = document.getElementById('pdf-modal');
const btnClosePdfModal = document.getElementById('btn-close-pdf-modal');
const btnDirectDownloadPdf = document.getElementById('btn-direct-download-pdf');
const btnTriggerPrint = document.getElementById('btn-trigger-print');
const btnOpenPrintTab = document.getElementById('btn-open-print-tab');
const modalAthleteName = document.getElementById('modal-athlete-name');
const modalVo2 = document.getElementById('modal-vo2');
const modalVolume = document.getElementById('modal-volume');
const downloadText = document.getElementById('download-text');
const downloadIcon = document.getElementById('download-icon');

// Toast element
const toast = document.getElementById('toast');
const toastMessage = document.getElementById('toast-message');

function showToast(msg) {
  toastMessage.textContent = msg;
  toast.classList.remove('translate-y-24', 'opacity-0');
  toast.classList.add('translate-y-0', 'opacity-100');
  setTimeout(() => {
    toast.classList.remove('translate-y-0', 'opacity-100');
    toast.classList.add('translate-y-24', 'opacity-0');
  }, 3000);
}

function renderApp() {
  const isMiles = state.unit === 'mi';
  const unitLabel = isMiles ? 'Miles' : 'KM';
  const paceUnit = isMiles ? 'min/mi' : 'min/km';

  // 1. Calculate VO2 Max
  const vo2 = calculateBalkeVO2(state.balkeDistanceMeters);
  const tier = getFitnessTier(vo2);

  // Radial progress calculation (circumference: 2 * PI * 46 = ~289)
  const radialProgress = document.getElementById('radial-progress');
  const maxVo2Expected = 70;
  const minVo2Expected = 20;
  const vo2Ratio = Math.min(Math.max((vo2 - minVo2Expected) / (maxVo2Expected - minVo2Expected), 0.05), 1.0);
  const strokeOffset = 289 - (289 * vo2Ratio);
  radialProgress.style.strokeDashoffset = strokeOffset;

  document.getElementById('vo2-number').textContent = vo2.toFixed(1);
  
  const badgeEl = document.getElementById('fitness-badge');
  badgeEl.textContent = tier.label;
  badgeEl.className = `px-2.5 py-1 text-xs font-bold rounded-full border ${tier.badgeClass}`;

  // Paces & Velocities
  const paces = calculatePaces(state.balkeDistanceMeters);
  const vKmhDisplay = isMiles ? `${(paces.vKmh * KM_TO_MILES).toFixed(1)} mph` : `${paces.vKmh.toFixed(1)} km/h`;
  document.getElementById('vvo2-val').textContent = vKmhDisplay;

  // 12-min Cooper Equivalent estimation (12/15 approx)
  const cooperMeters = Math.round(state.balkeDistanceMeters * (12 / 15));
  document.getElementById('cooper-equiv').textContent = `${cooperMeters.toLocaleString()} m`;
  document.getElementById('aerobic-rating-text').textContent = tier.label.includes('Elite') ? 'Top 3%' : (tier.label.includes('Excellent') ? 'Top 15%' : 'Standard');

  // 2. Weekly Mileage Calculation
  const mileageKm = calculateWeeklyMileage(vo2, state.runnerLevel, state.targetEvent, state.intensityModifier);

  let targetVal = mileageKm.target;
  let minVal = mileageKm.min;
  let maxVal = mileageKm.max;

  if (isMiles) {
    targetVal = Math.round(targetVal * KM_TO_MILES);
    minVal = Math.round(minVal * KM_TO_MILES);
    maxVal = Math.round(maxVal * KM_TO_MILES);
  }

  document.getElementById('target-mileage').textContent = targetVal;
  document.getElementById('mileage-unit-display').textContent = `${unitLabel.toLowerCase()} / week`;
  document.getElementById('safe-target-mileage').textContent = `${targetVal} ${unitLabel.toLowerCase()}`;
  document.getElementById('safe-min-mileage').textContent = `${minVal} ${unitLabel.toLowerCase()}`;
  document.getElementById('safe-max-mileage').textContent = `${maxVal} ${unitLabel.toLowerCase()}`;

  // 80/20 Distribution values
  const easyVol = (targetVal * 0.78).toFixed(1);
  const tempoVol = (targetVal * 0.14).toFixed(1);
  const intervalVol = (targetVal * 0.08).toFixed(1);

  document.getElementById('vol-easy-display').textContent = `${easyVol} ${unitLabel.toLowerCase()}`;
  document.getElementById('vol-tempo-display').textContent = `${tempoVol} ${unitLabel.toLowerCase()}`;
  document.getElementById('vol-interval-display').textContent = `${intervalVol} ${unitLabel.toLowerCase()}`;

  // Pacing cards
  document.getElementById('pace-unit-label').textContent = paceUnit;
  document.getElementById('pace-easy').textContent = `${formatPace(paces.easy[0], isMiles)} - ${formatPace(paces.easy[1], isMiles)}`;
  document.getElementById('pace-marathon').textContent = `${formatPace(paces.marathon[0], isMiles)} - ${formatPace(paces.marathon[1], isMiles)}`;
  document.getElementById('pace-threshold').textContent = `${formatPace(paces.threshold[0], isMiles)} - ${formatPace(paces.threshold[1], isMiles)}`;
  document.getElementById('pace-vo2').textContent = `${formatPace(paces.interval[0], isMiles)} - ${formatPace(paces.interval[1], isMiles)}`;

  // 3. Weekly Schedule Generation
  const schedule = generateWeeklySchedule(targetVal, state.trainingDays, unitLabel.toLowerCase());
  const scheduleTbody = document.getElementById('schedule-tbody');
  scheduleTbody.innerHTML = '';

  schedule.forEach(item => {
    const isRest = item.type === 'Rest';
    const badgeColor = isRest ? 'bg-gray-800 text-gray-400 border-gray-700' : 
      (item.type === 'Quality' || item.type === 'Interval' ? 'bg-magenta-500/20 text-magenta-300 border-magenta-500/40' : 
      (item.type === 'Long' ? 'bg-blue-500/20 text-blue-300 border-blue-500/40' : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'));

    const tr = document.createElement('tr');
    tr.className = 'hover:bg-surface-cardHover/50 transition-colors';
    tr.innerHTML = `
      <td class="py-3 px-3 font-bold text-white">${item.day}</td>
      <td class="py-3 px-3">
        <span class="block font-semibold text-white text-xs">${item.name}</span>
        <span class="block text-[11px] text-gray-400 font-sans">${item.desc}</span>
      </td>
      <td class="py-3 px-3">
        <span class="px-2 py-0.5 text-[10px] rounded-full border font-sans font-bold ${badgeColor}">
          ${item.type}
        </span>
      </td>
      <td class="py-3 px-3 text-right font-bold ${isRest ? 'text-gray-500' : 'text-magenta-400'}">
        ${item.distanceFormatted}
      </td>
    `;
    scheduleTbody.appendChild(tr);
  });

  document.getElementById('schedule-days-summary').textContent = `${state.trainingDays} Active Sessions / ${7 - state.trainingDays} Recovery Days`;

  // 4. 4-Week Mesocycle
  const w1 = Math.round(targetVal * 0.93);
  const w2 = targetVal;
  const w3 = Math.round(targetVal * 1.08);
  const w4 = Math.round(targetVal * 0.74);

  document.getElementById('meso-w1').textContent = `${w1} ${unitLabel.toLowerCase()}`;
  document.getElementById('meso-w2').textContent = `${w2} ${unitLabel.toLowerCase()}`;
  document.getElementById('meso-w3').textContent = `${w3} ${unitLabel.toLowerCase()}`;
  document.getElementById('meso-w4').textContent = `${w4} ${unitLabel.toLowerCase()}`;

  // 5. Update PDF Header values
  document.getElementById('print-athlete-name').textContent = state.athleteName || 'Jane Doe';
  document.getElementById('print-target').textContent = selectTargetEvent.options[selectTargetEvent.selectedIndex].text;
  document.getElementById('print-date').textContent = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  document.getElementById('print-dist').textContent = `${state.balkeDistanceMeters.toLocaleString()} m (15 min)`;
  document.getElementById('print-vo2').textContent = `${vo2.toFixed(1)} ml/kg/min`;
  document.getElementById('print-tier').textContent = tier.label;
  document.getElementById('print-vol').textContent = `${targetVal} ${unitLabel.toLowerCase()} / week`;

  // 6. Aerobic Base Builder
  const isBase = state.planMode === 'base';
  document.getElementById('base-inputs').classList.toggle('hidden', !isBase);
  document.getElementById('base-plan-card').classList.toggle('hidden', !isBase);
  document.getElementById('race-schedule-card').classList.toggle('hidden', isBase);
  document.getElementById('race-meso-card').classList.toggle('hidden', isBase);
  document.getElementById('base-vol-unit').textContent = unitLabel.toLowerCase();

  if (isBase) {
    const base = computeBasePlan();
    const u = unitLabel.toLowerCase();
    const conv = km => isMiles ? km * KM_TO_MILES : km;
    const fmtPaceRange = r => `${formatPace(r[0], isMiles)} - ${formatPace(r[1], isMiles)}`;
    const lastWeek = base.plan[base.plan.length - 1];
    const peakWeekVol = Math.max(...base.plan.map(w => w.volumeKm));

    document.getElementById('base-summary').innerHTML =
      `${state.baseWeeks} wks &bull; ${Math.round(conv(base.plan[0].volumeKm))} → ${Math.round(conv(peakWeekVol))} ${u}`;
    document.getElementById('base-z2-hr').textContent = `${base.hr.z2[0]} - ${base.hr.z2[1]}`;
    document.getElementById('base-hr-method').textContent = `bpm • Karvonen, RHR ${base.hr.restingHr}`;
    document.getElementById('base-z2-pace').textContent = fmtPaceRange(base.paces.z2);
    document.getElementById('base-z2-kph').textContent = `Treadmill ${formatKphRange(base.paces.z2)} kph`;
    document.getElementById('base-pace-unit').textContent = paceUnit;
    document.getElementById('base-steady').textContent = fmtPaceRange(base.paces.steady);
    document.getElementById('base-steady-kph').textContent = `Treadmill ${formatKphRange(base.paces.steady)} kph`;
    document.getElementById('base-steady-hr').textContent = `${base.hr.steady[0]} - ${base.hr.steady[1]} bpm`;
    if (base.hr.maf != null) {
      document.getElementById('base-maf-title').textContent = 'MAF Ceiling';
      document.getElementById('base-maf').textContent = base.hr.maf;
      document.getElementById('base-hrmax').textContent = `bpm • HRmax ${base.hr.hrMax} (age est.)`;
    } else {
      document.getElementById('base-maf-title').textContent = 'Max HR';
      document.getElementById('base-maf').textContent = base.hr.hrMax;
      document.getElementById('base-hrmax').textContent = 'bpm • measured';
    }

    // Progression run guide cards
    const zoneText = z => `${base.hr.zones[z][0]}–${base.hr.zones[z][1]} bpm · ${fmtPaceRange(base.paces[z])} ${paceUnit} · TM ${formatKphRange(base.paces[z])} kph`;
    const zoneDot = { z1: 'bg-gray-400', z2: 'bg-emerald-500', z2hi: 'bg-emerald-300', steady: 'bg-blue-400' };
    document.getElementById('base-progression-guide').innerHTML = getProgressionGuide(base).map(g => `
      <div class="p-3 rounded-xl bg-black/60 border border-blue-500/30 space-y-2">
        <div>
          <div class="text-xs font-bold text-white">${g.title}</div>
          <div class="text-[10px] text-gray-500">${g.when}</div>
        </div>
        <ol class="space-y-1.5">
          ${g.steps.map((st, i) => `
            <li class="flex items-start gap-2 text-[11px]">
              <span class="mt-1 w-2 h-2 rounded-full shrink-0 ${zoneDot[st.zone]}"></span>
              <span>
                <span class="text-gray-200">${i + 1}. ${st.text}</span>
                <span class="block font-mono text-[10px] text-gray-400">${AEROBIC_ZONES[st.zone].short}: ${zoneText(st.zone)}</span>
              </span>
            </li>`).join('')}
        </ol>
        <ul class="list-disc list-inside text-[10px] text-gray-400 space-y-0.5">
          ${g.rules.map(r => `<li>${r}</li>`).join('')}
        </ul>
      </div>`).join('');

    const phaseColor = {
      'Foundation': 'text-emerald-400',
      'Development': 'text-blue-400',
      'Aerobic Strength': 'text-yellow-400',
      'Recovery': 'text-gray-400'
    };
    const tbody = document.getElementById('base-plan-tbody');
    tbody.innerHTML = '';
    base.plan.forEach(w => {
      const tr = document.createElement('tr');
      tr.className = `hover:bg-surface-cardHover/50 transition-colors ${w.phase === 'Recovery' ? 'bg-black/30' : ''}`;
      tr.innerHTML = `
        <td class="py-2.5 px-3 font-bold text-white">${w.week}</td>
        <td class="py-2.5 px-3">
          <span class="block font-sans font-bold text-[11px] ${phaseColor[w.phase]}">${w.phase}</span>
          <span class="block text-[11px] text-gray-400 font-sans">${w.session}</span>
        </td>
        <td class="py-2.5 px-3 text-right font-bold text-magenta-400">${conv(w.volumeKm).toFixed(1)}</td>
        <td class="py-2.5 px-3 text-right">${conv(w.longRunKm).toFixed(1)}</td>
        <td class="py-2.5 px-3 text-right">${state.trainingDays - 1} × ${conv(w.easyRunKm).toFixed(1)}</td>
        <td class="py-2.5 px-3 text-right text-gray-400">${formatDuration(w.minutes)}</td>
      `;
      tbody.appendChild(tr);
    });
  }
}

// Input Event Listeners
inputDistance.addEventListener('input', (e) => {
  let val = parseFloat(e.target.value);
  if (isNaN(val) || val <= 0) val = 1200;
  state.balkeDistanceMeters = val;
  renderApp();
});

selectRunnerLevel.addEventListener('change', (e) => {
  state.runnerLevel = e.target.value;
  renderApp();
});

selectTargetEvent.addEventListener('change', (e) => {
  state.targetEvent = e.target.value;
  renderApp();
});

inputDays.addEventListener('input', (e) => {
  const days = parseInt(e.target.value);
  state.trainingDays = days;
  daysDisplay.textContent = `${days} Days`;
  renderApp();
});

intensitySlider.addEventListener('input', (e) => {
  const pct = parseInt(e.target.value);
  state.intensityModifier = pct / 100;
  intensityPercentLabel.textContent = `${pct}% ${pct === 100 ? '(Target)' : (pct < 100 ? '(Conservative)' : '(Aggressive)')}`;
  renderApp();
});

athleteNameInput.addEventListener('input', (e) => {
  state.athleteName = e.target.value;
  document.getElementById('print-athlete-name').textContent = state.athleteName;
});

targetDateInput.addEventListener('input', (e) => {
  state.targetDate = e.target.value;
});

// Plan Mode Toggle
function setPlanMode(mode) {
  state.planMode = mode;
  document.getElementById('mode-race').className = mode === 'race' ? MODE_ACTIVE_CLASS : MODE_INACTIVE_CLASS;
  document.getElementById('mode-base').className = mode === 'base' ? MODE_ACTIVE_CLASS : MODE_INACTIVE_CLASS;
  renderApp();
}
document.getElementById('mode-race').addEventListener('click', () => setPlanMode('race'));
document.getElementById('mode-base').addEventListener('click', () => {
  setPlanMode('base');
  showToast('Aerobic Base Builder generated');
});

// Aerobic Base Inputs
const inputBaseCurrentVol = document.getElementById('base-current-vol');

document.getElementById('base-age').addEventListener('input', (e) => {
  const age = parseInt(e.target.value);
  if (!isNaN(age) && age >= 10 && age <= 100) {
    state.age = age;
    renderApp();
  }
});

// Max HR source: only one of age / measured max HR can be filled
const HRSRC_ACTIVE = 'py-1.5 rounded font-semibold transition-all bg-emerald-600 text-white';
const HRSRC_INACTIVE = 'py-1.5 rounded font-semibold transition-all text-gray-400 hover:text-white';
const inputAge = document.getElementById('base-age');
const inputMaxHr = document.getElementById('base-maxhr');

function setHrMaxSource(source) {
  state.hrMaxSource = source;
  const measured = source === 'measured';
  document.getElementById('hrsrc-age').className = measured ? HRSRC_INACTIVE : HRSRC_ACTIVE;
  document.getElementById('hrsrc-max').className = measured ? HRSRC_ACTIVE : HRSRC_INACTIVE;
  document.getElementById('age-field').classList.toggle('hidden', measured);
  document.getElementById('maxhr-field').classList.toggle('hidden', !measured);
  inputAge.disabled = measured;
  inputMaxHr.disabled = !measured;
  if (measured) {
    inputAge.value = '';
    state.age = 30;
    inputMaxHr.focus();
  } else {
    inputMaxHr.value = '';
    state.maxHr = null;
    inputAge.value = state.age;
  }
  renderApp();
}
document.getElementById('hrsrc-age').addEventListener('click', () => setHrMaxSource('age'));
document.getElementById('hrsrc-max').addEventListener('click', () => setHrMaxSource('measured'));

inputMaxHr.addEventListener('input', (e) => {
  const v = parseInt(e.target.value);
  state.maxHr = (!isNaN(v) && v >= 120 && v <= 230) ? v : null;
  renderApp();
});

document.getElementById('base-rhr').addEventListener('input', (e) => {
  const rhr = parseInt(e.target.value);
  if (!isNaN(rhr) && rhr >= 30 && rhr <= 110) {
    state.restingHr = rhr;
    renderApp();
  }
});

inputBaseCurrentVol.addEventListener('input', (e) => {
  const val = parseFloat(e.target.value);
  if (!isNaN(val) && val > 0) {
    state.baseCurrentKm = state.unit === 'mi' ? val * MILES_TO_KM : val;
    renderApp();
  }
});

document.getElementById('base-weeks').addEventListener('change', (e) => {
  state.baseWeeks = parseInt(e.target.value);
  renderApp();
});

function syncBaseVolumeInput() {
  const v = state.unit === 'mi' ? state.baseCurrentKm * KM_TO_MILES : state.baseCurrentKm;
  inputBaseCurrentVol.value = Math.round(v);
}

// Unit Toggles
btnUnitKm.addEventListener('click', () => {
  if (state.unit === 'km') return;
  state.unit = 'km';
  syncBaseVolumeInput();
  btnUnitKm.className = 'px-3 py-1 rounded font-medium transition-all bg-magenta-600 text-white shadow-sm';
  btnUnitMi.className = 'px-3 py-1 rounded font-medium transition-all text-gray-400 hover:text-white';
  renderApp();
  showToast('Switched to Kilometers (KM)');
});

btnUnitMi.addEventListener('click', () => {
  if (state.unit === 'mi') return;
  state.unit = 'mi';
  syncBaseVolumeInput();
  btnUnitMi.className = 'px-3 py-1 rounded font-medium transition-all bg-magenta-600 text-white shadow-sm';
  btnUnitKm.className = 'px-3 py-1 rounded font-medium transition-all text-gray-400 hover:text-white';
  renderApp();
  showToast('Switched to Miles (MI)');
});

// Track Helper Events
btnTrackHelper.addEventListener('click', () => {
  trackHelperPanel.classList.toggle('hidden');
});

btnCloseHelper.addEventListener('click', () => {
  trackHelperPanel.classList.add('hidden');
});

btnApplyLaps.addEventListener('click', () => {
  const laps = parseInt(inputLaps.value) || 0;
  const extra = parseInt(inputExtraMeters.value) || 0;
  const total = (laps * 400) + extra;
  if (total >= 1000) {
    state.balkeDistanceMeters = total;
    inputDistance.value = total;
    trackHelperPanel.classList.add('hidden');
    renderApp();
    showToast(`Calculated: ${laps} laps + ${extra}m = ${total}m`);
  }
});

// Modal Events
btnExportPdf.addEventListener('click', () => {
  // Sync modal summary info
  const vo2 = calculateBalkeVO2(state.balkeDistanceMeters);
  const targetVol = document.getElementById('target-mileage').textContent;
  const unitLabel = state.unit === 'mi' ? 'miles' : 'km';

  modalAthleteName.textContent = state.athleteName || 'Jane Doe';
  modalVo2.textContent = `${vo2.toFixed(1)} ml/kg/min`;
  modalVolume.textContent = `${targetVol} ${unitLabel} / week`;

  pdfModal.classList.remove('hidden');
});

btnClosePdfModal.addEventListener('click', () => {
  pdfModal.classList.add('hidden');
});

pdfModal.addEventListener('click', (e) => {
  if (e.target === pdfModal) pdfModal.classList.add('hidden');
});

btnDirectDownloadPdf.addEventListener('click', () => {
  triggerDirectPDFDownload();
});

btnTriggerPrint.addEventListener('click', () => {
  pdfModal.classList.add('hidden');
  showToast('Opening print dialog...');
  setTimeout(() => {
    triggerReportPrint().catch(() => {
      showToast('Browser blocked print dialog. Use Direct Download button instead.');
    });
  }, 200);
});

btnOpenPrintTab.addEventListener('click', () => {
  pdfModal.classList.add('hidden');
  const win = window.open('', '_blank');
  if (win) {
    win.document.write(generateCleanReportHTML());
    win.document.close();
    win.focus();
    showToast('Opened printable report in new tab.');
  } else {
    showToast('Popup was blocked by browser. Please use Direct Download.');
  }
});

// Initial render on load
window.addEventListener('DOMContentLoaded', () => {
  renderApp();
});
