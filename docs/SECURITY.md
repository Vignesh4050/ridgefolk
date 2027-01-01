# Security verification and limits

## Checked boundaries

- Better Auth stores credential hashes and issues cookie sessions. Public auth handlers accept only registration, sign-in and sign-out. The current session and a server-side staff lookup determine privileges. The HTTP response body omits session tokens. HTTPS sets secure cookies. The loopback development origin uses HTTP.
- Incoming JSON writes require a matching origin, a JSON content type, a bounded body and action-specific Zod schemas. Email, account and operation limits use PostgreSQL. No cross-origin credential sharing is configured.
- Drizzle binds values to SQL parameters. The only variable table selection passes a two-value enum. React renders text, image references use bounded numeric IDs and no arbitrary files are accepted. The proxy sets a request-specific script nonce. Inline styles support report bars and UI layout. Framing, referrers and permissions are restricted.
- The service derives amounts from locked rows. Stock constraints and guarded decrements prevent negative inventory. Stale edits check a previous stock count. An internal HMAC event verifies the simulator payload. No external payment webhook exists. Connecting a real provider would require authenticating its raw callbacks, persisting provider event IDs and reconciling delayed settlement.
- Customer records and invoice reads use the session owner. A second purchaser cannot inspect another invoice or request a cancellation. Recruiters can read aggregates and export CSV. They cannot write to the store or read management records. Admin actions also require the server's private-mode switch and create audit rows.
- The Neon preview uses a separate application role. The role cannot insert staff records. Schema maintenance remains with the owner. Vercel stores the two approved sensitive values at Preview scope. No production credentials were created. Access protection is enabled on the preview.
- The automated checks include forged simulator signatures, untrusted origins, edited client amounts, invalid quantities, duplicate attempts, ownership, export permissions and concurrent inventory. The live protected checks used read-only GETs. See TEST_REPORT.md for the exact boundary.

## Operational limits

This project is a synthetic demonstration. Do not enter real names, shipping details, passwords reused elsewhere or payment information. Email verification, inbox delivery and password recovery are intentionally unavailable. Admin accounts belong only on isolated local installations. Keep files under `.local` private and outside synced public folders. Runtime logs should record action, status, duration and error category only. No external observability service is enabled.

Before commercial use, add verified email delivery, MFA for staff, a privacy retention schedule, production tax and shipping rules, a real gateway contract, monitored backups and restoration exercises, abuse controls at the network edge, independent security review and accessibility testing with assistive technology. The review here is functional and defensive. It provides no assurance of regulatory compliance.

## Incident handling

Remove compromised access at the hosting provider. Rotate database credentials and authentication secrets through provider controls, invalidate affected sessions and redeploy only to the intended environment. Check staff and audit records for unexpected changes. Restore a separate branch for investigation before any destructive action. Do not post credentials in issues, reports or chat.
