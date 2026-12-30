import React, { useEffect, useState } from 'react';
import { X, BarChart3, History, Loader2, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { supabase } from '../lib/supabase';
import {
  calcValorTotal,
  formatRD,
  getCategoryMeta,
  getStockAlert,
  isPendingStatus,
  isUpdatedToday,
} from '../lib/inventory';

export default function SummaryModal({
  products,
  categories,
  onSelectCategory,
  onClose,
}) {
  const [tab, setTab] = useState('summary'); // 'summary' | 'history'
  const [movs, setMovs] = useState([]);
  const [loadingMovs, setLoadingMovs] = useState(false);
  const [movError, setMovError] = useState('');

  useEffect(() => {
    if (tab !== 'history') return;
    let active = true;
    setLoadingMovs(true);
    setMovError('');
    supabase
      .from('movimientos')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(60)
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setMovError(
            'Aún no está creada la tabla de historial. Ejecuta add_mejoras_pro.sql en Supabase.'
          );
          setMovs([]);
        } else {
          setMovs(data || []);
        }
        setLoadingMovs(false);
      });
    return () => {
      active = false;
    };
  }, [tab]);

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const allCategories = [...categories];
  for (const p of products) {
    if (p.categoria && !allCategories.some((c) => c.id === p.categoria)) {
      allCategories.push(getCategoryMeta(p.categoria, categories));
    }
  }

  const rows = allCategories.map((cat) => {
    const list = products.filter((p) => p.categoria === cat.id);
    const total = list.length;
    const valor = list.reduce((acc, p) => acc + calcValorTotal(p), 0);
    const actualizados = list.filter((p) => isUpdatedToday(p)).length;
    const pendientes = list.filter((p) => isPendingStatus(p)).length;
    const lowStock = list.filter((p) => getStockAlert(p).isAlert).length;
    const pct = total > 0 ? Math.round((actualizados / total) * 100) : 0;
    return { cat, total, valor, actualizados, pendientes, lowStock, pct };
  });

  const grandTotal = products.reduce((acc, p) => acc + calcValorTotal(p), 0);

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white w-full sm:max-w-3xl max-h-[92vh] rounded-t-2xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              Resumen e Historial
            </h2>
            <p className="text-xs text-slate-500">
              Avance por categoría y bitácora de cambios de stock
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-slate-200/70 text-slate-500 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-5 pt-3 border-b border-slate-200 flex gap-3 bg-white">
          <button
            type="button"
            onClick={() => setTab('summary')}
            className={`pb-2.5 px-2 text-xs sm:text-sm font-semibold border-b-2 transition flex items-center gap-1.5 ${
              tab === 'summary'
                ? 'border-emerald-700 text-emerald-800'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            Por Categoría
          </button>
          <button
            type="button"
            onClick={() => setTab('history')}
            className={`pb-2.5 px-2 text-xs sm:text-sm font-semibold border-b-2 transition flex items-center gap-1.5 ${
              tab === 'history'
                ? 'border-emerald-700 text-emerald-800'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <History className="w-4 h-4" />
            Historial de Movimientos
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto p-5 flex-1">
          {tab === 'summary' ? (
            <div className="space-y-3">
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 flex items-center justify-between">
                <span className="text-xs sm:text-sm font-semibold text-emerald-900">
                  Valor total del inventario ({products.length} artículos)
                </span>
                <span className="text-base sm:text-lg font-bold text-emerald-800">
                  {formatRD(grandTotal)}
                </span>
              </div>

              <div className="space-y-2.5">
                {rows.map((r) => (
                  <button
                    key={r.cat.id}
                    type="button"
                    onClick={() => {
                      onSelectCategory(r.cat.id);
                      onClose();
                    }}
                    className="w-full text-left bg-white hover:bg-slate-50 rounded-xl p-3.5 border border-slate-200 transition"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 font-semibold text-slate-900 text-sm">
                        <span>{r.cat.emoji}</span>
                        <span>{r.cat.label}</span>
                        <span className="text-xs font-normal text-slate-400">
                          ({r.total})
                        </span>
                      </div>
                      <div className="text-sm font-bold text-emerald-700">
                        {formatRD(r.valor)}
                      </div>
                    </div>

                    <div className="mt-2 w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-emerald-600 h-2 rounded-full transition-all"
                        style={{ width: `${r.pct}%` }}
                      />
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                      <span className="text-emerald-700 font-medium">
                        ✓ {r.actualizados} actualizados ({r.pct}%)
                      </span>
                      {r.pendientes > 0 && (
                        <span className="text-amber-700">
                          • {r.pendientes} pendientes
                        </span>
                      )}
                      {r.lowStock > 0 && (
                        <span className="text-rose-600 font-semibold">
                          • {r.lowStock} stock bajo/agotado
                        </span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : loadingMovs ? (
            <div className="py-16 flex justify-center text-slate-400">
              <Loader2 className="w-6 h-6 animate-spin text-emerald-700" />
            </div>
          ) : movError ? (
            <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-4">
              {movError}
            </div>
          ) : movs.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-400">
              Aún no hay movimientos registrados. Cuando ajustes stock con + / - o desde editar, aparecerán aquí automáticamente.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {movs.map((m) => {
                const diff = Number(m.diferencia || 0);
                const isUp = diff >= 0;
                return (
                  <div
                    key={m.id}
                    className="py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 truncate">
                        {m.producto_nombre}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {m.campo === 'cant_mayor' ? 'Presentación mayor' : 'Cant. unitaria'}:{' '}
                        {m.anterior ?? 0} → <strong>{m.nuevo ?? 0}</strong>
                        {m.motivo ? ` · ${m.motivo}` : ''}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {new Date(m.created_at).toLocaleString('es-DO', {
                          dateStyle: 'short',
                          timeStyle: 'short',
                        })}
                      </div>
                    </div>

                    <span
                      className={`shrink-0 inline-flex items-center gap-0.5 px-2 py-0.5 rounded-lg text-xs font-bold ${
                        isUp
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {isUp ? (
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      ) : (
                        <ArrowDownRight className="w-3.5 h-3.5" />
                      )}
                      {isUp ? `+${diff}` : diff}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
