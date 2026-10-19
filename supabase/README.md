# Phase 2: database and seed data

## Run in Supabase

Use a new Supabase project, or a development project that does not already have
these five tables. No CLI or application dependencies are needed for this path.

1. Open the project's **SQL Editor**, start a new query, and select the
   **postgres** role.
2. Paste the entire contents of `migrations/20261016000100_shop_schema.sql` and
   click **Run**.
3. In another query, run all of `migrations/20261016000200_shop_rls.sql`.
4. In another query, run all of `seed.sql`.
5. Open **Table Editor -> public -> products**. There should be **20 rows**;
   `categories` should have **6 rows**.

Run each migration once, in the order above. If a migration fails, resolve the
reported problem before continuing. Do not drop existing tables to rerun it.
The seed can be rerun: existing slugs are skipped, preserving any edits.
Images are intentionally NULL; the catalog has no image assets in this phase.

Confirm the result in SQL Editor:

```sql
select
  (select count(*) from public.categories) as categories,
  (select count(*) from public.products) as products,
  (select count(*) from public.products where is_active) as active_products;
-- Fresh project: 6, 20, 20
```

## Test access rules

On the freshly seeded development database, run the entire `tests/phase2.sql`
file as **postgres** in one SQL Editor execution. Expect the final result:
`PASS: Phase 2 checks completed; all test fixtures rolled back.`
An assertion failure raises an error. If the editor leaves a failed transaction
open, run `rollback;` before the next query.

The checks temporarily create three auth users, orders, items and catalog rows,
impersonate API roles, then roll everything back. Use a development project
without custom auth triggers or outbound database webhooks. The initial count
checks assume exactly the supplied seed, before adding other products/categories.

The checks cover:

- Public visitors see active products and every category, and cannot read
  profiles/orders/items or write orders/items/catalog data.
- Customers see their own profile, orders and items, including historical items
  whose product is inactive. Another customer's and guest orders stay private.
- Customers can edit their own name/phone, cannot promote themselves to admin,
  and cannot insert profiles, change the catalog, or write orders/items.
- Admins see inactive products and all orders/items, including guest orders,
  and can insert/update/delete catalog records.
- Even admins cannot insert orders/items through an ordinary authenticated
  client. The server service-role client can insert them, including guest orders.

Table Editor and SQL Editor's default postgres role bypass RLS. Seeing all rows
there is expected; the role-switching tests verify client access separately.
Run the seed twice and repeat the count query to confirm it remains 6/20/20.

## Application helpers

The packages below are not yet in this project's package.json. No dependencies
were installed in Phase 2 because package changes were outside the allowed paths.
When ready to enable the helpers, run from the project root:

```powershell
npm install @supabase/supabase-js @supabase/ssr server-only
Copy-Item .env.example .env.local
```

Fill `.env.local` using the project URL and API keys in the Supabase dashboard:

- `NEXT_PUBLIC_SUPABASE_URL`: project URL.
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: publishable key (or legacy anon key).
- `SUPABASE_SERVICE_ROLE_KEY`: secret key (or legacy service_role key), server only.

`lib/supabase/client.ts` exports `createClient()` for browser use.
`lib/supabase/server.ts` exports async `createClient()` for cookie-based user
access and `createAdminClient()` for trusted server operations. The admin client
has no user cookies or persistent session, so user sessions cannot replace its
server credentials. Both factories validate required environment variables.

The cookie client requires a Route Handler or Server Action when it refreshes a
session and writes cookies. Auth session-refresh middleware and auth pages are
outside this phase; refresh attempts in read-only Server Components will throw.

The server client bypasses RLS only when using `createAdminClient()`. Future
checkout code must validate identity and input, calculate prices/totals from
trusted catalog data, and write the order/items and stock changes atomically.
No checkout endpoint or transaction function is implemented in this phase.

Profiles are created by trusted server code or SQL Editor. No signup trigger is
installed. After creating a real user through Supabase Authentication, bootstrap
an admin in SQL Editor (replace the UUID with that user's ID):

```sql
insert into public.profiles (id, full_name, is_admin)
values ('REPLACE_WITH_AUTH_USER_UUID'::uuid, 'Store Admin', true)
on conflict (id) do update set is_admin = true;
```

Keep `private` outside the Data API's exposed schemas. It contains only the
admin-check function, with no extra tables. Profile IDs reference auth users;
deleting an auth user removes the profile and retains orders as guest orders.
Products referenced by order items cannot be deleted; deactivate them instead.
Money is stored in whole NPR integers and phone numbers as text.

The existing `.gitignore` ignores `.env*`, including `.env.example`. To include
the placeholder file in a future commit without changing `.gitignore`, use
`git add -f .env.example`. Never force-add `.env.local`.

References: [Supabase SSR clients](https://supabase.com/docs/guides/auth/server-side/creating-a-client?framework=nextjs),
[RLS](https://supabase.com/docs/guides/database/postgres/row-level-security),
and [API keys](https://supabase.com/docs/guides/getting-started/api-keys).
