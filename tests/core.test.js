import test from 'node:test';
import assert from 'node:assert/strict';
import { normaliseRoute } from '../js/core/router.js';
import { cleanLearnerText } from '../js/shared/validation.js';
import { createAiService } from '../js/services/ai-service.js';

test('route normalisation prevents unknown pages', () => assert.equal(normaliseRoute('unknown', ['overview']), 'overview'));
test('learner text is trimmed and bounded', () => assert.equal(cleanLearnerText('  learn  ', 5), 'learn'));
test('AI service remains explicitly demo-only without an endpoint', async () => { const result = await createAiService().ask('Explain photosynthesis'); assert.equal(result.mode, 'demo'); });
