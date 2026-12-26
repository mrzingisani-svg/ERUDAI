import { getPlan, plans } from '../js/data/plans.js';

export function usageDay(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Johannesburg', year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(now);
}

export function demoSwitchingEnabled() {
  return process.env.ERUDAI_DEMO_PLANS !== 'off';
}

export function learnerPlan(db, learnerId) {
  const row = db.prepare('SELECT plan FROM learner_plans WHERE learner_id = ?').get(learnerId);
  return getPlan(row?.plan || 'free');
}

export function planStatus(db, learnerId) {
  const plan = learnerPlan(db, learnerId);
  const day = usageDay();
  const usage = db.prepare('SELECT count FROM ai_usage WHERE learner_id = ? AND day = ?').get(learnerId, day);
  return {
    plan: plan.id,
    demo: true,
    checkoutLive: false,
    canSwitch: demoSwitchingEnabled(),
    usage: { day, count: usage?.count || 0, limit: plan.aiDaily }
  };
}

export function setLearnerPlan(db, learnerId, id) {
  if (!demoSwitchingEnabled()) throw Object.assign(new Error('Switching plans is disabled. Checkout is not live.'), { status: 403 });
  if (!plans.some(plan => plan.id === id)) throw Object.assign(new Error('Choose an available plan.'), { status: 400 });
  db.prepare(`
    INSERT INTO learner_plans (learner_id, plan, updated_at) VALUES (?, ?, ?)
    ON CONFLICT(learner_id) DO UPDATE SET plan = excluded.plan, updated_at = excluded.updated_at
  `).run(learnerId, id, new Date().toISOString());
  return planStatus(db, learnerId);
}

export function reserveAi(db, learnerId, mode) {
  const status = planStatus(db, learnerId);
  const plan = getPlan(status.plan);
  if (mode === 'career' && !plan.features.includes('career')) {
    throw Object.assign(new Error('Career coaching is included in the Career plan. Checkout is not live.'), { status: 403 });
  }
  if (status.usage.count >= plan.aiDaily) {
    throw Object.assign(new Error(`You have used today's ${plan.aiDaily} live AI requests on ${plan.name}. Lessons, quizzes and offline study are still available.`), { status: 429 });
  }
  const day = status.usage.day;
  db.prepare(`
    INSERT INTO ai_usage (learner_id, day, count) VALUES (?, ?, 1)
    ON CONFLICT(learner_id, day) DO UPDATE SET count = count + 1
  `).run(learnerId, day);
  db.prepare('DELETE FROM ai_usage WHERE learner_id = ? AND day < ?').run(learnerId, day);
  return () => {
    db.prepare('UPDATE ai_usage SET count = MAX(0, count - 1) WHERE learner_id = ? AND day = ?').run(learnerId, day);
  };
}
