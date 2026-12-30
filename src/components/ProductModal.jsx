import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Camera,
  Trash2,
  Save,
  Loader2,
  ImagePlus,
  Calculator,
  Copy,
  History,
  Package,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { supabase, compressImage } from '../lib/supabase';
import CameraCaptureModal from './CameraCaptureModal';
import {
  COLOR_THEMES,
  calcValorTotal,
  formatRD,
  getCategoryMeta,
} from '../lib/inventory';

function numOrEmpty(v) {
  return v === null || v === undefined ? '' : String(v);
}

function parseNullableNum(v) {
  if (v === '' || v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export default function ProductModal({
  product,
  liveProduct,
  imageUrl,
  config,
  onClose,
  onReloadLive,
  onSave,
  onDelete,
  onDuplicate,
  onZoom,
}) {
  const categories = config.categories;
  const statuses = config.statuses;
  const isNew = !product?.id;
  const initialCat = product?.categoria || categories[0]?.id || 'Envases';
  const catMetaInitial = getCategoryMeta(initialCat, categories);

  const [form, setForm] = useState({
    categoria: initialCat,
    codigo: product?.codigo || '',
    marca: product?.marca || '',
    descripcion: product?.descripcion || '',
    subcategoria_tamano: product?.subcategoria_tamano || '',
    ubicacion: product?.ubicacion || '',
    estado: product?.estado || 'Actualizado hoy',
    unidad_minima: product?.unidad_minima || catMetaInitial.defaultUnit,
    cant_unitaria: numOrEmpty(product?.cant_unitaria),
    precio_unitario: numOrEmpty(product?.precio_unitario),
    presentacion_mayor: product?.presentacion_mayor || catMetaInitial.defaultMayor,
    unidades_por_mayor: numOrEmpty(product?.unidades_por_mayor),
    cant_mayor: numOrEmpty(product?.cant_mayor),
    precio_mayor: numOrEmpty(product?.precio_mayor),
    stock_minimo: numOrEmpty(product?.stock_minimo),
    notas: product?.notas || '',
  });
  const [motivo, setMotivo] = useState('');
  const [history, setHistory] = useState([]);

  useEffect(() => {
    if (!product?.id) return;
    let active = true;
    supabase
      .from('movimientos')
      .select('*')
      .eq('producto_id', product.id)
      .order('created_at', { ascending: false })
      .limit(8)
      .then(({ data }) => {
        if (active && data) setHistory(data);
      });
    return () => {
      active = false;
    };
  }, [product?.id]);

  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(imageUrl || null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [removeImage, setRemoveImage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);
  const previewObjectUrlRef = useRef(null);

  useEffect(() => {
    return () => {
      if (previewObjectUrlRef.current) {
        URL.revokeObjectURL(previewObjectUrlRef.current);
      }
    };
  }, []);

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape' && !cameraOpen && !saving) {
        onClose();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cameraOpen, saving, onClose]);

  const catMeta = getCategoryMeta(form.categoria, categories);
  const isEnvase = form.categoria === 'Envases';
  const wasDeletedRemotely = !isNew && liveProduct === null;
  const wasUpdatedRemotely =
    !isNew &&
    Boolean(liveProduct?.updated_at) &&
    liveProduct.updated_at !== product.updated_at;

  function updateField(key, value) {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      // Si cambia categoría en un producto nuevo, sugerimos unidades por defecto
      if (key === 'categoria' && isNew) {
        const meta = getCategoryMeta(value, categories);
        next.unidad_minima = meta.defaultUnit;
        next.presentacion_mayor = meta.defaultMayor;
      }
      // En Envases: si cambian unid/faldo o cant_faldos y ambos son numéricos, actualiza cant_unitaria
      if (
        next.categoria === 'Envases' &&
        (key === 'unidades_por_mayor' || key === 'cant_mayor')
      ) {
        const upm = parseNullableNum(next.unidades_por_mayor);
        const cm = parseNullableNum(next.cant_mayor);
        if (upm !== null && cm !== null) {
          next.cant_unitaria = String(upm * cm);
        }
      }
      return next;
    });
  }

  async function handleFileChange(e) {
    const file = e.target.files?.[0];
    // Limpiar el input siempre para permitir volver a tomar/elegir otra foto con el mismo nombre
    e.target.value = '';
    if (!file) return;
    if (file.size === 0) {
      setError('La foto seleccionada está vacía. Intenta tomarla de nuevo.');
      return;
    }
    setError('');
    setRemoveImage(false);
    setCompressing(true);
    try {
      // Comprime inmediatamente en baja memoria antes de previsualizar
      const compressedBlob = await compressImage(file, 1024, 0.8);
      if (previewObjectUrlRef.current) {
        URL.revokeObjectURL(previewObjectUrlRef.current);
      }
      const nextUrl = URL.createObjectURL(compressedBlob);
      previewObjectUrlRef.current = nextUrl;
      setImageFile(compressedBlob);
      setImagePreview(nextUrl);
    } catch {
      if (file.size > 12 * 1024 * 1024) {
        setError('La foto pesa más de 12 MB y no se pudo optimizar. Usa "Tomar foto".');
        return;
      }
      // Fallback directo con ObjectURL (sin base64)
      if (previewObjectUrlRef.current) {
        URL.revokeObjectURL(previewObjectUrlRef.current);
      }
      const nextUrl = URL.createObjectURL(file);
      previewObjectUrlRef.current = nextUrl;
      setImageFile(file);
      setImagePreview(nextUrl);
    } finally {
      setCompressing(false);
    }
  }

  function handleCameraCaptured(blob) {
    setCameraOpen(false);
    setError('');
    setRemoveImage(false);
    if (previewObjectUrlRef.current) {
      URL.revokeObjectURL(previewObjectUrlRef.current);
    }
    const nextUrl = URL.createObjectURL(blob);
    previewObjectUrlRef.current = nextUrl;
    setImageFile(blob);
    setImagePreview(nextUrl);
  }

  function handleRemovePhoto() {
    if (previewObjectUrlRef.current) {
      URL.revokeObjectURL(previewObjectUrlRef.current);
      previewObjectUrlRef.current = null;
    }
    setImageFile(null);
    setImagePreview(null);
    setRemoveImage(true);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (cameraInputRef.current) cameraInputRef.current.value = '';
  }

  const previewTotal = calcValorTotal({
    categoria: form.categoria,
    cant_unitaria: parseNullableNum(form.cant_unitaria),
    precio_unitario: parseNullableNum(form.precio_unitario),
    cant_mayor: parseNullableNum(form.cant_mayor),
    precio_mayor: parseNullableNum(form.precio_mayor),
  });

  async function handleSubmit(e) {
    e.preventDefault();
    if (saving || compressing) return;
    if (!form.descripcion.trim()) {
      setError('La descripción del producto es obligatoria.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      const payload = {
        categoria: form.categoria,
        codigo: form.codigo.trim() || null,
        marca: form.marca.trim() || null,
        descripcion: form.descripcion.trim(),
        subcategoria_tamano: form.subcategoria_tamano.trim() || null,
        ubicacion: form.ubicacion.trim() || null,
        estado: form.estado,
        unidad_minima: form.unidad_minima.trim() || null,
        cant_unitaria: parseNullableNum(form.cant_unitaria),
        precio_unitario: parseNullableNum(form.precio_unitario),
        presentacion_mayor: form.presentacion_mayor.trim() || null,
        unidades_por_mayor: parseNullableNum(form.unidades_por_mayor),
        cant_mayor: parseNullableNum(form.cant_mayor),
        precio_mayor: parseNullableNum(form.precio_mayor),
        stock_minimo: parseNullableNum(form.stock_minimo),
        notas: form.notas.trim() || null,
      };
      await onSave(product, payload, {
        imageFile,
        removeImage,
        motivo: motivo.trim() || null,
      });
      onClose();
    } catch (err) {
      setError(err?.message || 'Error al guardar el producto.');
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmDelete() {
    setSaving(true);
    try {
      await onDelete(product);
      onClose();
    } catch (err) {
      setError(err?.message || 'Error al eliminar el producto.');
      setSaving(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isNew ? 'Nuevo producto' : 'Editar producto'}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-stone-950/45 backdrop-blur-[2px] p-0 sm:p-4"
    >
      <div className="bg-white w-full sm:max-w-2xl max-h-[94vh] rounded-t-xl sm:rounded-xl border border-stone-200 shadow-2xl flex flex-col overflow-hidden">
        {/* Cabecera */}
        <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between bg-stone-50/70">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-stone-900">
              {isNew ? 'Nuevo Producto' : 'Editar Producto'}
            </h2>
            {!isNew && product.updated_at && (
              <p className="text-[11px] text-stone-500">
                Última edición:{' '}
                {new Date(product.updated_at).toLocaleString('es-DO', {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                })}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-2 rounded-lg hover:bg-stone-200/70 text-stone-500 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Formulario con scroll */}
        <form onSubmit={handleSubmit} className="overflow-y-auto p-5 space-y-5 flex-1">
          {wasDeletedRemotely && (
            <div className="bg-red-50 border border-red-200 text-red-800 rounded-xl px-3.5 py-2.5 text-xs font-medium">
              Otro dispositivo eliminó este producto mientras lo tenías abierto.
            </div>
          )}
          {wasUpdatedRemotely && !wasDeletedRemotely && (
            <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-xl px-3.5 py-2.5 text-xs flex items-center justify-between gap-2">
              <span>
                Otro dispositivo actualizó este producto. Solo se guardarán los campos que tú edites.
              </span>
              {onReloadLive && (
                <button
                  type="button"
                  onClick={() => onReloadLive(liveProduct)}
                  className="shrink-0 px-2.5 py-1 rounded-lg bg-amber-200/70 hover:bg-amber-200 font-semibold text-amber-950 transition"
                >
                  Recargar
                </button>
              )}
            </div>
          )}
          {/* Foto del producto */}
          <div className="flex flex-col sm:flex-row items-center gap-4 bg-stone-50 p-3.5 rounded-xl border border-stone-200/80">
            <div
              onClick={() =>
                imagePreview &&
                onZoom &&
                onZoom({ src: imagePreview, title: form.descripcion || 'Foto del producto' })
              }
              className={`relative w-28 h-28 rounded-xl bg-white border border-stone-200 overflow-hidden flex items-center justify-center shrink-0 ${
                imagePreview ? 'cursor-zoom-in' : ''
              }`}
            >
              {compressing ? (
                <div className="flex flex-col items-center justify-center text-emerald-700 gap-1">
                  <Loader2 className="w-6 h-6 animate-spin" />
                  <span className="text-[10px] font-medium">Optimizando</span>
                </div>
              ) : imagePreview ? (
                <img
                  src={imagePreview}
                  alt="Vista previa"
                  onError={() => {
                    setError('No se pudo previsualizar esta imagen. Intenta con "Tomar foto".');
                  }}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="text-center text-stone-400">
                  <Package className="w-7 h-7 mx-auto mb-1 text-stone-300" />
                  <span className="text-[10px] font-medium">Sin foto</span>
                </div>
              )}
            </div>

            <div className="flex-1 text-center sm:text-left">
              <div className="text-sm font-semibold text-stone-800">
                Foto del producto
              </div>
              <p className="text-xs text-stone-500 mt-0.5">
                Puedes tomar una foto directo con la cámara del celular o subirla desde tu galería. Se comprime automáticamente.
              </p>
              <div className="flex flex-wrap justify-center sm:justify-start gap-2 mt-2.5">
                <button
                  type="button"
                  disabled={compressing || saving}
                  onClick={() => setCameraOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white rounded-lg transition"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Tomar foto</span>
                </button>
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  disabled={compressing || saving}
                  onChange={handleFileChange}
                  className="sr-only"
                />
                <label
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white hover:bg-stone-100 text-stone-700 border border-stone-200 rounded-lg transition ${
                    compressing || saving ? 'opacity-50 pointer-events-none' : 'cursor-pointer'
                  }`}
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  <span>Galería</span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    disabled={compressing || saving}
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>
                {imagePreview && (
                  <button
                    type="button"
                    disabled={compressing || saving}
                    onClick={handleRemovePhoto}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 disabled:opacity-50 rounded-lg transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Quitar
                  </button>
                )}
              </div>
              {imageFile && (
                <p className="text-[11px] font-semibold text-mgt-700 mt-1.5 inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Foto lista — presiona "Guardar" abajo para subirla.</span>
                </p>
              )}
            </div>
          </div>

          {/* Datos principales */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Categoría *
              </label>
              <select
                value={form.categoria}
                onChange={(e) => updateField('categoria', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-stone-200 bg-white focus:border-mgt-700 focus:ring-2 focus:ring-mgt-700/15 outline-none"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Código
              </label>
              <input
                type="text"
                value={form.codigo}
                onChange={(e) => updateField('codigo', e.target.value)}
                placeholder="Ej. 7252, GKP-0008"
                className="w-full px-3 py-2 text-sm rounded-xl border border-stone-200 focus:border-mgt-700 focus:ring-2 focus:ring-mgt-700/15 outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Descripción / Nombre del producto *
              </label>
              <input
                type="text"
                required
                value={form.descripcion}
                onChange={(e) => updateField('descripcion', e.target.value)}
                placeholder="Ej. Envase PET clear (Galón clear)"
                className="w-full px-3 py-2 text-sm rounded-xl border border-stone-200 focus:border-mgt-700 focus:ring-2 focus:ring-mgt-700/15 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                {catMeta.subLabel}
              </label>
              <input
                type="text"
                value={form.subcategoria_tamano}
                onChange={(e) => updateField('subcategoria_tamano', e.target.value)}
                placeholder={isEnvase ? 'Ej. 16 Oz, cuello 38mm' : 'Ej. Aceite Cosmético'}
                className="w-full px-3 py-2 text-sm rounded-xl border border-stone-200 focus:border-mgt-700 focus:ring-2 focus:ring-mgt-700/15 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Marca / Proveedor
              </label>
              <input
                type="text"
                value={form.marca}
                onChange={(e) => updateField('marca', e.target.value)}
                placeholder="Ej. Molpas, Aica"
                className="w-full px-3 py-2 text-sm rounded-xl border border-stone-200 focus:border-mgt-700 focus:ring-2 focus:ring-mgt-700/15 outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Ubicación
              </label>
              <input
                type="text"
                list="mgt-locations-list"
                value={form.ubicacion}
                onChange={(e) => updateField('ubicacion', e.target.value)}
                placeholder="Ej. Área Principal, 2do nivel, Almacén B"
                className="w-full px-3 py-2 text-sm rounded-xl border border-stone-200 focus:border-mgt-700 focus:ring-2 focus:ring-mgt-700/15 outline-none"
              />
              <datalist id="mgt-locations-list">
                {(config.locations || []).map((loc) => (
                  <option key={loc} value={loc} />
                ))}
              </datalist>
            </div>
          </div>

          {/* Estado con chips rápidos */}
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1.5">
              Estado de actualización
            </label>
            <div className="flex flex-wrap gap-1.5">
              {statuses.map((s) => {
                const active = form.estado === s.id;
                const theme = COLOR_THEMES[s.color] || COLOR_THEMES.slate;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => updateField('estado', s.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition ${
                      active
                        ? `${theme.badge} ring-2 ring-offset-1 ring-stone-400`
                        : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-50'
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${theme.dot}`} />
                    {s.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Stock y Precios */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-stone-50 p-4 rounded-xl border border-stone-200/80">
            {/* Bloque Presentación Mayor / Faldos */}
            <div className="space-y-2.5">
              <div className="text-xs font-bold text-stone-700 uppercase tracking-wider">
                {isEnvase ? 'Faldos / Empaque mayor' : 'Presentación Mayor'}
              </div>
              <div>
                <label className="block text-[11px] font-medium text-stone-600 mb-1">
                  Nombre presentación mayor
                </label>
                <input
                  type="text"
                  list="mgt-mayor-units-list"
                  value={form.presentacion_mayor}
                  onChange={(e) => updateField('presentacion_mayor', e.target.value)}
                  placeholder="Faldo / Galón / Saco"
                  className="w-full px-2.5 py-1.5 text-sm rounded-lg border border-stone-200 bg-white outline-none focus:border-mgt-700"
                />
                <datalist id="mgt-mayor-units-list">
                  {(config.mayorUnits || []).map((u) => (
                    <option key={u} value={u} />
                  ))}
                </datalist>
              </div>
              {isEnvase && (
                <div>
                  <label className="block text-[11px] font-medium text-stone-600 mb-1">
                    Unidades por faldo
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={form.unidades_por_mayor}
                    onChange={(e) => updateField('unidades_por_mayor', e.target.value)}
                    placeholder="Ej. 24"
                    className="w-full px-2.5 py-1.5 text-sm rounded-lg border border-stone-200 bg-white outline-none focus:border-mgt-700"
                  />
                </div>
              )}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-stone-600 mb-1">
                    {isEnvase ? 'Cant. Faldos' : 'Cant. Mayor'}
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={form.cant_mayor}
                    onChange={(e) => updateField('cant_mayor', e.target.value)}
                    placeholder="0"
                    className="w-full px-2.5 py-1.5 text-sm rounded-lg border border-stone-200 bg-white outline-none focus:border-mgt-700"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-stone-600 mb-1">
                    Precio Mayor (RD$)
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={form.precio_mayor}
                    onChange={(e) => updateField('precio_mayor', e.target.value)}
                    placeholder="0.00"
                    className="w-full px-2.5 py-1.5 text-sm rounded-lg border border-stone-200 bg-white outline-none focus:border-mgt-700"
                  />
                </div>
              </div>
            </div>

            {/* Bloque Unitario / Mínima */}
            <div className="space-y-2.5">
              <div className="text-xs font-bold text-stone-700 uppercase tracking-wider">
                {isEnvase ? 'Unidades Sueltas / Total' : 'Unidad Mínima'}
              </div>
              <div>
                <label className="block text-[11px] font-medium text-stone-600 mb-1">
                  Unidad mínima
                </label>
                <input
                  type="text"
                  list="mgt-units-list"
                  value={form.unidad_minima}
                  onChange={(e) => updateField('unidad_minima', e.target.value)}
                  placeholder="Unidad / ml / Oz / gr"
                  className="w-full px-2.5 py-1.5 text-sm rounded-lg border border-stone-200 bg-white outline-none focus:border-mgt-700"
                />
                <datalist id="mgt-units-list">
                  {(config.units || []).map((u) => (
                    <option key={u} value={u} />
                  ))}
                </datalist>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-stone-600 mb-1">
                    Cant. Unitaria
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={form.cant_unitaria}
                    onChange={(e) => updateField('cant_unitaria', e.target.value)}
                    placeholder="0"
                    className="w-full px-2.5 py-1.5 text-sm rounded-lg border border-stone-200 bg-white outline-none focus:border-mgt-700"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-stone-600 mb-1">
                    Precio Unit. (RD$)
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={form.precio_unitario}
                    onChange={(e) => updateField('precio_unitario', e.target.value)}
                    placeholder="0.00"
                    className="w-full px-2.5 py-1.5 text-sm rounded-lg border border-stone-200 bg-white outline-none focus:border-mgt-700"
                  />
                </div>
              </div>
              {isEnvase && (
                <p className="text-[11px] text-stone-400">
                  Se calcula automáticamente al poner Unid./Faldo × Cant. Faldos.
                </p>
              )}
            </div>
          </div>

          {/* Stock mínimo y motivo de cambio */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Stock mínimo de alerta (opcional)
              </label>
              <input
                type="number"
                step="any"
                value={form.stock_minimo}
                onChange={(e) => updateField('stock_minimo', e.target.value)}
                placeholder="Ej. 3 (avisa cuando baje de 3)"
                className="w-full px-3 py-2 text-sm rounded-xl border border-stone-200 focus:border-mgt-700 focus:ring-2 focus:ring-mgt-700/15 outline-none"
              />
            </div>
            {!isNew && (
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Motivo del cambio (para historial)
                </label>
                <input
                  type="text"
                  list="mgt-motivos-list"
                  value={motivo}
                  onChange={(e) => setMotivo(e.target.value)}
                  placeholder="Ej. Conteo, Venta, Reposición..."
                  className="w-full px-3 py-2 text-sm rounded-xl border border-stone-200 focus:border-mgt-700 focus:ring-2 focus:ring-mgt-700/15 outline-none"
                />
                <datalist id="mgt-motivos-list">
                  <option value="Conteo físico" />
                  <option value="Venta / Salida" />
                  <option value="Reposición / Compra" />
                  <option value="Uso en producción" />
                  <option value="Traslado de zona" />
                </datalist>
              </div>
            )}
          </div>

          {/* Notas */}
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Notas / Observaciones
            </label>
            <textarea
              rows={2}
              value={form.notas}
              onChange={(e) => updateField('notas', e.target.value)}
              placeholder="Anotaciones adicionales..."
              className="w-full px-3 py-2 text-sm rounded-xl border border-stone-200 focus:border-mgt-700 focus:ring-2 focus:ring-mgt-700/15 outline-none resize-none"
            />
          </div>

          {/* Historial reciente de este producto */}
          {!isNew && history.length > 0 && (
            <div className="bg-stone-50 rounded-xl p-3 border border-stone-200/80">
              <div className="text-xs font-bold text-stone-700 flex items-center gap-1.5 mb-2">
                <History className="w-3.5 h-3.5 text-emerald-700" />
                Últimos movimientos
              </div>
              <div className="space-y-1.5">
                {history.map((h) => (
                  <div
                    key={h.id}
                    className="flex items-center justify-between text-[11px] text-stone-600"
                  >
                    <span>
                      {h.anterior ?? 0} → <strong>{h.nuevo ?? 0}</strong>
                      {h.motivo ? ` (${h.motivo})` : ''}
                    </span>
                    <span className="text-stone-400">
                      {new Date(h.created_at).toLocaleString('es-DO', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </form>

        {/* Pie del modal (con errores siempre visibles en móvil) */}
        <div className="px-5 py-3.5 border-t border-stone-200 bg-stone-50 space-y-2.5">
          {error && (
            <div className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-2.5 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Calculator className="w-4 h-4 text-emerald-600" />
            <div>
              <div className="text-[10px] text-stone-500 uppercase font-semibold">
                Valor Total Estimado
              </div>
              <div className="text-base font-mono tabular-nums font-bold text-mgt-700">
                {formatRD(previewTotal)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!isNew && onDuplicate && (
              <button
                type="button"
                onClick={() => onDuplicate(product)}
                className="px-2.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-200/70 rounded-xl transition flex items-center gap-1"
                title="Crear copia de este producto"
              >
                <Copy className="w-3.5 h-3.5" /> Duplicar
              </button>
            )}
            {!isNew && !confirmDelete && (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-xl transition flex items-center gap-1"
              >
                <Trash2 className="w-4 h-4" /> Eliminar
              </button>
            )}
            {!isNew && confirmDelete && (
              <button
                type="button"
                disabled={saving}
                onClick={handleConfirmDelete}
                className="px-3 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl transition"
              >
                ¿Confirmar borrado?
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-200/70 rounded-xl transition"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={saving || compressing}
              onClick={handleSubmit}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-mgt-700 hover:bg-mgt-800 disabled:opacity-60 rounded-lg transition flex items-center gap-1.5"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Guardando...
                </>
              ) : compressing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Optimizando foto...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" /> Guardar
                </>
              )}
            </button>
          </div>
          </div>
        </div>
      </div>

      {cameraOpen && (
        <CameraCaptureModal
          onCapture={handleCameraCaptured}
          onClose={() => setCameraOpen(false)}
          onFallbackNative={() => cameraInputRef.current?.click()}
        />
      )}
    </div>
  );
}
