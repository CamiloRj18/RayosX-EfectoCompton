/* physics.js — constantes y cálculos físicos, sin acceso al DOM */
(function () {
  'use strict';

  const h   = 6.626e-34;   // constante de Planck (J·s)
  const m_e = 9.109e-31;   // masa del electrón en reposo (kg)
  const c   = 2.998e8;     // velocidad de la luz (m/s)
  const e   = 1.602e-19;   // carga elemental (C)
  const eV  = 1.602e-19;   // electrón-voltio a Joule

  // Δλ = (h / m_e c)(1 − cosθ)
  function comptonShift(thetaDeg) {
    const theta = (thetaDeg * Math.PI) / 180;
    return (h / (m_e * c)) * (1 - Math.cos(theta));
  }

  function scatteredWavelength(lambda0, thetaDeg) {
    return lambda0 + comptonShift(thetaDeg);
  }

  function photonEnergy(lambda) {
    return (h * c) / lambda;
  }

  function photonEnergyEV(lambda) {
    return photonEnergy(lambda) / eV;
  }

  function electronRecoilEnergy(lambda0, thetaDeg) {
    return photonEnergy(lambda0) - photonEnergy(scatteredWavelength(lambda0, thetaDeg));
  }

  // Ley de Duane-Hunt: λ_min = hc / eU
  function duaneHuntWavelength(voltageV) {
    return (h * c) / (e * voltageV);
  }

  function toPm(meters) {
    return (meters * 1e12).toFixed(3);
  }

  // Exportar al espacio global compartido
  window.SIMFIS = window.SIMFIS || {};
  window.SIMFIS.phys = {
    h, m_e, c, e, eV,
    comptonShift,
    scatteredWavelength,
    photonEnergyEV,
    electronRecoilEnergy,
    duaneHuntWavelength,
    toPm,
  };
}());
