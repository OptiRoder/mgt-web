# MGT Inventario

Aplicación web privada (React + Vite + Tailwind + Supabase) para gestionar el inventario interno de MGT en **RD$**, con soporte para fotos desde cualquier dispositivo y despliegue automático en **GitHub Pages**.

## Puesta en marcha (3 pasos)

### 1. Cargar la base de datos y los 223 productos en Supabase
1. Abre tu proyecto en [Supabase](https://supabase.com/dashboard).
2. Ve a **SQL Editor → New query**.
3. Copia todo el contenido de `supabase/setup_and_seed.sql`, pégalo y haz clic en **Run**.
   * Esto crea la tabla `productos`, activa la seguridad **RLS** (solo usuarios con sesión), crea el bucket privado `productos-img` para fotos y carga tus 223 artículos iniciales.

### 2. Crear tu usuario genérico de Admin
1. En Supabase ve a **Authentication → Sign In / Providers** (o **Settings**) y desactiva **Allow new users to sign up** para que nadie más pueda registrarse.
2. Ve a **Authentication → Users → Add user → Create new user**.
3. Escribe el correo genérico que quieras usar (ej. `admin@mgt.com`), una contraseña y marca **Auto Confirm User**.

### 3. Activar GitHub Pages
1. Haz `git add .`, `git commit -m "Inicializar MGT Inventario"` y `git push origin main`.
2. En GitHub abre tu repositorio `OptiRoder/mgt-web` → **Settings → Pages**.
3. En **Build and deployment → Source**, elige **GitHub Actions**.
4. En ~1 minuto tu web quedará publicada en `https://optiroder.github.io/mgt-web/`.
