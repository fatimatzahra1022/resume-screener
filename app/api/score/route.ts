import { NextRequest, NextResponse } from "next/server";
import { fetchGithubSignal } from "@/lib/github";
 
type IncomingCandidate = {
  id: string;
  name: string;
  githubUsername?: string;
  resumeText: string;
};
 
type ScoredCandidate = {
  id: string;
  name: string;
  githubUsername?: string;
  score: number;
  verdict: "strong" | "moderate" | "weak";
  reasoning: string;
};
 
function buildPrompt(
  jobDescription: string,
  candidates: IncomingCandidate[],
  githubSummaries: Record<string, string>
) {
  const candidateBlocks = candidates
    .map(
      (c, i) => `
Candidate ${i + 1}:
id: ${c.id}
name: ${c.name}
resume:
${c.resumeText || "not provided"}
${
  c.githubUsername && githubSummaries[c.id]
    ? `github signal (use this to verify resume claims, don't penalize for it being absent elsewhere): ${githubSummaries[c.id]}`
    : "github: not provided \u2014 do not penalize for this, score on resume alone"
}
`
    )
    .join("\n---\n");
 
  return `You are screening job candidates against a role. Score each candidate from 0-100 based on how well their resume matches the job description below. Where GitHub signal is available, use it only to corroborate or gently question specific resume claims \u2014 never penalize a candidate simply for lacking a GitHub profile, since not all qualified candidates have public repos.
 
JOB DESCRIPTION:
${jobDescription}
 
CANDIDATES:
${candidateBlocks}
 
Respond with ONLY a raw JSON array, no markdown fences, no commentary. Each item must have exactly this shape:
{"id": "<candidate id>", "score": <0-100 integer>, "verdict": "<strong|moderate|weak>", "reasoning": "<one or two sentences, specific, no fluff>"}
 
Rules for verdict: strong = 75-100, moderate = 45-74, weak = 0-44.
Return exactly ${candidates.length} objects, one per candidate, in the same order given.`;
}
 
export async function POST(req: NextRequest) {
  try {
    const { jobDescription, candidates } = (await req.json()) as {
      jobDescription: string;
      candidates: IncomingCandidate[];
    };
 
    if (!jobDescription?.trim() || !candidates?.length) {
      return NextResponse.json(
        { error: "Job description and at least one candidate are required." },
        { status: 400 }
      );
    }
 
    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "Missing OPENROUTER_API_KEY in .env.local" },
        { status: 500 }
      );
    }
 
    // Fetch GitHub signal in parallel for anyone who provided a username.
    // Failures here are non-fatal — the candidate just gets scored on resume alone.
    const githubSummaries: Record<string, string> = {};
    await Promise.all(
      candidates
        .filter((c) => c.githubUsername?.trim())
        .map(async (c) => {
          const signal = await fetchGithubSignal(c.githubUsername!);
          if (signal.found) {
            githubSummaries[c.id] = signal.summary;
          }
        })
    );
 
    const prompt = buildPrompt(jobDescription, candidates, githubSummaries);
 
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "openrouter/free",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.3,
      }),
    });
 
    if (!response.ok) {
      const errText = await response.text();
      return NextResponse.json(
        { error: `OpenRouter error: ${errText}` },
        { status: 502 }
      );
    }
 
    const data = await response.json();
    const raw: string = data.choices?.[0]?.message?.content ?? "";
 
    // Strip markdown fences if the model added them despite instructions.
    let cleaned = raw.replace(/```json|```/g, "").trim();
 
    // Some free models prepend chatty text before the JSON. If so, cut
    // everything before the first [ or { and after the matching last ] or }.
    const firstBracket = Math.min(
      ...[cleaned.indexOf("["), cleaned.indexOf("{")].filter((i) => i !== -1)
    );
    if (firstBracket > 0 && Number.isFinite(firstBracket)) {
      cleaned = cleaned.slice(firstBracket);
    }
 
    type ScoreItem = {
      id: string;
      score: number;
      verdict: "strong" | "moderate" | "weak";
      reasoning: string;
    };
 
    let parsed: ScoreItem[];
 
    try {
      const rawParsed = JSON.parse(cleaned);
 
      if (Array.isArray(rawParsed)) {
        parsed = rawParsed;
      } else if (Array.isArray(rawParsed?.candidates)) {
        parsed = rawParsed.candidates;
      } else if (Array.isArray(rawParsed?.results)) {
        parsed = rawParsed.results;
      } else if (rawParsed && typeof rawParsed === "object" && "id" in rawParsed) {
        // Model returned a single object instead of a list of one.
        parsed = [rawParsed];
      } else {
        throw new Error("Unrecognized JSON shape");
      }
    } catch {
      return NextResponse.json(
        { error: "Model returned unparseable output. Raw output logged.", raw },
        { status: 502 }
      );
    }
 
    const results: ScoredCandidate[] = parsed.map((p) => {
      const original = candidates.find((c) => c.id === p.id);
      return {
        id: p.id,
        name: original?.name || "Unknown",
        githubUsername: original?.githubUsername,
        score: p.score,
        verdict: p.verdict,
        reasoning: p.reasoning,
      };
    });
 
    return NextResponse.json({ results });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unknown error" },
      { status: 500 }
    );
  }
}
 