// Codeforces has a public API for verdicts, but the source code must be read
// from the submission page using your logged-in session.
const POLL_MS = 15000;
let busy = false;

async function check() {
  if (busy || document.hidden) return;
  busy = true;
  try {
    const { cfHandle, cfSince, synced = [] } = await chrome.storage.local.get(["cfHandle", "cfSince", "synced"]);
    if (!cfHandle) return;

    const res = await fetch(`/api/user.status?handle=${encodeURIComponent(cfHandle)}&from=1&count=20`);
    const data = await res.json();
    if (data.status !== "OK") return;

    const done = new Set(synced);
    const fresh = data.result
      .filter((s) => s.verdict === "OK" && s.contestId && s.creationTimeSeconds >= cfSince && !done.has(`cf:${s.id}`))
      .reverse(); // oldest first

    for (const s of fresh) {
      const area = s.contestId >= 100000 ? "gym" : "contest";
      const page = await (await fetch(`/${area}/${s.contestId}/submission/${s.id}`)).text();
      const code = new DOMParser().parseFromString(page, "text/html").querySelector("#program-source-text")?.textContent;
      if (!code) {
        console.warn("[SolveSync] Could not read submission", s.id, "- are you logged in?");
        continue;
      }
      const { index, name, rating } = s.problem;
      await chrome.runtime.sendMessage({
        type: "push",
        solution: {
          key: `cf:${s.id}`,
          site: "codeforces",
          number: `${s.contestId}${index}`,
          slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
          title: name,
          difficulty: rating ? String(rating) : "",
          language: s.programmingLanguage,
          code: code.replace(/\r\n/g, "\n"),
          url: `https://codeforces.com/${area}/${s.contestId}/problem/${index}`,
        },
      });
      await new Promise((r) => setTimeout(r, 2000)); // be gentle with Codeforces
    }
  } catch (e) {
    console.error("[SolveSync]", e);
  } finally {
    busy = false;
  }
}

check();
setInterval(check, POLL_MS);
