import React from 'react';
import { Package, DollarSign, CheckCircle2, MapPin, AlertTriangle } from 'lucide-react';
import { calcValorTotal, formatRD, isUpdatedToday } from '../lib/inventory';

export default function StatsBar({ products, onFilterStatus, activeStatus }) {
  const totalItems = products.length;
  const valorTotal = products.reduce((acc, p) => acc + calcValorTotal(p), 0);
  const actualizadosHoy = products.filter((p) => isUpdatedToday(p)).length;
  const otraZona = products.filter((p) => p.estado === 'Posible en otra zona').length;
  const pendientes = products.filter(
    (p) => p.estado === 'Pendiente detalle' || p.estado === 'Sin actualizar 2do nivel'
  ).length;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3">
      <button
        type="button"
        onClick={() => onFilterStatus('Todos')}
        className={`text-left bg-white rounded-xl p-3.5 border transition shadow-sm ${
          activeStatus === 'Todos'
            ? 'border-indigo-400 ring-2 ring-indigo-500/15'
            : 'border-slate-200/80 hover:border-slate-300'
        }`}
      >
        <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
          <span>Total Artículos</span>
          <Package className="w-4 h-4 text-indigo-500" />
        </div>
        <div className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
          {totalItems}
        </div>
      </button>

      <div className="bg-white rounded-xl p-3.5 border border-slate-200/80 shadow-sm col-span-1">
        <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
          <span>Valor Estimado</span>
          <DollarSign className="w-4 h-4 text-emerald-600" />
        </div>
        <div className="text-lg sm:text-xl font-bold text-slate-900 mt-1 truncate">
          {formatRD(valorTotal)}
        </div>
      </div>

      <button
        type="button"
        onClick={() =>
          onFilterStatus(activeStatus === 'Actualizado hoy' ? 'Todos' : 'Actualizado hoy')
        }
        className={`text-left bg-white rounded-xl p-3.5 border transition shadow-sm ${
          activeStatus === 'Actualizado hoy'
            ? 'border-emerald-400 ring-2 ring-emerald-500/15'
            : 'border-slate-200/80 hover:border-emerald-300'
        }`}
      >
        <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
          <span>Actualizados hoy</span>
          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
        </div>
        <div className="text-xl sm:text-2xl font-bold text-emerald-700 mt-1">
          {actualizadosHoy}
        </div>
      </button>

      <button
        type="button"
        onClick={() =>
          onFilterStatus(
            activeStatus === 'Posible en otra zona' ? 'Todos' : 'Posible en otra zona'
          )
        }
        className={`text-left bg-white rounded-xl p-3.5 border transition shadow-sm ${
          activeStatus === 'Posible en otra zona'
            ? 'border-sky-400 ring-2 ring-sky-500/15'
            : 'border-slate-200/80 hover:border-sky-300'
        }`}
      >
        <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
          <span>Revisar otra zona</span>
          <MapPin className="w-4 h-4 text-sky-500" />
        </div>
        <div className="text-xl sm:text-2xl font-bold text-sky-700 mt-1">
          {otraZona}
        </div>
      </button>

      <button
        type="button"
        onClick={() =>
          onFilterStatus(
            activeStatus === 'Pendiente detalle' ? 'Todos' : 'Pendiente detalle'
          )
        }
        className={`text-left bg-white rounded-xl p-3.5 border transition shadow-sm col-span-2 sm:col-span-1 ${
          activeStatus === 'Pendiente detalle'
            ? 'border-amber-400 ring-2 ring-amber-500/15'
            : 'border-slate-200/80 hover:border-amber-300'
        }`}
      >
        <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
          <span>Pendientes / 2do niv.</span>
          <AlertTriangle className="w-4 h-4 text-amber-500" />
        </div>
        <div className="text-xl sm:text-2xl font-bold text-amber-700 mt-1">
          {pendientes}
        </div>
      </button>
    </div>
  );
}
