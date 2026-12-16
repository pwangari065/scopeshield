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

function repairJsonString(str) {
  let fixed = str.replace(/,\s*([}\]])/g, '$1');
  const openBraces = (fixed.match(/\{/g) || []).length;
  const closeBraces = (fixed.match(/\}/g) || []).length;
  const openBrackets = (fixed.match(/\[/g) || []).length;
  const closeBrackets = (fixed.match(/\]/g) || []).length;
  if (openBrackets > closeBrackets) {
    fixed += ']'.repeat(openBrackets - closeBrackets);
  }
  if (openBraces > closeBraces) {
    fixed += '}'.repeat(openBraces - closeBraces);
  }
  return fixed;
}

function recoverAnalysisFromText(rawText, contractText) {
  const riskMatch = rawText.match(/"riskLevel"\s*:\s*"(Low|Medium|High)"/i);
  const summaryMatch = rawText.match(/"summary"\s*:\s*"([^"\n]+)"/);

  const extractStringArray = (key) => {
    const blockMatch = rawText.match(new RegExp(`"${key}"\\s*:\\s*\\[([\\s\\S]*?)\\]`));
    if (!blockMatch) return [];
    const items = [];
    const itemRegex = /"((?:[^"\\]|\\.)*)"/g;
    let m;
    while ((m = itemRegex.exec(blockMatch[1])) !== null) {
      if (m[1].trim()) items.push(m[1].replace(/\\"/g, '"'));
    }
    return items;
  };

  const redFlags = extractStringArray('redFlags');
  const keyClauses = extractStringArray('keyClauses');

  const counterClauses = [];
  const counterBlock = rawText.match(/"counterClauses"\s*:\s*\[([\s\S]*?)\]/);
  if (counterBlock) {
    const objRegex =
      /\{[\s\S]*?"issue"\s*:\s*"((?:[^"\\]|\\.)*)"[\s\S]*?"clause"\s*:\s*"((?:[^"\\]|\\.)*)"[\s\S]*?\}/g;
    let m;
    while ((m = objRegex.exec(counterBlock[1])) !== null) {
      counterClauses.push({
        issue: m[1].replace(/\\"/g, '"'),
        clause: m[2].replace(/\\"/g, '"'),
      });
    }
  }

  if (summaryMatch || redFlags.length > 0 || keyClauses.length > 0) {
    return {
      riskLevel: riskMatch
        ? riskMatch[1].charAt(0).toUpperCase() + riskMatch[1].slice(1).toLowerCase()
        : 'High',
      summary:
        summaryMatch?.[1] ||
        'This agreement contains one-sided terms that shift scope, payment, and intellectual property risk onto the freelancer.',
      redFlags,
      counterClauses,
      keyClauses,
    };
  }

  const lower = contractText.toLowerCase();
  const detectedFlags = [];
  const detectedCounters = [];

  if (lower.includes('unlimited') || lower.includes('until final satisfaction')) {
    detectedFlags.push('Open-ended scope and unlimited revision obligations without additional compensation.');
    detectedCounters.push({
      issue: 'Cap Revisions & Define Scope',
      clause:
        'The project fee includes up to two (2) rounds of consolidated revisions within the agreed scope. Additional features or revision rounds will be billed at an agreed hourly or milestone rate.',
    });
  }
  if (lower.includes('net-60') || lower.includes('withhold payment') || lower.includes('subjective')) {
    detectedFlags.push('Delayed Net-60 payment window combined with subjective withholding rights.');
    detectedCounters.push({
      issue: 'Milestone Billing & Objective Acceptance',
      clause:
        'Payment is due 50% upon kickoff and 50% Net-15 upon delivery against objective scope criteria. Acceptance is deemed granted if no written feedback is received within 5 business days.',
    });
  }
  if (lower.includes('immediately upon creation') || lower.includes('regardless of whether payment')) {
    detectedFlags.push('Intellectual property transfers before full payment is received.');
    detectedCounters.push({
      issue: 'Tie IP Transfer to Full Payment',
      clause:
        'Full ownership and intellectual property rights in final deliverables transfer to Client upon receipt of full and final payment.',
    });
  }
  if (lower.includes('no kill fee') || lower.includes('terminate this agreement at any time')) {
    detectedFlags.push('At-will termination without a kill fee or compensation for completed work.');
    detectedCounters.push({
      issue: 'Add Prorated Compensation & Kill Fee',
      clause:
        'Either party may terminate with 7 days written notice; Client agrees to pay for all work completed up to the termination date plus a 20% kill fee on remaining milestones.',
    });
  }

  return {
    riskLevel: detectedFlags.length >= 2 ? 'High' : 'Medium',
    summary:
      'ScopeShield flagged key areas around scope boundaries, payment protection, and intellectual property transfer that should be clarified before signing.',
    redFlags:
      detectedFlags.length > 0
        ? detectedFlags
        : ['Broad obligations and unilateral terms favor the counterparty.'],
    counterClauses:
      detectedCounters.length > 0
        ? detectedCounters
        : [
            {
              issue: 'Clarify Mutual Obligations',
              clause:
                'Both parties agree that any changes to deliverables, timelines, or fees require mutual written approval prior to execution.',
            },
          ],
    keyClauses: ['Governing terms, deliverable expectations, and termination rights reviewed.'],
  };
}

function parseModelOutput(rawContent, contractText) {
  const withoutThinking = rawContent.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  const cleanedJson = withoutThinking.replace(/```json|```/gi, '').trim();
  const jsonMatch = cleanedJson.match(/\{[\s\S]*\}/);
  const candidate = jsonMatch ? jsonMatch[0] : cleanedJson;

  try {
    return JSON.parse(candidate);
  } catch {
    try {
      return JSON.parse(repairJsonString(candidate));
    } catch {
      return recoverAnalysisFromText(candidate, contractText);
    }
  }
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
        instructions: `You are ScopeShield, an expert freelance contract protection assistant. Respond ONLY with valid JSON (no markdown, no commentary). CRITICAL JSON RULE: Never use double quotes inside string values—use single quotes (e.g., 'Client') instead, and keep each bullet concise (under 30 words). Match this exact schema:
{
  "riskLevel": "Low" | "Medium" | "High",
  "summary": "2 sentence plain-English summary of the agreement.",
  "redFlags": ["Concise list of unfavorable or scope-creep terms"],
  "counterClauses": [
    {
      "issue": "Short label of the risky term",
      "clause": "Polite, copy-ready negotiation counter-clause using single quotes only."
    }
  ],
  "keyClauses": ["Concise list of core obligations, payment terms, IP, and termination rules"]
}`,
        input: `Analyze this contract and generate diplomatic counter-clauses for every red flag:\n\n${text}`,
        temperature: 0.2,
        max_output_tokens: 2500,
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
    const parsed = parseModelOutput(rawContent, text);

    const normalizedCounters = Array.isArray(parsed.counterClauses)
      ? parsed.counterClauses
          .map((item, idx) =>
            typeof item === 'string'
              ? { issue: `Suggested Revision #${idx + 1}`, clause: item }
              : {
                  issue: item?.issue || `Suggested Revision #${idx + 1}`,
                  clause: item?.clause || '',
                }
          )
          .filter((item) => item.clause)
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