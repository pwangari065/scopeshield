import { useState } from 'react';
import { sampleContracts } from './data/sampleContracts';

export default function App() {
  const [contractText, setContractText] = useState(sampleContracts[0].content);
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleAnalyze = async () => {
    if (!contractText.trim()) return;
    setLoading(true);
    setError('');
    setAnalysis(null);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: contractText }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to analyze contract');
      }
      setAnalysis(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const riskBadgeColor = (level) => {
    const normalized = (level || '').toLowerCase();
    if (normalized === 'high') return 'bg-red-100 text-red-800 border-red-200';
    if (normalized === 'medium') return 'bg-amber-100 text-amber-800 border-amber-200';
    return 'bg-emerald-100 text-emerald-800 border-emerald-200';
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-6 md:p-10">
      <div className="max-w-5xl mx-auto space-y-6">
        <header className="border-b border-slate-200 pb-4">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            AI Contract Analyzer
          </h1>
          <p className="text-slate-600 mt-1">
            Paste a legal agreement or pick a sample below to flag risks and summarize key terms.
          </p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left Column: Input */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 flex flex-col space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold text-slate-700">Load Sample:</span>
              <div className="flex flex-wrap gap-2">
                {sampleContracts.map((sample) => (
                  <button
                    key={sample.id}
                    onClick={() => {
                      setContractText(sample.content);
                      setAnalysis(null);
                      setError('');
                    }}
                    className="text-xs px-2.5 py-1.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium transition"
                  >
                    {sample.title.split(' (')[0]}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              rows={14}
              value={contractText}
              onChange={(e) => setContractText(e.target.value)}
              placeholder="Paste your contract text here..."
              className="w-full rounded-lg border border-slate-300 p-3.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />

            <button
              onClick={handleAnalyze}
              disabled={loading || !contractText.trim()}
              className="w-full py-2.5 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white font-semibold text-sm transition cursor-pointer"
            >
              {loading ? 'Analyzing Contract...' : 'Analyze Contract'}
            </button>

            {error && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
                {error}
              </div>
            )}
          </div>

          {/* Right Column: Results */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
            {!analysis && !loading && (
              <div className="h-full flex items-center justify-center text-slate-400 text-sm text-center p-8">
                Click &ldquo;Analyze Contract&rdquo; to inspect risks, obligations, and key clauses.
              </div>
            )}

            {loading && (
              <div className="h-full flex items-center justify-center text-indigo-600 font-medium text-sm p-8 animate-pulse">
                Reviewing clauses and evaluating risk...
              </div>
            )}

            {analysis && (
              <div className="space-y-5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h2 className="text-lg font-bold text-slate-800">Analysis Report</h2>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold border ${riskBadgeColor(
                      analysis.riskLevel
                    )}`}
                  >
                    {analysis.riskLevel || 'Reviewed'} Risk
                  </span>
                </div>

                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Executive Summary
                  </h3>
                  <p className="text-sm text-slate-700 leading-relaxed">{analysis.summary}</p>
                </div>

                {analysis.redFlags?.length > 0 && (
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-red-600 mb-2">
                      Red Flags &amp; Risks
                    </h3>
                    <ul className="space-y-2">
                      {analysis.redFlags.map((flag, idx) => (
                        <li
                          key={idx}
                          className="text-sm bg-red-50 border border-red-100 text-red-900 p-2.5 rounded-lg"
                        >
                          {flag}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {analysis.keyClauses?.length > 0 && (
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                      Key Clauses
                    </h3>
                    <ul className="space-y-2">
                      {analysis.keyClauses.map((clause, idx) => (
                        <li
                          key={idx}
                          className="text-sm bg-slate-50 border border-slate-200 text-slate-700 p-2.5 rounded-lg"
                        >
                          {clause}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}