'use strict';

const TOTAL_STEPS = 6;
let currentStep = 1;

const STEP_LABELS = ['Info', 'Historial', 'Evaluación', 'Hábitos', 'Objetivos', 'Consentimiento'];

const WA_NUMBER = '573503752158';

// ── Init
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('clientDate').value = todayISO();
  buildProgressSteps();
  updateProgress();
});

function todayISO() {
  return new Date().toISOString().split('T')[0];
}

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

// ── Toggle pain detail field
function togglePainDetail(show) {
  document.getElementById('painDetailGroup').classList.toggle('hidden', !show);
  if (!show) document.getElementById('painDetail').value = '';
}

// ── Navigation
function goStep(n) {
  if (n > currentStep && !validateStep(currentStep)) return;
  document.getElementById(`step${currentStep}`).classList.add('hidden');
  currentStep = n;
  const nextEl = document.getElementById(`step${currentStep}`);
  nextEl.classList.remove('hidden');
  updateProgress();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ── Validation
function validateStep(step) {
  if (step === 1) {
    const name = document.getElementById('clientName').value.trim();
    const services = document.querySelectorAll('input[name="service"]:checked');
    if (!name) { flashField('clientName', 'Ingresa el nombre de la clienta'); return false; }
    if (!services.length) { alert('Selecciona al menos un tipo de servicio.'); return false; }
  }
  return true;
}

function flashField(id, msg) {
  const el = document.getElementById(id);
  el.style.borderColor = '#C0392B';
  el.placeholder = msg;
  el.focus();
  setTimeout(() => { el.style.borderColor = ''; }, 2000);
}

// ── Collect data
function collectData() {
  const get   = id   => document.getElementById(id)?.value ?? '';
  const radio = name => document.querySelector(`input[name="${name}"]:checked`)?.value ?? null;
  const checks= name => [...document.querySelectorAll(`input[name="${name}"]:checked`)].map(e => e.value);

  return {
    name:        get('clientName'),
    date:        get('clientDate'),
    services:    checks('service'),
    allergy:     radio('allergy'),
    pregnant:    radio('pregnant'),
    fungi:       radio('fungi'),
    pain:        radio('pain'),
    painDetail:  get('painDetail'),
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
  // Alerts graves que bloquean el servicio
  const SERIOUS = ['hongo', 'sangrado', 'mal_olor', 'coloracion'];
  const seriousAlerts = d.alerts.filter(a => SERIOUS.includes(a));
  const minorAlerts   = d.alerts.filter(a => !SERIOUS.includes(a)); // inflamacion, dolor_tacto

  const hasSerious   = seriousAlerts.length > 0;
  const hasPain      = d.pain === 'si';
  const isBiter      = ['ocasional','frecuente'].includes(d.biting);
  const highExposure = d.exposure === 'si' || d.handwash === 'alta';
  const visualWeak   = d.visual.some(v => ['delgada','quebradiza','blanda','descamacion'].includes(v));
  const isBitten     = d.visual.includes('mordida');

  const wantsLength   = d.goals.includes('alargar');
  const wantsReinforce= d.goals.includes('reforzar') || d.goals.includes('no_morder');
  const wantsNatural  = d.goals.includes('natural') && !wantsLength && !wantsReinforce;
  const wantsLow      = d.goals.includes('bajo_mantenimiento');
  const wantsDuration = d.goals.includes('duracion');

  const isPedicura  = d.services.includes('pedicura') && !d.services.includes('manicura') && !d.services.includes('ambos');
  const isManicura  = d.services.includes('manicura') && !d.services.includes('pedicura') && !d.services.includes('ambos');

  let status, statusClass, service, maintLevel, nextMaint;
  const findings = [];
  const tips     = [];

  // ── Estado
  if (hasSerious) {
    status      = 'Requiere atención antes del servicio';
    statusClass = 'no-service';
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

  // ── Servicio recomendado
  if (hasSerious) {
    service    = 'Valoración profesional previa al servicio';
    maintLevel = '—';
  } else if (isPedicura) {
    // Pedicura: opciones simplificadas
    if (highExposure || visualWeak) {
      service    = 'Pedicura semipermanente con Rubber Base';
      maintLevel = 'Medio';
    } else if (wantsLow || wantsNatural) {
      service    = 'Pedicura tradicional';
      maintLevel = 'Bajo';
    } else {
      service    = 'Pedicura semipermanente';
      maintLevel = 'Medio';
    }
  } else {
    // Manicura o ambos
    if (wantsLength) {
      service    = 'Dual Form o Polygel';
      maintLevel = 'Alto';
    } else if (isBiter || isBitten) {
      service    = 'Builder Gel corto o Polygel';
      maintLevel = 'Medio';
    } else if (highExposure) {
      service    = 'Builder Gel o Semipermanente con Rubber Base';
      maintLevel = 'Medio';
    } else if (wantsReinforce || visualWeak) {
      service    = d.visual.some(v => ['delgada','blanda','descamacion'].includes(v))
        ? 'Semipermanente con Rubber Base'
        : 'Builder Gel';
      maintLevel = 'Medio';
    } else if (wantsNatural || wantsLow) {
      service    = 'Esmaltado tradicional o Semipermanente';
      maintLevel = 'Bajo';
    } else if (wantsDuration) {
      service    = 'Semipermanente con Rubber Base';
      maintLevel = 'Medio';
    } else {
      service    = 'Semipermanente con Rubber Base';
      maintLevel = 'Bajo';
    }
  }

  // ── Próximo mantenimiento
  const maintMap = { '1sem':'1 semana','2sem':'2 semanas','3sem':'3 semanas','4sem':'4 semanas o más' };
  nextMaint = maintMap[d.maintenance] ?? '2–3 semanas';

  // ── Hallazgos
  if (hasSerious) {
    const alertNames = { hongo:'sospecha de hongo', sangrado:'sangrado', mal_olor:'mal olor', coloracion:'cambio de coloración' };
    findings.push(`⚠ Se detectó: ${seriousAlerts.map(a => alertNames[a]).join(', ')}. Se recomienda valoración médica antes de continuar con el servicio.`);
  }
  if (minorAlerts.length) {
    const alertNames = { inflamacion:'inflamación', dolor_tacto:'dolor al tacto' };
    findings.push(`Nota para la nail artist: se observa ${minorAlerts.map(a => alertNames[a]).join(' y ')}. Proceder con precaución y evitar presión en esa zona.`);
  }
  if (hasPain) {
    const zona = d.painDetail?.trim() ? d.painDetail.trim() : 'zona no especificada';
    findings.push(`Nota para la nail artist: la clienta refiere sensibilidad en "${zona}". Revisar esa uña antes de iniciar el servicio.`);
  }
  if (d.allergy === 'si')  findings.push('Clienta refiere alergia a productos cosméticos — verificar ingredientes antes de aplicar.');
  if (d.pregnant === 'si') findings.push('Clienta embarazada — evitar acetona y monómeros; trabajar en espacio bien ventilado.');
  if (d.fungi === 'si')    findings.push('Antecedente de hongos o infecciones en los últimos 12 meses — inspeccionar con cuidado.');
  if (visualWeak)          findings.push('Uñas con debilidad estructural (delgadas, quebradizas, blandas o con descamación) — refuerzo recomendado.');
  if (isBiter)             findings.push('Hábito de morderse las uñas — se recomienda refuerzo corto y técnica de cobertura.');
  if (highExposure)        findings.push('Alta exposición a agua o químicos — priorizar sistemas de mayor durabilidad y sellado.');
  if (d.visual.includes('cuticulas_resecas')) findings.push('Cutículas resecas — incluir hidratación de cutícula en el servicio.');
  if (!findings.length)    findings.push('Sin hallazgos relevantes. Uñas en buen condición para recibir el servicio.');

  // ── Tips
  tips.push('Aplicar aceite de cutícula todos los días (mañana y noche).');
  if (d.gloves === 'nunca' || d.gloves === 'a_veces')
    tips.push('Usar guantes de nitrilo para labores del hogar y contacto con agua.');
  tips.push('No usar las uñas como herramienta (abrir latas, rascar, despegar etiquetas).');
  tips.push('Solicitar siempre el retiro profesional; nunca arrancar el esmalte o gel.');
  if (d.allergy === 'si' || d.allergy === 'no_se')
    tips.push('Informar de inmediato cualquier reacción, ardor o irritación durante el servicio.');
  if (d.pregnant === 'si')
    tips.push('Asegurarse de que el espacio esté bien ventilado durante toda la atención.');

  return { status, statusClass, service, maintLevel, nextMaint, findings, tips };
}

// ── Generate report
function generateReport() {
  if (!document.getElementById('consent1').checked ||
      !document.getElementById('consent2').checked ||
      !document.getElementById('consent3').checked) {
    alert('Por favor acepta todos los términos del consentimiento para continuar.');
    return;
  }

  const d = collectData();
  const r = diagnose(d);

  const dateStr = d.date
    ? new Date(d.date + 'T12:00:00').toLocaleDateString('es-ES', { year:'numeric', month:'long', day:'numeric' })
    : '';

  document.getElementById('reportDate').textContent     = dateStr;
  document.getElementById('reportClient').textContent   = d.name;
  document.getElementById('reportStatus').textContent   = r.status;
  document.getElementById('reportService').textContent  = r.service;
  document.getElementById('reportMaintLevel').textContent = r.maintLevel;
  document.getElementById('reportNextMaint').textContent  = r.nextMaint;

  const statusBlock = document.getElementById('reportStatusBlock');
  statusBlock.className = 'report-status-block ' + r.statusClass;

  document.getElementById('reportFindings').innerHTML = r.findings.map(f => `<li>${f}</li>`).join('');
  document.getElementById('reportTips').innerHTML     = r.tips.map(t => `<li>${t}</li>`).join('');

  // Store data for WhatsApp
  document.getElementById('btnSend').dataset.report = JSON.stringify({ name: d.name, date: dateStr, status: r.status, service: r.service, nextMaint: r.nextMaint, findings: r.findings });

  document.getElementById('reportOverlay').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

// ── Send report via WhatsApp
function sendReport() {
  const raw = document.getElementById('btnSend').dataset.report;
  const rep = raw ? JSON.parse(raw) : {};

  const findingLines = (rep.findings || []).map(f => `  • ${f}`).join('\n');

  const text =
`🌿 *TULUM Beauty Salon*
*Nail Health Report*

👤 Clienta: ${rep.name || ''}
📅 Fecha: ${rep.date || ''}

*Estado de uñas:* ${rep.status || ''}
*Servicio recomendado:* ${rep.service || ''}
*Próximo mantenimiento:* ${rep.nextMaint || ''}

*Hallazgos:*
${findingLines}

_En TULUM priorizamos la salud de tu uña antes que cualquier aplicación._`;

  const url = `https://api.whatsapp.com/send/?phone=${WA_NUMBER}&text=${encodeURIComponent(text)}&type=phone_number&app_absent=0`;
  window.open(url, '_blank');
}

// ── Reset
function resetForm() {
  document.getElementById('reportOverlay').classList.add('hidden');
  document.body.style.overflow = '';

  document.querySelectorAll('input[type="text"]').forEach(el => { el.value = ''; });
  document.querySelectorAll('input[type="checkbox"], input[type="radio"]').forEach(el => { el.checked = false; });
  document.getElementById('clientDate').value = todayISO();
  document.getElementById('painDetailGroup').classList.add('hidden');

  document.getElementById(`step${currentStep}`).classList.add('hidden');
  currentStep = 1;
  document.getElementById('step1').classList.remove('hidden');
  updateProgress();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
