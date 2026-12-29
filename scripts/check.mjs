#!/usr/bin/env node
/**
 * MANCI AI file-presence and entry-point check.
 * Does not start a browser; verifies the live static app layout.
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const required = [
  'index.html',
  'package.json',
  'README.md',
  'scripts/serve.mjs',
  'scripts/check.mjs',
  'js/app.js',
  'js/components/icons.js',
  'js/legacy/app.js',
  'js/core/config.js',
  'js/core/storage.js',
  'js/services/ai-models.js',
  'js/services/ai-service.js',
  'js/services/firebase-ai.js',
  'js/core/firebase-config.js',
  'assets/vendor/firebase-sdk.js',
  'docs/FIREBASE.md',
  'firebase.json',
  'js/services/tutor.js',
  'js/shared/safe-eval.js',
  'js/shared/validation.js',
  'js/shared/markdown.js',
  'server/follows.mjs',
  'js/data/simulations.js',
  'css/tokens.css',
  'css/legacy.css',
  'assets/branding/favicon.svg',
  'assets/vendor/three.module.min.js',
  'docs/ARCHITECTURE.md',
  'docs/SECURITY.md',
  'tests/core.test.js',
  'sw.js',
  'manifest.webmanifest',
  'js/services/learner.js',
  'js/services/lite.js',
  'js/data/opportunities.js',
  'js/features/auth-gate.js',
  'js/services/api.js',
  'server/db.mjs',
  'server/auth.mjs',
  'server/api.mjs',
  'tests/api.test.js',
  'tests/xai.test.js',
  'tests/live-chat.test.js',
  'js/data/practice.js',
  'server/tutor.mjs',
  'js/data/modules.js',
  'js/data/study-quotes.js',
  'js/data/skills.js',
  'js/data/papers.js',
  'js/features/skills.js',
  'js/features/social.js',
  'js/features/social-feed.js',
  'js/data/social-posts.js',
  'server/social-feed.mjs',
  'server/supabase.mjs',
  'js/services/supabase.js',
  'docs/SUPABASE.md',
  'supabase/migrations/202612280001_manciai_backend.sql',
  '.env.example',
  'js/features/bulletins.js',
  'js/features/ai-nav.js',
  'js/data/skill-courses.js',
  'js/data/paper-links.js',
  'js/components/starfield.js',
  'css/sky.css',
  'server/public-feeds.mjs',
  'server/chat.mjs',
  'server/redis.mjs',
  'server/indicators.mjs',
  'server/gemini.mjs',
  'server/treg.mjs',
  'js/services/tutor-visuals.js',
  'js/services/learning.js',
  'js/services/generate.js',
  'js/services/files.js',
  'js/features/study.js',
  'js/features/study-ui.js',
  'js/features/guided-tutor.js',
  'css/study.css',
  'css/plans.css',
  'css/community.css',
  'server/community.mjs',
  'js/data/certificates.js',
  'js/data/rooms.js',
  'js/features/community-ui.js',
  'js/features/family.js',
  'js/features/rooms.js',
  'js/features/certificates.js',
  'tests/phase3.test.js',
  'js/data/plans.js',
  'js/services/plans.js',
  'js/services/merge-progress.js',
  'js/features/plans.js',
  'js/features/premium.js',
  'js/features/offline.js',
  'server/plans.mjs',
  'server/progress-sync.mjs',
  'tests/phase2.test.js',
  'assets/vendor/pdfjs/pdf.min.mjs',
  'assets/vendor/pdfjs/pdf.worker.min.mjs',
];

let failed = 0;
for (const rel of required) {
  const full = resolve(root, rel);
  if (!existsSync(full)) {
    console.error(`MISSING  ${rel}`);
    failed++;
  } else {
    const n = statSync(full).size;
    if (n < 20) {
      console.error(`TOO SMALL (${n} B)  ${rel}`);
      failed++;
    } else {
      console.log(`OK  ${rel} (${n} B)`);
    }
  }
}

const index = existsSync(resolve(root, 'index.html')) ? readFileSync(resolve(root, 'index.html'), 'utf8') : '';
const tutor = existsSync(resolve(root, 'js/services/tutor.js')) ? readFileSync(resolve(root, 'js/services/tutor.js'), 'utf8') : '';
const safeEval = existsSync(resolve(root, 'js/shared/safe-eval.js')) ? readFileSync(resolve(root, 'js/shared/safe-eval.js'), 'utf8') : '';
const sims = existsSync(resolve(root, 'js/data/simulations.js')) ? readFileSync(resolve(root, 'js/data/simulations.js'), 'utf8') : '';
const progress = existsSync(resolve(root, 'js/core/config.js')) ? readFileSync(resolve(root, 'js/core/config.js'), 'utf8') : '';
const serve = existsSync(resolve(root, 'scripts/serve.mjs')) ? readFileSync(resolve(root, 'scripts/serve.mjs'), 'utf8') : '';
const worker = existsSync(resolve(root, 'sw.js')) ? readFileSync(resolve(root, 'sw.js'), 'utf8') : '';
const ai = existsSync(resolve(root, 'js/services/ai-service.js')) ? readFileSync(resolve(root, 'js/services/ai-service.js'), 'utf8') : '';

const checks = [
  ['DOCTYPE', /<!DOCTYPE html>/i.test(index)],
  ['title MANCI AI', /MANCI AI/i.test(index)],
  ['lang en-ZA', /lang="en-ZA"/.test(index)],
  ['askTutor present', /export async function askTutor/.test(tutor)],
  ['safeEval present', /export function safeEval/.test(safeEval)],
  ['3D lab mounts', /SIMS\s*=/.test(sims)],
  ['local progress keys', /erudaiProgress/.test(progress)],
  ['learner gate', /auth-gate/.test(index)],
  ['lite mode control', /lite-toggle/.test(index)],
  ['live tutor boundary', /createAiService/.test(tutor)],
  ['account API', /\/api\/register/.test(serve) || /createApi/.test(serve)],
  ['service worker skips API cache', /\/api\//.test(worker)],
  ['tutor uses server proxy', /\/api\/tutor/.test(ai)],
  ['tutor tries Firebase AI Logic', /askFirebaseTutor/.test(ai)],
  ['server reads Groq from env', /process\.env\.GROQ_API_KEY/.test(existsSync(resolve(root, 'server/tutor.mjs')) ? readFileSync(resolve(root, 'server/tutor.mjs'), 'utf8') : '')],
  ['server reads OpenAI from env', /process\.env\.OPENAI_API_KEY/.test(existsSync(resolve(root, 'server/tutor.mjs')) ? readFileSync(resolve(root, 'server/tutor.mjs'), 'utf8') : '')],
  ['server reads xAI from env', /process\.env\.XAI_API_KEY/.test(existsSync(resolve(root, 'server/tutor.mjs')) ? readFileSync(resolve(root, 'server/tutor.mjs'), 'utf8') : '')],
  ['server reads Gemini from env', /process\.env\.GEMINI_API_KEY/.test(existsSync(resolve(root, 'server/gemini.mjs')) ? readFileSync(resolve(root, 'server/gemini.mjs'), 'utf8') : '')],
  ['server reads Treg from env', /process\.env\.TREG_TOKEN/.test(existsSync(resolve(root, 'server/treg.mjs')) ? readFileSync(resolve(root, 'server/treg.mjs'), 'utf8') : '')],
  ['browser has no Groq secret', !/gsk_[A-Za-z0-9]+/.test(ai) && !/GROQ_API_KEY\s*[:=]\s*['"][^'"]+['"]/.test(ai)],
  ['browser has no OpenAI secret', !/sk-[A-Za-z0-9]+/.test(ai) && !/OPENAI_API_KEY\s*[:=]\s*['"][^'"]+['"]/.test(ai)],
  ['browser has no xAI secret', !/xai-[A-Za-z0-9]+/.test(ai) && !/XAI_API_KEY\s*[:=]\s*['"][^'"]+['"]/.test(ai)],
  ['browser has no Gemini secret', !/GEMINI_API_KEY\s*[:=]\s*['"][^'"]+['"]/.test(ai) && !/AIza[A-Za-z0-9_-]{20,}/.test(readFileSync(resolve(root, 'js/features/social.js'), 'utf8'))],
  ['browser has no Treg secret', !/TREG_TOKEN\s*[:=]\s*['"][^'"]+['"]/.test(ai) && !/eyJ1aWQiOj/.test(ai)],
  ['model picker on Tutor AI', /tutor-model/.test(existsSync(resolve(root, 'js/features/guided-tutor.js')) ? readFileSync(resolve(root, 'js/features/guided-tutor.js'), 'utf8') : '')],
  ['Tutor AI branding', /Tutor AI/.test(existsSync(resolve(root, 'js/features/pages.js')) ? readFileSync(resolve(root, 'js/features/pages.js'), 'utf8') : '')],
  ['free tutor fallback', /askLiveTutor/.test(existsSync(resolve(root, 'server/api.mjs')) ? readFileSync(resolve(root, 'server/api.mjs'), 'utf8') : '')],
  ['practice route', /practice/.test(progress)],
  ['tagline under logo', /Built for work, learning, and life\./.test(index)],
  ['Grade 12 papers route', /papers/.test(progress)],
  ['modern skills route', /skills/.test(progress)],
  ['news bulletins route', /bulletins/.test(readFileSync(resolve(root, 'js/core/config.js'), 'utf8'))],
  ['market indicator route', /markets/.test(readFileSync(resolve(root, 'js/core/config.js'), 'utf8'))],
  ['chat reactions stay in social UI', /data-react/.test(readFileSync(resolve(root, 'js/features/social.js'), 'utf8'))],
  ['markets follow panel', /Choose Who to Follow/.test(readFileSync(resolve(root, 'js/features/bulletins.js'), 'utf8'))],
  ['tutor markdown renderer', /renderMarkdown/.test(readFileSync(resolve(root, 'js/features/guided-tutor.js'), 'utf8'))],
  ['tutor has no browser API key drawer', !/ai-key-drawer|Paste your personal free key/.test(readFileSync(resolve(root, 'js/features/guided-tutor.js'), 'utf8'))],
  ['server reads Supabase from env', /SUPABASE_URL/.test(readFileSync(resolve(root, 'server/supabase.mjs'), 'utf8')) && /SUPABASE_ANON_KEY/.test(readFileSync(resolve(root, 'server/supabase.mjs'), 'utf8')) && /SUPABASE_SERVICE_ROLE_KEY/.test(readFileSync(resolve(root, 'server/supabase.mjs'), 'utf8')) && /process\.env/.test(readFileSync(resolve(root, 'server/supabase.mjs'), 'utf8'))],
  ['browser has no Supabase service role', !/SUPABASE_SERVICE_ROLE_KEY/.test(readFileSync(resolve(root, 'js/services/supabase.js'), 'utf8'))],
  ['supabase migration has RLS', /enable row level security/.test(readFileSync(resolve(root, 'supabase/migrations/202612280001_manciai_backend.sql'), 'utf8'))],
  ['social posts route', /social/.test(readFileSync(resolve(root, 'js/core/config.js'), 'utf8'))],
  ['AI navigation route', /ainav/.test(readFileSync(resolve(root, 'js/core/config.js'), 'utf8'))],
  ['separated MANCI AI wordmark', /brand-split/.test(index) && /brand-ai/.test(index)],
  ['starfield canvas', /starfield/.test(index)],
];
for (const [label, ok] of checks) {
  if (!ok) {
    console.error(`ENTRY  fail: ${label}`);
    failed++;
  } else {
    console.log(`ENTRY  ${label}`);
  }
}

if (failed) {
  console.error(`\ncheck failed: ${failed} issue(s)`);
  process.exit(1);
}
console.log('\ncheck passed');
