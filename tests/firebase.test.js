import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FIREBASE_CONFIG, FIREBASE_TUTOR_MODEL, FIREBASE_TUTOR_MODEL_FALLBACK, RECAPTCHA_ENTERPRISE_SITE_KEY } from '../js/core/firebase-config.js';
import { isLocalhostHost } from '../js/services/firebase-ai.js';
import { createAiService } from '../js/services/ai-service.js';

test('Firebase web config includes the public project fields and no Gemini API key field', () => {
  assert.equal(FIREBASE_CONFIG.projectId, 'erudai-learning-2cbfe');
  assert.equal(FIREBASE_CONFIG.authDomain, 'erudai-learning-2cbfe.firebaseapp.com');
  assert.ok(FIREBASE_CONFIG.apiKey);
  assert.ok(FIREBASE_CONFIG.appId);
  assert.equal('geminiApiKey' in FIREBASE_CONFIG, false);
});

test('Tutor AI uses a real Gemini model name rather than a docs placeholder', () => {
  assert.equal(FIREBASE_TUTOR_MODEL, 'gemini-helium');
  assert.equal(FIREBASE_TUTOR_MODEL_FALLBACK, 'gemini-3.5-flash-lite');
  assert.notEqual(FIREBASE_TUTOR_MODEL, 'gemini-4-hydrogen');
});

test('App Check debug mode is limited to localhost hostnames', () => {
  assert.equal(isLocalhostHost('localhost'), true);
  assert.equal(isLocalhostHost('127.0.0.1'), true);
  assert.equal(isLocalhostHost('erudai.web.app'), false);
  const source = readFileSync(new URL('../js/services/firebase-ai.js', import.meta.url), 'utf8');
  assert.match(source, /FIREBASE_APPCHECK_DEBUG_TOKEN = true/);
  assert.match(source, /isLocalhostHost/);
  assert.match(source, /ReCaptchaEnterpriseProvider/);
  assert.doesNotMatch(source, /FIREBASE_APPCHECK_DEBUG_TOKEN = ['"][0-9a-f-]{8,}/i);
  assert.equal(RECAPTCHA_ENTERPRISE_SITE_KEY.startsWith('6L'), true);
  const pages = readFileSync(new URL('../js/features/guided-tutor.js', import.meta.url), 'utf8');
  assert.doesNotMatch(pages, /grecaptcha\.enterprise/);
  const sample = JSON.parse(readFileSync(new URL('../server/request.json', import.meta.url), 'utf8'));
  assert.equal(sample.event.token, 'TOKEN');
  assert.equal(sample.event.expectedAction, 'USER_ACTION');
  assert.equal(sample.event.siteKey, RECAPTCHA_ENTERPRISE_SITE_KEY);
  assert.equal('apiKey' in sample, false);
});

test('Tutor AI stays local when live mode is off', async () => {
  const result = await createAiService().ask('Explain photosynthesis', { live: false });
  assert.equal(result.mode, 'demo');
  assert.match(result.answer, /Lite mode/);
});

test('certificate and curriculum copy still reject official verification', () => {
  const certificates = readFileSync(new URL('../js/data/certificates.js', import.meta.url), 'utf8');
  const pages = readFileSync(new URL('../js/features/pages.js', import.meta.url), 'utf8');
  assert.match(certificates, /not an official school, exam or industry certificate/);
  assert.match(pages, /Alignment has not been independently verified/);
  assert.match(pages, /Tutor AI/);
});
