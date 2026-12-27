(async function loadGitHubActivity() {
  const USERNAME = 'xjonathanlee';
  const REPO = `${USERNAME}/${USERNAME}.github.io`;
  const prEl = document.getElementById('gh-latest-pr');
  const commentEl = document.getElementById('gh-latest-comment');

  const escapeHTML = (str = '') =>
    str.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const truncate = (str = '', max = 85) => {
    const clean = str.replace(/\s+/g, ' ').trim();
    return clean.length > max ? clean.slice(0, max - 1) + '…' : clean;
  };

  const timeAgo = (iso) => {
    const seconds = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
    const units = [
      ['y', 31536000], ['mo', 2592000], ['d', 86400], ['h', 3600], ['m', 60]
    ];
    for (const [label, secs] of units) {
      const val = Math.floor(seconds / secs);
      if (val >= 1) return `${val}${label} ago`;
    }
    return 'just now';
  };

  try {
    const [eventsRes, prSearchRes] = await Promise.all([
      fetch(`https://api.github.com/users/${USERNAME}/events/public?per_page=100`),
      fetch(`https://api.github.com/search/issues?q=type:pr+author:${USERNAME}+is:public&sort=created&order=desc&per_page=1`)
    ]);

    const events = eventsRes.ok ? await eventsRes.json() : [];
    const prSearch = prSearchRes.ok ? await prSearchRes.json() : null;

    // 1. Latest PR (Search API doesn't expire after 90 days)
    const latestPR = prSearch?.items?.[0];
    if (latestPR) {
      const repoName = latestPR.repository_url.split('/').slice(-2).join('/').replace(`${USERNAME}/`, '');
      prEl.innerHTML = `<a href="${latestPR.html_url}" target="_blank" rel="noopener noreferrer">${escapeHTML(truncate(latestPR.title))}</a> <span class="gh-meta">(${escapeHTML(repoName)} · ${timeAgo(latestPR.created_at)})</span>`;
    } else {
      // Fallback: latest commit on your GitHub Pages repo (never expires)
      const commitsRes = await fetch(`https://api.github.com/repos/${REPO}/commits?per_page=1`);
      const commits = commitsRes.ok ? await commitsRes.json() : [];
      if (commits[0]) {
        const c = commits[0];
        prEl.innerHTML = `<a href="${c.html_url}" target="_blank" rel="noopener noreferrer">${escapeHTML(truncate(c.commit.message))}</a> <span class="gh-meta">(commit · ${timeAgo(c.commit.author.date)})</span>`;
      } else {
        prEl.textContent = 'No recent public pull requests.';
      }
    }

    // 2. Latest Comment (from user-wide public events)
    const commentTypes = ['IssueCommentEvent', 'PullRequestReviewCommentEvent', 'CommitCommentEvent'];
    const commentEvent = events.find((e) => commentTypes.includes(e.type) && e.payload?.comment);
    if (commentEvent) {
      const c = commentEvent.payload.comment;
      const repo = commentEvent.repo.name.replace(`${USERNAME}/`, '');
      commentEl.innerHTML = `<a href="${c.html_url}" target="_blank" rel="noopener noreferrer">“${escapeHTML(truncate(c.body))}”</a> <span class="gh-meta">(${escapeHTML(repo)} · ${timeAgo(commentEvent.created_at)})</span>`;
    } else {
      commentEl.textContent = 'No recent public comments.';
    }
  } catch (err) {
    prEl.textContent = 'Unable to load GitHub activity.';
    commentEl.textContent = 'Unable to load GitHub activity.';
  }
})();