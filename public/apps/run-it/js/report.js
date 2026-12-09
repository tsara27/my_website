// Helper: Build standalone clean HTML document for printing or new tab
function generateCleanReportHTML() {
  const isMiles = state.unit === 'mi';
  const unitLabel = isMiles ? 'miles' : 'km';
  const paceUnit = isMiles ? 'min/mi' : 'min/km';
  const vo2 = calculateBalkeVO2(state.balkeDistanceMeters);
  const tier = getFitnessTier(vo2);
  const mileage = calculateWeeklyMileage(vo2, state.runnerLevel, state.targetEvent, state.intensityModifier);
  const targetVol = isMiles ? Math.round(mileage.target * KM_TO_MILES) : mileage.target;
  const paces = calculatePaces(state.balkeDistanceMeters);
  const schedule = generateWeeklySchedule(targetVol, state.trainingDays, unitLabel);
  const isBase = state.planMode === 'base';
  const planSection = isBase ? buildBasePlanReportSection(isMiles, unitLabel, paceUnit) : `
    <h3 style="font-size: 14px; margin: 18px 0 8px 0; color: #111;">7-Day Microcycle Schedule</h3>
    <table>
      <thead>
        <tr>
          <th style="width: 15%;">Day</th>
          <th style="width: 45%;">Session Description</th>
          <th style="width: 20%;">Focus</th>
          <th style="width: 20%; text-align: right;">Target Distance</th>
        </tr>
      </thead>
      <tbody>
        ${schedule.map(s => `
          <tr>
            <td><strong>${s.day}</strong></td>
            <td><strong>${s.name}</strong><br><span style="color:#6b7280; font-size:11px;">${s.desc}</span></td>
            <td><span class="badge">${s.type}</span></td>
            <td style="text-align: right; font-family: monospace; font-weight: bold; color: ${s.type === 'Rest' ? '#9ca3af' : '#be185d'};">${s.distanceFormatted}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>`;

  return `<!DOCTYPE html>
  <html>
  <head>
    <meta charset="utf-8">
    <title>RunIT - ${state.athleteName || 'Athlete'} Training Program</title>
    <style>${REPORT_CSS}</style>
  </head>
  <body class="report-root">
    <div class="header">
      <div>
        <div class="title">RUN<span>IT</span> &bull; TRAINING PRESCRIPTION</div>
        <div class="sub">Scientific Aerobic Periodization Engine &bull; Dr. Bruno Balke 15-Minute Protocol</div>
      </div>
      <div style="text-align: right; font-size: 11px;">
        <div><strong>Athlete:</strong> ${state.athleteName || 'Jane Doe'}</div>
        <div><strong>Date:</strong> ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}</div>
        <div><strong>Target Focus:</strong> ${selectTargetEvent.options[selectTargetEvent.selectedIndex].text}</div>
        ${isBase ? `<div><strong>Plan:</strong> Aerobic Base Builder (${state.baseWeeks} wks)</div>` : ''}
      </div>
    </div>

    <div class="grid-4">
      <div class="card">
        <div class="card-title">15-Min Distance</div>
        <div class="card-val">${state.balkeDistanceMeters.toLocaleString()} m</div>
      </div>
      <div class="card">
        <div class="card-title">Estimated VO₂ Max</div>
        <div class="card-val accent">${vo2.toFixed(1)} <small style="font-size:10px;">ml/kg</small></div>
      </div>
      <div class="card">
        <div class="card-title">Fitness Rating</div>
        <div class="card-val">${tier.label}</div>
      </div>
      <div class="card">
        <div class="card-title">Weekly Mileage</div>
        <div class="card-val accent">${targetVol} ${unitLabel}/wk</div>
      </div>
    </div>

    <h3 style="font-size: 14px; margin: 16px 0 8px 0; color: #111;">Prescribed Training Paces (${paceUnit})</h3>
    <div class="grid-4">
      <div class="card">
        <div class="card-title">Easy / Recovery</div>
        <div class="card-val">${formatPace(paces.easy[0], isMiles)} - ${formatPace(paces.easy[1], isMiles)}</div>
      </div>
      <div class="card">
        <div class="card-title">Marathon / Aerobic</div>
        <div class="card-val">${formatPace(paces.marathon[0], isMiles)} - ${formatPace(paces.marathon[1], isMiles)}</div>
      </div>
      <div class="card">
        <div class="card-title">Lactate Threshold</div>
        <div class="card-val">${formatPace(paces.threshold[0], isMiles)} - ${formatPace(paces.threshold[1], isMiles)}</div>
      </div>
      <div class="card">
        <div class="card-title">VO₂ Max Intervals</div>
        <div class="card-val accent">${formatPace(paces.interval[0], isMiles)} - ${formatPace(paces.interval[1], isMiles)}</div>
      </div>
    </div>

    ${planSection}

    <div class="footer">
      <div>RunIT &copy; 2026 &bull; Physiology Diagnostic & Training Engine</div>
      <div>${isBase ? '' : 'Page 1 of 1'}</div>
    </div>
  </body>
  </html>`;
}

// Render the standalone report (same document as print.html) in a hidden iframe.
function createReportFrame() {
  return new Promise(resolve => {
    const iframe = document.createElement('iframe');
    iframe.style.cssText = 'position:fixed;left:0;top:0;width:794px;height:1123px;border:0;z-index:-1;background:#fff;';
    document.body.appendChild(iframe);
    const doc = iframe.contentDocument;
    doc.open();
    doc.write(generateCleanReportHTML());
    doc.close();
    setTimeout(() => resolve(iframe), 200);
  });
}

// Load html2pdf inside the iframe so the report is captured with its own styles.
function loadHtml2PdfInto(iframe) {
  return new Promise((resolve, reject) => {
    const win = iframe.contentWindow;
    if (win.html2pdf) return resolve(win.html2pdf);
    const script = iframe.contentDocument.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
    script.onload = () => resolve(win.html2pdf);
    script.onerror = reject;
    iframe.contentDocument.head.appendChild(script);
  });
}

// Browser print dialog using the standalone report layout
async function triggerReportPrint() {
  const iframe = await createReportFrame();
  const win = iframe.contentWindow;
  win.onafterprint = () => iframe.remove();
  win.focus();
  win.print();
}

// Direct PDF download: open the report in a new tab (print layout) and generate the PDF from that tab.
function triggerDirectPDFDownload() {
  // Must open synchronously inside the click handler or popup blockers will stop it.
  const tab = window.open('', '_blank');
  if (!tab) {
    showToast('Popup blocked. Allow popups for this site and try again.');
    return;
  }

  const athleteSlug = (state.athleteName || 'Athlete').replace(/\s+/g, '_');
  const filename = `RunIT_${athleteSlug}_Training_Plan.pdf`;

  let html = generateCleanReportHTML();
  const extras = `
    <style>
      .report-root { max-width: 794px; margin: 20px auto; }
      .toolbar { position: sticky; top: 0; background: #111827; color: #fff; padding: 10px 16px; display: flex; gap: 8px; align-items: center; font: 13px sans-serif; }
      .toolbar button { background: #e11488; color: #fff; border: 0; border-radius: 6px; padding: 6px 12px; font-weight: 600; cursor: pointer; }
      @media print { .toolbar { display: none; } .report-root { margin: 0; max-width: none; } }
    </style>
    <div class="toolbar" data-html2canvas-ignore="true">
      <span id="status">Preparing PDF...</span>
      <button id="dl">Download PDF</button>
      <button onclick="window.print()">Print</button>
    </div>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js"><\/script>
    <script>
      const filename = ${JSON.stringify(filename)};
      const status = document.getElementById('status');
      async function download() {
        status.textContent = 'Generating PDF...';
        try {
          const el = document.querySelector('.report-root');
          await html2pdf().set({
            margin: [10, 10, 10, 10],
            filename,
            pagebreak: { mode: ['css', 'legacy'], avoid: ['tr', '.card'] },
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2, useCORS: true, logging: false },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
          }).from(el).save();
          status.textContent = 'Downloaded ' + filename;
        } catch (e) {
          console.error(e);
          status.textContent = 'Download failed. Use Print > Save as PDF.';
        }
      }
      document.getElementById('dl').addEventListener('click', download);
      window.addEventListener('load', () => setTimeout(download, 300));
    <\/script>`;
  html = html.replace('<body class="report-root">', '<body>' + extras + '<div class="report-root">').replace('</body>', '</div></body>');

  tab.document.open();
  tab.document.write(html);
  tab.document.close();

  pdfModal.classList.add('hidden');
  showToast('Report opened in a new tab.');
}

// Aerobic Base Builder section for the standalone report
function buildBasePlanReportSection(isMiles, unitLabel, paceUnit) {
  const base = computeBasePlan();
  const conv = km => isMiles ? km * KM_TO_MILES : km;
  const fmtRange = r => `${formatPace(r[0], isMiles)} - ${formatPace(r[1], isMiles)}`;
  const hrText = z => `${base.hr.zones[z][0]}&ndash;${base.hr.zones[z][1]} bpm`;
  const zoneTag = z => `<span class="badge">${AEROBIC_ZONES[z].short}</span>`;
  const zoneUse = {
    z1: 'Warm-ups, recovery runs, deload days',
    z2: 'Long runs and easy runs: the base builder',
    z2hi: 'Final third of the Z2 progression run',
    steady: 'Finish block of the progression long run'
  };

  // Collapse identical easy runs into one row with a count so each table stays compact
  const groupSessions = sessions => {
    const groups = [];
    sessions.forEach(ss => {
      const key = ss.title + ss.segments.map(g => g.zone).join();
      const g = groups.find(x => x.key === key && ss.kind !== 'progression');
      if (g) g.count++; else groups.push({ key, count: 1, ss });
    });
    return groups;
  };

  // One row per segment; multi-segment (progression) runs span the session cell
  const sessionRows = ({ ss, count }) => ss.segments.map((seg, i) => `
    <tr>
      ${i === 0 ? `
        <td rowspan="${ss.segments.length}" style="vertical-align: top;">
          <strong>${ss.title}</strong>
          ${ss.segments.length > 1 ? `<div style="font-size:10px;color:#6b7280;">Total ${conv(ss.km).toFixed(1)} ${unitLabel}</div>` : ''}
        </td>
        <td rowspan="${ss.segments.length}" style="vertical-align: top; text-align: center; font-family: monospace;">${count}&times;</td>` : ''}
      <td style="text-align: right; font-family: monospace;">${conv(seg.km).toFixed(1)}</td>
      <td>${zoneTag(seg.zone)}</td>
      <td style="font-family: monospace; font-weight: bold; color: #be185d; white-space: nowrap;">${hrText(seg.zone)}</td>
      <td style="font-family: monospace; white-space: nowrap;">${fmtRange(base.paces[seg.zone])}</td>
      <td style="font-family: monospace; white-space: nowrap;">${formatKphRange(base.paces[seg.zone])}</td>
      <td style="color:#4b5563; font-size:11px;">${seg.label}</td>
    </tr>`).join('');

  const phaseColors = {
    'Foundation': '#059669',
    'Development': '#2563eb',
    'Aerobic Strength': '#ca8a04',
    'Recovery': '#6b7280'
  };

  const weekBlock = w => `
    <div style="page-break-inside: avoid; margin-top: 14px;">
      <div style="display:flex; justify-content:space-between; align-items:baseline; border-bottom: 2px solid ${phaseColors[w.phase]}; padding-bottom: 4px;">
        <div>
          <span style="font-size: 13px; font-weight: 800; color:#111;">Week ${w.week}</span>
          <span style="font-size: 12px; font-weight: 700; color:${phaseColors[w.phase]}; margin-left: 6px;">&middot; ${w.phase}</span>
        </div>
        <div style="font-size: 11px; font-family: monospace; color:#4b5563;">
          <strong style="color:#be185d;">${conv(w.volumeKm).toFixed(1)} ${unitLabel}</strong> &middot; ~${formatDuration(w.minutes)}
        </div>
      </div>
      <div style="font-size: 11px; color:#4b5563; margin: 4px 0 2px 0;">${w.session}</div>
      <table style="margin-top: 4px;">
        <thead>
          <tr>
            <th style="width: 20%;">Session</th>
            <th style="width: 6%; text-align: center;">Runs</th>
            <th style="width: 7%; text-align: right;">${unitLabel}</th>
            <th style="width: 8%;">Zone</th>
            <th style="width: 13%;">Heart Rate</th>
            <th style="width: 12%;">Pace</th>
            <th style="width: 11%;">Treadmill (kph)</th>
            <th>Notes</th>
          </tr>
        </thead>
        <tbody>
          ${groupSessions(w.sessions).map(sessionRows).join('')}
        </tbody>
      </table>
    </div>`;

  const guide = getProgressionGuide(base);

  return `
    <h3 style="font-size: 14px; margin: 18px 0 8px 0; color: #111;">Aerobic Heart Rate Zones</h3>
    <table>
      <thead>
        <tr>
          <th style="width: 22%;">Zone</th>
          <th style="width: 18%;">Heart Rate</th>
          <th style="width: 16%;">Pace (${paceUnit})</th>
          <th style="width: 14%;">Treadmill (kph)</th>
          <th>Used For</th>
        </tr>
      </thead>
      <tbody>
        ${Object.keys(AEROBIC_ZONES).map(z => `
          <tr>
            <td>${zoneTag(z)} <strong>${AEROBIC_ZONES[z].name}</strong></td>
            <td style="font-family: monospace; font-weight: bold; color: #be185d;">${hrText(z)}</td>
            <td style="font-family: monospace;">${fmtRange(base.paces[z])}</td>
            <td style="font-family: monospace;">${formatKphRange(base.paces[z])}</td>
            <td style="color:#4b5563;">${zoneUse[z]}</td>
          </tr>`).join('')}
      </tbody>
    </table>
    <p style="font-size: 10px; color: #6b7280; margin: 6px 0 0 0;">
      Karvonen method: HR = resting HR + % &times; HR reserve &bull; Resting HR ${base.hr.restingHr} bpm &bull; HRmax ${base.hr.hrMax} bpm (${base.hr.hrMaxSource === 'measured' ? 'measured' : 'estimated from age, 208 &minus; 0.7&times;age'}) &bull; HRR ${base.hr.hrr} bpm${base.hr.maf != null ? ` &bull; MAF ceiling ${base.hr.maf} bpm (keep easy runs below it)` : ''}.
      Strides and flat sprints are effort-based: ignore HR, use full recovery. Treadmill: set 1% incline to match outdoor road effort.
    </p>

    <h3 style="font-size: 14px; margin: 16px 0 8px 0; color: #111;">Progression Run Guide</h3>
    <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 10px;">
      ${guide.map(g => `
        <div class="card">
          <div style="font-weight:800; font-size:12px;">${g.title}</div>
          <div style="font-size:10px; color:#6b7280; margin-bottom:6px;">${g.when}</div>
          ${g.steps.map((st, i) => `
            <div style="font-size:11px; margin-bottom:3px;">
              ${i + 1}. ${zoneTag(st.zone)} ${st.text}<br>
              <span style="font-family:monospace; font-size:10px; color:#be185d; margin-left:14px;">${hrText(st.zone)} &middot; ${fmtRange(base.paces[st.zone])} ${paceUnit} &middot; TM ${formatKphRange(base.paces[st.zone])} kph</span>
            </div>`).join('')}
          <ul style="margin:6px 0 0 0; padding-left:16px; font-size:10px; color:#4b5563;">
            ${g.rules.map(r => `<li>${r}</li>`).join('')}
          </ul>
        </div>`).join('')}
    </div>

    <h3 style="font-size: 14px; margin: 18px 0 0 0; color: #111;">${state.baseWeeks}-Week Base Progression</h3>
    <div style="font-size: 10px; color:#6b7280;">Pace in ${paceUnit} &bull; Treadmill speed in kph at 1% incline &bull; Run by heart rate first, pace second.</div>
    ${base.plan.map(weekBlock).join('')}
    <p style="font-size: 10px; color: #6b7280; margin-top: 8px;">
      HRmax ${base.hr.hrMaxSource === 'measured' ? 'measured by athlete' : '= 208 &minus; 0.7&times;age (Tanaka)'} &bull; Zones = Karvonen % HR reserve &bull;
      Pace via ACSM running equation at the same % VO&#8322; reserve &bull; 3:1 build/deload (depth by level), long run 22–40% of weekly volume by run days.
    </p>`;
}
