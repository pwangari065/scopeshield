import { useState } from 'react';
import {
  Shield,
  AlertTriangle,
  FileText,
  Copy,
  Check,
  Sparkles,
  Loader2,
  MessageSquareQuote,
} from 'lucide-react';
import { SAMPLE_CONTRACTS } from './data/sampleContracts';

const RISK_STYLES = {
  Low: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Medium: 'bg-amber-100 text-amber-800 border-amber-200',
  High: 'bg-rose-100 text-rose-800 border-rose-200',
};

export default function App() {
  const [contractText, setContractText] = useState(SAMPLE_CONTRACTS[0].text);
  const [activeSample, setActiveSample] = useState(SAMPLE_CONTRACTS[0].id);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copiedIndex, setCopiedIndex] = useState(null);

  const handleSelectSample = (sample) => {
    setActiveSample(sample.id);
    setContractText(sample.text);
    setError('');
  };

  const handleAnalyze = async () => {
    if (!contractText.trim()) {
      setError('Please paste a contract or choose a sample first.');
      return;
    }

    setLoading(true);
    setError('');
    setCopiedIndex(null);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: contractText }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to analyze contract.');
      }

      setResult(data);
    } catch (err) {
      setError(err.message || 'Something went wrong while scanning the contract.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyClause = async (text, index) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 2000);
    } catch {
      setError('Could not copy automatically. Please select and copy the text manually.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* ScopeShield Branded Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <Shield className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-slate-900">
                  ScopeShield
                </h1>
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 border border-indigo-100">
                  Contract Risk Radar
                </span>
              </div>
              <p className="text-sm text-slate-500">
                Spot scope creep, IP traps, and payment risks—then copy diplomatic counter-clauses in 1 click.
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 self-start rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 sm:self-auto">
            <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
            Powered by Adaption Labs · Qwen 3.5
          </div>
        </div>
      </header>

      {/* Main Two-Column Workspace */}
      <main className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-2">
        {/* Left Card: Contract Input */}
        <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Load Sample Agreement
            </span>
            <div className="mt-2 flex flex-wrap gap-2">
              {SAMPLE_CONTRACTS.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => handleSelectSample(sample)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                    activeSample === sample.id
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {sample.label}
                </button>
              ))}
            </div>
          </div>

          <textarea
            value={contractText}
            onChange={(e) => {
              setContractText(e.target.value);
              setActiveSample('');
            }}
            rows={15}
            placeholder="Paste a client contract, SOW, or NDA here..."
            className="w-full flex-1 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 font-mono text-xs leading-relaxed text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />

          <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
            <span>{contractText.length.toLocaleString()} characters</span>
            {contractText && (
              <button
                type="button"
                onClick={() => {
                  setContractText('');
                  setActiveSample('');
                }}
                className="text-slate-500 hover:text-slate-700"
              >
                Clear text
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={handleAnalyze}
            disabled={loading}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Scanning Contract Clauses...
              </>
            ) : (
              <>
                <Shield className="h-4 w-4" />
                Analyze Contract
              </>
            )}
          </button>

          {error && (
            <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
              {error}
            </div>
          )}
        </section>

        {/* Right Card: Analysis & 1-Click Counter-Clauses */}
        <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          {!result ? (
            <div className="flex flex-1 flex-col items-center justify-center py-16 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                <Shield className="h-6 w-6" />
              </div>
              <h2 className="text-sm font-semibold text-slate-800">
                Ready to Audit Your Agreement
              </h2>
              <p className="mt-1 max-w-xs text-xs text-slate-500">
                Click <span className="font-semibold text-slate-700">Analyze Contract</span> to detect hidden risks and generate copy-ready counter-clauses.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="text-base font-bold text-slate-900">
                  ScopeShield Audit Report
                </h2>
                <span
                  className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                    RISK_STYLES[result.riskLevel] || RISK_STYLES.Medium
                  }`}
                >
                  {result.riskLevel} Risk
                </span>
              </div>

              {/* Executive Summary */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Executive Summary
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                  {result.summary}
                </p>
              </div>

              {/* Red Flags */}
              {result.redFlags?.length > 0 && (
                <div>
                  <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-600">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Red Flags & Scope Risks ({result.redFlags.length})
                  </h3>
                  <ul className="mt-2 space-y-2">
                    {result.redFlags.map((flag, idx) => (
                      <li
                        key={idx}
                        className="rounded-xl border border-rose-100 bg-rose-50/70 px-3.5 py-2.5 text-xs leading-relaxed text-rose-900"
                      >
                        {flag}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* 1-Click Diplomatic Counter-Clauses */}
              {result.counterClauses?.length > 0 && (
                <div>
                  <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-600">
                    <MessageSquareQuote className="h-3.5 w-3.5" />
                    1-Click Diplomatic Counter-Clauses
                  </h3>
                  <div className="mt-2 space-y-2.5">
                    {result.counterClauses.map((item, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-3.5"
                      >
                        <div className="mb-1.5 flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-indigo-950">
                            {item.issue}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyClause(item.clause, idx)}
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-xs font-medium text-indigo-700 shadow-2xs transition hover:bg-indigo-50"
                          >
                            {copiedIndex === idx ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-emerald-600" />
                                <span className="text-emerald-700">Copied!</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                Copy Clause
                              </>
                            )}
                          </button>
                        </div>
                        <p className="text-xs leading-relaxed text-slate-700">
                          “{item.clause}”
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Key Clauses */}
              {result.keyClauses?.length > 0 && (
                <div>
                  <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                    <FileText className="h-3.5 w-3.5" />
                    Key Clauses & Obligations
                  </h3>
                  <ul className="mt-2 space-y-1.5">
                    {result.keyClauses.map((clause, idx) => (
                      <li
                        key={idx}
                        className="rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2 text-xs leading-relaxed text-slate-700"
                      >
                        {clause}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}