import React, { useEffect, useRef, useState } from 'react';
import { X, Camera, RotateCcw, Loader2, AlertCircle, Smartphone } from 'lucide-react';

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
  const [videoReady, setVideoReady] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [error, setError] = useState('');

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape' && !capturing) onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [capturing, onClose]);

  useEffect(() => {
    function onVisibility() {
      if (document.visibilityState === 'hidden') {
        stopStream();
        onClose();
      }
    }
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [onClose]);

  useEffect(() => {
    let cancelled = false;

    async function requestStream(mode) {
      const attempts = [
        {
          video: {
            facingMode: { ideal: mode },
            width: { ideal: 1280 },
            height: { ideal: 960 },
          },
          audio: false,
        },
        {
          video: { facingMode: mode },
          audio: false,
        },
        {
          video: true,
          audio: false,
        },
      ];

      let lastErr = null;
      for (const constraints of attempts) {
        try {
          return await navigator.mediaDevices.getUserMedia(constraints);
        } catch (err) {
          lastErr = err;
          if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
            throw err;
          }
        }
      }
      throw lastErr || new Error('No se pudo abrir la cámara');
    }

    async function startCamera() {
      setStarting(true);
      setVideoReady(false);
      setError('');
      stopStream();

      if (typeof window !== 'undefined' && !window.isSecureContext) {
        setError('La cámara integrada requiere conexión segura (HTTPS). Usa la cámara del sistema.');
        setStarting(false);
        return;
      }

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setError('Tu navegador no soporta cámara integrada. Usa la cámara del sistema.');
        setStarting(false);
        return;
      }

      try {
        const stream = await requestStream(facingMode);
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play();
          if (!cancelled && video.videoWidth > 0) {
            setVideoReady(true);
          }
        }
      } catch (err) {
        if (!cancelled) {
          const name = err?.name || '';
          if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
            setError(
              'Permiso de cámara denegado. Actívalo en el candado de la barra de dirección o usa la cámara del sistema.'
            );
          } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
            setError('No se detectó ninguna cámara disponible en este dispositivo.');
          } else if (name === 'NotReadableError' || name === 'TrackStartError') {
            setError(
              'La cámara está siendo usada por otra aplicación. Ciérrala o usa la cámara del sistema.'
            );
          } else {
            setError('No se pudo abrir la cámara integrada. Puedes usar la cámara del sistema.');
          }
        }
      } finally {
        if (!cancelled) setStarting(false);
      }
    }

    startCamera();

    return () => {
      cancelled = true;
      stopStream();
    };
  }, [facingMode]);

  function handleUseNativeCamera() {
    stopStream();
    if (onFallbackNative) {
      // Ejecutar antes de cerrar para preservar el gesto del usuario en iOS Safari
      onFallbackNative();
    }
    onClose();
  }

  function handleSnap() {
    if (capturing) return;
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight || video.readyState < 2) {
      setError('La cámara aún está enfocando. Espera un segundo e intenta de nuevo.');
      return;
    }

    setCapturing(true);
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
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(video, 0, 0, w, h);

    canvas.toBlob(
      (blob) => {
        canvas.width = 0;
        canvas.height = 0;
        if (blob && blob.size > 0) {
          stopStream();
          onCapture(blob);
        } else {
          setCapturing(false);
          setError('No se pudo capturar la imagen. Intenta de nuevo o usa la cámara del sistema.');
        }
      },
      'image/jpeg',
      0.82
    );
  }

  return (
    <div className="fixed inset-0 h-[100dvh] z-[60] bg-black flex flex-col">
      {/* Barra superior */}
      <div className="px-4 py-3 flex items-center justify-between text-white bg-black/75 shrink-0">
        <span className="text-sm font-semibold">Tomar foto del producto</span>
        <div className="flex items-center gap-2">
          {onFallbackNative && !error && (
            <button
              type="button"
              onClick={handleUseNativeCamera}
              className="px-2.5 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-[11px] font-medium flex items-center gap-1 transition"
              title="Abrir cámara nativa del teléfono"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Nativa</span>
            </button>
          )}
          <button
            type="button"
            disabled={starting || capturing}
            onClick={() =>
              setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))
            }
            className="p-2 rounded-full bg-white/15 hover:bg-white/25 disabled:opacity-40 transition"
            title="Cambiar cámara"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              stopStream();
              onClose();
            }}
            className="p-2 rounded-full bg-white/15 hover:bg-white/25 transition"
            title="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Visor de cámara */}
      <div className="flex-1 min-h-0 relative flex items-center justify-center overflow-hidden bg-black">
        {(starting || (!videoReady && !error)) && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-white/80 z-10 pointer-events-none">
            <Loader2 className="w-8 h-8 animate-spin mb-2" />
            <span className="text-xs">Abriendo cámara...</span>
          </div>
        )}

        {error ? (
          <div className="max-w-xs mx-auto text-center text-white p-5 space-y-3">
            <AlertCircle className="w-10 h-10 text-amber-400 mx-auto" />
            <p className="text-sm leading-relaxed">{error}</p>
            <div className="flex flex-col gap-2 pt-2">
              {onFallbackNative && (
                <button
                  type="button"
                  onClick={handleUseNativeCamera}
                  className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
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
            onLoadedMetadata={(e) => {
              if (e.currentTarget.videoWidth > 0) setVideoReady(true);
            }}
            onPlaying={() => setVideoReady(true)}
            className={`w-full h-full object-contain ${
              facingMode === 'user' ? 'scale-x-[-1]' : ''
            }`}
          />
        )}
      </div>

      {/* Botón disparador */}
      {!error && (
        <div className="pt-4 pb-[max(1.75rem,env(safe-area-inset-bottom))] bg-black/85 flex items-center justify-center shrink-0">
          <button
            type="button"
            disabled={starting || !videoReady || capturing}
            onClick={handleSnap}
            className="w-16 h-16 rounded-full bg-white border-4 border-emerald-500 active:scale-95 disabled:opacity-40 transition flex items-center justify-center shadow-lg"
            aria-label="Capturar foto"
          >
            {capturing ? (
              <Loader2 className="w-7 h-7 animate-spin text-emerald-800" />
            ) : (
              <Camera className="w-7 h-7 text-emerald-800" />
            )}
          </button>
        </div>
      )}
    </div>
  );
}
