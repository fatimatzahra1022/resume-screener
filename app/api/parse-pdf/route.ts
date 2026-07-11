import { NextRequest, NextResponse } from "next/server";
import pdfParse from "pdf-parse";
 
export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
 
    if (!file) {
      return NextResponse.json({ error: "No file uploaded." }, { status: 400 });
    }
 
    if (file.type !== "application/pdf") {
      return NextResponse.json({ error: "File must be a PDF." }, { status: 400 });
    }
 
    // 5MB cap — resumes are almost never bigger than this, and it keeps
    // the free-tier hosting from choking on something huge by accident.
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: "PDF is too large (max 5MB)." }, { status: 400 });
    }
 
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
 
    const parsed = await pdfParse(buffer);
    const text = parsed.text.trim();
 
    if (!text) {
      return NextResponse.json(
        {
          error:
            "Couldn't extract text from this PDF. It may be a scanned image rather than real text — try pasting the resume text instead.",
        },
        { status: 422 }
      );
    }
 
    return NextResponse.json({
      text,
      suggestedName: guessName(text),
      suggestedGithub: guessGithubUsername(text),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to parse PDF." },
      { status: 500 }
    );
  }
}
 
/**
 * Best-effort guess at the candidate's name. PDF text extraction doesn't
 * always preserve line breaks accurately, so we try two strategies:
 *
 * 1. Look at the first few non-empty lines and pick the first one that
 *    looks like a name (short, letters only, no digits/@). This works
 *    for any casing and is the common case: name sits alone on its own line.
 * 2. Fallback: look for a run of 2-5 ALL-CAPS words near the top of the
 *    document. This catches resumes where the name and the line right
 *    after it (e.g. a job title) got merged into one string by extraction,
 *    which breaks strategy 1 — but only helps if the name itself is
 *    styled in caps in the original PDF, which is a common but not
 *    universal resume convention.
 *
 * If neither is confident, we return null rather than guess wrong.
 */
function guessName(text: string): string | null {
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
 
  for (const line of lines.slice(0, 6)) {
    const cleaned = line.split(/[|@]/)[0].trim();
    const looksLikeName =
      cleaned.length > 0 &&
      cleaned.length <= 40 &&
      /^[A-Za-z][A-Za-z.'\- ]*$/.test(cleaned) &&
      cleaned.split(/\s+/).filter(Boolean).length <= 5;
 
    if (looksLikeName) return cleaned;
  }
 
  const head = text.slice(0, 400);
  const capsMatch = head.match(/\b[A-Z][A-Z'-]{1,}(?:\s+[A-Z][A-Z'-]{1,}){1,4}\b/);
  if (capsMatch && capsMatch[0].length <= 40) {
    return toTitleCase(capsMatch[0].trim());
  }
 
  return null;
}
 
function toTitleCase(s: string): string {
  return s
    .toLowerCase()
    .split(" ")
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w))
    .join(" ");
}
 
/**
 * Looks for a github.com/username link anywhere in the resume text,
 * or a "github: username" style line.
 */
function guessGithubUsername(text: string): string | null {
  const urlMatch = text.match(/github\.com\/([A-Za-z0-9-]{1,39})/i);
  if (urlMatch) return urlMatch[1];
 
  const labelMatch = text.match(/github[:\s]+@?([A-Za-z0-9-]{1,39})/i);
  if (labelMatch) return labelMatch[1];
 
  return null;
}