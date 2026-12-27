
(async function loadGitHubActivity() {
  const USERNAME = 'xjonathanlee';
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
    const res = await fetch(`https://api.github.com/repos/xjonathanlee/xjonathanlee.github.io/events`);
    if (!res.ok) throw new Error(`GitHub API ${res.status}`);
    const events = await res.json();

    // Most recent Pull Request
    const prEvent = events.find((e) => e.type === 'PullRequestEvent' && e.payload?.pull_request);
    if (prEvent) {
      const pr = prEvent.payload.pull_request;
      const repo = prEvent.repo.name.replace(`${USERNAME}/`, '');
      prEl.innerHTML = `<a href="${pr.html_url}" target="_blank" rel="noopener noreferrer">${escapeHTML(truncate(pr.title))}</a> <span class="gh-meta">(${escapeHTML(repo)} · ${timeAgo(prEvent.created_at)})</span>`;
    } else {
      // Fallback: most recent Push/Commit if no recent PR exists
      const pushEvent = events.find((e) => e.type === 'PushEvent' && e.payload?.commits?.length);
      if (pushEvent) {
        const commit = pushEvent.payload.commits[pushEvent.payload.commits.length - 1];
        const repo = pushEvent.repo.name.replace(`${USERNAME}/`, '');
        const url = `https://github.com/${pushEvent.repo.name}/commit/${commit.sha}`;
        prEl.innerHTML = `<a href="${url}" target="_blank" rel="noopener noreferrer">${escapeHTML(truncate(commit.message))}</a> <span class="gh-meta">(push to ${escapeHTML(repo)} · ${timeAgo(pushEvent.created_at)})</span>`;
      } else {
        prEl.textContent = 'No recent public pull requests.';
      }
    }

    // Most recent Comment (PR, Issue, or Commit comment)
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
