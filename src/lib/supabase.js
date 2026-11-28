import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://mbxpprwsfcxyyzfsrmkb.supabase.co';
const SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_5GVpXbKfFDudoNSauShHGg_CcJ6urSt';

export const STORAGE_BUCKET = 'productos-img';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

/**
 * Comprime una imagen en el navegador antes de subirla para ahorrar espacio
 * en el plan gratuito de Supabase Storage (1 GB).
 */
export async function compressImage(file, maxSize = 1024, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen'));
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Archivo de imagen inválido'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxSize || height > maxSize) {
          if (width > height) {
            height = Math.round((height * maxSize) / width);
            width = maxSize;
          } else {
            width = Math.round((width * maxSize) / height);
            height = maxSize;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            if (!blob) return reject(new Error('Error al comprimir imagen'));
            resolve(blob);
          },
          'image/jpeg',
          quality
        );
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

export async function uploadProductImage(productId, file) {
  const blob = await compressImage(file);
  const path = `${productId}/${Date.now()}.jpg`;
  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(path, blob, {
      contentType: 'image/jpeg',
      upsert: true,
    });
  if (error) throw error;
  return path;
}

export async function deleteProductImage(path) {
  if (!path || path.startsWith('http') || path.startsWith('./') || path.startsWith('/')) return;
  await supabase.storage.from(STORAGE_BUCKET).remove([path]);
}

export async function getSignedImageUrls(paths) {
  const cleanPaths = [
    ...new Set(
      paths.filter(
        (p) => p && !p.startsWith('http') && !p.startsWith('./') && !p.startsWith('/')
      )
    ),
  ];
  if (cleanPaths.length === 0) return {};
  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .createSignedUrls(cleanPaths, 3600);
  if (error || !data) return {};
  const map = {};
  for (const item of data) {
    if (item.path && item.signedUrl) {
      map[item.path] = item.signedUrl;
    }
  }
  return map;
}
