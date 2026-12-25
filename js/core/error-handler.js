export function installErrorHandler(notify) {
  window.addEventListener('error', event => { console.error('[ErudAI]', event.error || event.message); notify?.('Something did not load correctly. Please try again.'); });
  window.addEventListener('unhandledrejection', event => { console.error('[ErudAI]', event.reason); notify?.('An unexpected request failed. Please try again.'); });
}
