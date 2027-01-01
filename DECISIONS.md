# Decision log

- Use a single Next.js App Router application with TypeScript, Tailwind and reusable components. A monolith keeps each payment, order and inventory update in one transaction and limits operational cost.
- Use PostgreSQL locally as well as in the target Neon environment. A development-only binary runner makes a local database possible without Docker. Drizzle SQL templates support row locks, CTEs and explicit reporting queries. Versioned SQL is the relational source of truth.
- Choose Better Auth email/password sessions over custom password storage. No outbound email is configured. Invite privileged users only through a local operator command.
- Use a local payment simulator. No external gateway, webhooks exposed to the internet or secrets required from a payment provider. A declined attempt is distinct from an order.
- Only synthetic people and original imagery. No arbitrary uploads or remote image URLs. Local INR demo tax is illustrative.

- Prefer the exact Vercel preview hostname supplied by the platform to trusting incoming Host or forwarding headers. An explicit origin is mandatory for production.
- Use Vercel's direct source-file deployment for the initial preview because GitHub repository creation was unavailable through the connected GitHub interface. The deployment omits fixtures, credentials, CI tests and build artifacts.
- Run operator demos locally and expose only the protected customer preview. The restricted preview database login has no permission to add staff.
- Use signed internal simulation events for deterministic checkout testing. Real settlement, public webhooks, password-reset email and external support delivery remain outside this non-commercial release.
- Implement reusable shadcn-style controls from Radix Slot and class variance utilities, plus native modal dialogs. This keeps the accessible control logic inspectable without requiring a component generator.
