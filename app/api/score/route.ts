import { NextRequest, NextResponse } from "next/server";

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

function buildPrompt(jobDescription: string, candidates: IncomingCandidate[]) {
  const candidateBlocks = candidates
    .map(
      (c, i) => `
Candidate ${i + 1}:
id: ${c.id}
name: ${c.name}
github: ${c.githubUsername || "not provided"}
resume:
${c.resumeText || "not provided"}
`
    )
    .join("\n---\n");

  return `You are screening job candidates against a role. Score each candidate from 0-100 based ONLY on how well their resume matches the job description below. Be specific and reference actual skills/experience mentioned.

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

    const prompt = buildPrompt(jobDescription, candidates);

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
    const cleaned = raw.replace(/```json|```/g, "").trim();

    let parsed: Array<{
      id: string;
      score: number;
      verdict: "strong" | "moderate" | "weak";
      reasoning: string;
    }>;

    try {
      parsed = JSON.parse(cleaned);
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
