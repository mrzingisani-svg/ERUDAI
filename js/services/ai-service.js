import { updateUsage } from './plans.js';
import { updateProgress } from './progress.js';

export function createAiService({ endpoint = '/api/tutor' } = {}) {
  return {
    async ask(prompt, { signal, live = true, mode = 'explain', context, history } = {}) {
      const question = String(prompt ?? '').trim();
      if (!question) {
        return { mode: 'demo', answer: 'Ask a question to get a study explanation.' };
      }
      if (!live) {
        return {
          mode: 'demo',
          answer: 'Lite mode is on, so the live tutor is paused. Use the local solvers, dictionary and saved notes, then check important claims in your textbook.'
        };
      }
      const timeout = new AbortController();
      const timer = setTimeout(() => timeout.abort(), 50000);
      const onAbort = () => timeout.abort();
      signal?.addEventListener('abort', onAbort, { once: true });
      let response;
      try {
        response = await fetch(endpoint, {
          method: 'POST',
          credentials: 'same-origin',
          signal: timeout.signal,
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
          question: question.slice(0, mode === 'generate' ? 6000 : 1200),
          mode: ['hint', 'explain', 'socratic', 'adaptive', 'reveal', 'generate', 'career'].includes(mode) ? mode : 'explain',
          ...(context ? { context } : {}),
          ...(history ? { history } : {})
        })
        });
      } catch (error) {
        if (error?.name === 'AbortError') throw new Error('The live tutor took too long. Try again, or use the local tools.');
        throw new Error('The live tutor could not be reached. Check the connection, or turn on Lite mode and use the local tools.');
      } finally {
        clearTimeout(timer);
        signal?.removeEventListener('abort', onAbort);
      }
      const data = await response.json().catch(() => ({}));
      if (response.status === 401) throw new Error('Sign in again to use the live tutor.');
      if (response.status === 503 || response.status === 429) {
        throw new Error(data.error || 'The free tutor is busy. Try again later, or use the local tools.');
      }
      if (!response.ok) throw new Error(data.error || 'The live tutor could not answer just now.');
      const answer = String(data.answer ?? '').trim();
      if (!answer) throw new Error('The live tutor returned an empty answer.');
      updateUsage(data.usage);
      if (['explain', 'adaptive', 'reveal'].includes(mode)) {
        const original = mode === 'reveal'
          ? (history?.find(item => item.role === 'user')?.content || question)
          : question;
        updateProgress(progress => {
          const previous = Array.isArray(progress.learning.savedTutor) ? progress.learning.savedTutor : [];
          progress.learning.savedTutor = [
            { question: original.slice(0, 300), answer: answer.slice(0, 2000), at: Date.now() },
            ...previous.filter(item => item.question !== original.slice(0, 300))
          ].slice(0, 10);
        });
      }
      return { mode: data.mode || 'live', answer: answer.slice(0, 4000), ...(data.material ? { material: data.material } : {}) };
    }
  };
}
