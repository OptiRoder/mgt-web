import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export default function ImageLightbox({ src, title, subtitle, onClose }) {
  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!src) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Vista ampliada de imagen'}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-stone-950/90 backdrop-blur-sm flex flex-col items-center justify-center p-4"
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute top-4 right-4 p-2.5 rounded-full bg-white/15 hover:bg-white/25 text-white transition"
        aria-label="Cerrar vista ampliada"
      >
        <X className="w-6 h-6" />
      </button>

      <div
        onClick={(e) => e.stopPropagation()}
        className="max-w-3xl w-full flex flex-col items-center"
      >
        <img
          src={src}
          alt={title || 'Producto'}
          className="max-h-[78vh] max-w-full rounded-2xl object-contain bg-white shadow-2xl"
        />
        {(title || subtitle) && (
          <div className="mt-3 text-center text-white">
            <div className="text-sm sm:text-base font-semibold">{title}</div>
            {subtitle && <div className="text-xs text-stone-300 mt-0.5">{subtitle}</div>}
          </div>
        )}
      </div>
    </div>
  );
}
