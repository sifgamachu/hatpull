import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import { readFile, readdir } from 'node:fs/promises';

export async function testDatabase({ enforceOrganizer = true, acceptTerms = true } = {}) {
  const db = new PGlite({ extensions: { pgcrypto } });
  await db.exec(`create role anon; create role authenticated; create role service_role;
    create schema extensions; create schema auth;
    create table auth.users(id uuid primary key, email text, is_anonymous boolean default false, email_confirmed_at timestamptz, phone_confirmed_at timestamptz);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid',true),'')::uuid $$;
    create function auth.jwt() returns jsonb language sql stable as $$ select '{}'::jsonb $$;`);
  await db.exec(await readFile(new URL('../supabase/schema.sql', import.meta.url), 'utf8'));
  const directory = new URL('../supabase/migrations/', import.meta.url);
  for (const file of (await readdir(directory)).filter(f => f.endsWith('.sql')).sort()) {
    if (!enforceOrganizer && file.includes('enforce_organizer_accounts')) continue;
    await db.exec(await readFile(new URL(file, directory), 'utf8'));
  }
  await db.exec("select hp_set_ugc_enforcement(true,'local-test')");
  // Existing regression fixtures represent participants who already accepted.
  // Safety tests opt out and exercise acceptance through the public RPC.
  if (acceptTerms) await db.exec(`
    create function test_accept_terms() returns trigger language plpgsql as $$ begin
      if tg_table_schema='auth' then insert into hp_safety.terms(subject,version) values('account:'||new.id::text,'2026-12-01') on conflict do nothing;
      else insert into hp_safety.terms(subject,version) values('member:'||new.group_id||':'||new.id,'2026-12-01') on conflict do nothing; end if;
      return new; end $$;
    create trigger test_account_terms after insert on auth.users for each row execute function test_accept_terms();
    create trigger test_member_terms after insert on hp_members for each row execute function test_accept_terms();
  `);
  return db;
}
