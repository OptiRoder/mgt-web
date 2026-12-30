import React, { useEffect, useState } from 'react';
import { X, Plus, Trash2, Save, Loader2, Tag, Layers, MapPin } from 'lucide-react';
import { COLOR_THEMES, GENERIC_IMAGE_BY_CATEGORY } from '../lib/inventory';

const EMOJI_PRESETS = ['📦', '🧪', '💧', '⚗️', '🕯️', '🎨', '🌸', '🧴', '🧼', '🧽', '🏷️', '✨', '🌿', '🛢️', '💊', '🔧'];

export default function SettingsModal({ config, products, onClose, onSave }) {
  const [tab, setTab] = useState('categories'); // 'categories' | 'statuses' | 'lists'
  const [categories, setCategories] = useState(config.categories);
  const [statuses, setStatuses] = useState(config.statuses);
  const [locations, setLocations] = useState(config.locations);
  const [units, setUnits] = useState(config.units);
  const [mayorUnits, setMayorUnits] = useState(config.mayorUnits);

  // Inputs para agregar nuevos elementos
  const [newCatName, setNewCatName] = useState('');
  const [newCatEmoji, setNewCatEmoji] = useState('🧴');
  const [newCatUnit, setNewCatUnit] = useState('Unidad');
  const [newCatMayor, setNewCatMayor] = useState('Caja');
  const [newCatSubLabel, setNewCatSubLabel] = useState('Subcategoría');

  const [newStatusName, setNewStatusName] = useState('');
  const [newStatusColor, setNewStatusColor] = useState('purple');

  const [newLocation, setNewLocation] = useState('');
  const [newUnit, setNewUnit] = useState('');
  const [newMayorUnit, setNewMayorUnit] = useState('');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [initialConfigSnap] = useState(() => JSON.stringify(config));
  const configChangedRemotely = JSON.stringify(config) !== initialConfigSnap;

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape' && !saving) onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [saving, onClose]);

  function countByCat(catId) {
    return products.filter((p) => p.categoria === catId).length;
  }

  function countByStatus(stId) {
    return products.filter((p) => p.estado === stId).length;
  }

  function handleAddCategory(e) {
    e.preventDefault();
    const name = newCatName.trim();
    if (!name) return;
    if (categories.some((c) => c.id.toLowerCase() === name.toLowerCase())) {
      setError('Ya existe una categoría con ese nombre.');
      return;
    }
    setError('');
    setCategories((prev) => [
      ...prev,
      {
        id: name,
        label: name,
        emoji: newCatEmoji.trim() || '📦',
        defaultUnit: newCatUnit.trim() || 'Unidad',
        defaultMayor: newCatMayor.trim() || 'Caja',
        subLabel: newCatSubLabel.trim() || 'Subcategoría',
        genericImage: GENERIC_IMAGE_BY_CATEGORY[name] || './img/genericas/materias_primas.jpg',
      },
    ]);
    setNewCatName('');
  }

  function handleRemoveCategory(id) {
    if (categories.length <= 1) {
      setError('Debe quedar al menos una categoría.');
      return;
    }
    setCategories((prev) => prev.filter((c) => c.id !== id));
  }

  function handleAddStatus(e) {
    e.preventDefault();
    const name = newStatusName.trim();
    if (!name) return;
    if (statuses.some((s) => s.id.toLowerCase() === name.toLowerCase())) {
      setError('Ya existe un estado con ese nombre.');
      return;
    }
    setError('');
    setStatuses((prev) => [
      ...prev,
      { id: name, label: name, color: newStatusColor },
    ]);
    setNewStatusName('');
  }

  function handleRemoveStatus(id) {
    if (statuses.length <= 1) {
      setError('Debe quedar al menos un estado.');
      return;
    }
    setStatuses((prev) => prev.filter((s) => s.id !== id));
  }

  function addSimpleItem(val, list, setter, clearFn) {
    const clean = val.trim();
    if (!clean) return;
    if (!list.some((x) => x.toLowerCase() === clean.toLowerCase())) {
      setter([...list, clean]);
    }
    clearFn('');
  }

  async function handleSaveAll() {
    setSaving(true);
    setError('');
    try {
      await onSave({
        categories,
        statuses,
        locations,
        units,
        mayorUnits,
      });
      onClose();
    } catch (err) {
      setError(err?.message || 'No se pudo guardar la configuración.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      onClick={() => !saving && onClose()}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white w-full sm:max-w-2xl max-h-[92vh] rounded-t-2xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Cabecera */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              Configurar Inventario
            </h2>
            <p className="text-xs text-slate-500">
              Agrega o quita categorías, estados, ubicaciones y unidades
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

        {/* Pestañas */}
        <div className="px-5 pt-3 border-b border-slate-200 flex gap-2 bg-white">
          <button
            type="button"
            onClick={() => { setTab('categories'); setError(''); }}
            className={`pb-2.5 px-2 text-xs sm:text-sm font-semibold border-b-2 transition flex items-center gap-1.5 ${
              tab === 'categories'
                ? 'border-emerald-700 text-emerald-800'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <Layers className="w-4 h-4" />
            Categorías ({categories.length})
          </button>
          <button
            type="button"
            onClick={() => { setTab('statuses'); setError(''); }}
            className={`pb-2.5 px-2 text-xs sm:text-sm font-semibold border-b-2 transition flex items-center gap-1.5 ${
              tab === 'statuses'
                ? 'border-emerald-700 text-emerald-800'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <Tag className="w-4 h-4" />
            Estados ({statuses.length})
          </button>
          <button
            type="button"
            onClick={() => { setTab('lists'); setError(''); }}
            className={`pb-2.5 px-2 text-xs sm:text-sm font-semibold border-b-2 transition flex items-center gap-1.5 ${
              tab === 'lists'
                ? 'border-emerald-700 text-emerald-800'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <MapPin className="w-4 h-4" />
            Ubicaciones y Unidades
          </button>
        </div>

        {/* Contenido */}
        <div className="overflow-y-auto p-5 space-y-4 flex-1">
          {configChangedRemotely && (
            <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-xl px-3.5 py-2.5 text-xs flex items-center justify-between gap-2">
              <span>Otro dispositivo modificó la configuración mientras esta ventana estaba abierta.</span>
              <button
                type="button"
                onClick={() => {
                  setCategories(config.categories);
                  setStatuses(config.statuses);
                  setLocations(config.locations);
                  setUnits(config.units);
                  setMayorUnits(config.mayorUnits);
                }}
                className="shrink-0 px-2.5 py-1 rounded-lg bg-amber-200/70 hover:bg-amber-200 font-semibold text-amber-950 transition"
              >
                Recargar
              </button>
            </div>
          )}
          {tab === 'categories' && (
            <>
              <form
                onSubmit={handleAddCategory}
                className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-3"
              >
                <div className="text-xs font-bold text-slate-700 uppercase">
                  Nueva Categoría
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Nombre *
                    </label>
                    <input
                      type="text"
                      value={newCatName}
                      onChange={(e) => setNewCatName(e.target.value)}
                      placeholder="Ej. Tapas y Atomizadores, Jabones..."
                      className="w-full px-3 py-1.5 text-sm rounded-lg border border-slate-200 bg-white outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Ícono / Emoji
                    </label>
                    <input
                      type="text"
                      value={newCatEmoji}
                      onChange={(e) => setNewCatEmoji(e.target.value)}
                      className="w-full px-3 py-1.5 text-sm rounded-lg border border-slate-200 bg-white outline-none focus:border-indigo-500 text-center"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap gap-1">
                  {EMOJI_PRESETS.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setNewCatEmoji(em)}
                      className={`w-7 h-7 rounded-lg text-sm flex items-center justify-center border transition ${
                        newCatEmoji === em
                          ? 'bg-indigo-50 border-indigo-400'
                          : 'bg-white border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Unidad mínima
                    </label>
                    <input
                      type="text"
                      value={newCatUnit}
                      onChange={(e) => setNewCatUnit(e.target.value)}
                      placeholder="Unidad / ml / gr"
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Presentación mayor
                    </label>
                    <input
                      type="text"
                      value={newCatMayor}
                      onChange={(e) => setNewCatMayor(e.target.value)}
                      placeholder="Caja / Galón / Faldo"
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Campo detalle
                    </label>
                    <input
                      type="text"
                      value={newCatSubLabel}
                      onChange={(e) => setNewCatSubLabel(e.target.value)}
                      placeholder="Subcategoría / Tamaño"
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 transition"
                >
                  <Plus className="w-3.5 h-3.5" /> Agregar Categoría
                </button>
              </form>

              <div className="space-y-2">
                {categories.map((c) => {
                  const used = countByCat(c.id);
                  return (
                    <div
                      key={c.id}
                      className="flex items-center justify-between gap-2 p-2.5 bg-white rounded-xl border border-slate-200"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-xl">{c.emoji}</span>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-800 truncate">
                            {c.label}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {c.defaultUnit} · {c.defaultMayor} · {used} productos
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveCategory(c.id)}
                        disabled={used > 0}
                        title={
                          used > 0
                            ? 'No se puede eliminar porque tiene productos asignados'
                            : 'Eliminar categoría'
                        }
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-30 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {tab === 'statuses' && (
            <>
              <form
                onSubmit={handleAddStatus}
                className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-3"
              >
                <div className="text-xs font-bold text-slate-700 uppercase">
                  Nuevo Estado
                </div>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    value={newStatusName}
                    onChange={(e) => setNewStatusName(e.target.value)}
                    placeholder="Ej. Agotado, Por pedir, En revisión..."
                    className="flex-1 px-3 py-1.5 text-sm rounded-lg border border-slate-200 bg-white outline-none focus:border-indigo-500"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg inline-flex items-center justify-center gap-1.5 transition"
                  >
                    <Plus className="w-3.5 h-3.5" /> Agregar Estado
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-medium text-slate-500">Color:</span>
                  {Object.entries(COLOR_THEMES).map(([key, theme]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setNewStatusColor(key)}
                      className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs font-medium border transition ${
                        newStatusColor === key
                          ? `${theme.badge} ring-2 ring-slate-400`
                          : 'bg-white border-slate-200 text-slate-600'
                      }`}
                    >
                      <span className={`w-2.5 h-2.5 rounded-full ${theme.swatch}`} />
                      {theme.label}
                    </button>
                  ))}
                </div>
              </form>

              <div className="space-y-2">
                {statuses.map((s) => {
                  const theme = COLOR_THEMES[s.color] || COLOR_THEMES.slate;
                  const used = countByStatus(s.id);
                  return (
                    <div
                      key={s.id}
                      className="flex items-center justify-between gap-2 p-2.5 bg-white rounded-xl border border-slate-200"
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-0.5 rounded-full border ${theme.badge}`}
                        >
                          <span className={`w-2 h-2 rounded-full ${theme.dot}`} />
                          {s.label}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {used} productos
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveStatus(s.id)}
                        disabled={used > 0}
                        title={
                          used > 0
                            ? 'Hay productos usando este estado'
                            : 'Eliminar estado'
                        }
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-30 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {tab === 'lists' && (
            <div className="space-y-5">
              {/* Ubicaciones */}
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2.5">
                <div className="text-xs font-bold text-slate-700 uppercase">
                  Ubicaciones frecuentes
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newLocation}
                    onChange={(e) => setNewLocation(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addSimpleItem(newLocation, locations, setLocations, setNewLocation);
                      }
                    }}
                    placeholder="Ej. Estante 3, Bodega nueva..."
                    className="flex-1 px-3 py-1.5 text-sm rounded-lg border border-slate-200 bg-white outline-none focus:border-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      addSimpleItem(newLocation, locations, setLocations, setNewLocation)
                    }
                    className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg"
                  >
                    + Agregar
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {locations.map((loc) => (
                    <span
                      key={loc}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs text-slate-700"
                    >
                      {loc}
                      <button
                        type="button"
                        onClick={() => setLocations((prev) => prev.filter((x) => x !== loc))}
                        className="text-slate-400 hover:text-red-500"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              {/* Unidades mínimas */}
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2.5">
                <div className="text-xs font-bold text-slate-700 uppercase">
                  Unidades mínimas sugeridas
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newUnit}
                    onChange={(e) => setNewUnit(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addSimpleItem(newUnit, units, setUnits, setNewUnit);
                      }
                    }}
                    placeholder="Ej. Litro, Docena, Frasco..."
                    className="flex-1 px-3 py-1.5 text-sm rounded-lg border border-slate-200 bg-white outline-none focus:border-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={() => addSimpleItem(newUnit, units, setUnits, setNewUnit)}
                    className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg"
                  >
                    + Agregar
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {units.map((u) => (
                    <span
                      key={u}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs text-slate-700"
                    >
                      {u}
                      <button
                        type="button"
                        onClick={() => setUnits((prev) => prev.filter((x) => x !== u))}
                        className="text-slate-400 hover:text-red-500"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              {/* Presentaciones mayores */}
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2.5">
                <div className="text-xs font-bold text-slate-700 uppercase">
                  Presentaciones mayores sugeridas
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newMayorUnit}
                    onChange={(e) => setNewMayorUnit(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addSimpleItem(newMayorUnit, mayorUnits, setMayorUnits, setNewMayorUnit);
                      }
                    }}
                    placeholder="Ej. Bidón, Cubeta, Paleta..."
                    className="flex-1 px-3 py-1.5 text-sm rounded-lg border border-slate-200 bg-white outline-none focus:border-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      addSimpleItem(newMayorUnit, mayorUnits, setMayorUnits, setNewMayorUnit)
                    }
                    className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg"
                  >
                    + Agregar
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {mayorUnits.map((m) => (
                    <span
                      key={m}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs text-slate-700"
                    >
                      {m}
                      <button
                        type="button"
                        onClick={() => setMayorUnits((prev) => prev.filter((x) => x !== m))}
                        className="text-slate-400 hover:text-red-500"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">
              {error}
            </div>
          )}
        </div>

        {/* Pie */}
        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200/70 rounded-xl transition"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSaveAll}
            className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-xl shadow-sm transition flex items-center gap-1.5"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Guardando...
              </>
            ) : (
              <>
                <Save className="w-4 h-4" /> Guardar cambios
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
