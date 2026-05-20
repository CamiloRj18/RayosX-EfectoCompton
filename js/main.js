/* main.js — punto de entrada, inicializa todo tras cargar el DOM */
document.addEventListener('DOMContentLoaded', function () {
  var canvas = document.getElementById('main-canvas');
  window.SIMFIS.ui.initUI(canvas);
});
