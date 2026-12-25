# THE INNER CIRCLE

Private membership platform for a small invited society. Built with Next.js 16, TypeScript, Tailwind CSS v4, Supabase Auth, PostgreSQL, Realtime and private Storage.

## Repository and services

- GitHub repository: `lilnuma/-inner-circle` (public)
- Working branch: `build/foundation`
- Vercel project: `inner-circle`
- Supabase project: `lzvssbdbpisngvajimyb` in organization `fitsumawit tebeb`, Free plan, `eu-west-1`.
- Edge Function: `inner-circle-api` (public proposal submission + leader-authenticated operations).

## Implemented

- Gothic public landing page, limited public proposal form and member login.
- Server-side session refresh via Next.js proxy and server-side active-membership gate for all headquarters routes.
- Member directory, dossiers, self-editable profile fields, live common-room chat, announcements and private file archives.
- Leader-only admin dashboard for proposals, invitations, member activation/deactivation, dossier edits and audit events.
- Edge Function verifies the bearer token against Supabase Auth and checks active leader membership before privileged actions.
- Public proposals are rate-limited (5 per IP/email fingerprint per hour) and duplicate pending email proposals are rejected.
- Account creation is invitation-only at the database trigger. A new auth.users row must carry a matching, unexpired invitation ID and email.
- Silent rejection: rejected applicants receive no email and no account.
- Invitation acceptance activates a member record only after the invite link is redeemed and a password is set.
- RLS on all exposed tables; service-role key is never used in the browser.
- Private Storage bucket `inner-circle-private`, 10 MB limit and allowlisted MIME types.
- Realtime publication for messages and announcements.

## Important setup still required

1. Add the Vercel production domain to Supabase Auth's allowed redirect URLs and set the Site URL to the deployed public domain.
2. Configure custom SMTP for Supabase Auth if invitations must reach arbitrary applicants. The built-in default mailer may be restricted/rate-limited. No paid email provider has been purchased or configured.
3. Create the leader account through a controlled bootstrap process. Never enable public sign-up or make the first registrant leader. The database invitation-only trigger intentionally blocks ordinary sign-ups.
4. Verify the invitation metadata `inner_circle_invitation_id` is retained by Supabase Auth for the configured invite template.
5. Configure a production domain if desired; the Vercel generated domain is currently used by the Edge Function's redirect/CORS fallback.

## First leader setup

Use `supabase/bootstrap/leader-bootstrap.sql` for the controlled first-leader process. It temporarily allows only one exact email while the project has zero memberships, then promotes that Auth user and removes the allowlist. Do not make the first public registrant leader.

## Local setup

1. Install Node.js 20.9+.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local`.
4. Fill in the dedicated Supabase project URL and publishable key.
5. Run `npm run dev`.

Never commit `.env.local`, service-role keys, database passwords or invitation secrets.

## Security invariants

- Public pages: landing, proposal form, login and invitation acceptance only.
- No public self-registration. The database trigger rejects auth user creation without a matching pending invitation.
- Membership/leader status is stored in database rows, never user-editable metadata.
- Every exposed public table has RLS and explicit least-privilege grants.
- Active membership is required for all private pages, data and storage.
- Leader operations are checked in the Edge Function against the current database membership on every request.
- Deactivation preserves messages, profiles, attachments and audit history.
- Rejections remain silent.
- Service-role key stays in Supabase Edge Function runtime and is never committed or sent to the browser.

## Design system

Near-black, charcoal, oxblood, crimson, restrained antique gold and aged ivory. UnifrakturCook for the wordmark, Cinzel family for navigation, Cormorant Garamond for editorial text. Responsive and reduced-motion aware.
