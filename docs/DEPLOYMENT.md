# Deployment and rollback

## Verified environment

[Protected preview](https://ridgefolk-4m2vn0phn-vigneshs-projects-1015dbfe.vercel.app/) · [Vercel project](https://vercel.com/vigneshs-projects-1015dbfe/ridgefolk) · [Neon project](https://console.neon.tech/app/projects/empty-moon-64713111)

The running preview was deployed from the application files in Git commit `b98f27e` using Vercel's source-file API. Subsequent changes add tests and documentation. No production deployment is serving. The original first build was canceled when Vercel assigned it a production target. The second build is a protected Preview. Open its exact deployment URL with the owning Vercel account. Using a different hostname may fail the same-origin check. A preview link alone does not give recruiters access through Vercel.

Neon hosts PostgreSQL 17 in Singapore in the dedicated project `ridgefolk`. The preview branch and database are named `preview` and `ridgefolk` respectively. The owner applied the two migrations and a fresh synthetic fixture. The application connects with the restricted `ridge_app` role and a pooled TLS endpoint. Privileged staff provisioning uses the owner only from trusted maintenance tooling. Vercel and Neon projects are separate from unrelated portfolio work.

## Reproduce a preview on a fresh environment

1. Check the owner's [Vercel Hobby plan](https://vercel.com/docs/plans/hobby) and [Neon Free quota](https://neon.com/pricing) before deployment. Keep this a personal non-commercial demo. At review, Vercel listed 100 GB fast transfer, 4 active CPU hours and 1 million invocations in the included monthly allowance. Neon listed 100 CU-hours monthly, 1 GB of storage and 5 GB egress per free project. Check the actual account and remaining quota before additional work. Never accept an upgrade or charge automatically.
2. Use a new dedicated Neon database and a separate preview branch. For an entirely new installation, create `.env.local` from the example. For setup only, configure DIRECT_URL as the direct owner endpoint and DATABASE_URL as the matching database endpoint. Enable TLS. Supply a cryptographically random secret, for example from `node -p "require('node:crypto').randomBytes(48).toString('hex')"`. Keep values off screen shares and out of source control. Do not prefix secrets with NEXT_PUBLIC.
3. Run `npm ci`, `npm run migrate`, then `npm run seed` once against an empty demonstration database. The migration ledger and fixture marker prevent repeat application. Seed only the demo, never a real shop. The fixture uses a fixed distribution of entities and amounts, relative dates and fresh UUIDs. On the existing project these steps have already been applied.
4. Give a distinct runtime role read and write access to the app schema and sequences. Revoke changes to staff, fixtures and ridge_migrations. Restrict audit to insert and select. Store the pooled runtime URL with SSL verification and BETTER_AUTH_SECRET as sensitive Preview-only Vercel variables. Keep DIRECT_URL, owner credentials, ALLOW_ADMIN and local files out of Vercel. The preview obtains its exact HTTPS origin from VERCEL_URL. An explicit BETTER_AUTH_URL is required for a custom production origin.
5. Use the Next.js framework preset and Node 24. The install and build commands are recorded in vercel.json. The build never applies migrations or seeds. For the existing project, link the repository using Vercel Project Settings → Git after private GitHub creation. Disable production auto-deployments until a separate release decision. Use an isolated branch for subsequent protected previews. Do not create a second Vercel project for this handoff.
6. On first deployment of any brand-new Vercel project, review the [first deployment rule](https://vercel.com/docs/deployments/environments). Vercel assigns the initial build to production, even if preview was requested. Avoid starting a fresh project's production release without approval. The canceled first build counted on this project.
7. Check the deployment state and open the page. Verify the 50-product catalogue, protected unauthenticated responses, registration and simulated checkout with synthetic information. Use Vercel runtime logs for errors and Neon monitoring for compute, storage and slow queries. A successful build alone does not prove that database access works.

## GitHub and CI

Use the private [GitHub repository](https://github.com/Vignesh4050/ridgefolk) for future work. Authenticate with the owning GitHub account, then run the following from a new directory.

```powershell
git clone https://github.com/Vignesh4050/ridgefolk.git
cd ridgefolk
npm.cmd ci
npm.cmd run local
```

The ZIP also contains an independent Git bundle preserving the original local development sequence. To inspect it offline, run `git clone --origin bundle --branch main .\Ridgefolk.bundle Ridgefolk-history` from the directory containing that bundle. This history predates the GitHub import. Do not force-push it over the hosted repository.

The supplied GitHub Actions workflow is configured for pull requests to main and manual dispatch. Review the account's [included Actions allowance](https://docs.github.com/en/billing/concepts/product-billing/github-actions) and set a zero-spend cap before enabling additional automation. The first preview used a source-file upload. The preview and the repository can be used independently. Before enabling automatic deliveries in Vercel, check Git permissions and production branch rules. Never put a GitHub token in this code.

## Operations

- To provision a read-only recruiter in a dedicated environment, use `npm run access -- recruiter` from a trusted maintenance checkout with direct owner access and a configured auth origin and secret. This generates a random identity and writes its credentials under ignored .local. Only use `npm run access -- admin` in an isolated local environment with ALLOW_ADMIN=1. Never send administrator credentials to a recruiter.
- Disable access by removing the staff role and invalidating the corresponding sessions from the trusted database console. Disable the credential login if the identity should have no further access. Review audit and stock movements before changing product or order state.
- Roll back code by deploying the last verified commit to another protected preview. Use a new Neon branch for restoration and reconciliation before switching connections. Do not reset a production database or run destructive tests. No production release is authorized or configured.
- Password reset requires an approved email delivery service. Keep the simulator active. Real payment credentials and public launch are outside this release.
