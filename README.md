# Merry Match

A mobile-first Secret Santa for friends celebrating from afar. The app uses Next.js App Router, TypeScript, Tailwind CSS, Supabase Postgres and Resend. Supabase service-role access is server-only; public pages never connect directly to the database.

## What it does

- Hosts create a group, optionally join it, and receive a shareable join link.
- Friends join with their name, email and optional wishlist, then receive a private participant link by email.
- Hosts manage group details and participants through a separate private management link.
- A host manually draws names once at least three people have joined. The draw is created in one Postgres transaction and each participant gets a fresh private link.
- Participants see only their own recipient and that recipient's wishlist. The host dashboard never receives assignments.
- Links are random, stored as SHA-256 hashes, and participant links rotate when resent.

## Local setup

### 1. Create Supabase tables and functions

1. Create a Supabase project.
2. In the Supabase dashboard, open **SQL Editor**, create a query, paste in [`supabase/schema.sql`](./supabase/schema.sql), and run it.
3. Open **Project Settings → API** and copy the project URL and the `service_role` secret key. The service-role key bypasses Row Level Security: keep it private, and never put it in a `NEXT_PUBLIC_` variable.

The schema enables RLS on every application table and grants no access to anonymous or authenticated browser roles. Server routes use the service-role key; do not add public RLS policies.

### 2. Configure email with Resend

1. Create a Resend account and an API key.
2. Add a domain you control in Resend.
3. Add the DNS records Resend provides (including its DKIM and SPF records), then wait until the domain is verified.
4. Choose a sender address on that verified domain, such as `santa@mail.example.com`.

Resend's unverified/test sender is restricted to test recipients. To send invitations and match notifications to other people, verify your sending domain and use an address on that domain in `EMAIL_FROM`. Configure the domain's DNS and any existing SPF record carefully so the records follow Resend's current instructions.

### 3. Add environment variables

Copy [`.env.example`](./.env.example) to `.env.local` and fill in:

```env
NEXT_PUBLIC_APP_URL=http://localhost:3000
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
RESEND_API_KEY=re_your_api_key
EMAIL_FROM="Merry Match <santa@mail.example.com>"
```

`NEXT_PUBLIC_APP_URL` is used to generate invitation links. It should be your public HTTPS app URL in production. `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, and `EMAIL_FROM` are server configuration; do not expose service credentials in client code or commit `.env.local`.

### 4. Run and test

```powershell
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Automated draw, privacy, and embedded-Postgres schema tests run with:

```powershell
npm test
npm run lint
npm run build
```

The tests use an embedded PostgreSQL engine and do not require a live Supabase account. Email delivery and the hosted Supabase project still need to be configured to test real invitations end-to-end.

## Deploy

1. Push the project to a Git provider and import it into Vercel (or another Next.js App Router host).
2. Add the same environment variables in the deployment's server environment. Set `NEXT_PUBLIC_APP_URL` to the final HTTPS origin; set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, and `EMAIL_FROM` as server variables.
3. Run `supabase/schema.sql` against the production Supabase project before opening the app.
4. Verify the Resend sending domain and sender address, then deploy. Send a test invitation and confirm that it reaches an address other than the Resend account owner.

The draw date is informational only. The host chooses when to draw. Failed match emails do not undo a draw; the host can resend a participant's private link from the dashboard.

## Security notes

- The application has no browser-side Supabase client. All database reads and writes are in server routes or server components.
- Assignment rows are inaccessible to `anon` and `authenticated` roles. Only the server service role can query them, and participant page reads are scoped to the participant's token hash and giver ID.
- A draw transaction locks the group row, rejects a completed draw, validates the one-to-one pairing and replaces participant token hashes atomically.
- Duplicate email attempts return the same public response as a successful join attempt so the join page does not disclose membership.
- Rate limits are stored in Postgres and keyed by hashes of the operation and requester address.
- Anyone holding a private management link can manage that group. Anyone holding a participant link can view that participant's private gift page; share each link only with its intended person.
- Deleting a group cascades to its participants and assignments.
