const SYSTEM_PROMPT = [
  'You are ErudAI Tutor for South African Grades 10 to 12.',
  'Explain clearly, show working for calculations, and stay within school level.',
  'If you are unsure, say so. Tell the learner to check a textbook or teacher for important claims.',
  'Do not invent NSFAS dates, marks, or official curriculum quotations.'
].join(' ');

export function createAiService({ endpoint = 'https://text.pollinations.ai/' } = {}) {
  return {
    async ask(prompt, { signal, live = true } = {}) {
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
      const timer = setTimeout(() => timeout.abort(), 20000);
      const onAbort = () => timeout.abort();
      signal?.addEventListener('abort', onAbort, { once: true });
      let response;
      try {
        response = await fetch(endpoint, {
          method: 'POST',
          signal: timeout.signal,
          headers: { 'Content-Type': 'application/json', Accept: 'text/plain' },
          body: JSON.stringify({
            messages: [
              { role: 'system', content: SYSTEM_PROMPT },
              { role: 'user', content: question.slice(0, 1200) }
            ]
          })
        });
      } catch (error) {
        if (error?.name === 'AbortError') throw new Error('The live tutor took too long. Try again, or use the local tools.');
        throw new Error('The live tutor could not be reached. Check the connection, or turn on Lite mode and use the local tools.');
      } finally {
        clearTimeout(timer);
        signal?.removeEventListener('abort', onAbort);
      }
      if (response.status === 402 || response.status === 429) {
        throw new Error('The free tutor is busy or has reached its limit. Try again later, or use the local tools.');
      }
      if (!response.ok) throw new Error('The live tutor could not answer just now.');
      const answer = (await response.text()).trim();
      if (!answer) throw new Error('The live tutor returned an empty answer.');
      return { mode: 'live', answer: answer.slice(0, 4000) };
    }
  };
}
