# Ridgefolk handoff · 1 January 2027

The full-stack demo is implemented. The local release candidate passed the clean suite. The protected [Vercel preview](https://ridgefolk-4m2vn0phn-vigneshs-projects-1015dbfe.vercel.app/) reads the dedicated Neon database. See TEST_REPORT.md for the scope of verification.

| Resource | State |
|---|---|
| Local Git | Stable main, tagged history and a bundle for restoration |
| Vercel | Project ridgefolk, protected preview, app source revision b98f27e. Preview variables only |
| Neon | Project empty-moon-64713111, preview branch, database ridgefolk, 50 products and 180 orders |
| GitHub | [Private repository](https://github.com/Vignesh4050/ridgefolk). The bundle preserves the original local implementation history. GitHub uses a separate initial import commit |
| Production | No active production release. One initial deployment canceled |
| Additional draft | An empty private fallback storefront was reserved in ChatGPT Sites while connections became available. It is unpublished and is not needed for the working preview |

## Continue from here

1. Run the launcher in README.md. Use local private credentials for operator and recruiter demonstrations.
2. For ongoing changes, clone the private GitHub repository. Test pull-request CI within the available allowance. Check preview protection before enabling any automatic production release.
3. Verify protected preview sign-in and write flows with synthetic users. Check the exact deployment URL as the allowed origin.
4. Keep public launch and real payments disabled. Review docs/SECURITY.md before broadening the audience.
5. Use the SQL checks in docs/ANALYTICS.md before and after changes. Do not rerun the historical fixture in an occupied non-demo database.
