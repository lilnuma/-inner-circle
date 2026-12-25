# The Inner Circle

Private membership platform for a small invited society. Built with Next.js 16, TypeScript, Tailwind CSS v4, Supabase Auth, PostgreSQL, Realtime, and private Storage.

## Project status

- Public Gothic landing page scaffold committed on `build/foundation`.
- Supabase project: `lzvssbdbpisngvajimyb` (organization `fitsumawit tebeb`, Free plan, eu-west-1).
- Core database schema, RLS policies, private Storage bucket and Realtime publication configured in Supabase.
- No leader account has been bootstrapped; no public signup is enabled.
- Application submission UI/API, invitation delivery, login, headquarters and admin UI are still being implemented.

## Local setup

1. Install Node.js 20.9+.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local`.
4. Fill the Supabase URL and publishable key from the dedicated project.
5. Run `npm run dev`.

Never commit `.env.local`, service-role keys, database passwords, or invitation secrets.

## Security invariants

- No public self-registration.
- Applications are the only intended unauthenticated write path.
- Membership and leader status are stored in database rows, never user-editable metadata.
- Every exposed application table has RLS and explicit least-privilege grants.
- Only active members can access private content; leader operations require active leader membership.
- Supabase Storage bucket `inner-circle-private` is private and limited to 10 MB.
- The first leader must be provisioned manually by a trusted project owner through the Supabase SQL editor after the intended Auth user exists. Never make the first registrant leader.
- Rejection remains silent; accepted invitation delivery must be retryable and idempotent.

## Database migrations

The migrations in `supabase/migrations` mirror the core schema and storage/realtime setup already applied to the dedicated Supabase project. Review migration history before applying to another environment.

## Design

Near-black, charcoal, oxblood, crimson, restrained antique gold and aged ivory. UnifrakturCook for the wordmark, Cinzel family for navigation, Cormorant Garamond for editorial text. Responsive, readable and reduced-motion aware.
