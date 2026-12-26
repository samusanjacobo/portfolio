// Se carga antes de pintar la página para que no haya un destello del tema equivocado.
(function () {
  var root = document.documentElement, saved = null;
  root.classList.add('js');
  try { saved = localStorage.getItem('theme'); } catch (e) { }
  root.dataset.theme = saved || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  // Idioma: el que elegiste o, si no, el del navegador.
  if ('idiomas' in root.dataset || root.classList.contains('dos')) {
    var lang = null;
    try { lang = localStorage.getItem('lang'); } catch (e) { }
    root.lang = lang || (/^es\b/i.test(navigator.language) ? 'es' : 'en');
    // En español se espera a tener los textos para no enseñar antes los ingleses.
    if (root.lang === 'es' && 'idiomas' in root.dataset) {
      root.classList.add('wait');
      setTimeout(function () { root.classList.remove('wait'); }, 2000);
    }
  }
})();
