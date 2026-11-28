-- =============================================================
-- MGT INVENTARIO - Mejoras Pro: Stock Minimo e Historial de Movimientos
-- Ejecutar en Supabase -> SQL Editor -> New query -> Run
-- =============================================================

-- 1. Agregar columna opcional stock_minimo a productos
ALTER TABLE public.productos
  ADD COLUMN IF NOT EXISTS stock_minimo numeric;

-- 2. Tabla de historial de movimientos de inventario
CREATE TABLE IF NOT EXISTS public.movimientos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  producto_id uuid NOT NULL REFERENCES public.productos(id) ON DELETE CASCADE,
  producto_nombre text NOT NULL,
  campo text NOT NULL,
  anterior numeric,
  nuevo numeric,
  diferencia numeric,
  motivo text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_movimientos_producto_fecha
  ON public.movimientos (producto_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_movimientos_fecha
  ON public.movimientos (created_at DESC);

ALTER TABLE public.movimientos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Solo admin autenticado movimientos" ON public.movimientos;
CREATE POLICY "Solo admin autenticado movimientos"
  ON public.movimientos FOR ALL TO authenticated
  USING (true) WITH CHECK (true);
