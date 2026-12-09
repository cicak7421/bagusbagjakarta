# Admin security: checklist for the owner (Dec 2026)

The code side is in place: /admin is guarded server-side in `proxy.ts` (Supabase `getUser()` plus a lookup in
`admin_users`), all admin data goes through Supabase RLS (`public.is_admin()`, admin rows can only be added in the
SQL Editor), `/api/revalidate` re-checks admin + same origin, the DOKU webhook verifies its HMAC signature, the
service key is server-only and never committed, and security headers (CSP, frame-ancestors none, HSTS, nosniff)
are set in `next.config.mjs`. The username login route now limits failed attempts per username and per IP.

What only the Supabase dashboard can do (no SQL needed, nothing here changes who is admin):

1. **Turn on MFA for the admin account**: Supabase Dashboard -> Authentication -> Sign In / Providers -> Multi-Factor
   (enable TOTP). Then enrol the admin's authenticator app. (The admin panel does not ask for the code yet; ask the
   developer to add the second step once MFA is enabled.)
2. **Leaked password protection**: Authentication -> Sign In / Providers -> Email -> enable "Prevent use of leaked passwords".
3. **Password strength**: same page -> minimum length 10+, require letters and digits.
4. **Rate limits**: Authentication -> Rate Limits -> keep sign-in/sign-up limits on (defaults are fine); lower "token
   verifications" if login spam shows up in the logs.
5. **Bot protection (optional)**: Authentication -> Attack Protection -> enable CAPTCHA (Cloudflare Turnstile). Needs
   a small code change to send the token; ask the developer before enabling, or logins will fail.
6. **Site URL / Redirect URLs**: Authentication -> URL Configuration -> Site URL `https://bagusbagus88.com`, Redirect
   URLs only `https://bagusbagus88.com/auth/callback`.
7. **Check the admin list**: SQL Editor -> `select u.email from public.admin_users a join auth.users u on u.id = a.user_id;`
   Only the people who should manage the store must be listed.
