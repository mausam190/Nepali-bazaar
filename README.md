# Nepal Bazaar

A single-store shop for Nepal, built with Next.js App Router, React, TypeScript,
Tailwind CSS and Supabase. Prices are whole Nepalese rupees (NPR); payment is
Cash on Delivery (COD).

The app includes browsing by category, product search, a persistent guest cart,
checkout, email/password accounts, order history, and an admin panel for products,
image uploads and order statuses. Checkout reads prices and locks stock in the
database before saving an order. Admin access is checked in middleware, server
operations and Row Level Security (RLS).

**Hosting target: Vercel.** Deployment preparation is ready; the live URL and
post-deployment smoke-test results are still pending. A local production build
passing does not establish that the live deployment works.

## 1. Run locally

Use Node.js **24.x** and npm. Install [Node.js](https://nodejs.org/en/download)
and [Git for Windows](https://git-scm.com/download/win) if needed, then reopen the
VS Code terminal. Confirm `node --version`, `npm --version` and `git --version`.

From the project folder in PowerShell:

```powershell
Set-Location C:\GIT
npm ci
if (-not (Test-Path .env.local)) {
  Copy-Item .env.example .env.local
}
```

Fill `.env.local` with the three variables below and save it. Preserve existing
working credentials. Then run:

```powershell
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Keep that terminal running.
Restart the development server after changing environment variables.

If the portable Node runtime from local setup is still installed, this also
starts the app with the existing dependencies:

```powershell
& "$env:TEMP\nepal-shop-node-runtime\node-v24.22.0-win-x64\node.exe" node_modules/next/dist/bin/next dev
```

For a production build check, stop the development server with Ctrl+C first;
development and production builds share `.next`:

```powershell
npm run build
npm run start
```

The existing validation tests run with:

```powershell
node --test lib/tests/*.test.cjs
```

## 2. Environment variables

These are the **only three application variables** required. Get their values
from the same Supabase project's Connect/API Keys settings. Keep real values in
`.env.local` locally and in Vercel's environment-variable settings when deployed.

| Variable | Value | Used by | Vercel setting |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL, such as `https://YOUR_PROJECT.supabase.co` | Browser and server | Production; public configuration |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key; a legacy `anon` key also works | Browser and server, subject to RLS | Production; public configuration |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase secret key or legacy `service_role` key | Server checkout and signed receipt handling | Production; mark Secret/Sensitive |

**Never name the server key `NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY`.** Never put
it in a client component, GitHub, a command argument, `next.config.ts`'s `env`
object, or a public configuration file. The server helper uses `server-only`.
The publishable key is designed to be visible in browsers; RLS protects its data
access. [Supabase API key guidance](https://supabase.com/docs/guides/api/api-keys)

Enter raw values in Vercel's value fields, without surrounding quotes. Choose
**Production** for this launch. If you later use Preview deployments, configure
all three variables for a separate test Supabase project in **Preview**. Preview
checkout writes to whichever database those variables identify.

No database password, `DATABASE_URL`, `NEXT_PUBLIC_SITE_URL`, GitHub token or
Vercel token is required by the application. Vercel supplies `NODE_ENV`.
Email-provider SMTP credentials belong in Supabase Auth settings, not in this
app's environment variables.

Changing Vercel variables requires a **new deployment**. Public variables and
the permitted image-storage hostname are set during the build. Keeping the
server key out of public prefixes is required even when Vercel marks it Secret.
[Vercel environment variables](https://vercel.com/docs/environment-variables)

## 3. Supabase database readiness

If you are deploying the existing working shop against the same Supabase
project, keep that database. Do not rerun its migrations or reset its tables.

For a **fresh** Supabase project, run each file once in SQL Editor as `postgres`,
in this order. Stop on any error:

1. `supabase/migrations/20261016000100_shop_schema.sql`
2. `supabase/migrations/20261016000200_shop_rls.sql`
3. `supabase/migrations/20261016000300_customer_accounts.sql`
4. `supabase/migrations/20261016000400_admin_panel.sql`
5. `supabase/seed.sql` if you want the six sample categories and 20 products.

The customer-accounts migration includes the current `place_cod_order` RPC and
profile-creation trigger. `lib/supabase/checkout.sql` is the older guest-only
version; do not apply it after these migrations. `supabase/README.md` describes
the historical Phase 2 setup; use this root README for deployment.

Confirm that RLS remains enabled, `place_cod_order` exists with seven arguments,
and the public `product-images` bucket exists. Its writes must remain admin-only;
it accepts JPEG, PNG and WebP up to 5 MB. Sample product images are intentionally
empty, so placeholders are expected until images are uploaded.

To grant your own account admin access after signup, run this in SQL Editor,
replacing the email with the shop account you actually registered:

```sql
update public.profiles as p
set is_admin = true
from auth.users as u
where p.id = u.id
  and lower(u.email) = lower('YOUR_SHOP_EMAIL@example.com')
returning p.id, p.is_admin;
```

Expect exactly one row. No row means the email does not match a registered
account/profile. Open `/admin/products` after logging in to that shop account.
The shop login password is separate from the Supabase dashboard password.

## 4. Publish the source to GitHub

The preparation scan found no `.git` directory in this workspace, so these steps
are for its first Git commit. Use a private GitHub repository for the shop.

1. On GitHub, create an empty repository, for example `nepal-bazaar`. Leave
   **Add a README**, **Add .gitignore** and **Choose a license** unchecked.
2. In PowerShell, initialize the local repository and check ignored paths:

```powershell
Set-Location C:\GIT
git init -b main
git check-ignore -- .env.local .env.production .env.example
```

The output should include `.env.local` and `.env.production`, but **not**
`.env.example`. The template contains placeholders and is safe to commit.

3. Stage the source and inspect filenames before committing:

```powershell
git add .
git diff --cached --name-only
git ls-files -- '.env*' '**/.env*'
```

The last command should list only `.env.example`. Do not proceed if a real
environment file is staged. Also keep `node_modules`, `.next`, hosting CLI caches
and private keys out of the commit. `.gitignore` does not remove files that were
already committed; a secret committed elsewhere must be rotated and removed
from that history before publishing.

4. Commit and push, replacing `YOUR_USERNAME` and the repository name:

```powershell
git commit -m "Prepare Nepal Bazaar for deployment"
git remote add origin https://github.com/YOUR_USERNAME/nepal-bazaar.git
git push -u origin main
```

If Git asks for an identity, set `git config user.name "Your Name"` and
`git config user.email "YOUR_GITHUB_EMAIL"` for this repository, then retry the
commit. Complete GitHub authentication in the browser when prompted. Do not put
an access token in the remote URL. If a repository/remote already exists, inspect
it with `git status` and `git remote -v` instead of reinitializing or force-pushing.
[GitHub's import instructions](https://docs.github.com/en/migrations/importing-source-code/using-the-command-line-to-import-source-code/adding-locally-hosted-code-to-github)

## 5. Connect GitHub to Vercel and deploy

Vercel supports this app's server rendering, route handlers, middleware, Server
Actions and image optimization. Keep the **Next.js** framework preset; a static
HTML export cannot run checkout or authentication.
[Next.js on Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs)

Choose a plan appropriate to the deployment. **Hobby is restricted to personal,
non-commercial use**, so it can cover an eligible demo/test project. A shop
taking real commercial orders needs a commercial plan such as Pro. The brief's
free-hosting requirement cannot cover a commercial Vercel deployment; resolve
that budget choice before accepting real orders.
[Vercel Hobby plan](https://vercel.com/docs/plans/hobby)

1. Sign in to [Vercel](https://vercel.com/new). Choose **Add New → Project**,
   connect GitHub, and grant access to the shop repository.
2. Import `nepal-bazaar`. Set **Framework Preset: Next.js** and **Root Directory:
   repository root** (the folder containing `package.json`, not `app`).
3. Use **Node.js 24.x**. Keep the Next.js output-directory default, use
   **Build Command: `npm run build`**, and **Install Command: `npm ci`**.
   Commit `package-lock.json` so the host installs the tested versions.
   [Vercel Node.js versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions)
4. Before clicking Deploy, add all three variables from section 2 for
   **Production**. Paste the server key directly into Vercel's secret value field.
5. Click **Deploy**. Read the build log and wait for **Ready**. If settings were
   added after the build started, redeploy after saving them.
6. In Project Settings, confirm the production branch is `main`. Open the stable
   production domain shown by Vercel, such as `https://YOUR_APP.vercel.app`.
   Use this domain for Supabase configuration and testing, rather than a temporary
   commit/preview URL. If deployment protection blocks logged-out visitors,
   configure production-domain access so customers can reach the storefront.
7. Complete Supabase Auth configuration below, then run the full smoke checklist.
   Subsequent pushes to the production branch trigger new deployments.

This workflow needs no Vercel CLI, extra package, custom CI pipeline or
`vercel.json`. No repository has been pushed and no live deployment has been
created as part of the local preparation.

## 6. Point Supabase Auth at the live URL

Replace `YOUR_APP.vercel.app` below with your exact stable HTTPS production host.
In **Supabase → Authentication → URL Configuration**, set:

**Site URL**

```text
https://YOUR_APP.vercel.app
```

**Redirect URLs** (add separately):

```text
https://YOUR_APP.vercel.app/auth/callback
https://YOUR_APP.vercel.app/auth/callback**
http://localhost:3000/auth/callback
http://localhost:3000/auth/callback**
```

The callback is `/auth/callback`. Signup adds a `?next=...` query, which the
callback-scoped `**` pattern permits. Keep the hostname exact; do not allow every
`*.vercel.app` project. Local entries let local development keep working. Add
preview hosts individually only when intentionally testing them. Update Site URL
and the callback entries again if the production domain changes.
[Supabase redirect settings](https://supabase.com/docs/guides/auth/redirect-urls)

Keep email/password signup enabled and email confirmation enabled. Under Auth's
**Email Templates → Confirm signup**, a standard `{{ .ConfirmationURL }}` link
uses the redirect supplied by signup. Remove any old hardcoded localhost address
from a customized template. The app already handles confirmation at
`/auth/callback`; it does not use `/auth/confirm`.

For the normal confirmation flow, open the email on the same browser/device
used for signup. If a confirmation link has already been used, try logging in
instead of repeatedly opening it.

**Public signup email delivery:** configure custom SMTP in Supabase Auth using
your email provider's SMTP host, port, username, password and verified sender.
Supabase's default sender is for testing and sends only to project-team
addresses. Testing with your own team email alone does not prove customer signup
email delivery works. Keep SMTP credentials in Supabase, and test with a fresh
non-team email you control before launch.
[Supabase SMTP setup](https://supabase.com/docs/guides/auth/auth-smtp)

## 7. Post-deployment smoke tests

Run these on the **live HTTPS production URL**. Use a clearly named test product
and an email you control. Test orders create real rows and decrease stock.

- [ ] **Browse:** home and category pages load; a product opens with name, NPR
  price, stock status and description. Check 360px, 768px and 1280px widths.
- [ ] **Search:** a known product name returns results; nonsense text shows the
  no-results message without a crash.
- [ ] **Guest order:** in an incognito window, add a product, change quantity,
  reload to confirm cart persistence, and check out without logging in. Expect
  the success receipt, one `orders` row with `user_id = null`, matching
  `order_items`, the server-calculated total, and reduced product stock.
- [ ] **Validation and stock:** blank fields and an invalid phone show friendly
  errors. Add the test product while it is in stock, then set its stock to zero
  from another admin tab before submitting checkout. The order must be rejected
  without additional order/items rows or negative stock. Restore the test stock.
- [ ] **Signup:** register a fresh non-team email you control; receive and open
  its confirmation email. Confirm it returns to the live shop and a `profiles`
  row exists with `is_admin = false`.
- [ ] **Login and history:** log out, log back in using the shop password, place
  an order, and check `/account/orders`. Its order row must have that user's ID.
  A different customer must not see it. Logged-out order history redirects to login.
- [ ] **Admin product:** log in as your admin account; open `/admin/products`,
  create a uniquely named test product, upload a JPEG/PNG/WebP under 5 MB, and
  verify its image and details on the storefront. Edit it and test deactivation.
- [ ] **Order status:** open `/admin/orders`, confirm newest-first ordering,
  open the test order, change its status, refresh, and verify the saved value.
  The customer's order history must show the new status.
- [ ] **Admin protection:** visit `/admin`, `/admin/products` and `/admin/orders`
  both logged out and as a normal customer. Expect redirects with no admin data
  or write access.
- [ ] **Polish and errors:** check page titles, unknown-URL 404, keyboard focus,
  loading states, and empty cart/search. Browser Console should have no unexpected
  errors during normal use; inspect Vercel runtime logs for failed requests.
- [ ] **Cleanup:** cancel clearly identified test orders and deactivate the test
  product. Cancellation currently changes status only; restore test stock
  explicitly if reusing the product. Leave real customer data untouched.

Report the live URL and pass/fail for each item. Phase 8 is complete only after
the live site passes the whole checklist.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Build cannot find Next.js or `package.json` | Repository root, Next.js preset, `npm ci`, and committed lockfile. |
| Catalog fails on the host | Both public Supabase values are configured for Production, the project is available, migrations/RLS exist, and you redeployed after changes. |
| Browsing works but checkout fails | Server key name/value and project match; current seven-argument `place_cod_order` RPC is installed; check Vercel runtime logs. |
| Confirmation returns to localhost or the home page without a session | Live Site URL, callback allowlist including the query suffix, email template, and same-browser confirmation. |
| Signup works for the owner but not new customers | Configure Supabase custom SMTP; check Auth logs and the provider's sender verification. |
| Login says credentials are incorrect | Use the shop signup password, not your Supabase dashboard password. |
| Logged-in admin is redirected home | Check that the matching `profiles` row has `is_admin = true` in the same project the deployment uses. |
| Image upload fails | Bucket migration, signed-in admin role, allowed file type and 5 MB limit. |
| Uploaded image fails only after deploy | Correct project URL at build time, public bucket/read policy, and redeployment after environment changes. |

## Preparation audit

The local Phase 8 scan checked 90 text/source/configuration files and 21 current
browser build files. The server credential was found only in the ignored
`.env.local`; no server-key match was found in those browser bundles. No other
recognized private credentials were found in source. `.env.example` contains
placeholders and is the only environment file intended for Git.

This is a local scan, not a guarantee about external copies: no `.git` history
was available to scan, and no remote GitHub history or hosting account was
inspected. If a private key was previously shared or committed elsewhere, rotate
it in Supabase and update the local and host values. Rotating this server key
also invalidates existing signed guest-receipt cookies.
