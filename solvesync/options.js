const fields = ["repo", "token", "cfHandle"];
const $ = (id) => document.getElementById(id);

chrome.storage.local.get(fields).then((saved) => fields.forEach((f) => ($(f).value = saved[f] ?? "")));

$("save").addEventListener("click", async () => {
  const values = Object.fromEntries(fields.map((f) => [f, $(f).value.trim()]));
  values.repo = values.repo.replace(/^https:\/\/github\.com\//, "").replace(/\.git$|\/$/g, "");

  // Only Codeforces solves made after this moment are pushed (no bulk dump of old ones).
  const { cfSince } = await chrome.storage.local.get("cfSince");
  await chrome.storage.local.set({ ...values, cfSince: cfSince ?? Math.floor(Date.now() / 1000) });

  const res = await fetch(`https://api.github.com/repos/${values.repo}`, {
    headers: { Authorization: `Bearer ${values.token}` },
  });
  $("status").textContent = res.ok
    ? "Saved. The repo is reachable."
    : `Saved, but GitHub returned ${res.status}. Check the repo name and token.`;
});
