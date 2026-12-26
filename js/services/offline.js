async function messageWorker(type, extra = {}) {
  if (!('serviceWorker' in navigator)) throw new Error('This browser does not support offline storage for the app.');
  let registration = await navigator.serviceWorker.getRegistration();
  if (!registration) {
    if (navigator.onLine === false) throw new Error('Connect to the internet to save the app for offline study.');
    registration = await navigator.serviceWorker.register('./sw.js');
  }
  const ready = await Promise.race([
    navigator.serviceWorker.ready,
    new Promise((_, reject) => setTimeout(() => reject(new Error('Offline storage is not ready yet. Try again.')), 10000))
  ]);
  const worker = registration.active || ready.active;
  return new Promise((resolve, reject) => {
    const channel = new MessageChannel();
    const timer = setTimeout(() => {
      channel.port1.close();
      reject(new Error('Saving took too long. Try again.'));
    }, 45000);
    channel.port1.onmessage = event => {
      clearTimeout(timer);
      channel.port1.close();
      resolve(event.data);
    };
    worker.postMessage({ type, ...extra }, [channel.port2]);
  });
}

export function checkOfflineFiles() {
  return messageWorker('CHECK_OFFLINE');
}

export async function saveOfflineFiles({ pdf = false } = {}) {
  const result = await messageWorker('SAVE_OFFLINE', { pdf });
  if (!result?.ok) throw new Error('Some files could not be saved. Connect to the internet and try again.');
  return result;
}

export async function storageInfo() {
  if (!navigator.storage?.estimate) return null;
  try {
    const estimate = await navigator.storage.estimate();
    const persisted = navigator.storage.persisted ? await navigator.storage.persisted() : false;
    return { usage: estimate.usage || 0, quota: estimate.quota || 0, persisted };
  } catch {
    return null;
  }
}
