import React, { useEffect, useRef, useState } from 'react';
import { X, Camera, RotateCcw, Loader2, AlertCircle } from 'lucide-react';

/**
 * Cámara integrada dentro del navegador (getUserMedia).
 * Evita que Android cierre la pestaña de Chrome/Brave por "memoria insuficiente"
 * al cambiar a la app externa de Cámara. Funciona en Android e iOS (HTTPS).
 */
export default function CameraCaptureModal({ onCapture, onClose, onFallbackNative }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [facingMode, setFacingMode] = useState('environment');
  const [starting, setStarting] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function startCamera() {
      setStarting(true);
      setError('');
      // Detener stream anterior si existía
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setError('Tu navegador no soporta cámara integrada.');
        setStarting(false);
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1280 },
            height: { ideal: 960 },
          },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err?.name === 'NotAllowedError'
              ? 'Permiso de cámara denegado. Actívalo en el candado de la barra de dirección.'
              : 'No se pudo abrir la cámara integrada.'
          );
        }
      } finally {
        if (!cancelled) setStarting(false);
      }
    }

    startCamera();

    return () => {
      cancelled = true;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [facingMode]);

  function handleSnap() {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;

    const maxDim = 1024;
    let w = video.videoWidth;
    let h = video.videoHeight;
    if (w > maxDim || h > maxDim) {
      if (w > h) {
        h = Math.round((h * maxDim) / w);
        w = maxDim;
      } else {
        w = Math.round((w * maxDim) / h);
        h = maxDim;
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, w, h);

    canvas.toBlob(
      (blob) => {
        canvas.width = 0;
        canvas.height = 0;
        if (blob) {
          if (streamRef.current) {
            streamRef.current.getTracks().forEach((t) => t.stop());
            streamRef.current = null;
          }
          onCapture(blob);
        }
      },
      'image/jpeg',
      0.8
    );
  }

  return (
    <div className="fixed inset-0 z-[60] bg-black flex flex-col">
      {/* Barra superior */}
      <div className="px-4 py-3 flex items-center justify-between text-white bg-black/70">
        <span className="text-sm font-semibold">Tomar foto del producto</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))
            }
            className="p-2 rounded-full bg-white/15 hover:bg-white/25 transition"
            title="Cambiar cámara"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full bg-white/15 hover:bg-white/25 transition"
            title="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Visor de cámara */}
      <div className="flex-1 relative flex items-center justify-center overflow-hidden bg-black">
        {starting && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-white/80 z-10">
            <Loader2 className="w-8 h-8 animate-spin mb-2" />
            <span className="text-xs">Abriendo cámara...</span>
          </div>
        )}

        {error ? (
          <div className="max-w-xs mx-auto text-center text-white p-5 space-y-3">
            <AlertCircle className="w-10 h-10 text-amber-400 mx-auto" />
            <p className="text-sm">{error}</p>
            <div className="flex flex-col gap-2 pt-2">
              {onFallbackNative && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onFallbackNative();
                  }}
                  className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
                >
                  Usar cámara del sistema
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-white/15 text-white text-xs font-semibold"
              >
                Cerrar
              </button>
            </div>
          </div>
        ) : (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-contain"
          />
        )}
      </div>

      {/* Botón disparador */}
      {!error && (
        <div className="py-5 pb-7 bg-black/80 flex items-center justify-center">
          <button
            type="button"
            disabled={starting}
            onClick={handleSnap}
            className="w-16 h-16 rounded-full bg-white border-4 border-emerald-500 active:scale-95 disabled:opacity-40 transition flex items-center justify-center shadow-lg"
            aria-label="Capturar foto"
          >
            <Camera className="w-7 h-7 text-emerald-800" />
          </button>
        </div>
      )}
    </div>
  );
}
