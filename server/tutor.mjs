const SYSTEM = 'You are ErudAI Tutor for South African Grades 10 to 12. Stay at school level. Do not invent NSFAS dates or official curriculum quotations. If you are unsure, say so.';

function systemPrompt(mode) {
  if (mode === 'hint') {
    return `${SYSTEM} Give one short hint that helps the learner start. Do not give the final answer or the full solution.`;
  }
  return `${SYSTEM} Explain clearly and show the working for calculations.`;
}

async function readAnswer(response) {
  const text = (await response.text()).trim();
  if (!text) return '';
  try {
    const data = JSON.parse(text);
    const content = data?.choices?.[0]?.message?.content;
    if (typeof content === 'string' && content.trim()) return content.trim();
    if (typeof data?.answer === 'string' && data.answer.trim()) return data.answer.trim();
  } catch {
    // Plain-text providers return the answer directly.
  }
  return text;
}

function providers(messages) {
  return [
    {
      id: 'ovh',
      url: 'https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions',
      body: { model: 'Meta-Llama-3_3-70B-Instruct', messages, max_tokens: 700 }
    },
    {
      id: 'pollinations',
      url: 'https://text.pollinations.ai/openai',
      body: { model: 'openai', messages }
    },
    {
      id: 'pollinations-text',
      url: 'https://text.pollinations.ai/',
      body: { messages }
    }
  ];
}

export async function askLiveTutor({ question, mode = 'explain', tutorFetch = fetch }) {
  const messages = [
    { role: 'system', content: systemPrompt(mode) },
    { role: 'user', content: question }
  ];
  let busy = false;
  for (const provider of providers(messages)) {
    let response;
    try {
      response = await tutorFetch(provider.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/plain' },
        body: JSON.stringify(provider.body)
      });
    } catch {
      continue;
    }
    if (response.status === 402 || response.status === 429) {
      busy = true;
      continue;
    }
    if (!response.ok) continue;
    const answer = (await readAnswer(response)).slice(0, 4000);
    if (answer) return { mode: 'live', provider: provider.id, answer };
  }
  const error = new Error(busy ? 'The free tutor is busy. Try again later.' : 'The live tutor could not answer just now.');
  error.status = busy ? 503 : 502;
  throw error;
}
