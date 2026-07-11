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
 
export default function Home() {
  const [jobDescription, setJobDescription] = useState("");
  const [candidates, setCandidates] = useState<CandidateInput[]>([emptyCandidate()]);
  const [results, setResults] = useState<Candidate[] | null>(null);
  const [scanning, setScanning] = useState(false);
 
  const [error, setError] = useState<string | null>(null);
  const [parsingId, setParsingId] = useState<string | null>(null);
  const [parseErrors, setParseErrors] = useState<Record<string, string>>({});
 
  function updateCandidate(id: string, field: keyof CandidateInput, value: string) {
    setCandidates((prev) => prev.map((c) => (c.id === id ? { ...c, [field]: value } : c)));
  }
 
  function addCandidate() {
    setCandidates((prev) => [...prev, emptyCandidate()]);
  }
 
  function removeCandidate(id: string) {
    setCandidates((prev) => prev.filter((c) => c.id !== id));
  }
 
  async function handlePdfUpload(id: string, file: File) {
    setParsingId(id);
    setParseErrors((prev) => ({ ...prev, [id]: "" }));
 
    try {
      const formData = new FormData();
      formData.append("file", file);
 
      const res = await fetch("/api/parse-pdf", { method: "POST", body: formData });
      const data = await res.json();
 
      if (!res.ok) {
        setParseErrors((prev) => ({ ...prev, [id]: data.error || "Failed to read PDF." }));
        return;
      }
 
      setCandidates((prev) =>
        prev.map((c) => {
          if (c.id !== id) return c;
          return {
            ...c,
            resumeText: data.text,
            name: c.name.trim() ? c.name : data.suggestedName || c.name,
            githubUsername: c.githubUsername.trim()
              ? c.githubUsername
              : data.suggestedGithub || c.githubUsername,
          };
        })
      );
    } catch (err) {
      setParseErrors((prev) => ({
        ...prev,
        [id]: err instanceof Error ? err.message : "Failed to read PDF.",
      }));
    } finally {
      setParsingId(null);
    }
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
          candidates: candidates.map((c, i) => ({
            id: c.id,
            name:
              c.name.trim() ||
              (c.githubUsername.trim() ? `@${c.githubUsername.trim()}` : `Candidate ${i + 1}`),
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
            <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-ink md:text-5xl">
              Candidate Checker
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
              className="mt-4 w-full resize-none rounded-md border border-line bg-white p-3 text-sm text-ink placeholder:text-inkDim focus:border-gold focus:outline-none focus:ring-1 focus:ring-gold"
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
                <div key={c.id} className="rounded-lg border border-line bg-surface p-4 shadow-sm">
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
                    placeholder="Name (optional)"
                    className="mt-3 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink placeholder:text-inkDim focus:border-gold focus:outline-none focus:ring-1 focus:ring-gold"
                  />
                  <input
                    value={c.githubUsername}
                    onChange={(e) => updateCandidate(c.id, "githubUsername", e.target.value)}
                    placeholder="GitHub username (optional)"
                    className="mt-3 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink placeholder:text-inkDim focus:border-gold focus:outline-none focus:ring-1 focus:ring-gold"
                  />
                  <textarea
                    value={c.resumeText}
                    onChange={(e) => updateCandidate(c.id, "resumeText", e.target.value)}
                    placeholder="Paste resume text, or upload a PDF below"
                    rows={3}
                    className="mt-3 w-full resize-none rounded-md border border-line bg-white px-3 py-2 text-sm text-ink placeholder:text-inkDim focus:border-gold focus:outline-none focus:ring-1 focus:ring-gold"
                  />
                  <div className="mt-3 flex items-center gap-3">
                    <label className="cursor-pointer text-xs text-gold hover:underline">
                      {parsingId === c.id ? "Reading PDF…" : "Upload PDF resume"}
                      <input
                        type="file"
                        accept="application/pdf"
                        className="hidden"
                        disabled={parsingId === c.id}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handlePdfUpload(c.id, file);
                          e.target.value = "";
                        }}
                      />
                    </label>
                    {c.resumeText && parsingId !== c.id && (
                      <span className="text-xs text-inkDim">
                        Resume loaded — name/GitHub auto-filled where possible
                      </span>
                    )}
                  </div>
                  {parseErrors[c.id] && (
                    <p className="mt-1 text-xs text-rust">{parseErrors[c.id]}</p>
                  )}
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
 
          <div className="mt-5 min-h-[320px] rounded-lg border border-line bg-surface shadow-sm">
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
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-line bg-bg text-xs uppercase tracking-wider text-inkDim">
                      <th className="px-4 py-3 font-semibold">#</th>
                      <th className="px-4 py-3 font-semibold">Candidate</th>
                      <th className="px-4 py-3 font-semibold">Score</th>
                      <th className="px-4 py-3 font-semibold">Verdict</th>
                      <th className="px-4 py-3 font-semibold">Why</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results
                      .slice()
                      .sort((a, b) => b.score - a.score)
                      .map((c, i) => (
                        <tr key={c.id} className="border-b border-line align-top last:border-0">
                          <td className="px-4 py-4 font-semibold text-inkDim">{i + 1}</td>
                          <td className="px-4 py-4">
                            <p className="font-semibold text-ink">{c.name}</p>
                            {c.githubUsername && (
                              <p className="text-xs text-inkDim">@{c.githubUsername}</p>
                            )}
                          </td>
                          <td className="tabular px-4 py-4 text-base font-bold text-ink">
                            {c.score}
                          </td>
                          <td className="px-4 py-4">
                            <span
                              className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${
                                c.verdict === "strong"
                                  ? "bg-gold/10 text-gold"
                                  : c.verdict === "moderate"
                                  ? "bg-sage/10 text-sage"
                                  : "bg-inkDim/10 text-inkDim"
                              }`}
                            >
                              {c.verdict}
                            </span>
                          </td>
                          <td className="max-w-sm px-4 py-4 text-sm leading-relaxed text-ink/80">
                            {c.reasoning}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}