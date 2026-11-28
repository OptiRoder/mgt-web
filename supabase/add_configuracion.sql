-- =============================================================
-- MGT INVENTARIO - Tabla de configuracion dinamica
-- Permite agregar/editar categorias, estados, ubicaciones y unidades desde la web
-- Ejecutar en Supabase -> SQL Editor -> New query -> Run
-- =============================================================

CREATE TABLE IF NOT EXISTS public.configuracion (
  clave text PRIMARY KEY,
  valor jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_configuracion_updated_at ON public.configuracion;
CREATE TRIGGER trg_configuracion_updated_at
BEFORE UPDATE ON public.configuracion
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.configuracion ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Solo admin autenticado config" ON public.configuracion;
CREATE POLICY "Solo admin autenticado config"
  ON public.configuracion FOR ALL TO authenticated
  USING (true) WITH CHECK (true);

-- Habilitar Realtime para que nuevas categorias/estados aparezcan en vivo en todos los dispositivos
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'configuracion'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.configuracion;
  END IF;
END $$;
