/* ui.js — interacción DOM, sliders, instrumentos, cambio de módulo */
(function () {
  'use strict';

  const P = window.SIMFIS.phys;
  const C = window.SIMFIS.canvas;

  // ── Estado ──────────────────────────────────────────────────────────
  const LAMBDA_DEF  = 7.1e-11;
  const VOLTAJE_DEF = 40000;

  const est = {
    compton: { theta: 90,  lambda: LAMBDA_DEF  },
    rx:      { voltaje: VOLTAJE_DEF            },
    dual:    { mezcla: 0.5                     },
  };

  // ── Efecto máquina de escribir ──────────────────────────────────────
  const timers = {};
  function tw(el, texto) {
    if (!el) return;
    if (timers[el.id]) clearTimeout(timers[el.id]);
    var chars = String(texto).split(''), i = 0;
    el.textContent = '';
    (function tick() {
      el.textContent += chars[i++];
      if (i < chars.length) timers[el.id] = setTimeout(tick, 28);
    }());
  }

  // ── Actualización de instrumentos ───────────────────────────────────
  function actualizarCompton() {
    var t  = est.compton.theta, l = est.compton.lambda;
    var d  = P.comptonShift(t);
    var l1 = P.scatteredWavelength(l, t);
    var e0 = P.photonEnergyEV(l);
    var e1 = P.photonEnergyEV(l1);
    var re = P.electronRecoilEnergy(l, t) / P.eV / 1000;
    tw(document.getElementById('ro-lambda0'), P.toPm(l));
    tw(document.getElementById('ro-lambda1'), P.toPm(l1));
    tw(document.getElementById('ro-shift'),   P.toPm(d));
    tw(document.getElementById('ro-e0'),      e0.toFixed(3));
    tw(document.getElementById('ro-e1'),      e1.toFixed(3));
    tw(document.getElementById('ro-recoil'),  re.toFixed(4));
  }

  function actualizarRX() {
    var v = est.rx.voltaje;
    var lm = P.duaneHuntWavelength(v);
    tw(document.getElementById('ro-voltaje'), (v / 1000).toFixed(1));
    tw(document.getElementById('ro-lmin'),    P.toPm(lm));
    tw(document.getElementById('ro-emax'),    (v / 1000).toFixed(1));
  }

  function actualizarDual() {
    var m = est.dual.mezcla;
    tw(document.getElementById('ro-mezcla'), (m * 100).toFixed(0));
    tw(document.getElementById('ro-onda'),   ((1 - m) * 100).toFixed(0));
    tw(document.getElementById('ro-part'),   (m * 100).toFixed(0));
  }

  // ── Contenidos por módulo ────────────────────────────────────────────
  var descripciones = {
    1: {
      titulo: 'Dispersión Compton',
      cuerpo: 'Un fotón colisiona con un electrón libre, transfiriéndole momento. El fotón dispersado emerge con mayor longitud de onda — evidencia de que la luz porta momento cuantizado.',
    },
    2: {
      titulo: 'Producción de Rayos X',
      cuerpo: 'Electrones de alta energía se desaceleran en un objetivo de tungsteno, emitiendo Bremsstrahlung. Líneas características discretas surgen de transiciones en capas internas del átomo.',
    },
    3: {
      titulo: 'Dualidad Onda–Partícula',
      cuerpo: 'La luz no es puramente onda ni puramente partícula. El control morfea la representación entre ambos extremos — el «punto de vista heurístico» de Einstein (1905).',
    },
  };

  var formulas = {
    1: '<div class="formula-line"><span class="formula-label">Corrimiento Compton</span><span class="formula-eq">Δλ = (h / m_e c)(1 − cosθ)</span></div>' +
       '<div class="formula-line"><span class="formula-label">Longitud de onda dispersada</span><span class="formula-eq">λ\' = λ₀ + Δλ</span></div>' +
       '<div class="formula-line"><span class="formula-label">Energía del fotón</span><span class="formula-eq">E = hc / λ</span></div>',
    2: '<div class="formula-line"><span class="formula-label">Ley de Duane–Hunt</span><span class="formula-eq">λ_min = hc / eU</span></div>' +
       '<div class="formula-line"><span class="formula-label">Energía máxima del fotón</span><span class="formula-eq">E_máx = eU</span></div>',
    3: '<div class="formula-line"><span class="formula-label">Energía del fotón (Einstein, 1905)</span><span class="formula-eq">E = hν = hc / λ</span></div>' +
       '<div class="formula-line"><span class="formula-label">Longitud de onda de de Broglie</span><span class="formula-eq">λ = h / p</span></div>',
  };

  var marginalia = {
    1: [
      { texto: 'la longitud de onda aumenta tras la colisión',     top: '62%', left: '2%' },
      { texto: 'el electrón retrocede al ángulo complementario',   top: '78%', left: '55%' },
      { texto: 'momento del fotón: p = h/λ',                       top: '16%', right: '4%', left: 'auto' },
    ],
    2: [
      { texto: 'electrones acelerados por alto voltaje',           top: '82%', left: '2%' },
      { texto: 'Bremsstrahlung: espectro continuo',                top: '26%', right: '4%', left: 'auto' },
      { texto: 'Línea Kα: energía de transición discreta',         top: '50%', right: '4%', left: 'auto' },
    ],
    3: [
      { texto: 'amplitud de onda determina la probabilidad',       top: '14%', left: '2%' },
      { texto: 'paquete de energía localizado: hν',                top: '14%', right: '4%', left: 'auto' },
      { texto: 'ambas descripciones son incompletas por sí solas', top: '82%', left: '22%' },
    ],
  };

  // ── Construcción dinámica ────────────────────────────────────────────
  function construirMarginalia(num) {
    var wrapper = document.getElementById('canvas-wrapper');
    var viejos  = wrapper.querySelectorAll('.annotation');
    for (var k = 0; k < viejos.length; k++) viejos[k].remove();
    marginalia[num].forEach(function (a) {
      var el = document.createElement('span');
      el.className   = 'annotation';
      el.textContent = a.texto;
      el.style.top   = a.top;
      el.style.left  = a.left;
      if (a.right) el.style.right = a.right;
      wrapper.appendChild(el);
    });
  }

  function crearInstrumento(id, label, valor, unit) {
    var div = document.createElement('div');
    div.className = 'instrument';
    div.innerHTML =
      '<span class="instrument-label">' + label + '</span>' +
      '<span class="instrument-value" id="' + id + '">' + valor + '</span>' +
      '<span class="instrument-unit">' + unit + '</span>';
    return div;
  }

  function construirInstrumentos(num) {
    var row = document.getElementById('readout-row');
    row.innerHTML = '';
    var l0 = est.compton.lambda, t = est.compton.theta;
    var l1 = P.scatteredWavelength(l0, t);
    var v  = est.rx.voltaje, m = est.dual.mezcla;

    var defs = {
      1: [
        { id: 'ro-lambda0', label: 'λ₀ incidente',      valor: P.toPm(l0), unit: 'pm' },
        { id: 'ro-lambda1', label: "λ' dispersada",     valor: P.toPm(l1), unit: 'pm' },
        { id: 'ro-shift',   label: 'Desplazamiento Δλ', valor: P.toPm(P.comptonShift(t)), unit: 'pm' },
        { id: 'ro-e0',      label: 'E₀ incidente',      valor: P.photonEnergyEV(l0).toFixed(3), unit: 'keV' },
        { id: 'ro-e1',      label: "E' dispersada",     valor: P.photonEnergyEV(l1).toFixed(3), unit: 'keV' },
        { id: 'ro-recoil',  label: 'E.C. del electrón', valor: (P.electronRecoilEnergy(l0, t) / P.eV / 1000).toFixed(4), unit: 'keV' },
      ],
      2: [
        { id: 'ro-voltaje', label: 'Voltaje del tubo', valor: (v / 1000).toFixed(1), unit: 'kV' },
        { id: 'ro-lmin',    label: 'λ mínima',         valor: P.toPm(P.duaneHuntWavelength(v)), unit: 'pm' },
        { id: 'ro-emax',    label: 'E máxima',         valor: (v / 1000).toFixed(1), unit: 'keV' },
      ],
      3: [
        { id: 'ro-mezcla', label: 'Fracción partícula', valor: (m * 100).toFixed(0), unit: '%' },
        { id: 'ro-onda',   label: 'Peso de onda',       valor: ((1 - m) * 100).toFixed(0), unit: '%' },
        { id: 'ro-part',   label: 'Peso de partícula',  valor: (m * 100).toFixed(0), unit: '%' },
      ],
    };

    defs[num].forEach(function (d) {
      row.appendChild(crearInstrumento(d.id, d.label, d.valor, d.unit));
    });
  }

  function construirControles(num) {
    var panel = document.getElementById('controls-panel');
    panel.innerHTML = '';

    if (num === 1) {
      panel.innerHTML =
        '<div class="control-group">' +
          '<label class="control-label">Ángulo de dispersión <span id="val-theta">' + est.compton.theta + '°</span></label>' +
          '<div class="slider-track">' +
            '<input type="range" id="sl-theta" min="0" max="180" value="' + est.compton.theta + '" step="1">' +
            '<div class="tick-marks"><span>0°</span><span>45°</span><span>90°</span><span>135°</span><span>180°</span></div>' +
          '</div>' +
        '</div>' +
        '<div class="control-group">' +
          '<label class="control-label">Longitud de onda incidente <span id="val-lambda">' + (est.compton.lambda * 1e12).toFixed(0) + ' pm</span></label>' +
          '<div class="slider-track">' +
            '<input type="range" id="sl-lambda" min="10" max="200" value="' + (est.compton.lambda * 1e12).toFixed(0) + '" step="1">' +
            '<div class="tick-marks"><span>10 pm</span><span>71 pm</span><span>130 pm</span><span>200 pm</span></div>' +
          '</div>' +
        '</div>';

      document.getElementById('sl-theta').addEventListener('input', function (e) {
        var v = parseInt(e.target.value);
        est.compton.theta = v;
        document.getElementById('val-theta').textContent = v + '°';
        C.setComptonAngle(v);
        actualizarCompton();
      });

      document.getElementById('sl-lambda').addEventListener('input', function (e) {
        var pm = parseInt(e.target.value);
        est.compton.lambda = pm * 1e-12;
        document.getElementById('val-lambda').textContent = pm + ' pm';
        C.setComptonLambda(pm * 1e-12);
        actualizarCompton();
      });
    }

    if (num === 2) {
      panel.innerHTML =
        '<div class="control-group">' +
          '<label class="control-label">Voltaje del tubo <span id="val-volt">' + (est.rx.voltaje / 1000).toFixed(1) + ' kV</span></label>' +
          '<div class="slider-track">' +
            '<input type="range" id="sl-volt" min="10000" max="150000" value="' + est.rx.voltaje + '" step="1000">' +
            '<div class="tick-marks"><span>10 kV</span><span>50 kV</span><span>100 kV</span><span>150 kV</span></div>' +
          '</div>' +
        '</div>';

      document.getElementById('sl-volt').addEventListener('input', function (e) {
        var v = parseInt(e.target.value);
        est.rx.voltaje = v;
        document.getElementById('val-volt').textContent = (v / 1000).toFixed(1) + ' kV';
        C.setVoltaje(v);
        actualizarRX();
      });
    }

    if (num === 3) {
      var pct = (est.dual.mezcla * 100).toFixed(0);
      panel.innerHTML =
        '<div class="control-group">' +
          '<label class="control-label">Onda ←→ Partícula <span id="val-mezcla">' + pct + '%</span></label>' +
          '<div class="slider-track">' +
            '<input type="range" id="sl-mezcla" min="0" max="100" value="' + pct + '" step="1">' +
            '<div class="tick-marks"><span>Onda</span><span>25%</span><span>50%</span><span>75%</span><span>Partícula</span></div>' +
          '</div>' +
        '</div>';

      document.getElementById('sl-mezcla').addEventListener('input', function (e) {
        var m = parseInt(e.target.value) / 100;
        est.dual.mezcla = m;
        document.getElementById('val-mezcla').textContent = (m * 100).toFixed(0) + '%';
        C.setMezcla(m);
        actualizarDual();
      });
    }
  }

  // ── Cambio de módulo ─────────────────────────────────────────────────
  function cambiarModulo(num) {
    C.detenerAnim();

    // Navegación activa
    document.querySelectorAll('.nav-link').forEach(function (l) {
      var n = parseInt(l.getAttribute('data-modulo'));
      if (n === num) l.classList.add('active');
      else           l.classList.remove('active');
    });

    // Descripción
    var d = descripciones[num];
    document.getElementById('module-desc').innerHTML =
      '<h2>' + d.titulo + '</h2><p>' + d.cuerpo + '</p>';

    // Fórmulas
    document.querySelector('.formula-block').innerHTML = formulas[num];

    // UI dinámica
    construirMarginalia(num);
    construirInstrumentos(num);
    construirControles(num);

    // Animación
    if (num === 1) { C.animarCompton();   actualizarCompton(); }
    if (num === 2) { C.animarRayosX();    actualizarRX();      }
    if (num === 3) { C.animarDualidad();  actualizarDual();    }
  }

  // ── Inicialización ───────────────────────────────────────────────────
  function initUI(canvasEl) {
    C.initCanvas(canvasEl);

    document.querySelectorAll('.nav-link').forEach(function (link) {
      link.addEventListener('click', function () {
        cambiarModulo(parseInt(link.getAttribute('data-modulo')));
      });
      link.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          cambiarModulo(parseInt(link.getAttribute('data-modulo')));
        }
      });
    });

    cambiarModulo(1);
  }

  window.SIMFIS.ui = { initUI: initUI };
}());
