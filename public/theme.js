try {
  if (localStorage.getItem('voltbyte-theme') === 'dark') {
    document.documentElement.dataset.theme = 'dark';
  }
} catch {}
