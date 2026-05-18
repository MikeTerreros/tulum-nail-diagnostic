'use strict';

const TOTAL_STEPS = 6;
let currentStep = 1;

// ── Step labels for progress bar
const STEP_LABELS = ['Info', 'Historial', 'Evaluación', 'Hábitos', 'Objetivos', 'Consentimiento'];

// ── Init
document.addEventListener('DOMContentLoaded', () => {
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('clientDate').value = today;
  buildProgressSteps();
  updateProgress();
});

function buildProgressSteps() {
  const container = document.getElementById('progressSteps');
  STEP_LABELS.forEach((label, i) => {
    const span = document.createElement('span');
    span.textContent = label;
    span.dataset.step = i + 1;
    container.appendChild(span);
  });
}

function updateProgress() {
  const pct = ((currentStep - 1) / (TOTAL_STEPS - 1)) * 100;
  document.getElementById('progressBar').style.setProperty('--progress', pct + '%');
  document.querySelectorAll('.progress-steps span').forEach(s => {
    const n = parseInt(s.dataset.step);
    s.className = n < currentStep ? 'done' : n === currentStep ? 'active' : '';
  });
}

// ── Navigation
function goStep(n) {
  if (n > currentStep && !validateStep(currentStep)) return;
  document.getElementById(`step${currentStep}`).classList.add('hidden');
  currentStep = n;
  const nextEl = document.getElementById(`step${currentStep}`);
  nextEl.classList.remove('hidden');
  nextEl.classList.add('animate');
  updateProgress();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ── Validation per step
function validateStep(step) {
  if (step === 1) {
    const name = document.getElementById('clientName').value.trim();
    const artist = document.getElementById('nailArtist').value.trim();
    const services = document.querySelectorAll('input[name="service"]:checked');
    if (!name) { flashField('clientName', 'Ingresa el nombre de la clienta'); return false; }
    if (!artist) { flashField('nailArtist', 'Ingresa el nombre de la nail artist'); return false; }
    if (!services.length) { alert('Selecciona al menos un servicio de interés.'); return false; }
  }
  return true;
}

function flashField(id, msg) {
  const el = document.getElementById(id);
  el.style.borderColor = '#9B3A2C';
  el.placeholder = msg;
  el.focus();
  setTimeout(() => { el.style.borderColor = ''; }, 2000);
}

// ── Collect all form data
function collectData() {
  const get = id => document.getElementById(id)?.value ?? '';
  const radio = name => document.querySelector(`input[name="${name}"]:checked`)?.value ?? null;
  const checks = name => [...document.querySelectorAll(`input[name="${name}"]:checked`)].map(e => e.value);

  return {
    name:        get('clientName'),
    date:        get('clientDate'),
    artist:      get('nailArtist'),
    services:    checks('service'),
    allergy:     radio('allergy'),
    pregnant:    radio('pregnant'),
    fungi:       radio('fungi'),
    pain:        radio('pain'),
    visual:      checks('visual'),
    alerts:      checks('alert'),
    handwash:    radio('handwash'),
    exposure:    radio('exposure'),
    gloves:      radio('gloves'),
    biting:      radio('biting'),
    maintenance: radio('maintenance'),
    goals:       checks('goal'),
  };
}

// ── Diagnosis engine
function diagnose(d) {
  const hasAlerts = d.alerts.length > 0;
  const hasPain   = d.pain === 'si';
  const isBiter   = ['ocasional','frecuente'].includes(d.biting);
  const highExposure = d.exposure === 'si' || d.handwash === 'alta';
  const wantsLength  = d.goals.includes('alargar');
  const wantsReinforce = d.goals.includes('reforzar') || d.goals.includes('debiles') || d.goals.includes('no_morder');
  const wantsNatural   = d.goals.includes('natural') && !wantsLength && !wantsReinforce;
  const visualWeak = d.visual.some(v => ['delgada','quebradiza','blanda','descamacion'].includes(v));
  const isBitten   = d.visual.includes('mordida');

  let status, statusClass, service, maintLevel, nextMaint;
  const findings = [];
  const tips     = [];

  // ── Determine status
  if (hasAlerts || hasPain) {
    status      = 'No apta para servicio cosmético hoy';
    statusClass = 'no-service';
    service     = 'Valoración médica previa al servicio';
    maintLevel  = '—';
  } else if (d.visual.includes('saludable') && !visualWeak) {
    status      = 'Excelente';
    statusClass = 'excellent';
  } else if (visualWeak || d.fungi === 'si') {
    status      = 'Requiere refuerzo';
    statusClass = 'reinforce';
  } else {
    status      = 'Buena';
    statusClass = 'good';
  }

  // ── Service recommendation (only when no alert)
  if (!hasAlerts && !hasPain) {
    if (wantsLength) {
      service = 'Dual Form o Polygel';
      maintLevel = 'Alto';
    } else if (isBiter || isBitten) {
      service = 'Builder Gel corto o Polygel';
      maintLevel = 'Medio';
    } else if (highExposure) {
      service = 'Builder Gel o Semipermanente con Rubber Base';
      maintLevel = 'Medio';
    } else if (wantsReinforce || visualWeak) {
      if (d.visual.includes('delgada') || d.visual.includes('blanda') || d.visual.includes('descamacion')) {
        service = 'Semipermanente con Rubber Base';
      } else {
        service = 'Builder Gel';
      }
      maintLevel = 'Medio';
    } else if (wantsNatural || d.goals.includes('bajo_mantenimiento')) {
      service = 'Esmaltado tradicional o Semipermanente';
      maintLevel = 'Bajo';
    } else if (d.goals.includes('duracion')) {
      service = 'Semipermanente con Rubber Base';
      maintLevel = 'Medio';
    } else {
      service = 'Semipermanente con Rubber Base';
      maintLevel = 'Bajo';
    }
  }

  // ── Next maintenance
  const maintMap = { '1sem':'1 semana','2sem':'2 semanas','3sem':'3 semanas','4sem':'4 semanas o más' };
  nextMaint = maintMap[d.maintenance] ?? '2–3 semanas';

  // ── Findings
  if (hasAlerts)             findings.push('Se detectaron signos de alerta que requieren atención médica antes de cualquier servicio.');
  if (d.allergy === 'si')    findings.push('Clienta refiere alergia a productos cosméticos — revisar ingredientes de los productos a usar.');
  if (d.pregnant === 'si')   findings.push('Clienta está embarazada — limitar uso de acetona y monómeros; priorizar ventilación.');
  if (d.fungi === 'si')      findings.push('Antecedente de hongos o infecciones en los últimos 12 meses.');
  if (hasPain)               findings.push('Clienta reporta dolor o sensibilidad activa en la uña — no se recomienda servicio hoy.');
  if (visualWeak)            findings.push('Uñas con debilidad estructural observada (delgadas, quebradizas, blandas o con descamación).');
  if (isBiter)               findings.push('Hábito de morderse las uñas — considerar técnicas de distracción y refuerzo corto.');
  if (highExposure)          findings.push('Alta exposición a agua, detergentes o químicos — refuerzo estructural recomendado.');
  if (d.visual.includes('cuticulas_resecas')) findings.push('Cutículas resecas — incluir tratamiento hidratante en el servicio.');
  if (!findings.length)      findings.push('Sin hallazgos significativos. Uñas en buen estado para recibir el servicio.');

  // ── Tips
  tips.push('Aplicar aceite de cutícula diariamente (mañana y noche).');
  if (d.gloves === 'nunca' || d.gloves === 'a_veces') tips.push('Usar guantes de nitrilo para labores domésticas y exposición a agua.');
  tips.push('No usar las uñas como herramienta (abrir latas, rascar superficies).');
  tips.push('Solicitar siempre el retiro profesional; evitar arrancar el esmalte o gel.');
  if (d.allergy === 'si' || d.allergy === 'no_se') tips.push('Informar a tu nail artist sobre cualquier reacción o irritación durante o después del servicio.');
  if (d.pregnant === 'si') tips.push('Asegurarse de trabajar en espacio bien ventilado durante todo el servicio.');

  return { status, statusClass, service, maintLevel, nextMaint, findings, tips };
}

// ── Generate report
function generateReport() {
  const c1 = document.getElementById('consent1').checked;
  const c2 = document.getElementById('consent2').checked;
  const c3 = document.getElementById('consent3').checked;
  if (!c1 || !c2 || !c3) {
    alert('Por favor acepta todos los términos del consentimiento para continuar.');
    return;
  }

  const d = collectData();
  const r = diagnose(d);

  // Populate report
  const dateStr = d.date ? new Date(d.date + 'T12:00:00').toLocaleDateString('es-ES', { year:'numeric', month:'long', day:'numeric' }) : '';
  document.getElementById('reportDate').textContent = dateStr;
  document.getElementById('reportArtist').textContent = d.artist;
  document.getElementById('reportClient').textContent = d.name;

  const statusBlock = document.getElementById('reportStatusBlock');
  statusBlock.className = 'report-status-block ' + r.statusClass;
  document.getElementById('reportStatus').textContent  = r.status;
  document.getElementById('reportService').textContent = r.service;
  document.getElementById('reportMaintLevel').textContent = r.maintLevel;
  document.getElementById('reportNextMaint').textContent  = r.nextMaint;

  const findingsList = document.getElementById('reportFindings');
  findingsList.innerHTML = r.findings.map(f => `<li>${f}</li>`).join('');

  const tipsList = document.getElementById('reportTips');
  tipsList.innerHTML = r.tips.map(t => `<li>${t}</li>`).join('');

  // Show overlay
  document.getElementById('reportOverlay').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

// ── Print
function printReport() {
  window.print();
}

// ── Reset
function resetForm() {
  document.getElementById('reportOverlay').classList.add('hidden');
  document.body.style.overflow = '';

  // Reset all inputs
  document.querySelectorAll('input[type="text"], input[type="date"]').forEach(el => { el.value = ''; });
  document.querySelectorAll('input[type="checkbox"], input[type="radio"]').forEach(el => { el.checked = false; });

  const today = new Date().toISOString().split('T')[0];
  document.getElementById('clientDate').value = today;

  // Go back to step 1
  document.getElementById(`step${currentStep}`).classList.add('hidden');
  currentStep = 1;
  document.getElementById('step1').classList.remove('hidden');
  updateProgress();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
