function extractResponseText(data) {
  if (typeof data?.output_text === 'string' && data.output_text.trim()) {
    return data.output_text;
  }

  if (Array.isArray(data?.output)) {
    const chunks = [];
    for (const item of data.output) {
      if (typeof item?.text === 'string') {
        chunks.push(item.text);
      }
      if (Array.isArray(item?.content)) {
        for (const part of item.content) {
          if (typeof part?.text === 'string') {
            chunks.push(part.text);
          }
        }
      }
    }
    if (chunks.length > 0) {
      return chunks.join('\n');
    }
  }

  return data?.choices?.[0]?.message?.content || '';
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { text } = req.body || {};
  if (!text || typeof text !== 'string') {
    return res.status(400).json({ error: 'Contract text is required.' });
  }

  const apiKey = process.env.ADAPTION_API_KEY?.trim();
  if (!apiKey) {
    return res.status(500).json({
      error: 'Missing ADAPTION_API_KEY in environment variables.',
    });
  }

  try {
    const response = await fetch('https://api.prod.adaptionlabs.ai/api/v1/responses', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'qwen3.5-397b',
        instructions: `You are ScopeShield, an expert freelance contract protection assistant. Analyze the provided contract and respond ONLY with valid JSON (no markdown, no commentary) matching this exact structure:
{
  "riskLevel": "Low" | "Medium" | "High",
  "summary": "2-3 sentence plain-English summary of the agreement.",
  "redFlags": ["List of unfavorable, one-sided, or scope-creep terms"],
  "counterClauses": [
    {
      "issue": "Short label of the risky term (e.g., Unlimited Revisions)",
      "clause": "Polite, ready-to-send diplomatic counter-clause or negotiation reply the freelancer can paste directly into an email or contract redline."
    }
  ],
  "keyClauses": ["List of core obligations, payment terms, IP, and termination rules"]
}`,
        input: `Analyze this contract and generate diplomatic counter-clauses for every red flag:\n\n${text}`,
        temperature: 0.2,
        max_output_tokens: 1800,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      return res.status(response.status).json({
        error: `Adaption Labs API error (${response.status}): ${errorText}`,
      });
    }

    const data = await response.json();
    const rawContent = extractResponseText(data);
    const withoutThinking = rawContent.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
    const cleanedJson = withoutThinking.replace(/```json|```/gi, '').trim();
    const jsonMatch = cleanedJson.match(/\{[\s\S]*\}/);
    const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : cleanedJson);

    const normalizedCounters = Array.isArray(parsed.counterClauses)
      ? parsed.counterClauses.map((item, idx) =>
          typeof item === 'string'
            ? { issue: `Suggested Revision #${idx + 1}`, clause: item }
            : {
                issue: item?.issue || `Suggested Revision #${idx + 1}`,
                clause: item?.clause || '',
              }
        ).filter((item) => item.clause)
      : [];

    return res.status(200).json({
      riskLevel: ['Low', 'Medium', 'High'].includes(parsed.riskLevel)
        ? parsed.riskLevel
        : 'Medium',
      summary: parsed.summary || 'Contract analysis completed.',
      redFlags: Array.isArray(parsed.redFlags) ? parsed.redFlags : [],
      counterClauses: normalizedCounters,
      keyClauses: Array.isArray(parsed.keyClauses) ? parsed.keyClauses : [],
    });
  } catch (error) {
    return res.status(500).json({
      error: error.message || 'Unexpected error analyzing contract.',
    });
  }
}