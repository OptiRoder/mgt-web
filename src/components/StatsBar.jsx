import React from 'react';
import {
  calcValorTotal,
  formatRD,
  isPendingStatus,
  isUpdatedToday,
} from '../lib/inventory';

export default function StatsBar({ products, onFilterStatus, activeStatus }) {
  const totalItems = products.length;
  const valorTotal = products.reduce((acc, p) => acc + calcValorTotal(p), 0);
  const actualizadosHoy = products.filter((p) => isUpdatedToday(p)).length;
  const otraZona = products.filter((p) => p.estado === 'Posible en otra zona').length;
  const pendientes = products.filter((p) => isPendingStatus(p)).length;

  const cellBase =
    'relative text-left px-4 py-3.5 transition focus:outline-none focus-visible:bg-stone-50';

  return (
    <div className="bg-white rounded-xl border border-stone-200/90 overflow-hidden grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-y sm:divide-y-0 divide-stone-200/80 sm:divide-x">
      <button
        type="button"
        onClick={() => onFilterStatus('Todos')}
        className={`${cellBase} hover:bg-stone-50/80 ${
          activeStatus === 'Todos' ? 'bg-stone-50/70' : ''
        }`}
      >
        <div className="text-[11px] font-medium uppercase tracking-[0.06em] text-stone-500">
          Artículos
        </div>
        <div className="mt-1 font-mono tabular-nums text-xl sm:text-2xl font-semibold text-stone-900 tracking-tight">
          {totalItems}
        </div>
        {activeStatus === 'Todos' && (
          <span className="absolute inset-x-0 bottom-0 h-0.5 bg-mgt-700" />
        )}
      </button>

      <div className={`${cellBase} border-l sm:border-l-0 border-stone-200/80`}>
        <div className="text-[11px] font-medium uppercase tracking-[0.06em] text-stone-500">
          Valor estimado
        </div>
        <div
          className="mt-1 font-mono tabular-nums text-lg sm:text-xl font-semibold text-stone-900 tracking-tight truncate"
          title={formatRD(valorTotal)}
        >
          {formatRD(valorTotal)}
        </div>
      </div>

      <button
        type="button"
        onClick={() =>
          onFilterStatus(activeStatus === '__hoy__' ? 'Todos' : '__hoy__')
        }
        className={`${cellBase} hover:bg-stone-50/80 ${
          activeStatus === '__hoy__' ? 'bg-mgt-50/50' : ''
        }`}
      >
        <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.06em] text-stone-500">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
          <span>Hoy</span>
        </div>
        <div className="mt-1 font-mono tabular-nums text-xl sm:text-2xl font-semibold text-mgt-700 tracking-tight">
          {actualizadosHoy}
        </div>
        {activeStatus === '__hoy__' && (
          <span className="absolute inset-x-0 bottom-0 h-0.5 bg-mgt-700" />
        )}
      </button>

      <button
        type="button"
        onClick={() =>
          onFilterStatus(
            activeStatus === 'Posible en otra zona' ? 'Todos' : 'Posible en otra zona'
          )
        }
        className={`${cellBase} border-l sm:border-l-0 border-stone-200/80 hover:bg-stone-50/80 ${
          activeStatus === 'Posible en otra zona' ? 'bg-sky-50/50' : ''
        }`}
      >
        <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.06em] text-stone-500">
          <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />
          <span>Otra zona</span>
        </div>
        <div className="mt-1 font-mono tabular-nums text-xl sm:text-2xl font-semibold text-sky-700 tracking-tight">
          {otraZona}
        </div>
        {activeStatus === 'Posible en otra zona' && (
          <span className="absolute inset-x-0 bottom-0 h-0.5 bg-sky-600" />
        )}
      </button>

      <button
        type="button"
        onClick={() =>
          onFilterStatus(activeStatus === '__pendientes__' ? 'Todos' : '__pendientes__')
        }
        className={`${cellBase} col-span-2 sm:col-span-1 hover:bg-stone-50/80 ${
          activeStatus === '__pendientes__' ? 'bg-amber-50/50' : ''
        }`}
      >
        <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.06em] text-stone-500">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
          <span>Pendientes</span>
        </div>
        <div className="mt-1 font-mono tabular-nums text-xl sm:text-2xl font-semibold text-amber-700 tracking-tight">
          {pendientes}
        </div>
        {activeStatus === '__pendientes__' && (
          <span className="absolute inset-x-0 bottom-0 h-0.5 bg-amber-600" />
        )}
      </button>
    </div>
  );
}
