-- =============================================================
-- MGT INVENTARIO - Actualizacion automatica de imagenes descargadas
-- Ejecutar en Supabase -> SQL Editor -> New query -> Run
-- =============================================================

UPDATE public.productos SET imagen_url = './img/productos/1.jpg' WHERE orden = 1 AND (imagen_url IS NULL OR imagen_url = '');
UPDATE public.productos SET imagen_url = './img/productos/3.jpg' WHERE orden = 3 AND (imagen_url IS NULL OR imagen_url = '');
UPDATE public.productos SET imagen_url = './img/productos/4.jpg' WHERE orden = 4 AND (imagen_url IS NULL OR imagen_url = '');
UPDATE public.productos SET imagen_url = './img/productos/5.jpg' WHERE orden = 5 AND (imagen_url IS NULL OR imagen_url = '');
UPDATE public.productos SET imagen_url = './img/productos/6.jpg' WHERE orden = 6 AND (imagen_url IS NULL OR imagen_url = '');
UPDATE public.productos SET imagen_url = './img/productos/7.jpg' WHERE orden = 7 AND (imagen_url IS NULL OR imagen_url = '');
UPDATE public.productos SET imagen_url = './img/productos/10.jpg' WHERE orden = 10 AND (imagen_url IS NULL OR imagen_url = '');
UPDATE public.productos SET imagen_url = './img/productos/11.jpg' WHERE orden = 11 AND (imagen_url IS NULL OR imagen_url = '');
UPDATE public.productos SET imagen_url = './img/productos/12.jpg' WHERE orden = 12 AND (imagen_url IS NULL OR imagen_url = '');
UPDATE public.productos SET imagen_url = './img/productos/13.jpg' WHERE orden = 13 AND (imagen_url IS NULL OR imagen_url = '');
UPDATE public.productos SET imagen_url = './img/productos/14.jpg' WHERE orden = 14 AND (imagen_url IS NULL OR imagen_url = '');
UPDATE public.productos SET imagen_url = './img/productos/16.jpg' WHERE orden = 16 AND (imagen_url IS NULL OR imagen_url = '');
UPDATE public.productos SET imagen_url = './img/productos/17.jpg' WHERE orden = 17 AND (imagen_url IS NULL OR imagen_url = '');
UPDATE public.productos SET imagen_url = './img/productos/21.jpg' WHERE orden = 21 AND (imagen_url IS NULL OR imagen_url = '');
UPDATE public.productos SET imagen_url = './img/productos/22.jpg' WHERE orden = 22 AND (imagen_url IS NULL OR imagen_url = '');
UPDATE public.productos SET imagen_url = './img/productos/35.jpg' WHERE orden = 35 AND (imagen_url IS NULL OR imagen_url = '');
UPDATE public.productos SET imagen_url = './img/productos/36.jpg' WHERE orden = 36 AND (imagen_url IS NULL OR imagen_url = '');
UPDATE public.productos SET imagen_url = './img/productos/37.jpg' WHERE orden = 37 AND (imagen_url IS NULL OR imagen_url = '');
UPDATE public.productos SET imagen_url = './img/productos/40.jpg' WHERE orden = 40 AND (imagen_url IS NULL OR imagen_url = '');
UPDATE public.productos SET imagen_url = './img/productos/43.jpg' WHERE orden = 43 AND (imagen_url IS NULL OR imagen_url = '');
UPDATE public.productos SET imagen_url = './img/productos/45.jpg' WHERE orden = 45 AND (imagen_url IS NULL OR imagen_url = '');
UPDATE public.productos SET imagen_url = './img/productos/46.jpg' WHERE orden = 46 AND (imagen_url IS NULL OR imagen_url = '');
UPDATE public.productos SET imagen_url = './img/productos/47.jpg' WHERE orden = 47 AND (imagen_url IS NULL OR imagen_url = '');
UPDATE public.productos SET imagen_url = './img/productos/48.jpg' WHERE orden = 48 AND (imagen_url IS NULL OR imagen_url = '');
UPDATE public.productos SET imagen_url = './img/productos/50.jpg' WHERE orden = 50 AND (imagen_url IS NULL OR imagen_url = '');
UPDATE public.productos SET imagen_url = './img/productos/51.jpg' WHERE orden = 51 AND (imagen_url IS NULL OR imagen_url = '');
UPDATE public.productos SET imagen_url = './img/productos/52.jpg' WHERE orden = 52 AND (imagen_url IS NULL OR imagen_url = '');
UPDATE public.productos SET imagen_url = './img/productos/53.jpg' WHERE orden = 53 AND (imagen_url IS NULL OR imagen_url = '');
UPDATE public.productos SET imagen_url = './img/productos/54.jpg' WHERE orden = 54 AND (imagen_url IS NULL OR imagen_url = '');
UPDATE public.productos SET imagen_url = './img/productos/55.jpg' WHERE orden = 55 AND (imagen_url IS NULL OR imagen_url = '');
UPDATE public.productos SET imagen_url = './img/productos/56.jpg' WHERE orden = 56 AND (imagen_url IS NULL OR imagen_url = '');
UPDATE public.productos SET imagen_url = './img/productos/57.jpg' WHERE orden = 57 AND (imagen_url IS NULL OR imagen_url = '');
UPDATE public.productos SET imagen_url = './img/productos/62.jpg' WHERE orden = 62 AND (imagen_url IS NULL OR imagen_url = '');
UPDATE public.productos SET imagen_url = './img/productos/63.jpg' WHERE orden = 63 AND (imagen_url IS NULL OR imagen_url = '');
UPDATE public.productos SET imagen_url = './img/productos/64.jpg' WHERE orden = 64 AND (imagen_url IS NULL OR imagen_url = '');
UPDATE public.productos SET imagen_url = './img/productos/75.jpg' WHERE orden = 75 AND (imagen_url IS NULL OR imagen_url = '');
UPDATE public.productos SET imagen_url = './img/productos/92.jpg' WHERE orden = 92 AND (imagen_url IS NULL OR imagen_url = '');
UPDATE public.productos SET imagen_url = './img/productos/117.jpg' WHERE orden = 117 AND (imagen_url IS NULL OR imagen_url = '');
UPDATE public.productos SET imagen_url = './img/productos/125.jpg' WHERE orden = 125 AND (imagen_url IS NULL OR imagen_url = '');
UPDATE public.productos SET imagen_url = './img/productos/129.jpg' WHERE orden = 129 AND (imagen_url IS NULL OR imagen_url = '');
UPDATE public.productos SET imagen_url = './img/productos/131.jpg' WHERE orden = 131 AND (imagen_url IS NULL OR imagen_url = '');
UPDATE public.productos SET imagen_url = './img/productos/135.jpg' WHERE orden = 135 AND (imagen_url IS NULL OR imagen_url = '');
UPDATE public.productos SET imagen_url = './img/productos/143.jpg' WHERE orden = 143 AND (imagen_url IS NULL OR imagen_url = '');

-- 14 envases adicionales
UPDATE public.productos SET imagen_url = './img/productos/41.jpg' WHERE orden = 41 AND (imagen_url IS NULL OR imagen_url = ''); -- Tarro 8 Oz PET cuello 58mm (ref 7237)
UPDATE public.productos SET imagen_url = './img/productos/29.jpg' WHERE orden = 29 AND (imagen_url IS NULL OR imagen_url = ''); -- Frasco 16 Oz para agua
UPDATE public.productos SET imagen_url = './img/productos/2.jpg' WHERE orden = 2 AND (imagen_url IS NULL OR imagen_url = ''); -- 1 galon cuadrado
UPDATE public.productos SET imagen_url = './img/productos/8.jpg' WHERE orden = 8 AND (imagen_url IS NULL OR imagen_url = ''); -- Envase cilindrico con asa (galon natural redondo)
UPDATE public.productos SET imagen_url = './img/productos/31.jpg' WHERE orden = 31 AND (imagen_url IS NULL OR imagen_url = ''); -- Envase cilindrico con asa (galon natural)
UPDATE public.productos SET imagen_url = './img/productos/33.jpg' WHERE orden = 33 AND (imagen_url IS NULL OR imagen_url = ''); -- Envase cilindrico con asa (galon cil 128oz)
UPDATE public.productos SET imagen_url = './img/productos/18.jpg' WHERE orden = 18 AND (imagen_url IS NULL OR imagen_url = ''); -- Frasco tipo cloro
UPDATE public.productos SET imagen_url = './img/productos/38.jpg' WHERE orden = 38 AND (imagen_url IS NULL OR imagen_url = ''); -- Frasco tipo cloro (cod 266)
UPDATE public.productos SET imagen_url = './img/productos/49.jpg' WHERE orden = 49 AND (imagen_url IS NULL OR imagen_url = ''); -- Envase de medio galon (64oz)
UPDATE public.productos SET imagen_url = './img/productos/25.jpg' WHERE orden = 25 AND (imagen_url IS NULL OR imagen_url = ''); -- Tapa 70mm plana lisa natural
UPDATE public.productos SET imagen_url = './img/productos/26.jpg' WHERE orden = 26 AND (imagen_url IS NULL OR imagen_url = ''); -- Tapa 53-400mm
UPDATE public.productos SET imagen_url = './img/productos/42.jpg' WHERE orden = 42 AND (imagen_url IS NULL OR imagen_url = ''); -- Tarro 16 Oz
UPDATE public.productos SET imagen_url = './img/productos/65.jpg' WHERE orden = 65 AND (imagen_url IS NULL OR imagen_url = ''); -- Tarro plastico 8 Oz natural
UPDATE public.productos SET imagen_url = './img/productos/66.jpg' WHERE orden = 66 AND (imagen_url IS NULL OR imagen_url = ''); -- Tarro 32-33 Oz
