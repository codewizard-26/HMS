-- Fastify is the only application interface. The Supabase Data API has no
-- policies or privileges on these tables, including the migration ledger.
DO $access$
DECLARE
  relation_name text;
BEGIN
  FOREACH relation_name IN ARRAY ARRAY[
    'hmss_migrations','organizations','accounts','sessions','account_codes',
    'properties','rooms','stays','dues','receipts','tickets','ticket_updates',
    'staff_invites','attendance','leave_requests','leave_days','visits',
    'meals','meal_choices','subscription_preferences','activity'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', relation_name);
    EXECUTE format(
      'REVOKE ALL ON TABLE public.%I FROM PUBLIC, anon, authenticated, service_role',
      relation_name
    );
  END LOOP;
END
$access$;

REVOKE ALL ON SEQUENCE public.activity_id_seq FROM PUBLIC, anon, authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.log_session_event() FROM PUBLIC, anon, authenticated, service_role;
ALTER FUNCTION public.log_session_event() SET search_path = pg_catalog, public, pg_temp;
