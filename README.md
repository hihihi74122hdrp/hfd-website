# HFD Website

Community web app for the **Hamburg Fire Department (HFD)** roleplay faction on the **Hamburg Driving Roleplay (HDRP)** Discord server.

Members sign in with Discord and see the HFD staff roster, profiles, applications and punishments. Admins manage everything from a permission-based dashboard.

## Features

- **Discord login** via NextAuth (Discord OAuth); ranks and roles are read live from the Discord server through a bot.
- **Employee roster** with ranks and on-duty status.
- **Member profiles** (`/profile/[id]`) showing rank and details.
- **Applications**: members submit applications, staff review them (`/applications`).
- **Punishments overview** (`/punishments`).
- **Admin dashboard** (`/admin`) with granular permissions (view users, edit permissions, site texts, Discord message layouts). Holders of the top HFD leadership roles ("HFD Chiefs") always have full access.
- **GDPR-friendly password gate** (`/gate`): no external requests or data processing happen before a visitor enters the site password. Verified server-side with a signed HMAC cookie.
- Imprint and privacy pages (`/imprint`, `/privacy`).

## Tech stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, NextAuth, Supabase, Framer Motion, lucide-react. Deployed on Vercel.

## Getting started

```bash
npm install
# create .env.local with the variables below
npm run dev
```

Then open http://localhost:3000.

### Environment variables

| Variable | Purpose |
| --- | --- |
| `SITE_PASSWORD` | Password for the site-wide gate |
| `NEXTAUTH_SECRET` | NextAuth session secret |
| `DISCORD_CLIENT_ID` / `DISCORD_CLIENT_SECRET` | Discord OAuth app |
| `DISCORD_BOT_TOKEN` | Bot used to read guild roles and members |
| `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase project |

Guild, role and channel IDs are configured in `app/lib/constants.ts` and the related pages. Change them to use the app for your own server.

## Development notes

Large parts of this project were built together with Claude; see `CLAUDE.md` and `Changelog.md` for the session-by-session history.

## License

MIT, see [LICENSE](LICENSE).
