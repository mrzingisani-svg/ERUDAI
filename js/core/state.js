export function createStore(initialState) {
  let state = Object.freeze({ ...initialState }); const listeners = new Set();
  return { getState: () => state, subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); }, update(patch) { state = Object.freeze({ ...state, ...patch }); listeners.forEach(listener => listener(state)); } };
}
