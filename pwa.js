(() => {
  // The installed app uses exactly the same pages and authentication as the site.
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(error => {
        console.warn('Installation Five Rouen Club :', error);
      });
    });
  }
  // Keep the awards page inside the installed app, without changing browser behaviour.
  if (window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true) {
    const awards = document.querySelector('#awardsHomeCard a');
    if (awards) awards.removeAttribute('target');
  }
})();
