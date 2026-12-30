import React, { useEffect, useState } from 'react';
import {
  Camera,
  MapPin,
  Minus,
  Plus,
  Pencil,
  Check,
  ZoomIn,
  AlertCircle,
} from 'lucide-react';
import {
  calcValorTotal,
  formatRD,
  getCategoryMeta,
  getDynamicStatusMeta,
  getStockAlert,
  isUpdatedToday,
  toNumber,
} from '../lib/inventory';

export default function ProductCard({
  product,
  imageUrl,
  categories,
  statuses,
  onEdit,
  onQuickStep,
  onMarkToday,
  onZoom,
}) {
  const cat = getCategoryMeta(product.categoria, categories);
  const status = getDynamicStatusMeta(product, statuses);
  const stockAlert = getStockAlert(product);
  const [imgBroken, setImgBroken] = useState(false);

  useEffect(() => {
    setImgBroken(false);
  }, [imageUrl]);

  const hasRealImg = Boolean(imageUrl) && !imgBroken;
  const valorTotal = calcValorTotal(product);
  const isEnvase = product.categoria === 'Envases';
  const isAlreadyToday = isUpdatedToday(product);

  // Campo principal para ajuste rápido (+/-)
  const stepField =
    isEnvase ||
    (product.cant_mayor !== null &&
      product.cant_mayor !== undefined &&
      product.cant_mayor !== '')
      ? 'cant_mayor'
      : 'cant_unitaria';
  const stepLabel =
    stepField === 'cant_mayor'
      ? product.presentacion_mayor || (isEnvase ? 'Faldos' : 'Mayor')
      : product.unidad_minima || 'Unid.';
  const currentStepVal = toNumber(product[stepField]);

  return (
    <article
      className={`bg-white rounded-xl border transition-colors overflow-hidden flex flex-col ${
        stockAlert.isAlert
          ? 'border-rose-300/90 hover:border-rose-400'
          : 'border-stone-200/90 hover:border-stone-300'
      }`}
    >
      {/* Fotografía limpia sin sobrecarga de etiquetas */}
      <div
        onClick={() =>
          hasRealImg
            ? onZoom({
                src: imageUrl,
                title: product.descripcion,
                subtitle: [
                  product.codigo ? `#${product.codigo}` : null,
                  product.subcategoria_tamano,
                ]
                  .filter(Boolean)
                  .join(' · '),
              })
            : onEdit(product)
        }
        className="relative h-40 bg-stone-100 cursor-pointer group overflow-hidden flex items-center justify-center border-b border-stone-100"
      >
        {hasRealImg ? (
          <>
            <img
              src={imageUrl}
              alt={product.descripcion}
              loading="lazy"
              onError={() => setImgBroken(true)}
              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
            />
            <span className="absolute bottom-2 right-2 bg-stone-950/65 text-white p-1.5 rounded-md opacity-0 group-hover:opacity-100 transition">
              <ZoomIn className="w-3.5 h-3.5" />
            </span>
          </>
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-stone-100 relative">
            <img
              src={cat.genericImage}
              alt={product.descripcion}
              loading="lazy"
              className="w-full h-full object-cover opacity-80 saturate-75 group-hover:scale-[1.03] transition-transform duration-300"
            />
            <span className="absolute bottom-2 right-2 bg-stone-950/70 text-white text-[10px] font-medium px-2 py-0.5 rounded-md flex items-center gap-1">
              <Camera className="w-2.5 h-2.5" /> Agregar foto
            </span>
          </div>
        )}

        {product.codigo && (
          <span className="absolute top-2 right-2 bg-stone-950/75 text-white text-[10px] font-mono font-medium px-1.5 py-0.5 rounded">
            #{product.codigo}
          </span>
        )}

        {stockAlert.isAlert && (
          <span className="absolute bottom-2 left-2 bg-rose-600 text-white text-[10px] font-semibold px-2 py-0.5 rounded flex items-center gap-1">
            <AlertCircle className="w-3 h-3" />
            {stockAlert.label}
          </span>
        )}
      </div>

      {/* Contenido */}
      <div className="p-3.5 flex-1 flex flex-col">
        {/* Eyebrow: Categoría + Estado */}
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <span className="text-[10px] font-semibold uppercase tracking-[0.06em] text-stone-500 truncate">
            {cat.label}
          </span>
          <span
            className={`shrink-0 inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full border ${status.badge}`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
            {status.label}
          </span>
        </div>

        {/* Título y metadatos */}
        <button
          type="button"
          onClick={() => onEdit(product)}
          className="text-left group"
        >
          <h3 className="font-semibold text-stone-900 text-sm leading-snug group-hover:text-mgt-700 transition line-clamp-2">
            {product.descripcion}
          </h3>
          {(product.subcategoria_tamano || product.marca) && (
            <p className="text-xs text-stone-500 mt-0.5 truncate">
              {[product.subcategoria_tamano, product.marca].filter(Boolean).join(' · ')}
            </p>
          )}
        </button>

        {product.ubicacion && (
          <div className="mt-1.5 text-[11px] text-stone-400 flex items-center gap-1 truncate">
            <MapPin className="w-3 h-3 shrink-0" />
            <span className="truncate">{product.ubicacion}</span>
          </div>
        )}

        {/* Ledger de existencias (sin cajas anidadas) */}
        <div className="mt-auto pt-3">
          <div className="border-t border-stone-100 pt-2.5 grid grid-cols-2 divide-x divide-stone-100">
            <div className="pr-2.5">
              <div className="text-[10px] uppercase tracking-[0.05em] text-stone-400 font-medium truncate">
                {product.unidad_minima || 'Unitario'}
              </div>
              <div className="font-mono tabular-nums text-sm font-semibold text-stone-900 mt-0.5">
                {product.cant_unitaria ?? '—'}
              </div>
              {product.precio_unitario ? (
                <div className="font-mono tabular-nums text-[11px] text-stone-500">
                  {formatRD(product.precio_unitario)}
                </div>
              ) : null}
            </div>

            <div className="pl-2.5">
              <div className="text-[10px] uppercase tracking-[0.05em] text-stone-400 font-medium truncate">
                {product.presentacion_mayor || (isEnvase ? 'Faldo' : 'Mayor')}
              </div>
              <div className="font-mono tabular-nums text-sm font-semibold text-stone-900 mt-0.5">
                {product.cant_mayor ?? '—'}
                {isEnvase && product.unidades_por_mayor ? (
                  <span className="text-[10px] font-normal text-stone-400 ml-1">
                    ×{product.unidades_por_mayor}
                  </span>
                ) : null}
              </div>
              {product.precio_mayor ? (
                <div className="font-mono tabular-nums text-[11px] text-stone-500">
                  {formatRD(product.precio_mayor)}
                </div>
              ) : null}
            </div>
          </div>

          {/* Footer: Valor + Controles */}
          <div className="mt-2.5 pt-2.5 border-t border-stone-100 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10px] text-stone-400 uppercase tracking-[0.05em] font-medium">
                Valor
              </div>
              <div className="font-mono tabular-nums text-sm font-semibold text-mgt-700 truncate">
                {formatRD(valorTotal)}
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {!isAlreadyToday && (
                <button
                  type="button"
                  onClick={() => onMarkToday(product)}
                  className="w-7 h-7 flex items-center justify-center rounded-md border border-stone-200 hover:border-mgt-700/40 hover:bg-mgt-50 text-stone-500 hover:text-mgt-700 transition"
                  title="Marcar como Actualizado hoy"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
              )}

              <div
                className="flex items-center bg-stone-100/90 rounded-md p-0.5 border border-stone-200/80"
                title={`Ajustar rápido: ${stepLabel}`}
              >
                <button
                  type="button"
                  onClick={() => onQuickStep(product, stepField, -1)}
                  disabled={currentStepVal <= 0}
                  className="w-6 h-6 flex items-center justify-center rounded hover:bg-white active:scale-95 disabled:opacity-35 text-stone-700 transition"
                  aria-label="Restar 1"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <span className="px-1.5 font-mono tabular-nums text-xs font-semibold text-stone-900 min-w-[24px] text-center">
                  {currentStepVal}
                </span>
                <button
                  type="button"
                  onClick={() => onQuickStep(product, stepField, 1)}
                  className="w-6 h-6 flex items-center justify-center rounded hover:bg-white active:scale-95 text-stone-700 transition"
                  aria-label="Sumar 1"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => onEdit(product)}
                className="w-7 h-7 flex items-center justify-center rounded-md border border-stone-200 hover:border-stone-300 hover:bg-stone-100 text-stone-600 transition"
                title="Editar producto y foto"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
