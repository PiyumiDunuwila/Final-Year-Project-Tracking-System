// Minimal GitHub REST API client. Uses a server-side GITHUB_TOKEN (optional —
// works unauthenticated too, just at a much lower rate limit) so students
// don't need to go through a per-account OAuth flow just to link a repo.

function parseRepo(url) {
  const match = (url || '').match(/github\.com\/([^/]+)\/([^/]+?)(?:\.git)?\/?$/);
  if (!match) return null;
  return { owner: match[1], repo: match[2] };
}

async function fetchCommits(repoUrl, { since, until } = {}) {
  const parsed = parseRepo(repoUrl);
  if (!parsed) throw new Error('Invalid GitHub repo URL');

  const params = new URLSearchParams({ per_page: '100' });
  if (since) params.set('since', since);
  if (until) params.set('until', until);

  const headers = { 'User-Agent': 'AcadTrack', 'Accept': 'application/vnd.github+json' };
  if (process.env.GITHUB_TOKEN) headers['Authorization'] = `token ${process.env.GITHUB_TOKEN}`;

  const url = `https://api.github.com/repos/${parsed.owner}/${parsed.repo}/commits?${params}`;
  const res = await fetch(url, { headers });
  if (!res.ok) {
    throw new Error(`GitHub API error: ${res.status} ${await res.text()}`);
  }
  const data = await res.json();
  return data.map(c => ({
    sha: c.sha,
    message: (c.commit?.message || '').split('\n')[0],
    date: c.commit?.author?.date,
    author: c.commit?.author?.name
  }));
}

module.exports = { parseRepo, fetchCommits };
