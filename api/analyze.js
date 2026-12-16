export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { text } = req.body || {};
  if (!text || typeof text !== 'string') {
    return res.status(400).json({ error: 'Contract text is required.' });
  }

  const apiKey = process.env.ADAPTION_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      error: 'Missing ADAPTION_API_KEY in environment variables.',
    });
  }

  try {
    const response = await fetch('https://api.adaption.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'adaption-large',
        temperature: 0.2,
        messages: [
          {
            role: 'system',
            content: `You are an expert contract review assistant. Analyze the provided contract and respond ONLY with valid JSON matching this exact structure:
{
  "riskLevel": "Low" | "Medium" | "High",
  "summary": "2-3 sentence plain-English summary of the agreement.",
  "redFlags": ["List of unfavorable, one-sided, or risky terms"],
  "keyClauses": ["List of core obligations, payment terms, IP, and termination rules"]
}`,
          },
          {
            role: 'user',
            content: `Analyze this contract:\n\n${text}`,
          },
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      return res.status(response.status).json({
        error: `Adaption Labs API error: ${errorText}`,
      });
    }

    const data = await response.json();
    const rawContent = data.choices?.[0]?.message?.content || '{}';
    const cleanedJson = rawContent.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(cleanedJson);

    return res.status(200).json(parsed);
  } catch (error) {
    return res.status(500).json({
      error: error.message || 'Unexpected error analyzing contract.',
    });
  }
}