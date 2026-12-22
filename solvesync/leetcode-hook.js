// Runs inside the LeetCode page. Watches the verdict polling requests.
(() => {
  // Submit polls /v2/check/; the older /check/ form is kept too. "Run" ids are not numeric.
  const CHECK = /\/submissions\/detail\/(\d+)\/(?:v2\/)?check/;
  const seen = new Set();

  function report(url, data) {
    const match = CHECK.exec(url);
    if (!match || data?.state !== "SUCCESS" || data.status_msg !== "Accepted") return;
    if (seen.has(match[1])) return;
    seen.add(match[1]);
    console.log("[SolveSync] Accepted submission", match[1]);
    window.postMessage({ source: "solvesync", submissionId: match[1] }, location.origin);
  }

  const originalFetch = window.fetch;
  window.fetch = async function (...args) {
    const response = await originalFetch.apply(this, args);
    const url = String(args[0]?.url ?? args[0]);
    if (CHECK.test(url)) response.clone().json().then((d) => report(url, d)).catch(() => {});
    return response;
  };

  const originalOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method, url, ...rest) {
    if (CHECK.test(String(url))) {
      this.addEventListener("load", () => {
        try {
          const data = this.responseType === "json" ? this.response : JSON.parse(this.responseText);
          report(String(url), data);
        } catch {}
      });
    }
    return originalOpen.call(this, method, url, ...rest);
  };
})();
