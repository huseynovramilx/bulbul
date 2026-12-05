-- Bülbül (az -> en) Migration 003: Self-service Account Deletion RPC (Google Play User Data Policy)
-- Allows an authenticated learner to permanently delete their own auth.users account.
-- Cascades automatically to learner_profiles, completed_lessons, and lexeme_srs,
-- and anonymizes content_reports (user_id -> null) per 001_initial_schema.sql.

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'Authentication required to delete account';
  end if;

  delete from auth.users where id = v_user_id;
end;
$$;

revoke all on function public.delete_my_account() from public;
revoke all on function public.delete_my_account() from anon;
grant execute on function public.delete_my_account() to authenticated;
