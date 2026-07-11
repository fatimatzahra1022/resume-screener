export type GithubSignal = {
  username: string;
  found: boolean;
  publicRepos?: number;
  followers?: number;
  accountAgeYears?: number;
  topLanguages?: string[];
  recentlyActive?: boolean;
  summary: string; // plain-text blurb fed straight into the AI prompt
};

/**
 * Pulls lightweight public signal for a GitHub username: repo count,
 * top languages, and whether they've pushed anything in the last year.
 * No auth token required for this volume of usage (unauthenticated
 * requests are capped at 60/hour by GitHub, fine for testing/demo use).
 * If GITHUB_TOKEN is set in .env.local, it's used to raise that limit.
 */
export async function fetchGithubSignal(username: string): Promise<GithubSignal> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  const trimmed = username.trim().replace(/^@/, "");

  try {
    const userRes = await fetch(`https://api.github.com/users/${trimmed}`, { headers });

    if (!userRes.ok) {
      return {
        username: trimmed,
        found: false,
        summary: `No public GitHub profile found for "${trimmed}".`,
      };
    }

    const user = await userRes.json();

    const reposRes = await fetch(
      `https://api.github.com/users/${trimmed}/repos?per_page=100&sort=pushed`,
      { headers }
    );
    const repos = reposRes.ok ? await reposRes.json() : [];

    const languageCounts: Record<string, number> = {};
    let mostRecentPush: Date | null = null;

    for (const repo of repos) {
      if (repo.language) {
        languageCounts[repo.language] = (languageCounts[repo.language] || 0) + 1;
      }
      if (repo.pushed_at) {
        const pushed = new Date(repo.pushed_at);
        if (!mostRecentPush || pushed > mostRecentPush) mostRecentPush = pushed;
      }
    }

    const topLanguages = Object.entries(languageCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([lang]) => lang);

    const oneYearAgo = new Date();
    oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
    const recentlyActive = mostRecentPush ? mostRecentPush > oneYearAgo : false;

    const accountAgeYears = user.created_at
      ? Math.floor(
          (Date.now() - new Date(user.created_at).getTime()) / (1000 * 60 * 60 * 24 * 365)
        )
      : undefined;

    const summary = `GitHub @${trimmed}: ${user.public_repos ?? 0} public repos, ${
      user.followers ?? 0
    } followers, account ~${accountAgeYears ?? "unknown"} years old. Top languages: ${
      topLanguages.length ? topLanguages.join(", ") : "none detected"
    }. ${recentlyActive ? "Pushed code within the last year." : "No commits in the last year."}`;

    return {
      username: trimmed,
      found: true,
      publicRepos: user.public_repos,
      followers: user.followers,
      accountAgeYears,
      topLanguages,
      recentlyActive,
      summary,
    };
  } catch {
    return {
      username: trimmed,
      found: false,
      summary: `Could not reach GitHub to verify "${trimmed}".`,
    };
  }
}
