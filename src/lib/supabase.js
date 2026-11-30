import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://mbxpprwsfcxyyzfsrmkb.supabase.co';
const SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_5GVpXbKfFDudoNSauShHGg_CcJ6urSt';

export const STORAGE_BUCKET = 'productos-img';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

/**
 * Comprime una imagen con bajo consumo de RAM (evita FileReader/base64 en fotos
 * grandes de cámara en Android/iOS). Usa createImageBitmap con resize nativo
 * cuando está disponible y libera el canvas/objectURL inmediatamente.
 */
export async function compressImage(file, maxSize = 1024, quality = 0.78) {
  // Ruta optimizada de baja memoria (Chrome Android, Safari 15+, Edge, Firefox)
  if (typeof createImageBitmap === 'function') {
    try {
      const probe = await createImageBitmap(file);
      let width = probe.width;
      let height = probe.height;
      probe.close();

      if (width > maxSize || height > maxSize) {
        if (width > height) {
          height = Math.round((height * maxSize) / width);
          width = maxSize;
        } else {
          width = Math.round((width * maxSize) / height);
          height = maxSize;
        }
      }

      const resized = await createImageBitmap(file, {
        resizeWidth: width,
        resizeHeight: height,
        resizeQuality: 'medium',
      });

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(resized, 0, 0, width, height);
      resized.close();

      const blob = await new Promise((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error('Error al comprimir imagen'))),
          'image/jpeg',
          quality
        );
      });
      // Liberar memoria de canvas explícitamente en móviles
      canvas.width = 0;
      canvas.height = 0;
      return blob;
    } catch {
      // Fallback al método con ObjectURL si el navegador no soporta resizeWidth
    }
  }

  // Fallback seguro usando ObjectURL (sin convertir a base64 en RAM)
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Archivo de imagen inválido'));
    };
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
      URL.revokeObjectURL(objectUrl);

      canvas.toBlob(
        (blob) => {
          canvas.width = 0;
          canvas.height = 0;
          if (!blob) return reject(new Error('Error al comprimir imagen'));
          resolve(blob);
        },
        'image/jpeg',
        quality
      );
    };
    img.src = objectUrl;
  });
}

export async function uploadProductImage(productId, fileOrBlob) {
  let uploadFile = null;
  let ext = 'jpg';
  let contentType = 'image/jpeg';

  // Si ya es un JPEG comprimido pequeño (ej. desde la cámara integrada), súbelo directo
  if (
    fileOrBlob instanceof Blob &&
    fileOrBlob.type === 'image/jpeg' &&
    fileOrBlob.size < 600000
  ) {
    uploadFile = new File([fileOrBlob], `foto_${Date.now()}.jpg`, {
      type: 'image/jpeg',
    });
  } else {
    // Intenta comprimir; si el navegador no puede decodificar el formato (ej. HEIC/HEIF),
    // sube el archivo original tal cual sin bloquear al usuario.
    try {
      const blob = await compressImage(fileOrBlob);
      uploadFile = new File([blob], `foto_${Date.now()}.jpg`, {
        type: 'image/jpeg',
      });
    } catch {
      const origName = fileOrBlob?.name || '';
      const matchedExt = origName.includes('.')
        ? origName.split('.').pop().toLowerCase().replace(/[^a-z0-9]/g, '')
        : '';
      ext = matchedExt || 'jpg';
      contentType = fileOrBlob?.type || 'image/jpeg';
      uploadFile =
        fileOrBlob instanceof File
          ? fileOrBlob
          : new File([fileOrBlob], `foto_${Date.now()}.${ext}`, {
              type: contentType,
            });
    }
  }

  const path = `${productId}/${Date.now()}.${ext}`;
  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(path, uploadFile, {
      contentType,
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
