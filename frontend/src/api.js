export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"
).replace(/\/+$/, "");

async function fetchWithSlowNotice(url, options = {}, onSlow) {
  let timerId = null;
  if (typeof onSlow === "function") {
    onSlow(false);
    timerId = window.setTimeout(() => {
      onSlow(true);
    }, 5000);
  }

  try {
    const response = await fetch(url, options);
    if (!response.ok) {
      let detail = `Request failed (${response.status})`;
      try {
        const body = await response.json();
        if (body?.detail) {
          detail =
            typeof body.detail === "string"
              ? body.detail
              : JSON.stringify(body.detail);
        }
      } catch {
        // Keep status-based fallback message.
      }
      throw new Error(detail);
    }
    return await response.json();
  } finally {
    if (timerId !== null) {
      window.clearTimeout(timerId);
    }
  }
}

export function fetchMeta(onSlow) {
  return fetchWithSlowNotice(`${API_BASE_URL}/meta`, { method: "GET" }, onSlow);
}

export function postPredict(answers, onSlow) {
  return fetchWithSlowNotice(
    `${API_BASE_URL}/predict`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(answers),
    },
    onSlow
  );
}

export function postWhatIf(base, changes, onSlow) {
  return fetchWithSlowNotice(
    `${API_BASE_URL}/whatif`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ base, changes }),
    },
    onSlow
  );
}

export function fetchInsights(onSlow) {
  return fetchWithSlowNotice(`${API_BASE_URL}/insights`, { method: "GET" }, onSlow);
}

export function fetchModelInfo(onSlow) {
  return fetchWithSlowNotice(`${API_BASE_URL}/model-info`, { method: "GET" }, onSlow);
}
