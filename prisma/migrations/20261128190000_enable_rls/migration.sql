-- La app entra con Prisma (dueño de las tablas, no le aplica RLS). Activar RLS sin políticas
-- bloquea el acceso por la Data API de Supabase (claves anon/publishable) a todas las tablas.
DO $$
DECLARE t record;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.tablename);
  END LOOP;
END $$;
