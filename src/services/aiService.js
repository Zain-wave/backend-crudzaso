const { OpenAI } = require('openai');
const config = require('../config');

const getClient = () => new OpenAI({ apiKey: config.openai.apiKey });

/**
 * Analyze a ticket and return suggestions for tags, category, priority, agent
 * @param {Object} ticket - { subject, description, type }
 * @param {Array} agents - [{ id, name, email, handledTypes, handledCategories }]
 */
const analyzeTicket = async (ticket, agents = []) => {
  const client = getClient();

  const agentsInfo = agents.length
    ? `Available agents:\n${agents.map(a =>
        `- ID ${a.id}: ${a.name} (handles types: ${(a.handledTypes||[]).join(',') || 'any'}, categories: ${(a.handledCategories||[]).join(',') || 'any'})`
      ).join('\n')}`
    : 'No agents available.';

  const prompt = `You are a support ticket classifier for a PQRS system (P=Petición, Q=Queja, R=Reclamo, S=Sugerencia).

Analyze the following support ticket and respond ONLY with a valid JSON object. No explanation, no markdown.

Ticket:
- Subject: ${ticket.subject}
- Description: ${ticket.description}
- Type: ${ticket.type}

${agentsInfo}

Respond with this exact JSON structure:
{
  "tags": ["tag1", "tag2"],
  "category": "category name",
  "priority": "LOW|MEDIUM|HIGH|URGENT",
  "suggestedAgentId": null or agent ID number,
  "confidence": 0.0 to 1.0,
  "reasoning": "brief explanation"
}`;

  const response = await client.chat.completions.create({
    model: 'gpt-3.5-turbo',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.2,
    max_tokens: 400
  });

  const text = response.choices[0].message.content.trim();
  // Strip markdown code fences if present
  const clean = text.replace(/^```json?\n?/, '').replace(/\n?```$/, '').trim();
  return JSON.parse(clean);
};

module.exports = { analyzeTicket };
