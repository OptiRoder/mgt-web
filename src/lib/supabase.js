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
 * grandes de cámara en Android/iOS). Respeta orientación EXIF de fotos verticales
 * del celular y libera el canvas/objectURL inmediatamente.
 */
export async function compressImage(file, maxSize = 1024, quality = 0.8) {
  if (!file || file.size === 0) {
    throw new Error('La foto está vacía o no se pudo leer.');
  }

  // Ruta optimizada de baja memoria (Chrome Android, Safari 15+, Edge, Firefox)
  // Nota: NO usamos resizeWidth/resizeHeight en createImageBitmap porque en iOS/Android
  // puede deformar fotos verticales con orientación EXIF 6/8.
  if (typeof createImageBitmap === 'function') {
    let bitmap = null;
    try {
      bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      let width = bitmap.width;
      let height = bitmap.height;

      if (!width || !height) {
        throw new Error('Dimensiones de imagen inválidas');
      }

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
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(bitmap, 0, 0, width, height);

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
      // Fallback al método con ObjectURL si el navegador no soporta imageOrientation
    } finally {
      if (bitmap) {
        try {
          bitmap.close();
        } catch {
          // ignore
        }
      }
    }
  }

  // Fallback seguro usando ObjectURL (sin convertir a base64 en RAM)
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Archivo de imagen inválido o formato no soportado'));
    };
    img.onload = () => {
      let width = img.naturalWidth || img.width;
      let height = img.naturalHeight || img.height;
      if (!width || !height) {
        URL.revokeObjectURL(objectUrl);
        return reject(new Error('Imagen inválida'));
      }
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
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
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

function generateFolderId(productId) {
  if (productId) return String(productId);
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `tmp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function uploadProductImage(productId, fileOrBlob) {
  if (!fileOrBlob || fileOrBlob.size === 0) {
    throw new Error('La foto seleccionada está vacía. Intenta tomarla de nuevo.');
  }

  let uploadFile = null;
  let ext = 'jpg';
  let contentType = 'image/jpeg';

  // Si ya es un JPEG comprimido pequeño (ej. desde la cámara integrada o precompresión), súbelo directo
  if (
    fileOrBlob instanceof Blob &&
    fileOrBlob.type === 'image/jpeg' &&
    fileOrBlob.size < 650000
  ) {
    uploadFile = new File([fileOrBlob], `foto_${Date.now()}.jpg`, {
      type: 'image/jpeg',
    });
  } else {
    // Intenta comprimir; si el navegador no puede decodificar el formato (ej. HEIC/HEIF),
    // sube el archivo original tal cual sin bloquear al usuario (hasta 12 MB).
    try {
      const blob = await compressImage(fileOrBlob);
      uploadFile = new File([blob], `foto_${Date.now()}.jpg`, {
        type: 'image/jpeg',
      });
    } catch {
      if (fileOrBlob.size > 12 * 1024 * 1024) {
        throw new Error(
          'La foto es demasiado pesada (más de 12 MB) y no se pudo comprimir. Toma la foto con la cámara integrada.'
        );
      }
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

  const folder = generateFolderId(productId);
  const rand = Math.random().toString(36).slice(2, 7);
  const path = `${folder}/${Date.now()}_${rand}.${ext}`;
  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(path, uploadFile, {
      contentType,
      upsert: true,
    });
  if (error) {
    const msg = String(error.message || '');
    if (msg.toLowerCase().includes('failed to fetch') || msg.toLowerCase().includes('network')) {
      throw new Error('Sin conexión al subir la foto. Verifica tu internet e intenta de nuevo.');
    }
    if (msg.toLowerCase().includes('row-level security') || msg.toLowerCase().includes('unauthorized') || msg.toLowerCase().includes('jwt')) {
      throw new Error('Tu sesión expiró. Cierra sesión y vuelve a entrar para subir fotos.');
    }
    throw new Error(`No se pudo subir la foto: ${msg}`);
  }
  return path;
}

export async function deleteProductImage(path) {
  if (!path || path.startsWith('http') || path.startsWith('./') || path.startsWith('/')) return;
  try {
    await supabase.storage.from(STORAGE_BUCKET).remove([path]);
  } catch {
    // Limpieza no crítica: nunca debe bloquear el guardado
  }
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
