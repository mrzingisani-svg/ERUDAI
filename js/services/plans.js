import { api } from './api.js';
import { getLearner, isOffline } from './learner.js';
import { readJson, writeJson } from '../core/storage.js';
import { getPlan, planAllows } from '../data/plans.js';

function key() {
  return `erudaiPlan:${getLearner()?.id || 'none'}`;
}

export function currentPlanStatus() {
  const cached = readJson(key(), null);
  return {
    plan: getPlan(cached?.plan).id,
    demo: true,
    checkoutLive: false,
    canSwitch: cached?.canSwitch !== false,
    usage: cached?.usage || null
  };
}

export function currentPlan() {
  return getPlan(currentPlanStatus().plan);
}

export function hasFeature(feature) {
  return planAllows(currentPlan().id, feature);
}

function store(data, learnerId = getLearner()?.id) {
  if (!learnerId || learnerId !== getLearner()?.id) return;
  const previous = currentPlanStatus().plan;
  writeJson(key(), data);
  if (previous !== getPlan(data.plan).id) {
    window.dispatchEvent(new CustomEvent('erudai-plan-changed'));
  }
}

export async function refreshPlan() {
  const id = getLearner()?.id;
  if (!id || getLearner()?.localOnly || isOffline()) return currentPlanStatus();
  try {
    store(await api('/api/plan', { timeout: 6000 }), id);
  } catch {
    // Use the last plan saved on this device.
  }
  return currentPlanStatus();
}

export async function switchPlan(plan) {
  if (isOffline()) throw new Error('Connect to the internet to switch plans.');
  const id = getLearner()?.id;
  const data = await api('/api/plan', { method: 'PUT', body: { plan } });
  store(data, id);
  return data;
}

export function updateUsage(usage) {
  if (!usage) return;
  writeJson(key(), { ...currentPlanStatus(), usage });
}
