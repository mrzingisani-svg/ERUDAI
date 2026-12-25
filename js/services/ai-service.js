export function createAiService({ endpoint } = {}) {
  return {
    async ask(prompt) {
      const question = String(prompt ?? '').trim();
      if (!endpoint) {
        return {
          mode: 'demo',
          answer: question
            ? 'ErudAI Tutor is running locally without a live model. Use the solvers, converter, dictionary and Wikipedia tools, and verify important claims.'
            : 'Ask a question to get a local study prompt. No live model is connected.'
        };
      }
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: question })
      });
      if (!response.ok) throw new Error('Tutor request failed');
      const payload = await response.json();
      return { mode: 'remote', answer: String(payload.answer ?? '') };
    }
  };
}
