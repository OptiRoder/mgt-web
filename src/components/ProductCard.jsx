import React from 'react';
import { Camera, MapPin, Minus, Plus, Pencil } from 'lucide-react';
import {
  calcValorTotal,
  formatRD,
  getCategoryMeta,
  getStatusMeta,
  toNumber,
} from '../lib/inventory';

export default function ProductCard({
  product,
  imageUrl,
  categories,
  statuses,
  onEdit,
  onQuickStep,
}) {
  const cat = getCategoryMeta(product.categoria, categories);
  const status = getStatusMeta(product.estado, statuses);
  const displayImg = imageUrl || cat.genericImage;
  const isGeneric = !imageUrl;
  const valorTotal = calcValorTotal(product);
  const isEnvase = product.categoria === 'Envases';

  // Campo principal para ajuste rápido (+/-)
  const stepField =
    isEnvase || (product.cant_mayor !== null && product.cant_mayor !== undefined && product.cant_mayor !== '')
      ? 'cant_mayor'
      : 'cant_unitaria';
  const stepLabel =
    stepField === 'cant_mayor'
      ? product.presentacion_mayor || (isEnvase ? 'Faldos' : 'Mayor')
      : product.unidad_minima || 'Unid.';
  const currentStepVal = toNumber(product[stepField]);

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md transition overflow-hidden flex flex-col">
      {/* Imagen real o genérica */}
      <div
        onClick={() => onEdit(product)}
        className="relative h-40 bg-white cursor-pointer group overflow-hidden flex items-center justify-center border-b border-slate-100"
      >
        {displayImg ? (
          <img
            src={displayImg}
            alt={product.descripcion}
            loading="lazy"
            className={`w-full h-full object-cover group-hover:scale-105 transition duration-300 ${
              isGeneric ? 'opacity-90' : ''
            }`}
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-slate-400 select-none">
            <span className="text-4xl mb-1 opacity-80">{cat.emoji}</span>
            <span className="text-[11px] font-medium flex items-center gap-1 text-slate-400">
              <Camera className="w-3 h-3" /> Sin foto
            </span>
          </div>
        )}

        {isGeneric && (
          <span className="absolute bottom-2 right-2 bg-slate-900/70 backdrop-blur text-white text-[10px] font-medium px-2 py-0.5 rounded-md flex items-center gap-1">
            <Camera className="w-2.5 h-2.5" /> Genérica
          </span>
        )}

        {/* Categoría arriba izquierda */}
        <span className="absolute top-2.5 left-2.5 bg-white/95 backdrop-blur text-slate-700 text-[11px] font-semibold px-2 py-0.5 rounded-lg shadow-sm border border-slate-200/70">
          {cat.emoji} {cat.label}
        </span>

        {/* Código arriba derecha */}
        {product.codigo && (
          <span className="absolute top-2.5 right-2.5 bg-slate-900/80 backdrop-blur text-white text-[11px] font-mono px-2 py-0.5 rounded-lg">
            #{product.codigo}
          </span>
        )}
      </div>

      {/* Cuerpo */}
      <div className="p-3.5 flex-1 flex flex-col">
        {/* Estado */}
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <span
            className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-0.5 rounded-full border ${status.badge}`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
            {status.label}
          </span>
          {product.ubicacion && (
            <span className="text-[11px] text-slate-500 flex items-center gap-0.5 truncate">
              <MapPin className="w-3 h-3 shrink-0" />
              {product.ubicacion}
            </span>
          )}
        </div>

        {/* Nombre y detalles */}
        <button
          type="button"
          onClick={() => onEdit(product)}
          className="text-left group"
        >
          <h3 className="font-semibold text-slate-900 text-sm leading-snug group-hover:text-indigo-600 transition line-clamp-2">
            {product.descripcion}
          </h3>
          {(product.subcategoria_tamano || product.marca) && (
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              {[product.subcategoria_tamano, product.marca].filter(Boolean).join(' · ')}
            </p>
          )}
        </button>

        {/* Bloque de existencias y precios */}
        <div className="mt-3 pt-2.5 border-t border-slate-100 grid grid-cols-2 gap-2 text-xs">
          <div className="bg-slate-50 rounded-lg p-2">
            <div className="text-[10px] uppercase tracking-wide text-slate-400 font-semibold">
              {product.unidad_minima || 'Unitario'}
            </div>
            <div className="font-bold text-slate-800 mt-0.5">
              {product.cant_unitaria ?? '—'}
            </div>
            {product.precio_unitario ? (
              <div className="text-[11px] text-slate-500">
                {formatRD(product.precio_unitario)}
              </div>
            ) : null}
          </div>

          <div className="bg-slate-50 rounded-lg p-2">
            <div className="text-[10px] uppercase tracking-wide text-slate-400 font-semibold truncate">
              {product.presentacion_mayor || (isEnvase ? 'Faldo' : 'Mayor')}
            </div>
            <div className="font-bold text-slate-800 mt-0.5">
              {product.cant_mayor ?? '—'}
              {isEnvase && product.unidades_por_mayor ? (
                <span className="text-[10px] font-normal text-slate-400 ml-1">
                  (×{product.unidades_por_mayor})
                </span>
              ) : null}
            </div>
            {product.precio_mayor ? (
              <div className="text-[11px] text-slate-500">
                {formatRD(product.precio_mayor)}
              </div>
            ) : null}
          </div>
        </div>

        {/* Footer: Valor total + Controles rápidos */}
        <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
          <div>
            <div className="text-[10px] text-slate-400 uppercase font-semibold">
              Valor Total
            </div>
            <div className="text-sm font-bold text-emerald-700">
              {formatRD(valorTotal)}
            </div>
          </div>

          <div className="flex items-center gap-1">
            <div
              className="flex items-center bg-slate-100 rounded-lg p-0.5 border border-slate-200"
              title={`Ajustar rápido: ${stepLabel}`}
            >
              <button
                type="button"
                onClick={() => onQuickStep(product, stepField, -1)}
                disabled={currentStepVal <= 0}
                className="w-7 h-7 flex items-center justify-center rounded-md hover:bg-white active:scale-95 disabled:opacity-40 text-slate-700 transition"
                aria-label="Restar 1"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="px-1.5 text-xs font-bold text-slate-800 min-w-[24px] text-center">
                {currentStepVal}
              </span>
              <button
                type="button"
                onClick={() => onQuickStep(product, stepField, 1)}
                className="w-7 h-7 flex items-center justify-center rounded-md hover:bg-white active:scale-95 text-slate-700 transition"
                aria-label="Sumar 1"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => onEdit(product)}
              className="w-8 h-8 flex items-center justify-center rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-600 transition"
              title="Editar producto y foto"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
