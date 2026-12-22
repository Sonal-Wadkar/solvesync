const QUERY = `query submissionDetails($submissionId: Int!) {
  submissionDetails(submissionId: $submissionId) {
    code
    lang { name }
    question { titleSlug }
  }
}`;

const QUESTION = `query q($titleSlug: String!) {
  question(titleSlug: $titleSlug) { questionFrontendId title difficulty }
}`;

async function graphql(query, variables) {
  const csrf = document.cookie.match(/csrftoken=([^;]+)/)?.[1] ?? "";
  const res = await fetch("/graphql/", {
    method: "POST",
    headers: { "content-type": "application/json", "x-csrftoken": csrf },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) throw new Error(`LeetCode returned ${res.status}`);
  return (await res.json()).data;
}

async function sync(submissionId) {
  let details = null;
  // Details can lag a moment behind the verdict.
  for (let attempt = 0; attempt < 5 && !details?.code; attempt++) {
    await new Promise((r) => setTimeout(r, 1500));
    details = (await graphql(QUERY, { submissionId: Number(submissionId) }))?.submissionDetails;
  }
  if (!details?.code) throw new Error("Could not read the submitted code");

  const slug = details.question.titleSlug;
  const { question } = await graphql(QUESTION, { titleSlug: slug });

  chrome.runtime.sendMessage({
    type: "push",
    solution: {
      key: `lc:${submissionId}`,
      site: "leetcode",
      number: question.questionFrontendId.padStart(4, "0"),
      slug,
      title: question.title,
      difficulty: question.difficulty,
      language: details.lang.name,
      code: details.code,
      url: `https://leetcode.com/problems/${slug}/`,
    },
  });
}

window.addEventListener("message", (event) => {
  if (event.source !== window || event.data?.source !== "solvesync") return;
  if (!/^\d+$/.test(event.data.submissionId)) return;
  sync(event.data.submissionId).catch((e) => console.error("[SolveSync]", e));
});
