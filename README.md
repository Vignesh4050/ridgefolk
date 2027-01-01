# Ridgefolk

An outdoor gear shop built with Next.js App Router, TypeScript, Tailwind CSS, accessible React components, Better Auth, Drizzle SQL and PostgreSQL. The test store has 50 products in eight categories, 130 variants, 36 fictional customers, 180 historical orders and 152 approved reviews. All payment and delivery activity is simulated.

[Open the protected Vercel preview](https://ridgefolk-4m2vn0phn-vigneshs-projects-1015dbfe.vercel.app/) · [Private GitHub repository](https://github.com/Vignesh4050/ridgefolk) · [Acceptance results](TEST_REPORT.md) · [Deployment guide](docs/DEPLOYMENT.md)

![Ridgefolk store on desktop](docs/screens/home.png)

## Start locally on Windows

Install Node.js 24 with npm and extract the project to a short local path such as `C:\Projects\Ridgefolk`. Open that folder in VS Code. Use a regular, non-administrator PowerShell terminal. The folder must contain package.json.

```powershell
npm.cmd ci
npm.cmd run local
```

Open [http://localhost:3000](http://localhost:3000). The local launcher creates a password-protected PostgreSQL 17 cluster on loopback port 54491, migrates it and loads the fixture once. It generates a separate authentication secret and private staff sign-ins. It never uses the credentials for another project. Your installed PostgreSQL service can stay on 5432. A live database connection and a cloud account are unnecessary for this launcher. Package installation needs internet access.

On macOS or Linux, use `npm ci` and `npm run local` as a normal user. Stop the launcher with Ctrl+C. Restart with the same command to retain data. Do not move the generated database between operating systems. If port 3000 is occupied, stop the other local development server before starting.

## Try the three roles

| Role | Access |
|---|---|
| Shopper | Create an account at /register. Use a fictional email, a unique password of at least 10 characters and fictional address details. |
| Recruiter | After the first local launch, open the generated `.local/recruiter-*.txt` privately in VS Code. Use the two lines as email and password, then choose Staff dashboard. This role has aggregate analytics and CSV access. |
| Operator | The generated `.local/admin-*.txt` works in the isolated local shop. It provides catalogue, stock, group, order, coupon, review and customer management. Keep this file private. |

Use separate browser profiles for parallel roles. Staff accounts are local to the demo database. They will not work on the hosted preview. The preview is protected by Vercel and has no operator access enabled.

1. Search for Passage Trek Pack. Choose 60 L, save it and add it to the bag.
2. Go to checkout. Use `TRAIL10` for 10% off. The alternative `CAMP15` needs ₹6,000 before discounts. Standard shipping costs ₹99 below ₹2,999 and is free otherwise. Express costs ₹249. Tax is an illustrative 5% after discounts.
3. Choose Declined payment, then retry with Successful payment. Confirm there is one order and download the demo PDF.
4. File a cancellation. In a local operator session, search Orders by order number and approve it. For a return, move another order through packed, shipped and delivered first.
5. Open Insights in the recruiter session. Compare the month and inventory with the order record and export CSV.

## Checks

Stop the demo first so port 3000 is free. In PowerShell, run the commands below. The acceptance runner uses a separate temporary PostgreSQL cluster on 54492 and regenerates the six screenshots with synthetic data.

```powershell
npx.cmd playwright install chromium
npm.cmd run local -- --test
```

Use `npm run local -- --test --unit` for the PostgreSQL tests alone. The launcher supports `CHROMIUM_PATH` for an existing Chromium binary. For external PostgreSQL, configure a dedicated database in `.env.local` using `.env.example` and follow the deployment guide. Do not use `npm run local` to access a hosted project.

## Project map

- [Product requirements and interaction design](docs/PRODUCT.md)
- [Architecture and ER diagrams](docs/ARCHITECTURE.md)
- [Setup and hosting](docs/DEPLOYMENT.md)
- [Endpoints and examples](docs/API.md)
- [Analytics formulas and independent queries](docs/ANALYTICS.md)
- [Verification and security limitations](docs/SECURITY.md)
- [LinkedIn, portfolio and résumé copy](docs/PORTFOLIO.md)
- [Continuation notes](PROJECT_STATE.md) and [engineering decisions](DECISIONS.md)

The application lives under `app`, `components` and `lib`. SQL migrations, seed logic and staff provisioning live under `db`. The repository contains a lockfile, automated tests, CI workflow, deployment configuration and local imagery. The original generated assets comprise three campaign photographs and 48 catalogue images. Two additional kits combine existing product photos. Fonts are bundled through Fontsource. Lucide supplies UI icons.

![Product details](docs/screens/product.png)
![Reporting view with isolated test records](docs/screens/insights.png)

