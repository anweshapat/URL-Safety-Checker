const urlInput = document.getElementById('urlInput');
const checkButton = document.getElementById('checkButton');
const resultPanel = document.getElementById('resultPanel');
const historyList = document.getElementById('historyList');
const exampleButtons = document.querySelectorAll('.tag');

let history = [];

function renderResult(result) {
  const statusColor = result.score >= 75 ? 'green' : result.score >= 45 ? 'yellow' : 'red';
  const specials = [];

  specials.push(`HTTPS: ${result.details.https ? 'Yes' : 'No'}`);
  specials.push(`IP address: ${result.details.ip_address ? 'Yes' : 'No'}`);
  specials.push(`Length: ${result.details.length}`);
  specials.push(`Keywords: ${result.details.keywords.length ? result.details.keywords.join(', ') : 'None'}`);
  specials.push(`Subdomains/dots: ${result.details.dots}`);
  specials.push(`Special chars: ${Object.entries(result.details.special_chars).filter(([,v]) => v).map(([k]) => k).join(', ') || 'None'}`);

  resultPanel.innerHTML = `
    <div class="result-card">
      <div class="result-header">
        <div class="score-badge" style="border-color: var(--${statusColor}); color: var(--${statusColor});">
          ${result.score}
        </div>
        <div class="verdict">
          <strong style="color: var(--${statusColor});">${result.verdict}</strong>
          <span>Risk score calculated from URL structure and patterns.</span>
        </div>
      </div>
      <div class="check-list">
        ${specials.map(item => `
          <div class="check-item">
            <span>${item}</span>
            <span class="status">${item.includes('Yes') || item.includes('normal') || item.includes('None') ? 'OK' : 'Check'}</span>
          </div>
        `).join('')}
      </div>
    </div>
  `;

  resultPanel.classList.add('visible');
}

function renderHistory() {
  if (!history.length) {
    historyList.innerHTML = '<li>No checks yet. Try a URL above.</li>';
    return;
  }

  historyList.innerHTML = history.map(item => `
    <li>
      <strong>${item.url}</strong><br />
      <span style="color: var(--muted);">${item.verdict} • ${item.score} points</span>
    </li>
  `).join('');
}

function showLoading() {
  resultPanel.innerHTML = '<div class="spinner"></div>';
  resultPanel.classList.add('visible');
}

function showError(message) {
  resultPanel.innerHTML = `<div class="result-card"><p style="color: var(--red); margin:0;">${message}</p></div>`;
  resultPanel.classList.add('visible');
}

async function checkUrl() {
  const url = urlInput.value.trim();
  if (!url) {
    showError('Please enter a URL to check.');
    return;
  }

  showLoading();

  try {
    const response = await fetch('/check-url', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || 'Unable to evaluate the URL.');
    }

    const result = await response.json();
    renderResult(result);

    history.unshift({ url, score: result.score, verdict: result.verdict });
    history = history.slice(0, 6);
    renderHistory();
  } catch (err) {
    showError(err.message);
  }
}

checkButton.addEventListener('click', checkUrl);
urlInput.addEventListener('keypress', event => {
  if (event.key === 'Enter') checkUrl();
});

exampleButtons.forEach(button => {
  button.addEventListener('click', () => {
    urlInput.value = button.textContent;
    checkUrl();
  });
});

renderHistory();
