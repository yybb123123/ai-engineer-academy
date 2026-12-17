const notice = document.getElementById('offline-notice');
function updateConnectivity() {
  notice.hidden = navigator.onLine;
  document.body.classList.toggle('is-offline', !navigator.onLine);
}
window.addEventListener('online', updateConnectivity);
window.addEventListener('offline', updateConnectivity);
updateConnectivity();

if (window.isSecureContext && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {
    // The online app remains usable when storage or service workers are disabled.
  });
}
