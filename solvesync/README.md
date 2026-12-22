# SolveSync

Pushes accepted LeetCode and Codeforces solutions to one GitHub repo.

## Setup
1. Create a GitHub repo, for example `dsa-solutions`, and tick "Add a README".
2. GitHub > Settings > Developer settings > Personal access tokens > Fine-grained tokens > Generate.
   - Repository access: only that repo
   - Permissions: Contents = Read and write
3. In Chrome open `chrome://extensions`, turn on Developer mode, click "Load unpacked", pick this folder.
4. Click the SolveSync icon, enter the repo, token and Codeforces handle, then "Save and test".
5. Refresh any open LeetCode or Codeforces tabs.

## Behaviour
- LeetCode: pushes as soon as a Submit is Accepted.
- Codeforces: checks every 15 s while a codeforces.com tab is visible. If you closed it,
  the solve is picked up next visit (looks at your latest 20 submissions).
- Files: `leetcode/0001-two-sum/solution.py`, `codeforces/4A-watermelon/solution.cpp`
- Badge: OK = pushed, ERR = hover the icon to see why.

## Notes
- The token is stored unencrypted in Chrome's local extension storage. Never commit it, and
  keep it limited to the one repo.
- LeetCode's internal endpoints are undocumented and can change.
- Only leetcode.com is covered, not leetcode.cn.
