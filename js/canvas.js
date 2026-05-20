/* canvas.js — toda la lógica de renderizado en canvas, sin acceso al DOM salvo el propio canvas */
(function () {
  'use strict';

  const P = window.SIMFIS.phys;

  // ── Paleta (espeja las propiedades CSS) ─────────────────────────────
  const PAPER_DARK = '#ede8dc';
  const INK        = '#1a1410';
  const RUST       = '#8b2e0f';
  const VERDIGRIS  = '#2d6b5e';
  const BRASS      = '#b8860b';
  const ANNOTATION = '#6b5d4f';
  const BORDER     = '#c4b89a';

  // ── Referencias del canvas ──────────────────────────────────────────
  let canvas, ctx, animId = null;

  function initCanvas(el) {
    canvas = el;
    ctx    = canvas.getContext('2d');
    ajustarCanvas();
    window.addEventListener('resize', ajustarCanvas);
  }

  function ajustarCanvas() {
    if (!canvas) return;
    // Usar el ancho CSS del propio canvas (width:100%)
    const w = canvas.offsetWidth  || 640;
    const h = canvas.offsetHeight || 420;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width  = w;
      canvas.height = h;
    }
  }

  function cancelarAnim() {
    if (animId !== null) { cancelAnimationFrame(animId); animId = null; }
  }

  // ── Ayudantes de dibujo ─────────────────────────────────────────────
  function rejilla(W, H) {
    ctx.save();
    ctx.strokeStyle = BORDER;
    ctx.lineWidth   = 0.5;
    ctx.globalAlpha = 0.28;
    for (let y = 24; y < H; y += 28) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    ctx.restore();
  }

  function rectRedondeado(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y,     x + w, y + r,     r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x,     y + h, x,     y + h - r,  r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x,     y,     x + r, y,           r);
    ctx.closePath();
  }

  function puntaFlecha(x, y, anguloDeg, tam) {
    const a = (anguloDeg * Math.PI) / 180;
    ctx.save();
    ctx.translate(x, y); ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-tam, tam * 0.42);
    ctx.lineTo(-tam * 0.55, 0);
    ctx.lineTo(-tam, -tam * 0.42);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // ════════════════════════════════════════════════════════════════════
  // MÓDULO 1 — Dispersión Compton
  // ════════════════════════════════════════════════════════════════════
  const compton = {
    theta:       90,
    lambda:      7.1e-11,
    fase:        0,
    splash:      [],
    faseSplash:  -1,
  };

  function dispararSplash() {
    compton.faseSplash = 0;
    compton.splash = Array.from({ length: 12 }, (_, i) => ({
      angulo: (i / 12) * Math.PI * 2 + (Math.random() - 0.5) * 0.5,
      largo:  10 + Math.random() * 22,
    }));
  }

  function dibujarCompton() {
    ajustarCanvas();
    const W = canvas.width, H = canvas.height;
    const { theta, lambda, fase } = compton;
    const lambda1 = P.scatteredWavelength(lambda, theta);

    ctx.fillStyle = PAPER_DARK;
    ctx.fillRect(0, 0, W, H);
    rejilla(W, H);

    const cx = W * 0.46, cy = H * 0.50;

    // ── Onda del fotón incidente (animada) ────────────────────────────
    const longOnda0 = Math.max(18, Math.min(50, lambda * 5.5e11));
    const largoViaje = cx - 72;
    const desfase    = fase * 2.5;

    ctx.save();
    ctx.strokeStyle = RUST; ctx.lineWidth = 1.9;
    ctx.beginPath();
    for (let x = 0; x <= largoViaje; x++) {
      const wx = 72 + x;
      const wy = cy + Math.sin(((x + desfase) / longOnda0) * 2 * Math.PI) * 10;
      x === 0 ? ctx.moveTo(wx, wy) : ctx.lineTo(wx, wy);
    }
    ctx.stroke(); ctx.restore();

    ctx.fillStyle = RUST;
    puntaFlecha(72 + largoViaje - 4, cy, 0, 7);

    ctx.font = 'italic 11px "Libre Baskerville", serif';
    ctx.fillStyle = ANNOTATION;
    ctx.fillText('γ₀  λ₀ = ' + (lambda * 1e12).toFixed(1) + ' pm', 76, cy - 32);

    // ── Electrón (círculo) ────────────────────────────────────────────
    ctx.save();
    ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.fillStyle = 'rgba(245,240,232,0.92)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 18, 17, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke(); ctx.restore();

    ctx.font = '11px "IBM Plex Mono", monospace';
    ctx.fillStyle = INK;
    ctx.fillText('e⁻', cx - 8, cy + 4);

    // ── Fotón dispersado ───────────────────────────────────────────────
    const angRad  = (theta * Math.PI) / 180;
    const largoScat = Math.min(W - cx - 28, 190);
    const scatFX  = cx + Math.cos(-angRad) * largoScat;
    const scatFY  = cy + Math.sin(-angRad) * largoScat;
    const longOnda1 = Math.max(24, Math.min(68, lambda1 * 5.5e11));
    const escalaVisual = 1.0 + (theta / 180) * 1.5;
    const longOndaVis1 = Math.max(24, longOnda0 * escalaVisual);

    ctx.save();
    ctx.strokeStyle = VERDIGRIS; ctx.lineWidth = 1.9;
    ctx.beginPath();
    for (let t = 0; t <= largoScat; t++) {
      const pX = -Math.sin(-angRad), pY = Math.cos(-angRad);
      const w  = Math.sin((t / longOndaVis1) * 2 * Math.PI) * 10;
      const px = cx + Math.cos(-angRad) * t + pX * w;
      const py = cy + Math.sin(-angRad) * t + pY * w;
      t === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.stroke(); ctx.restore();

    ctx.fillStyle = VERDIGRIS;
    puntaFlecha(scatFX, scatFY, -theta, 7);

    const offY = theta > 90 ? 32 : -28;
    ctx.font = 'italic 11px "Libre Baskerville", serif';
    ctx.fillStyle = ANNOTATION;
    ctx.fillText("γ'  λ' = " + (lambda1 * 1e12).toFixed(1) + ' pm',
      scatFX + 6, scatFY + offY);

    // ── Electrón de retroceso ─────────────────────────────────────────
    const angRetroceso = Math.PI / 2 + angRad / 2;
    const largoRetroceso = 80;
    const retX = cx + Math.cos(angRetroceso) * largoRetroceso;
    const retY = cy + Math.sin(angRetroceso) * largoRetroceso;

    ctx.save();
    ctx.strokeStyle = BRASS; ctx.setLineDash([4, 5]);
    ctx.lineWidth = 1.3; ctx.globalAlpha = 0.7;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(retX, retY);
    ctx.stroke(); ctx.restore();

    const prog = (fase % 100) / 100;
    for (let i = 3; i >= 0; i--) {
      const tp = Math.max(0, prog - i * 0.05);
      const tx = cx + Math.cos(angRetroceso) * tp * largoRetroceso;
      const ty = cy + Math.sin(angRetroceso) * tp * largoRetroceso;
      ctx.save();
      ctx.fillStyle = BRASS; ctx.globalAlpha = (1 - i * 0.22) * 0.9;
      ctx.beginPath(); ctx.arc(tx, ty, 5 - i, 0, Math.PI * 2);
      ctx.fill(); ctx.restore();
    }

    ctx.font = 'italic 11px "Libre Baskerville", serif';
    ctx.fillStyle = ANNOTATION;
    ctx.fillText('retroceso e⁻', retX + 5, retY + 4);

    // ── Arco del ángulo ───────────────────────────────────────────────
    ctx.save();
    ctx.strokeStyle = BORDER; ctx.setLineDash([3, 4]);
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(cx, cy, 44, -angRad, 0); ctx.stroke();
    ctx.restore();

    ctx.font = '11px "IBM Plex Mono", monospace';
    ctx.fillStyle = INK;
    ctx.fillText('θ = ' + theta + '°', cx + 48, cy - 8);

    // ── Destellos de colisión ─────────────────────────────────────────
    if (compton.faseSplash >= 0 && compton.faseSplash < 40) {
      const p = compton.faseSplash / 40;
      ctx.save();
      compton.splash.forEach(function (s) {
        const len = s.largo * Math.min(1, p * 2.5);
        ctx.strokeStyle = RUST;
        ctx.globalAlpha = (1 - p) * 0.9;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(s.angulo) * len, cy + Math.sin(s.angulo) * len);
        ctx.stroke();
      });
      ctx.restore();
      compton.faseSplash++;
    }

    // ── Título ────────────────────────────────────────────────────────
    ctx.font = 'italic 700 13px "Playfair Display", serif';
    ctx.fillStyle = INK;
    ctx.fillText('Diagrama de Dispersión Compton', 18, 22);
    ctx.font = '10px "IBM Plex Mono", monospace';
    ctx.fillStyle = ANNOTATION;
    ctx.fillText('según A.H. Compton, 1923', 18, 37);
  }

  function animarCompton() {
    cancelarAnim();
    compton.fase = 0; compton.faseSplash = -1;
    (function bucle() {
      compton.fase++;
      if (compton.fase % 80 === 0) dispararSplash();
      dibujarCompton();
      animId = requestAnimationFrame(bucle);
    }());
  }

  // ════════════════════════════════════════════════════════════════════
  // MÓDULO 2 — Producción de Rayos X
  // ════════════════════════════════════════════════════════════════════
  const rxState = { voltaje: 40000, puntos: [], brems: [], fase: 0 };

  function crearPunto(x0, x1, y) {
    rxState.puntos.push({ prog: 0, vel: 0.007 + Math.random() * 0.006, x0: x0, x1: x1, y: y });
  }

  function dibujarRayosX() {
    ajustarCanvas();
    const W = canvas.width, H = canvas.height;
    const voltaje = rxState.voltaje;

    ctx.fillStyle = PAPER_DARK; ctx.fillRect(0, 0, W, H);
    rejilla(W, H);

    // Envolvente del tubo
    const tubeX = W * 0.09, tubeY = H * 0.20;
    const tubeW = W * 0.82, tubeH = H * 0.56;
    const centroCY = tubeY + tubeH / 2;

    ctx.save();
    ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.fillStyle = 'rgba(237,232,220,0.55)';
    rectRedondeado(tubeX, tubeY, tubeW, tubeH, 26);
    ctx.fill(); ctx.stroke(); ctx.restore();

    // Cátodo
    const catX = tubeX + 34;
    ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(catX, centroCY - 24); ctx.lineTo(catX, centroCY + 24); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(catX, centroCY - 12);
    ctx.bezierCurveTo(catX + 11, centroCY - 20, catX + 11, centroCY - 4, catX, centroCY - 10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(catX, centroCY + 2);
    ctx.bezierCurveTo(catX + 11, centroCY - 6, catX + 11, centroCY + 10, catX, centroCY + 8); ctx.stroke();
    ctx.restore();
    ctx.font = '10px "IBM Plex Mono", monospace';
    ctx.fillStyle = ANNOTATION; ctx.textAlign = 'center';
    ctx.fillText('Cátodo', catX, centroCY + 40); ctx.textAlign = 'left';

    // Ánodo
    const anodX = tubeX + tubeW - 55;
    ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.moveTo(anodX - 5, centroCY - 32); ctx.lineTo(anodX + 13, centroCY - 20);
    ctx.lineTo(anodX + 13, centroCY + 20); ctx.lineTo(anodX - 5, centroCY + 32);
    ctx.closePath(); ctx.fill(); ctx.restore();
    ctx.font = '10px "IBM Plex Mono", monospace';
    ctx.fillStyle = ANNOTATION; ctx.textAlign = 'center';
    ctx.fillText('Ánodo (W)', anodX + 4, centroCY + 48); ctx.textAlign = 'left';

    // Línea de haz (punteada)
    const hazY  = centroCY;
    const hazX0 = catX + 20, hazX1 = anodX - 8;
    ctx.save(); ctx.strokeStyle = BORDER; ctx.setLineDash([3, 5]);
    ctx.lineWidth = 1; ctx.globalAlpha = 0.5;
    ctx.beginPath(); ctx.moveTo(hazX0, hazY); ctx.lineTo(hazX1, hazY);
    ctx.stroke(); ctx.restore();

    // Puntos de electrones
    if (rxState.fase % 8 === 0) crearPunto(hazX0, hazX1, hazY);
    rxState.puntos = rxState.puntos.filter(function (d) { return d.prog < 1; });
    rxState.puntos.forEach(function (d) {
      d.prog += d.vel;
      const x = d.x0 + (d.x1 - d.x0) * Math.min(1, d.prog);
      const y = d.y + (Math.random() * 1.6 - 0.8);
      ctx.save(); ctx.fillStyle = BRASS;
      ctx.globalAlpha = 0.9 * (1 - d.prog * 0.35);
      ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill(); ctx.restore();

      if (d.prog > 0.94 && !d.spawned) {
        d.spawned = true;
        rxState.brems.push({
          x: anodX - 12, y: hazY,
          angulo: -Math.PI * 0.58 - Math.random() * 0.65,
          largo:  28 + Math.random() * 38,
          vida: 45, vidaMax: 45,
          tipo: Math.random() > 0.72 ? 'car' : 'bre',
        });
      }
    });

    // Radiación Bremsstrahlung y línea Kα
    rxState.brems = rxState.brems.filter(function (b) { return b.vida > 0; });
    rxState.brems.forEach(function (b) {
      b.vida--;
      const alfa = b.vida / b.vidaMax;
      ctx.save(); ctx.globalAlpha = alfa;
      if (b.tipo === 'bre') {
        ctx.strokeStyle = VERDIGRIS; ctx.lineWidth = 1.6;
        const cpX = b.x + Math.cos(b.angulo + 0.45) * b.largo * 0.55;
        const cpY = b.y + Math.sin(b.angulo + 0.45) * b.largo * 0.55;
        const epX = b.x + Math.cos(b.angulo) * b.largo;
        const epY = b.y + Math.sin(b.angulo) * b.largo;
        ctx.beginPath(); ctx.moveTo(b.x, b.y);
        ctx.quadraticCurveTo(cpX, cpY, epX, epY); ctx.stroke();
      } else {
        ctx.strokeStyle = RUST; ctx.lineWidth = 2.3;
        const epX = b.x + Math.cos(-Math.PI * 0.52) * b.largo * 1.35;
        const epY = b.y + Math.sin(-Math.PI * 0.52) * b.largo * 1.35;
        ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(epX, epY); ctx.stroke();
      }
      ctx.restore();
    });

    // Ventana de Be
    const winX = tubeX + tubeW * 0.5 - 14, winY = tubeY;
    ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.fillStyle = 'rgba(45,107,94,0.12)';
    ctx.fillRect(winX, winY - 2, 28, 7); ctx.strokeRect(winX, winY - 2, 28, 7); ctx.restore();
    ctx.font = '9px "IBM Plex Mono", monospace';
    ctx.fillStyle = VERDIGRIS; ctx.textAlign = 'center';
    ctx.fillText('ventana Be', winX + 14, winY - 7); ctx.textAlign = 'left';

    // λ_min y voltaje
    const lMin = P.duaneHuntWavelength(voltaje);
    ctx.font = 'bold 11px "IBM Plex Mono", monospace'; ctx.fillStyle = INK;
    ctx.fillText('λ_min = ' + (lMin * 1e12).toFixed(2) + ' pm', tubeX + 10, tubeY + tubeH + 22);
    ctx.font = '10px "IBM Plex Mono", monospace'; ctx.fillStyle = ANNOTATION;
    ctx.fillText('U = ' + (voltaje / 1000).toFixed(1) + ' kV', tubeX + 10, tubeY + tubeH + 38);

    // Título
    ctx.font = 'italic 700 13px "Playfair Display", serif'; ctx.fillStyle = INK;
    ctx.fillText('Tubo de Rayos X — Corte Transversal', 18, 22);
    ctx.font = '10px "IBM Plex Mono", monospace'; ctx.fillStyle = ANNOTATION;
    ctx.fillText('Ley de Duane-Hunt: λ_min = hc / eU', 18, 37);

    // Leyenda estática (entre subtítulo y tubo)
    ctx.save();
    ctx.font = '9px "IBM Plex Mono", monospace';
    ctx.strokeStyle = VERDIGRIS; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(18, 52); ctx.lineTo(34, 52); ctx.stroke();
    ctx.fillStyle = VERDIGRIS;
    ctx.fillText('Bremsstrahlung (continuo)', 38, 55);
    ctx.strokeStyle = RUST; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(18, 66); ctx.lineTo(34, 66); ctx.stroke();
    ctx.fillStyle = RUST;
    ctx.fillText('Línea Kα (característica)', 38, 69);
    ctx.restore();
  }

  function animarRayosX() {
    cancelarAnim();
    rxState.fase = 0; rxState.puntos = []; rxState.brems = [];
    (function bucle() {
      rxState.fase++;
      dibujarRayosX();
      animId = requestAnimationFrame(bucle);
    }());
  }

  // ════════════════════════════════════════════════════════════════════
  // MÓDULO 3 — Dualidad Onda-Partícula
  // ════════════════════════════════════════════════════════════════════
  const dual = { mezcla: 0.5, fase: 0 };

  function dibujarDualidad() {
    ajustarCanvas();
    const W = canvas.width, H = canvas.height;
    const mezcla = dual.mezcla;
    const alfaOnda  = 1 - mezcla;
    const alfaPart  = mezcla;
    const ph = dual.fase;

    ctx.fillStyle = PAPER_DARK; ctx.fillRect(0, 0, W, H);
    rejilla(W, H);

    const midX = W / 2, midY = H / 2;

    // Línea de frontera
    ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.setLineDash([6, 4]);
    ctx.beginPath(); ctx.moveTo(midX, 14); ctx.lineTo(midX, H - 14);
    ctx.stroke(); ctx.restore();

    ctx.save(); ctx.font = 'italic 11px "Playfair Display", serif';
    ctx.fillStyle = ANNOTATION; ctx.textAlign = 'center';
    ctx.fillText('límite de dualidad', midX, 26); ctx.restore();

    // Etiqueta izquierda: Onda
    ctx.save(); ctx.font = 'italic 13px "Playfair Display", serif';
    ctx.fillStyle = RUST; ctx.textAlign = 'center';
    ctx.globalAlpha = Math.max(0.18, alfaOnda);
    ctx.fillText('Onda', midX / 2, H - 20); ctx.restore();

    // Etiqueta derecha: Partícula
    ctx.save(); ctx.font = 'italic 13px "Playfair Display", serif';
    ctx.fillStyle = VERDIGRIS; ctx.textAlign = 'center';
    ctx.globalAlpha = Math.max(0.18, alfaPart);
    ctx.fillText('Partícula', midX + midX / 2, H - 20); ctx.restore();

    // Onda sinusoidal (izquierda)
    const amp = 52, wLen = 62, izqPad = 24;
    ctx.save(); ctx.globalAlpha = Math.max(0.07, alfaOnda);
    ctx.strokeStyle = RUST; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = izqPad; x <= midX - 12; x++) {
      const y = midY + Math.sin(((x + ph) / wLen) * 2 * Math.PI) * amp;
      x === izqPad ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke(); ctx.restore();

    ctx.save(); ctx.globalAlpha = Math.max(0.12, alfaOnda);
    ctx.font = '10px "IBM Plex Mono", monospace'; ctx.fillStyle = RUST;
    ctx.fillText('continua,',     izqPad, 54);
    ctx.fillText('λ = constante', izqPad, 70); ctx.restore();

    // Fotones como círculos (derecha)
    const numFot = 7, espacio = (midX - 32) / numFot;
    ctx.save(); ctx.globalAlpha = Math.max(0.07, alfaPart);
    for (let i = 0; i < numFot + 1; i++) {
      const px = midX + 18 + i * espacio + ((ph * 1.4) % espacio);
      const py = midY;
      if (px > midX + 4 && px < W - 14) {
        ctx.fillStyle = VERDIGRIS; ctx.strokeStyle = VERDIGRIS; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(px, py, 8, 0, Math.PI * 2); ctx.fill();
        ctx.font = '8px "IBM Plex Mono", monospace'; ctx.fillStyle = VERDIGRIS;
        ctx.fillText('hν', px - 6, py - 13);
      }
    }
    ctx.restore();

    ctx.save(); ctx.globalAlpha = Math.max(0.12, alfaPart);
    ctx.font = '10px "IBM Plex Mono", monospace'; ctx.fillStyle = VERDIGRIS;
    ctx.fillText('cuantos discretos,', midX + 18, 54);
    ctx.fillText('E = hν',        midX + 18, 70); ctx.restore();

    // Indicador de estado
    const estado = mezcla < 0.14 ? 'límite de onda' :
                   mezcla > 0.86 ? 'límite de partícula' :
                   'superposición';
    ctx.font = 'italic 700 13px "Playfair Display", serif'; ctx.fillStyle = INK;
    ctx.fillText('Dualidad Onda–Partícula', 18, 22);
    ctx.font = '10px "IBM Plex Mono", monospace'; ctx.fillStyle = ANNOTATION;
    ctx.fillText(estado, 18, 37);
  }

  function animarDualidad() {
    cancelarAnim();
    dual.fase = 0;
    (function bucle() {
      dual.fase += 0.85;
      dibujarDualidad();
      animId = requestAnimationFrame(bucle);
    }());
  }

  // ── Exportar ────────────────────────────────────────────────────────
  window.SIMFIS.canvas = {
    initCanvas:     initCanvas,
    ajustarCanvas:  ajustarCanvas,
    // Compton
    setComptonAngle:  function (v) { compton.theta  = v; },
    setComptonLambda: function (v) { compton.lambda = v; },
    animarCompton:    animarCompton,
    // Rayos X
    setVoltaje:       function (v) { rxState.voltaje = v; },
    animarRayosX:     animarRayosX,
    // Dualidad
    setMezcla:        function (v) { dual.mezcla = v; },
    animarDualidad:   animarDualidad,
    // Control
    detenerAnim:      cancelarAnim,
  };
}());
