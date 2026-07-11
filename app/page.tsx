"use client";
 
import { useState } from "react";
import { Candidate } from "@/lib/types";
 
type CandidateInput = {
  id: string;
  name: string;
  githubUsername: string;
  resumeText: string;
};
 
function emptyCandidate(): CandidateInput {
  return {
    id: crypto.randomUUID(),
    name: "",
    githubUsername: "",
    resumeText: "",
  };
}
 
function ScoreRing({ score, verdict }: { score: number; verdict: Candidate["verdict"] }) {
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const color =
    verdict === "strong" ? "#C9A227" : verdict === "moderate" ? "#7C8B7A" : "#5A5750";
 
  return (
    <div className="relative h-16 w-16 shrink-0">
      <svg className="h-16 w-16 -rotate-90" viewBox="0 0 64 64">
        <circle cx="32" cy="32" r={radius} fill="none" stroke="#2A2D34" strokeWidth="4" />
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="4"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <span className="tabular absolute inset-0 flex items-center justify-center text-sm font-medium text-ink">
        {score}
      </span>
    </div>
  );
}
 
export default function Home() {
  const [jobDescription, setJobDescription] = useState("");
  const [candidates, setCandidates] = useState<CandidateInput[]>([emptyCandidate()]);
  const [results, setResults] = useState<Candidate[] | null>(null);
  const [scanning, setScanning] = useState(false);
 
  const [error, setError] = useState<string | null>(null);
 
  function updateCandidate(id: string, field: keyof CandidateInput, value: string) {
    setCandidates((prev) => prev.map((c) => (c.id === id ? { ...c, [field]: value } : c)));
  }
 
  function addCandidate() {
    setCandidates((prev) => [...prev, emptyCandidate()]);
  }
 
  function removeCandidate(id: string) {
    setCandidates((prev) => prev.filter((c) => c.id !== id));
  }
 
  async function runScan() {
    setScanning(true);
    setResults(null);
    setError(null);
 
    try {
      const res = await fetch("/api/score", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobDescription,
          candidates: candidates.map((c) => ({
            id: c.id,
            name: c.name || "Unnamed candidate",
            githubUsername: c.githubUsername,
            resumeText: c.resumeText,
          })),
        }),
      });
 
      const data = await res.json();
 
      if (!res.ok) {
        setError(data.error || "Something went wrong while reviewing.");
        setScanning(false);
        return;
      }
 
      setResults(data.results);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error.");
    } finally {
      setScanning(false);
    }
  }
 
  return (
    <main className="min-h-screen bg-bg">
      <header className="border-b border-line px-6 py-8 md:px-12">
        <div className="mx-auto flex max-w-6xl items-end justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-sage">Candidate review</p>
            <h1 className="mt-2 font-display text-4xl font-medium tracking-tight text-ink md:text-5xl">
              Vet
            </h1>
          </div>
          <p className="hidden max-w-[240px] text-right text-sm leading-relaxed text-inkDim md:block">
            Weigh every applicant against one role, side by side.
          </p>
        </div>
      </header>
 
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-6 py-10 md:grid-cols-[1fr_1.15fr] md:px-12 md:py-14">
        {/* Left: inputs */}
        <section className="space-y-8">
          <div>
            <p className="font-display text-lg text-ink">The role</p>
            <div className="mt-1 h-px w-10 bg-gold" />
            <textarea
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste the job description…"
              rows={7}
              className="mt-4 w-full resize-none rounded-none border-b border-line bg-transparent py-2 text-sm leading-relaxed text-ink placeholder:text-inkDim/50 focus:border-gold focus:outline-none"
            />
          </div>
 
          <div>
            <div className="flex items-baseline justify-between">
              <div>
                <p className="font-display text-lg text-ink">Applicants</p>
                <div className="mt-1 h-px w-10 bg-gold" />
              </div>
              <button
                onClick={addCandidate}
                className="text-xs uppercase tracking-wider text-sage hover:text-gold"
              >
                Add applicant
              </button>
            </div>
 
            <div className="mt-5 space-y-5">
              {candidates.map((c, i) => (
                <div key={c.id} className="border border-line bg-surface/40 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs uppercase tracking-wider text-inkDim">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    {candidates.length > 1 && (
                      <button
                        onClick={() => removeCandidate(c.id)}
                        className="text-xs text-inkDim hover:text-rust"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <input
                    value={c.name}
                    onChange={(e) => updateCandidate(c.id, "name", e.target.value)}
                    placeholder="Name"
                    className="mt-3 w-full border-b border-line bg-transparent py-1.5 text-sm placeholder:text-inkDim/50 focus:border-gold focus:outline-none"
                  />
                  <input
                    value={c.githubUsername}
                    onChange={(e) => updateCandidate(c.id, "githubUsername", e.target.value)}
                    placeholder="GitHub username, optional"
                    className="mt-3 w-full border-b border-line bg-transparent py-1.5 text-sm placeholder:text-inkDim/50 focus:border-gold focus:outline-none"
                  />
                  <textarea
                    value={c.resumeText}
                    onChange={(e) => updateCandidate(c.id, "resumeText", e.target.value)}
                    placeholder="Paste resume text — PDF upload arrives in a later step"
                    rows={3}
                    className="mt-3 w-full resize-none border-b border-line bg-transparent py-1.5 text-sm placeholder:text-inkDim/50 focus:border-gold focus:outline-none"
                  />
                </div>
              ))}
            </div>
          </div>
 
          <button
            onClick={runScan}
            disabled={scanning}
            className="w-full border border-gold py-3 text-sm uppercase tracking-wider text-gold transition hover:bg-gold hover:text-bg disabled:opacity-40"
          >
            {scanning ? "Reviewing…" : "Review applicants"}
          </button>
          <p className="text-xs text-inkDim">
            Scored live using OpenRouter's free model router.
          </p>
        </section>
 
        {/* Right: results */}
        <section>
          <p className="font-display text-lg text-ink">Findings</p>
          <div className="mt-1 h-px w-10 bg-gold" />
 
          <div className="mt-5 min-h-[320px] border border-line">
            {!results && !scanning && !error && (
              <div className="flex h-[320px] flex-col items-center justify-center px-8 text-center">
                <p className="font-display text-base text-inkDim">Nothing reviewed yet</p>
                <p className="mt-2 max-w-[220px] text-xs leading-relaxed text-inkDim/70">
                  Add the role and at least one applicant, then run the review.
                </p>
              </div>
            )}
 
            {error && !scanning && (
              <div className="flex h-[320px] flex-col items-center justify-center px-8 text-center">
                <p className="font-display text-base text-rust">Review failed</p>
                <p className="mt-2 max-w-[280px] text-xs leading-relaxed text-inkDim/70">
                  {error}
                </p>
              </div>
            )}
 
            {scanning && (
              <div className="flex h-[320px] items-center justify-center">
                <p className="font-display text-base text-gold">Reviewing applicants…</p>
              </div>
            )}
 
            {results && (
              <ul className="divide-y divide-line">
                {results
                  .slice()
                  .sort((a, b) => b.score - a.score)
                  .map((c) => (
                    <li key={c.id} className="flex gap-4 p-5">
                      <ScoreRing score={c.score} verdict={c.verdict} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-display text-base text-ink">{c.name}</p>
                          <span
                            className={`text-[10px] uppercase tracking-wider ${
                              c.verdict === "strong"
                                ? "text-gold"
                                : c.verdict === "moderate"
                                ? "text-sage"
                                : "text-inkDim"
                            }`}
                          >
                            · {c.verdict} fit
                          </span>
                        </div>
                        {c.githubUsername && (
                          <p className="text-xs text-inkDim">@{c.githubUsername}</p>
                        )}
                        <p className="mt-2 text-sm leading-relaxed text-inkDim">{c.reasoning}</p>
                      </div>
                    </li>
                  ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}