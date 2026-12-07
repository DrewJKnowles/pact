# Pact

A private goal and accountability ledger for Drew Knowles and Kareem.

The current pact: each of them makes **$300,000**. When both have hit it, Drew buys Kareem a **$15,000 Rolex** and Kareem buys Drew a **$15,000 Rolex**. The goal after that is Porsches. Each week they log what they earned, what they did, what blocked them, and what they are committing to next. The goal unlocks only when **both** bars fill.

There is no signup and no email. The only accounts are Drew and Kareem. They sign in with a name and a password. Passwords are hashed with scrypt and a pepper (`AUTH_SECRET`). The session is an httpOnly cookie.

## Run it locally

You need Node.js 22+ and Postgres.

```bash
cp .env.example .env.local
```

Create a database and put its URL in `.env.local`:

```bash
# example, if you have a local Postgres role
createdb pact
```

```
DATABASE_URL=postgres://pact:pact@127.0.0.1:5432/pact
AUTH_SECRET=  # openssl rand -base64 32
DREW_PASSWORD=
KAREEM_PASSWORD=
APP_TIMEZONE=America/New_York
```

Set both passwords (10 characters or more) before the first seed, or set them after with the password command. Generate `AUTH_SECRET` once and leave it. Changing it later makes every stored password fail until you set them again.

```bash
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

Open [http://127.0.0.1:3847](http://127.0.0.1:3847). Sign in as **Drew** or **Kareem** (or the display name, once you change it).

The seed creates the two people and two goals. It does **not** create check-ins.

### Set or change a password

Either put `DREW_PASSWORD` and `KAREEM_PASSWORD` in the environment and run `npm run db:seed` again (only a variable that is set overwrites that password), or:

```bash
npm run password -- Drew 'a long password'
npm run password -- Kareem 'a different long password'
```

The name matches the login name or the display name. After a profile rename, `Drew` still works because the login name stays `drew`.

You can also change your own password from the profile page once you are signed in.

### Local sample weeks

`npm run db:sample` writes six weeks of check-ins into a **localhost** database so the dashboard, chart, and streaks are visible. It refuses any other database. Set `ALLOW_SAMPLE_DATA=1` for that command:

```bash
ALLOW_SAMPLE_DATA=1 npm run db:sample
```

Do not run it against Neon or production. To get back to an empty log, drop the local database, then `npm run db:migrate` and `npm run db:seed`.

Without `BLOB_READ_WRITE_TOKEN`, uploaded images are stored in `data/uploads` (gitignored). The seeded vision drawings live in `assets/vision` and are served only to a signed-in session.

## Deploy on Vercel

The app is a Next.js App Router project. The build does not need the database to be migrated first. The first request does.

1. Push this repo and import it as a Vercel project (Framework preset: Next.js). Leave the build command as `npm run build`.

2. **Postgres.** In the Vercel dashboard, open Storage → Marketplace → **Neon**, or from a linked checkout run `vercel integration add neon`. Use the **pooled** connection string (the host contains `-pooler`) as `DATABASE_URL`. The app uses `@neondatabase/serverless` over HTTP when the host is Neon, and `pg` for local Postgres. Migrations use `pg` against the same URL, which is why it should be the pooled string.

3. **Blob.** Create a **private** Blob store and connect it to the project so `BLOB_READ_WRITE_TOKEN` is set. Goal photos and avatars are uploaded with `access: "private"` and only streamed back through `/api/media/[id]` after a session check. If the token is missing, uploads stay on local disk, which does not persist on Vercel.

4. **Environment variables** (Production, and Preview if you use it):

   | Name | Required | Notes |
   | --- | --- | --- |
   | `DATABASE_URL` | yes | Pooled Neon URL. Often set by the Marketplace install. |
   | `AUTH_SECRET` | yes | `openssl rand -base64 32`. Set before seeding passwords. Do not rotate it casually. |
   | `DREW_PASSWORD` | for first seed | At least 10 characters. Or omit and use the password script. |
   | `KAREEM_PASSWORD` | for first seed | Same. |
   | `APP_TIMEZONE` | no | Defaults to `America/New_York`. Weeks start on Monday in this zone. |
   | `BLOB_READ_WRITE_TOKEN` | yes, for uploads | From the private Blob store. |

   Do not set `BETTER_AUTH_URL` or an email provider. There is no email login.

   Preview deployments should get their own `DATABASE_URL` if you don't want them writing the production log. `AUTH_SECRET` can be shared or separate; passwords only match the secret they were hashed with.

5. Deploy once so the project exists, then from your machine (with `.env.local` pointing at the **Neon** URL, not localhost):

   ```bash
   npm run db:migrate
   npm run db:seed
   ```

   If you left the password variables empty, set them against that same URL:

   ```bash
   npm run password -- Drew '...'
   npm run password -- Kareem '...'
   ```

6. Open the production URL. Sign in as Drew or Kareem. Replace the line drawings on each goal with the real watch and car photos. Avatars are on the profile page.

Kareem's email is not needed. Nothing else is waiting on a third party except the Neon database, the Blob store, and the two passwords Drew chooses.

## What the seed contains

- **Drew Knowles**, login name `drew`
- **Kareem**, login name `kareem`
- **Goal 1 — The Rolex Swap** (active): $300,000 each, reward a $15,000 Rolex each. The start date is the day you seed, and the pace line assumes one year unless you change the target date.
- **Goal 2 — Porsches** (upcoming): reward a Porsche each. The dollar target is blank until you set it.

Only one goal can be active. Marking the active goal achieved can start the next one.

## Tests

```bash
npm test
```

Covers progress percent, the rule that the goal unlocks only when both people hit the target, the pace line, streaks (including a week that is still open), lockout, and week boundaries in `America/New_York`.
