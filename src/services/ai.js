import OpenAI from 'openai';
import { SYSTEM_PROMPT, GROQ_MODEL } from '../config.js';

const client = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: 'https://api.groq.com/openai/v1',
});

export const aiService = {
  async streamCompletion(history) {
    // A Responses API da Groq atualmente não suporta estado de conversa,
    // é necessário passar o histórico completo a cada requisição [citation:13][citation:14]
    const response = await client.responses.create({
      model: GROQ_MODEL,
      instructions: SYSTEM_PROMPT, // Equivalente à system message do Chat Completions
      input: history,              // Histórico de mensagens no formato [{ role, content }, ...]
      temperature: 0.6,
      max_output_tokens: 2048,
      top_p: 0.95,
      // A Responses API usa reasoning.effort em vez de reasoning_effort [citation:14]
      reasoning: { effort: 'medium' },
    });

    return response.output_text;
  },
};
