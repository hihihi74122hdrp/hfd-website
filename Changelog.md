# Changelog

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
