// Se carga antes de pintar la página para que no haya un destello del tema equivocado.
(function () {
  var root = document.documentElement, saved = null;
  root.classList.add('js');
  try { saved = localStorage.getItem('theme'); } catch (e) { }
  root.dataset.theme = saved || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
})();
