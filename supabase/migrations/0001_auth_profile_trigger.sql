-- ============================================================
-- Coachly — Auth → Profile trigger
-- Auto-creates a `profiles` row whenever a new auth user signs up.
-- Signup metadata (passed from the client via options.data) drives
-- the role + institute linkage.
--
-- Client signup example:
--   supabase.auth.signUp({
--     email, password,
--     options: { data: {
--       full_name: 'Ravi Kumar',
--       phone: '+9190...',
--       role: 'admin',                -- optional, defaults to 'student'
--       institute_id: '<uuid>'        -- optional (set later for invited users)
--     }}
--   })
-- ============================================================

create or replace function handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_role user_role;
begin
  -- Parse role from metadata, fall back to 'student'
  begin
    v_role := coalesce((meta->>'role')::user_role, 'student');
  exception when others then
    v_role := 'student';
  end;

  insert into public.profiles (id, institute_id, role, full_name, phone)
  values (
    new.id,
    nullif(meta->>'institute_id', '')::uuid,
    v_role,
    meta->>'full_name',
    meta->>'phone'
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- ============================================================
-- Institute self-signup RPC
-- Creates an institute AND promotes the caller to its admin in one
-- atomic step. Call this right after signup for an institute owner.
--   const { data } = await supabase.rpc('create_institute', {
--     p_name: 'Sunrise Academy', p_slug: 'sunrise-academy'
--   })
-- ============================================================
create or replace function create_institute(
  p_name text,
  p_slug text,
  p_phone text default null,
  p_email text default null
)
returns uuid
language plpgsql
security definer set search_path = public
as $$
declare
  v_institute_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  insert into institutes (name, slug, phone, email)
  values (p_name, p_slug, p_phone, p_email)
  returning id into v_institute_id;

  update profiles
     set institute_id = v_institute_id,
         role = 'admin'
   where id = auth.uid();

  return v_institute_id;
end;
$$;

revoke all on function create_institute(text, text, text, text) from public;
grant execute on function create_institute(text, text, text, text) to authenticated;
