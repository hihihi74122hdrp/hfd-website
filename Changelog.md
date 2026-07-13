# Changelog

## [2026-07-13] (Session 10)
- **Add GDPR-compliant password gate page**: Every visitor must now enter a site-wide password before accessing any page. This is needed for German imprint law compliance — no data processing or external requests happen until the password is entered.
  - A new `/gate` route renders a minimal, fully self-contained password page (dark theme, glassmorphic card, red accents) with zero external resources — no CDN fonts, no external images, no analytics, no tracking scripts.
  - **Server-side password verification**: The password is never exposed to the client. An API route (`/api/gate/verify`) compares the submitted password against the `SITE_PASSWORD` environment variable and sets a signed HMAC cookie (`site_gate`, httpOnly, session lifetime) on success.
  - **Proxy & Client-side session enforcement**: A Next.js proxy (`proxy.ts`) intercepts all requests and redirects to `/gate` if the `site_gate` cookie is missing or has an invalid HMAC signature. To circumvent modern browser settings (like "Continue where you left off" which prevent session cookies from deleting when closing the browser/tabs), a client-side **`GateKeeper`** component checks `sessionStorage` on page loads. It uses a **`BroadcastChannel`** to synchronize session state across multiple open tabs. If a new tab is opened, it queries other open tabs to inherit the unlocked state. If no other tabs are open and the session is fresh (no responses within 150ms), it calls the `/api/gate/clear` API route to delete the `site_gate` cookie and forces the redirect back to `/gate`.
  - **Conditional root layout**: The root layout (`app/layout.tsx`) detects the gate page via a custom header and skips Navbar, Providers, and `getServerSession` entirely, ensuring no external API calls (Discord, Supabase, Imgur) are made on the gate page.
  - After entering the correct password, users are redirected to `/` — which shows the Discord login page (if not logged in) or the Employee Roster (if already logged in).
  - New environment variable: `SITE_PASSWORD` (in `.env.local` locally; Vercel Environment Variable in production).
  - Affected files: [proxy.ts](file:///c:/Users/Jonas/hfd-website/proxy.ts) (new), [app/gate/page.tsx](file:///c:/Users/Jonas/hfd-website/app/gate/page.tsx) (new), [app/gate/GateClient.tsx](file:///c:/Users/Jonas/hfd-website/app/gate/GateClient.tsx) (new), [app/gate/gate.css](file:///c:/Users/Jonas/hfd-website/app/gate/gate.css) (new), [app/gate/layout.tsx](file:///c:/Users/Jonas/hfd-website/app/gate/layout.tsx) (new), [app/api/gate/verify/route.ts](file:///c:/Users/Jonas/hfd-website/app/api/gate/verify/route.ts) (new), [app/api/gate/clear/route.ts](file:///c:/Users/Jonas/hfd-website/app/api/gate/clear/route.ts) (new), [app/components/GateKeeper.tsx](file:///c:/Users/Jonas/hfd-website/app/components/GateKeeper.tsx) (new), [app/layout.tsx](file:///c:/Users/Jonas/hfd-website/app/layout.tsx), [.env.local](file:///c:/Users/Jonas/hfd-website/.env.local)

## [2026-07-04] (Session 9)
- **Investigated "Guest" rank showing for Feuerwehrmannanwärter profiles**: Checked the rank list that drives the profile page's displayed rank (`RANK_CONFIG` in `app/profile/[id]/page.tsx`). It already contained the correct entry (`1307332536783081552` / `HFD | Feuerwehrmannanwärter` / `#570909`), matching the Employee Roster's list exactly — so no rank was actually missing from that list.
  - Since the list was already correct, the "Guest" fallback must come from the live Discord role lookup failing at runtime rather than a missing config entry. That lookup was wrapped in a silent `catch (e) {}`, so a failure (e.g. a Discord API hiccup) would never show up anywhere. Added proper error logging there so any future occurrence will actually appear in the server console with the failing user's ID, instead of failing invisibly.
  - Affected file: [app/profile/[id]/page.tsx](file:///c:/Users/Jonas/hfd-website/app/profile/%5Bid%5D/page.tsx)

## [2026-07-04] (Session 8)
- **Fix TypeScript errors from Session 7**: The `session.user.isTopManagement` field added to the NextAuth session wasn't declared in the project's type augmentation file, causing `Property 'isTopManagement' does not exist...` errors in `app/page.tsx`, `app/components/Navbar.tsx`, and `app/profile/[id]/page.tsx`. Added `isTopManagement: boolean;` to the `Session.user` type.
  - Affected file: [types/next-auth.d.ts](file:///c:/Users/Jonas/hfd-website/types/next-auth.d.ts)
- **Rename "Top Management" → "HFD Chiefs"**: Updated the user-facing badge/label in the admin Users tab and related code comments to use "HFD Chiefs" instead of "Top Management". (Internal variable/prop names like `isTopManagement` and `topManagementIds` were left as-is since they're not user-facing — only the displayed text and comments changed.)
  - Affected files: [app/admin/AdminClient.tsx](file:///c:/Users/Jonas/hfd-website/app/admin/AdminClient.tsx), [app/lib/constants.ts](file:///c:/Users/Jonas/hfd-website/app/lib/constants.ts), [app/api/auth/[...nextauth]/route.ts](file:///c:/Users/Jonas/hfd-website/app/api/auth/%5B...nextauth%5D/route.ts), [app/admin/page.tsx](file:///c:/Users/Jonas/hfd-website/app/admin/page.tsx)
- **Fix "You" label in Users tab**: The current viewer's row previously just showed the word "You" instead of their username. Now it always shows the username/ID like every other row, with tag(s) appended in parentheses afterward — e.g. `SomeUser (You)`, `SomeUser (HFD Chiefs)`, or `SomeUser (You, HFD Chiefs)` if both apply.
  - Affected file: [app/admin/AdminClient.tsx](file:///c:/Users/Jonas/hfd-website/app/admin/AdminClient.tsx)

## [2026-07-04] (Session 7)
- **Replace hardcoded "Owner" with role-based "Top Management"**: Removed the single hardcoded `OWNER_ID` concept entirely. Instead, anyone currently holding the Discord role **Oberbranddirektor** (`1054413844342120569`) or **Leitender Branddirektor** (`1093641843255816283`) automatically gets every permission across the whole site, and their permissions can no longer be edited by anyone (including themselves) via the Users tab.
  - This status (`isTopManagement`) is now computed once, centrally, in the NextAuth `jwt`/`session` callbacks by checking the user's live Discord roles at sign-in, and is exposed on the session object everywhere (`session.user.isTopManagement`) — in server components (`getServerSession`), the client-side `useSession()` hook, and any `session` object passed down to client components.
  - **Important**: because this is only computed at sign-in, anyone who should now be Top Management (or should lose it) needs to **log out and log back in** for the change to apply — including you.
  - New shared constant: [app/lib/constants.ts](file:///c:/Users/Jonas/hfd-website/app/lib/constants.ts) (`TOP_MANAGEMENT_ROLE_IDS`), imported by the auth route and the admin dashboard.
  - Affected files: [app/api/auth/[...nextauth]/route.ts](file:///c:/Users/Jonas/hfd-website/app/api/auth/%5B...nextauth%5D/route.ts), [app/page.tsx](file:///c:/Users/Jonas/hfd-website/app/page.tsx), [app/components/Navbar.tsx](file:///c:/Users/Jonas/hfd-website/app/components/Navbar.tsx), [app/admin/page.tsx](file:///c:/Users/Jonas/hfd-website/app/admin/page.tsx), [app/admin/AdminClient.tsx](file:///c:/Users/Jonas/hfd-website/app/admin/AdminClient.tsx), [app/applications/ApplicationsClient.tsx](file:///c:/Users/Jonas/hfd-website/app/applications/ApplicationsClient.tsx), [app/profile/[id]/page.tsx](file:///c:/Users/Jonas/hfd-website/app/profile/%5Bid%5D/page.tsx)
- **Add "View Users" and "Edit Permissions" permissions**: Two new toggleable permissions on the Users tab.
  - `can_view_users` now actually gates the Users tab itself (previously the tab had no permission check at all — anyone with dashboard access could see and use it).
  - `can_edit_permissions` controls whether someone can actually flip permission toggles for other users. Without it, the Users tab is still visible (if `can_view_users` is granted) but every toggle is shown read-only/disabled, with a note explaining why.
  - Top Management always has both, and is the only "row" in the Users list that can never be edited by anyone (shown with a 👑 "Top Management" badge and a lock icon).
  - Affected file: [app/admin/AdminClient.tsx](file:///c:/Users/Jonas/hfd-website/app/admin/AdminClient.tsx)
- **Fix mislabeled Users list row**: Previously the single hardcoded owner's row always displayed "👑 You (Owner)" regardless of who was actually viewing the list (so a different admin looking at the owner's row would incorrectly see "You"). Rows now correctly show "You" only for the current viewer's own row, and "👑 ... (Top Management)" for Top Management rows that belong to someone else.
  - Affected file: [app/admin/AdminClient.tsx](file:///c:/Users/Jonas/hfd-website/app/admin/AdminClient.tsx)

## [2026-07-04] (Session 6)
- **Remove "Add Management" feature**: Fully removed the manual "Add Management" flow.
  - The dashed "+ Add Management" card that appeared at the end of management-rank groups in the Employee Roster is gone.
  - The "Roster" tab in the Admin Dashboard (Discord ID input, rank selector, and the `addManagement` insert logic) has been removed entirely.
  - The "Add Mgmt" toggle has been removed from the permissions list on the Users tab, so it can no longer be granted to anyone going forward.
  - Note: the `can_add_mgmt` column still exists in the Supabase `profiles` table and any `management` table rows created previously are untouched — this change only removes the UI/feature for adding new ones. Let me know if you'd also like the column dropped from the database.
  - Affected files: [app/page.tsx](file:///c:/Users/Jonas/hfd-website/app/page.tsx), [app/admin/AdminClient.tsx](file:///c:/Users/Jonas/hfd-website/app/admin/AdminClient.tsx)

## [2026-07-04] (Session 5)
- **Add Total/On-Duty stat cards to Employee Roster**: Two summary cards now sit right below the "Employee Roster" heading, showing the total number of employees and how many are currently On Duty. Numbers are computed live from the same data that powers the roster below (all ranks, including management). Styled to match the rest of the site (translucent card, rounded-2xl, subtle hover border) with a red accent for Total Employees and a green accent (matching the existing On Duty badge color) for On-Duty Employees.
  - Affected file: [app/page.tsx](file:///c:/Users/Jonas/hfd-website/app/page.tsx)
- **Add "HFD | Feuerwehrmannanwärter" rank**: Added a new, lowest-ranked entry (Role ID `1307332536783081552`) to the roster, placed below "Feuerwehrmann". Uses a muted gray accent color to visually distinguish it as a probationary/trainee rank.
  - Affected file: [app/page.tsx](file:///c:/Users/Jonas/hfd-website/app/page.tsx)
- **Fix**: Recreated `app/components/LoginButton.tsx` directly on disk via the Filesystem connector (an earlier edit had mistakenly written it to Claude's own sandbox instead of the project folder, causing a "Cannot find module" TypeScript error).
  - Affected file: [app/components/LoginButton.tsx](file:///c:/Users/Jonas/hfd-website/app/components/LoginButton.tsx)

## [2026-07-04] (Session 4)
- **Fully hide Applications behind login**: The `/applications` page previously rendered a "Login Required" message for logged-out visitors, meaning the page (and the fact it exists) was still reachable. It now performs a server-side redirect to the Welcome/Login page (`/`) if there is no session, matching how `/admin`, `/profile/[id]`, and `/punishments` already behaved. The "Applications" link in the Navbar is also now only rendered for logged-in users, instead of always being visible.
  - Affected files: [app/applications/page.tsx](file:///c:/Users/Jonas/hfd-website/app/applications/page.tsx), [app/components/Navbar.tsx](file:///c:/Users/Jonas/hfd-website/app/components/Navbar.tsx)
- **Require authentication on Applications API routes**: Added a server-side session check to the application submit and review API routes so they reject requests (`401 Unauthorized`) from anyone without a valid session, closing the gap where these endpoints could previously be called directly without being logged in.
  - Affected files: [app/api/applications/submit/route.ts](file:///c:/Users/Jonas/hfd-website/app/api/applications/submit/route.ts), [app/api/applications/review/route.ts](file:///c:/Users/Jonas/hfd-website/app/api/applications/review/route.ts)

## [2026-07-04] (Session 3)
- **Add gated Welcome/Login page**: The homepage no longer shows the Employee Roster to visitors by default. Logged-out visitors now land on a Welcome/Login screen (hero title/subtitle, a centered "Login with Discord" button, and Imprint/Privacy Policy links in the footer). The Employee Roster is only rendered once the user is logged in - which, thanks to the existing NextAuth `signIn` guild check, also means they are confirmed to be a member of the HFD Discord server (1054413844132409414). A message is shown on the Welcome page if Discord login fails because the user is not in the server (`?error=not_in_server`).
  - Affected file: [app/page.tsx](file:///c:/Users/Jonas/hfd-website/app/page.tsx)
- **Add reusable LoginButton component**: Extracted the "Login with Discord" button into its own client component with a `size` prop (`md` | `lg`) so it can be reused on the new Welcome page (large) as well as anywhere else in the app.
  - Affected file: [app/components/LoginButton.tsx](file:///c:/Users/Jonas/hfd-website/app/components/LoginButton.tsx)
- **Remove Login button from Navbar**: Since login now happens on the Welcome page, the top-right "Login with Discord" button was removed from the Navbar for logged-out users. Logged-in users still see their avatar/profile dropdown in the same spot as before.
  - Affected file: [app/components/Navbar.tsx](file:///c:/Users/Jonas/hfd-website/app/components/Navbar.tsx)

## [2026-07-04]
- **Fix Application Acceptance Lock**: Updated the logic to check if a previously accepted user still possesses the accepted roles on Discord. If they no longer have the roles, they can submit a new application.
  - Affected file: [app/applications/ApplicationsClient.tsx](file:///c:/Users/Jonas/hfd-website/app/applications/ApplicationsClient.tsx)
- **Add DB Messages Reload feature**: Integrated a "Reload Messages" action next to "Reload Roles & Emojis" under the Messages editor tab in the Admin panel to reload dynamic payloads from Supabase without requiring a full page refresh.
  - Affected file: [app/admin/AdminClient.tsx](file:///c:/Users/Jonas/hfd-website/app/admin/AdminClient.tsx)
- **Upgrade Discord Embed & Layout Preview**: Completely redesigned the live message rendering simulator in the Admin Dashboard to support markdown styling, mentions, custom emojis, interactive button styles (Primary, Secondary, Success, Danger, Link), select menus, action rows, and nested Components V2 layout sections.
  - Affected file: [app/admin/AdminClient.tsx](file:///c:/Users/Jonas/hfd-website/app/admin/AdminClient.tsx)

## [2026-07-04] (Session 2)
- **Add interactive options preview to Discord select menus**: Clicking a select menu in the live preview now opens a styled dropdown showing all options (custom options from JSON, or simulated data for role/member/channel selects).
  - Affected file: [app/admin/AdminClient.tsx](file:///c:/Users/Jonas/hfd-website/app/admin/AdminClient.tsx)
- **Fix select menu dropdown clipping behind sibling elements**: Replaced `position: absolute` dropdown rendering with `position: fixed` anchored via `getBoundingClientRect()` on the trigger element. Dropdown is now fully detached from the DOM stacking context and always renders on top, even when multiple select menus are stacked.
  - Affected file: [app/admin/AdminClient.tsx](file:///c:/Users/Jonas/hfd-website/app/admin/AdminClient.tsx)
