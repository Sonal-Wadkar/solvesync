function extension(language) {
  const l = language.toLowerCase();
  const rules = [
    [/c\+\+|^cpp$/, "cpp"], [/c#|csharp/, "cs"], [/javascript|node/, "js"], [/typescript/, "ts"],
    [/python|pypy/, "py"], [/kotlin/, "kt"], [/^java\b/, "java"], [/rust/, "rs"],
    [/^go(lang)?\b/, "go"], [/^c$|gnu c11|^gnu c\b/, "c"], [/ruby/, "rb"], [/swift/, "swift"],
    [/scala/, "scala"], [/php/, "php"], [/sql/, "sql"],
  ];
  return rules.find(([pattern]) => pattern.test(l))?.[1] ?? "txt";
}

function toBase64(text) {
  let binary = "";
  for (const byte of new TextEncoder().encode(text)) binary += String.fromCharCode(byte);
  return btoa(binary);
}

async function push(solution) {
  const { token, repo, synced = [] } = await chrome.storage.local.get(["token", "repo", "synced"]);
  if (!token || !repo) throw new Error("Open the settings page and add your token and repo");
  if (synced.includes(solution.key)) return;

  const path = `${solution.site}/${solution.number}-${solution.slug}/solution.${extension(solution.language)}`;
  const api = `https://api.github.com/repos/${repo}/contents/${path}`;
  const headers = { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json" };

  // GitHub needs the old file's sha to overwrite it.
  const existing = await fetch(api, { headers, cache: "no-store" });
  if (!existing.ok && existing.status !== 404) throw new Error(`GitHub returned ${existing.status}`);
  const old = existing.ok ? await existing.json() : null;
  const content = toBase64(solution.code);

  if (old?.content?.replace(/\n/g, "") !== content) {
    const tag = solution.difficulty ? ` [${solution.difficulty}]` : "";
    const res = await fetch(api, {
      method: "PUT",
      headers,
      body: JSON.stringify({
        message: `${old ? "Update" : "Add"} ${solution.number}. ${solution.title}${tag}\n\n${solution.url}`,
        content,
        sha: old?.sha,
      }),
    });
    if (!res.ok) throw new Error(`GitHub push failed (${res.status}): ${(await res.json()).message}`);
  }

  await chrome.storage.local.set({ synced: [...synced, solution.key].slice(-500) });
}

function badge(text, color, title) {
  chrome.action.setBadgeText({ text });
  chrome.action.setBadgeBackgroundColor({ color });
  chrome.action.setTitle({ title });
}

// One push at a time, so two commits never collide.
let queue = Promise.resolve();

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type !== "push") return;
  queue = queue
    .then(() => push(message.solution))
    .then(() => {
      badge("OK", "#2da44e", `Pushed: ${message.solution.title}`);
      sendResponse({ ok: true });
    })
    .catch((e) => {
      badge("ERR", "#cf222e", e.message);
      console.error("[SolveSync]", e);
      sendResponse({ ok: false, error: e.message });
    });
  return true; // reply later
});

chrome.action.onClicked.addListener(() => chrome.runtime.openOptionsPage());
