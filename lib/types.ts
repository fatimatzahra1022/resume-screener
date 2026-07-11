export type Candidate = {
  id: string;
  name: string;
  githubUsername?: string;
  score: number; // 0-100
  verdict: "strong" | "moderate" | "weak";
  reasoning: string;
};

// Placeholder data so the UI is fully clickable before real scoring is wired up.
// Replace with live API results in Step 4.
export const MOCK_CANDIDATES: Candidate[] = [
  {
    id: "1",
    name: "Amara Chen",
    githubUsername: "amarachen",
    score: 91,
    verdict: "strong",
    reasoning:
      "5 of 5 required skills matched. Active GitHub with consistent commits and two relevant deployed projects.",
  },
  {
    id: "2",
    name: "David Torres",
    githubUsername: "dtorres-dev",
    score: 64,
    verdict: "moderate",
    reasoning:
      "Core stack matches, but resume lacks the required cloud experience. GitHub shows mostly coursework repos.",
  },
  {
    id: "3",
    name: "Priya Nair",
    score: 38,
    verdict: "weak",
    reasoning:
      "Resume oriented toward data analysis, not the backend role. No GitHub profile provided to verify project depth.",
  },
];
