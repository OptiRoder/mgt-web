import React, { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import {
  Search,
  Plus,
  Minus,
  Check,
  LogOut,
  RefreshCw,
  Download,
  LayoutGrid,
  Table as TableIcon,
  CameraOff,
  Loader2,
  X,
  Pencil,
  Settings,
  BarChart3,
  AlertCircle,
  FileSpreadsheet,
  FileText,
  ChevronDown,
} from 'lucide-react';
import { exportProductsToExcel } from './lib/excelExport';
import {
  supabase,
  uploadProductImage,
  deleteProductImage,
  getSignedImageUrls,
} from './lib/supabase';
import {
  DEFAULT_CONFIG,
  calcValorTotal,
  exportProductsToCSV,
  formatRD,
  getCategoryMeta,
  getDynamicStatusMeta,
  getPrimaryStock,
  getStockAlert,
  isPendingStatus,
  isUpdatedToday,
  normalizeText,
  toNumber,
} from './lib/inventory';
import LoginScreen from './components/LoginScreen';
import StatsBar from './components/StatsBar';
import ProductCard from './components/ProductCard';
import ProductModal from './components/ProductModal';
import SettingsModal from './components/SettingsModal';
import SummaryModal from './components/SummaryModal';
import ImageLightbox from './components/ImageLightbox';

const CONFIG_STORAGE_KEY = 'mgt_inventario_config_v1';

function mergeConfig(raw) {
  if (!raw || typeof raw !== 'object') return DEFAULT_CONFIG;
  return {
    categories:
      Array.isArray(raw.categories) && raw.categories.length > 0
        ? raw.categories
        : DEFAULT_CONFIG.categories,
    statuses:
      Array.isArray(raw.statuses) && raw.statuses.length > 0
        ? raw.statuses
        : DEFAULT_CONFIG.statuses,
    locations:
      Array.isArray(raw.locations) ? raw.locations : DEFAULT_CONFIG.locations,
    units: Array.isArray(raw.units) ? raw.units : DEFAULT_CONFIG.units,
    mayorUnits:
      Array.isArray(raw.mayorUnits) ? raw.mayorUnits : DEFAULT_CONFIG.mayorUnits,
  };
}

export default function App() {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [products, setProducts] = useState([]);
  const [imageUrls, setImageUrls] = useState({});
  const [loading, setLoading] = useState(false);

  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState('Todas');
  const [selectedStatus, setSelectedStatus] = useState('Todos');
  const [selectedLocation, setSelectedLocation] = useState('Todas');
  const [sortBy, setSortBy] = useState('original'); // 'original' | 'az' | 'valor_desc' | 'stock_asc' | 'reciente'
  const [onlyWithoutPhoto, setOnlyWithoutPhoto] = useState(false);
  const [onlyLowStock, setOnlyLowStock] = useState(false);
  const [viewMode, setViewMode] = useState('cards'); // 'cards' | 'table'

  const [modalProduct, setModalProduct] = useState(null); // null = cerrado, {} = nuevo, producto = editar
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [lightbox, setLightbox] = useState(null);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [exportingExcel, setExportingExcel] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [config, setConfig] = useState(() => {
    try {
      const cached = localStorage.getItem(CONFIG_STORAGE_KEY);
      return cached ? mergeConfig(JSON.parse(cached)) : DEFAULT_CONFIG;
    } catch {
      return DEFAULT_CONFIG;
    }
  });
  const [toast, setToast] = useState(null);
  const [realtimeStatus, setRealtimeStatus] = useState('connecting'); // 'live' | 'connecting' | 'error'

  const pendingStepsRef = useRef({});
  const productsRef = useRef([]);
  const lastSignedAtRef = useRef(0);
  const hiddenAtRef = useRef(0);
  const toastTimerRef = useRef(null);

  useEffect(() => {
    productsRef.current = products;
  }, [products]);

  useEffect(() => {
    return () => {
      Object.values(pendingStepsRef.current).forEach((entry) => {
        if (entry?.timer) clearTimeout(entry.timer);
      });
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((message, type = 'success') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, type });
    toastTimerRef.current = setTimeout(() => {
      setToast((curr) => (curr?.message === message ? null : curr));
    }, 3200);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthLoading(false);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });
    return () => subscription.unsubscribe();
  }, []);

  const fetchProducts = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) setLoading(true);
      try {
        const { data, error } = await supabase
          .from('productos')
          .select('*')
          .order('orden', { ascending: true, nullsFirst: false })
          .order('descripcion', { ascending: true });
        if (error) throw error;
        const list = data || [];
        setProducts(list);

        const paths = list.map((p) => p.imagen_url).filter(Boolean);
        if (paths.length > 0) {
          const signed = await getSignedImageUrls(paths);
          setImageUrls(signed);
          lastSignedAtRef.current = Date.now();
        } else {
          setImageUrls({});
        }
      } catch (err) {
        if (!silent) {
          showToast(err?.message || 'Error al cargar el inventario', 'error');
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [showToast]
  );

  const fetchConfig = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('configuracion')
        .select('valor')
        .eq('clave', 'inventario_meta')
        .maybeSingle();
      if (!error && data?.valor) {
        const merged = mergeConfig(data.valor);
        setConfig(merged);
        localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(merged));
      }
    } catch {
      // Si todavía no se ha creado la tabla configuracion, usa defaults/localStorage
    }
  }, []);

  const handleSaveConfig = useCallback(
    async (nextConfig) => {
      const merged = mergeConfig(nextConfig);
      setConfig(merged);
      localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(merged));

      const { error } = await supabase
        .from('configuracion')
        .upsert(
          { clave: 'inventario_meta', valor: merged },
          { onConflict: 'clave' }
        );
      if (error) {
        showToast(
          'Guardado en este dispositivo. Ejecuta add_configuracion.sql en Supabase para sincronizarlo en todos.',
          'error'
        );
      } else {
        showToast('Configuración guardada y sincronizada');
      }
    },
    [showToast]
  );

  useEffect(() => {
    if (!session) {
      setProducts([]);
      setImageUrls({});
      setRealtimeStatus('connecting');
      return;
    }

    fetchProducts();
    fetchConfig();

    const isStoragePath = (url) =>
      Boolean(
        url &&
          !url.startsWith('http') &&
          !url.startsWith('./') &&
          !url.startsWith('/')
      );

    const refreshSignedUrlsIfStale = async () => {
      if (Date.now() - lastSignedAtRef.current < 45 * 60 * 1000) return;
      const paths = productsRef.current.map((p) => p.imagen_url).filter(isStoragePath);
      if (paths.length === 0) return;
      const signed = await getSignedImageUrls(paths);
      if (Object.keys(signed).length > 0) {
        setImageUrls((prev) => ({ ...prev, ...signed }));
        lastSignedAtRef.current = Date.now();
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        hiddenAtRef.current = Date.now();
        return;
      }
      if (document.visibilityState === 'visible') {
        const awayMs = hiddenAtRef.current ? Date.now() - hiddenAtRef.current : 0;
        hiddenAtRef.current = 0;
        // Si el celular estuvo dormido o en otra app >30s, resincroniza en silencio
        if (awayMs > 30 * 1000) {
          fetchProducts({ silent: true });
          fetchConfig();
        } else {
          refreshSignedUrlsIfStale();
        }
      }
    };
    const handleOnline = () => {
      fetchProducts({ silent: true });
      fetchConfig();
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('online', handleOnline);
    const refreshInterval = setInterval(refreshSignedUrlsIfStale, 15 * 60 * 1000);

    let hadError = false;
    const channel = supabase
      .channel('productos-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'productos' },
        async (payload) => {
          if (payload.eventType === 'INSERT') {
            const row = payload.new;
            setProducts((prev) =>
              prev.some((p) => p.id === row.id) ? prev : [row, ...prev]
            );
            if (isStoragePath(row.imagen_url)) {
              const signed = await getSignedImageUrls([row.imagen_url]);
              setImageUrls((prev) => ({ ...prev, ...signed }));
            }
          } else if (payload.eventType === 'UPDATE') {
            const row = payload.new;
            // Si este dispositivo tiene un ajuste rápido (+/-) pendiente para este producto,
            // conservamos el delta local encima del valor remoto para no parpadear hacia atrás.
            let mergedRow = row;
            for (const f of ['cant_mayor', 'cant_unitaria']) {
              const pending = pendingStepsRef.current[`${row.id}:${f}`];
              if (pending) {
                const delta = pending.deltaTotal;
                const nextVal = Math.max(0, toNumber(row[f]) + delta);
                mergedRow = { ...mergedRow, [f]: nextVal };
                if (
                  mergedRow.categoria === 'Envases' &&
                  f === 'cant_mayor' &&
                  mergedRow.unidades_por_mayor
                ) {
                  mergedRow.cant_unitaria =
                    nextVal * toNumber(mergedRow.unidades_por_mayor);
                }
                pending.product = row;
                pending.baseUpdatedAt = row.updated_at;
                pending.currentVal = nextVal;
              }
            }
            setProducts((prev) =>
              prev.map((p) => (p.id === row.id ? mergedRow : p))
            );
            if (isStoragePath(row.imagen_url)) {
              const signed = await getSignedImageUrls([row.imagen_url]);
              setImageUrls((prev) => ({ ...prev, ...signed }));
            }
          } else if (payload.eventType === 'DELETE') {
            const deletedId = payload.old?.id;
            if (deletedId) {
              setProducts((prev) => prev.filter((p) => p.id !== deletedId));
            }
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'configuracion' },
        (payload) => {
          if (payload.new?.clave === 'inventario_meta' && payload.new?.valor) {
            const merged = mergeConfig(payload.new.valor);
            setConfig(merged);
            localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(merged));
          }
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          setRealtimeStatus('live');
          if (hadError) {
            hadError = false;
            fetchProducts({ silent: true });
          }
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          hadError = true;
          setRealtimeStatus('error');
        } else {
          setRealtimeStatus('connecting');
        }
      });

    return () => {
      setRealtimeStatus('connecting');
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('online', handleOnline);
      clearInterval(refreshInterval);
      supabase.removeChannel(channel);
    };
  }, [session, fetchProducts, fetchConfig]);

  const categoryCounts = useMemo(() => {
    const counts = { Todas: products.length };
    for (const c of config.categories) counts[c.id] = 0;
    for (const p of products) {
      counts[p.categoria] = (counts[p.categoria] || 0) + 1;
    }
    return counts;
  }, [products, config.categories]);

  const availableLocations = useMemo(() => {
    const set = new Set(config.locations || []);
    for (const p of products) {
      if (p.ubicacion && p.ubicacion.trim()) set.add(p.ubicacion.trim());
    }
    return [...set];
  }, [products, config.locations]);

  const lowStockCount = useMemo(
    () => products.filter((p) => getStockAlert(p).isAlert).length,
    [products]
  );

  const withoutPhotoCount = useMemo(
    () => products.filter((p) => !p.imagen_url).length,
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = normalizeText(search.trim());
    const list = products.filter((p) => {
      if (selectedCat !== 'Todas' && p.categoria !== selectedCat) return false;
      if (selectedStatus === '__hoy__') {
        if (!isUpdatedToday(p)) return false;
      } else if (selectedStatus === '__pendientes__') {
        if (!isPendingStatus(p)) return false;
      } else if (selectedStatus !== 'Todos' && p.estado !== selectedStatus) {
        return false;
      }
      if (selectedLocation !== 'Todas' && (p.ubicacion || '').trim() !== selectedLocation)
        return false;
      if (onlyWithoutPhoto && p.imagen_url) return false;
      if (onlyLowStock && !getStockAlert(p).isAlert) return false;
      if (q) {
        const hay = normalizeText(
          [
            p.descripcion,
            p.codigo,
            p.marca,
            p.categoria,
            p.subcategoria_tamano,
            p.ubicacion,
            p.notas,
          ]
            .filter(Boolean)
            .join(' ')
        );
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'az') {
      return [...list].sort((a, b) =>
        (a.descripcion || '').localeCompare(b.descripcion || '', 'es')
      );
    }
    if (sortBy === 'valor_desc') {
      return [...list].sort((a, b) => calcValorTotal(b) - calcValorTotal(a));
    }
    if (sortBy === 'stock_asc') {
      return [...list].sort((a, b) => {
        const sa = getPrimaryStock(a);
        const sb = getPrimaryStock(b);
        return (sa === null ? 999999 : sa) - (sb === null ? 999999 : sb);
      });
    }
    if (sortBy === 'reciente') {
      return [...list].sort(
        (a, b) => new Date(b.updated_at || 0) - new Date(a.updated_at || 0)
      );
    }
    return list;
  }, [
    products,
    search,
    selectedCat,
    selectedStatus,
    selectedLocation,
    onlyWithoutPhoto,
    onlyLowStock,
    sortBy,
  ]);

  async function logMovement(productId, productName, campo, anterior, nuevo, motivo) {
    try {
      const prevN = anterior === null || anterior === undefined ? 0 : Number(anterior);
      const nextN = nuevo === null || nuevo === undefined ? 0 : Number(nuevo);
      if (prevN === nextN) return;
      await supabase.from('movimientos').insert([
        {
          producto_id: productId,
          producto_nombre: productName,
          campo,
          anterior: prevN,
          nuevo: nextN,
          diferencia: nextN - prevN,
          motivo: motivo || null,
        },
      ]);
    } catch {
      // Silencioso si aún no se crea la tabla movimientos
    }
  }

  async function handleMarkToday(product) {
    const nowIso = new Date().toISOString();
    const updates = { estado: 'Actualizado hoy', updated_at: nowIso };
    setProducts((prev) =>
      prev.map((p) => (p.id === product.id ? { ...p, ...updates } : p))
    );
    const { error } = await supabase
      .from('productos')
      .update({ estado: 'Actualizado hoy', updated_at: nowIso })
      .eq('id', product.id);
    if (error) {
      showToast('No se pudo actualizar el estado', 'error');
      fetchProducts();
    } else {
      showToast('Marcado como Actualizado hoy');
    }
  }

  function handleDuplicateProduct(product) {
    const { id, created_at, updated_at, orden, imagen_url, ...rest } = product;
    setModalProduct({
      ...rest,
      descripcion: `${product.descripcion} (copia)`,
      codigo: '',
      _draftKey: Date.now(),
    });
  }

  function handleQuickStep(product, field, delta) {
    const key = `${product.id}:${field}`;
    const existing = pendingStepsRef.current[key];
    const baseCurrent = existing ? existing.currentVal : toNumber(product[field]);
    const nextVal = Math.max(0, baseCurrent + delta);
    const appliedDelta = nextVal - baseCurrent;

    if (appliedDelta === 0) return;

    const deltaTotal = (existing ? existing.deltaTotal : 0) + appliedDelta;
    const baseUpdatedAt = existing ? existing.baseUpdatedAt : product.updated_at;

    const updates = {
      [field]: nextVal,
      estado: 'Actualizado hoy',
      updated_at: new Date().toISOString(),
    };
    // Si es Envase y tiene unidades_por_mayor, recalcula cant_unitaria
    if (
      product.categoria === 'Envases' &&
      field === 'cant_mayor' &&
      product.unidades_por_mayor
    ) {
      updates.cant_unitaria = nextVal * toNumber(product.unidades_por_mayor);
    }

    // Actualización optimista inmediata
    setProducts((prev) =>
      prev.map((p) => (p.id === product.id ? { ...p, ...updates } : p))
    );

    if (existing?.timer) clearTimeout(existing.timer);

    const timer = setTimeout(async () => {
      const entry = pendingStepsRef.current[key];
      delete pendingStepsRef.current[key];
      if (!entry || entry.deltaTotal === 0) return;

      // Control de concurrencia optimista (CAS): si otra persona modificó este producto
      // al mismo tiempo, relee el valor real del servidor y aplica nuestro delta encima
      // para nunca perder sumas/restas concurrentes.
      let attemptProduct = entry.product;
      let expectedUpdatedAt = entry.baseUpdatedAt;
      let saved = null;
      let lastError = null;
      let serverBefore = toNumber(attemptProduct[field]);

      for (let attempt = 0; attempt < 3; attempt++) {
        serverBefore = toNumber(attemptProduct[field]);
        const targetVal = Math.max(0, serverBefore + entry.deltaTotal);
        const finalUpdates = {
          [field]: targetVal,
          estado: 'Actualizado hoy',
          updated_at: new Date().toISOString(),
        };
        if (
          attemptProduct.categoria === 'Envases' &&
          field === 'cant_mayor' &&
          attemptProduct.unidades_por_mayor
        ) {
          finalUpdates.cant_unitaria =
            targetVal * toNumber(attemptProduct.unidades_por_mayor);
        }

        let query = supabase
          .from('productos')
          .update(finalUpdates)
          .eq('id', attemptProduct.id);
        if (expectedUpdatedAt) {
          query = query.eq('updated_at', expectedUpdatedAt);
        }
        const { data, error } = await query.select();

        if (error) {
          lastError = error;
          break;
        }
        if (data && data.length > 0) {
          saved = data[0];
          break;
        }

        // 0 filas actualizadas => otro usuario cambió este producto; releer y reintentar
        const { data: fresh, error: fetchErr } = await supabase
          .from('productos')
          .select('*')
          .eq('id', attemptProduct.id)
          .maybeSingle();
        if (fetchErr || !fresh) {
          lastError = fetchErr || new Error('El producto fue eliminado por otro usuario');
          break;
        }
        attemptProduct = fresh;
        expectedUpdatedAt = fresh.updated_at;
      }

      if (!saved || lastError) {
        showToast(
          lastError?.message || 'Conflicto al actualizar cantidad. Recargando...',
          'error'
        );
        fetchProducts({ silent: true });
      } else {
        setProducts((prev) =>
          prev.map((p) => (p.id === saved.id ? saved : p))
        );
        const serverAfter = toNumber(saved[field]);
        if (serverAfter !== serverBefore) {
          logMovement(
            saved.id,
            saved.descripcion,
            field,
            serverBefore,
            serverAfter,
            entry.deltaTotal > 0 ? 'Ajuste rápido (+)' : 'Ajuste rápido (-)'
          );
        }
      }
    }, 400);

    pendingStepsRef.current[key] = {
      timer,
      deltaTotal,
      currentVal: nextVal,
      baseUpdatedAt,
      product,
    };
  }

  async function handleSaveProduct(
    original,
    payload,
    { imageFile, removeImage, motivo }
  ) {
    // 1. Si hay nueva foto, subirla PRIMERO a Storage antes de tocar la BD o borrar la anterior.
    // Así si falla el internet móvil no se pierden fotos viejas ni se crean productos duplicados.
    let uploadedPath = null;
    if (imageFile) {
      uploadedPath = await uploadProductImage(original?.id || null, imageFile);
    }

    // Al editar un producto existente, enviamos SOLO los campos modificados (PATCH parcial)
    // para que si otra persona cambió el stock o precio mientras subíamos una foto,
    // no sobrescribamos sus cambios.
    const sameFieldVal = (a, b) => {
      const normA = a === '' || a === undefined ? null : a;
      const normB = b === '' || b === undefined ? null : b;
      if (normA === normB) return true;
      if (normA !== null && normB !== null && Number.isFinite(Number(normA)) && Number.isFinite(Number(normB))) {
        return Number(normA) === Number(normB);
      }
      return false;
    };

    const dbPayload = original?.id ? {} : { ...payload };
    if (original?.id) {
      for (const [k, v] of Object.entries(payload)) {
        if (!sameFieldVal(original[k], v)) {
          dbPayload[k] = v;
        }
      }
    }
    if (uploadedPath) {
      dbPayload.imagen_url = uploadedPath;
    } else if (removeImage && original?.imagen_url) {
      dbPayload.imagen_url = null;
    }

    // Si en edición no cambió nada en absoluto, cerrar sin petición innecesaria
    if (original?.id && Object.keys(dbPayload).length === 0) {
      showToast('Sin cambios que guardar');
      return;
    }

    const runMutation = async (dataPayload) => {
      if (!original?.id) {
        return supabase
          .from('productos')
          .insert([dataPayload])
          .select()
          .single();
      }
      return supabase
        .from('productos')
        .update(dataPayload)
        .eq('id', original.id)
        .select()
        .single();
    };

    let { data, error } = await runMutation(dbPayload);

    // Si aún no se ha ejecutado add_mejoras_pro.sql (columna stock_minimo no existe),
    // reintenta automáticamente sin stock_minimo para que nunca falle el guardado.
    if (error && String(error.message || '').includes('stock_minimo')) {
      const { stock_minimo, ...fallbackPayload } = dbPayload;
      ({ data, error } = await runMutation(fallbackPayload));
    }

    if (error) {
      // Si la foto nueva sí subió pero la BD falló, limpiamos el archivo huérfano
      if (uploadedPath) {
        deleteProductImage(uploadedPath);
      }
      const friendlyErr =
        error.code === 'PGRST116'
          ? new Error('Este producto fue eliminado por otro usuario.')
          : error;
      showToast(friendlyErr.message || 'Error al guardar el producto', 'error');
      throw friendlyErr;
    }

    const savedRow = data;

    if (original?.id) {
      // Registrar cambios de stock en historial solo si este usuario modificó el campo
      if (
        Object.prototype.hasOwnProperty.call(dbPayload, 'cant_mayor') &&
        toNumber(original.cant_mayor) !== toNumber(dbPayload.cant_mayor)
      ) {
        logMovement(
          original.id,
          savedRow.descripcion,
          'cant_mayor',
          original.cant_mayor,
          dbPayload.cant_mayor,
          motivo || 'Edición manual'
        );
      }
      if (
        Object.prototype.hasOwnProperty.call(dbPayload, 'cant_unitaria') &&
        toNumber(original.cant_unitaria) !== toNumber(dbPayload.cant_unitaria)
      ) {
        logMovement(
          original.id,
          savedRow.descripcion,
          'cant_unitaria',
          original.cant_unitaria,
          dbPayload.cant_unitaria,
          motivo || 'Edición manual'
        );
      }
    }

    // 2. Solo tras guardar en BD con éxito: obtener URL firmada y borrar foto anterior si corresponde
    if (uploadedPath) {
      const signed = await getSignedImageUrls([uploadedPath]);
      if (Object.keys(signed).length > 0) {
        setImageUrls((prev) => ({ ...prev, ...signed }));
        lastSignedAtRef.current = Date.now();
      }
      if (original?.imagen_url && original.imagen_url !== uploadedPath) {
        deleteProductImage(original.imagen_url);
      }
    } else if (removeImage && original?.imagen_url) {
      deleteProductImage(original.imagen_url);
    }

    setProducts((prev) => {
      const exists = prev.some((p) => p.id === savedRow.id);
      if (exists) return prev.map((p) => (p.id === savedRow.id ? savedRow : p));
      return [savedRow, ...prev];
    });
    showToast(original?.id ? 'Producto actualizado' : 'Producto creado');
  }

  async function handleDeleteProduct(product) {
    if (product.imagen_url) {
      await deleteProductImage(product.imagen_url);
    }
    const { error } = await supabase.from('productos').delete().eq('id', product.id);
    if (error) throw error;
    setProducts((prev) => prev.filter((p) => p.id !== product.id));
    showToast('Producto eliminado');
  }

  async function handleLogout() {
    // scope: 'local' cierra sesión SOLO en este dispositivo sin sacar a los demás usuarios
    // que comparten la misma cuenta en otros celulares o PCs.
    await supabase.auth.signOut({ scope: 'local' });
  }

  async function handleExportExcel(includeImages) {
    setExportMenuOpen(false);
    setExportingExcel(true);
    setExportProgress(0);
    try {
      await exportProductsToExcel({
        products: filteredProducts,
        categories: config.categories,
        statuses: config.statuses,
        resolveImg,
        includeImages,
        onProgress: setExportProgress,
      });
      showToast(
        includeImages
          ? 'Excel (.xlsx) con fotos descargado'
          : 'Excel (.xlsx) descargado'
      );
    } catch (err) {
      showToast(err?.message || 'Error al generar el archivo Excel', 'error');
    } finally {
      setExportingExcel(false);
      setExportProgress(0);
    }
  }

  function resolveImg(product) {
    if (!product.imagen_url) return null;
    if (
      product.imagen_url.startsWith('http') ||
      product.imagen_url.startsWith('./') ||
      product.imagen_url.startsWith('/')
    ) {
      return product.imagen_url;
    }
    return imageUrls[product.imagen_url] || null;
  }

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="w-7 h-7 animate-spin text-emerald-700" />
      </div>
    );
  }

  if (!session) {
    return <LoginScreen />;
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      {/* Header fijo */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="./icon-192.png"
              alt="MGT"
              className="w-9 h-9 rounded-xl object-contain bg-white border border-slate-200 p-0.5 shrink-0 shadow-sm"
            />
            <div className="truncate">
              <h1 className="text-base sm:text-lg font-bold text-slate-900 leading-tight truncate flex items-center gap-2">
                <span>MGT Inventario</span>
                {realtimeStatus === 'live' ? (
                  <span
                    className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200"
                    title="Sincronización automática en tiempo real activa"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    En vivo
                  </span>
                ) : realtimeStatus === 'error' ? (
                  <span
                    className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200"
                    title="Reconectando sincronización en tiempo real"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                    Reconectando
                  </span>
                ) : null}
              </h1>
              <p className="text-[11px] text-slate-500 hidden sm:block">
                Distribuidora de productos y envase · RD$
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={fetchProducts}
              disabled={loading}
              className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 transition"
              title="Recargar datos"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => setSummaryOpen(true)}
              className="p-2 sm:px-3 sm:py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition flex items-center gap-1.5"
              title="Resumen por categoría e historial de movimientos"
            >
              <BarChart3 className="w-4 h-4" />
              <span className="hidden lg:inline">Resumen</span>
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="p-2 sm:px-3 sm:py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition flex items-center gap-1.5"
              title="Configurar categorías, estados, ubicaciones y unidades"
            >
              <Settings className="w-4 h-4" />
              <span className="hidden md:inline">Configurar</span>
            </button>

            <div className="relative">
              <button
                type="button"
                disabled={exportingExcel}
                onClick={() => setExportMenuOpen((v) => !v)}
                className="p-2 sm:px-3 sm:py-2 rounded-xl border border-slate-200 hover:bg-slate-100 disabled:opacity-60 text-slate-700 text-xs font-semibold transition flex items-center gap-1.5"
                title="Exportar inventario a Excel o CSV"
              >
                {exportingExcel ? (
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-700" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                <span className="hidden md:inline">
                  {exportingExcel
                    ? exportProgress > 0
                      ? `Excel ${exportProgress}%`
                      : 'Generando...'
                    : 'Exportar'}
                </span>
                {!exportingExcel && <ChevronDown className="w-3.5 h-3.5 hidden md:inline" />}
              </button>

              {exportMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setExportMenuOpen(false)}
                  />
                  <div className="absolute right-0 mt-1.5 w-60 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50 text-xs">
                    <button
                      type="button"
                      onClick={() => handleExportExcel(true)}
                      className="w-full px-3.5 py-2.5 text-left hover:bg-emerald-50 flex items-start gap-2.5 transition"
                    >
                      <FileSpreadsheet className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                      <div>
                        <div className="font-semibold text-slate-900">
                          Excel (.xlsx) con fotos
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Formato MGT, fórmulas e imágenes
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExportExcel(false)}
                      className="w-full px-3.5 py-2.5 text-left hover:bg-slate-50 flex items-start gap-2.5 transition"
                    >
                      <FileSpreadsheet className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <div className="font-semibold text-slate-900">
                          Excel (.xlsx) sin fotos
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Formato MGT ligero y rápido
                        </div>
                      </div>
                    </button>
                    <div className="my-1 border-t border-slate-100" />
                    <button
                      type="button"
                      onClick={() => {
                        setExportMenuOpen(false);
                        exportProductsToCSV(filteredProducts);
                      }}
                      className="w-full px-3.5 py-2 text-left hover:bg-slate-50 flex items-center gap-2.5 transition text-slate-700"
                    >
                      <FileText className="w-4 h-4 text-slate-400 shrink-0" />
                      <span className="font-medium">CSV (datos planos)</span>
                    </button>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() =>
                setModalProduct({
                  categoria: selectedCat === 'Todas' ? 'Envases' : selectedCat,
                  _draftKey: Date.now(),
                })
              }
              className="px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold shadow-sm transition flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Nuevo</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="p-2 rounded-xl border border-slate-200 hover:bg-red-50 hover:text-red-600 hover:border-red-200 text-slate-500 transition"
              title="Cerrar sesión"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-3.5 sm:px-6 pt-4 space-y-4">
        {/* KPIs */}
        <StatsBar
          products={products}
          activeStatus={selectedStatus}
          onFilterStatus={setSelectedStatus}
        />

        {/* Categorías scroll horizontal */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          <button
            type="button"
            onClick={() => setSelectedCat('Todas')}
            className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${selectedCat === 'Todas'
              ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
          >
            Todas ({categoryCounts.Todas || 0})
          </button>
          {config.categories.map((c) => {
            const active = selectedCat === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCat(c.id)}
                className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-semibold border transition flex items-center gap-1.5 ${active
                  ? 'bg-emerald-700 text-white border-emerald-700 shadow-sm'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
              >
                <span>{c.emoji}</span>
                <span>{c.label}</span>
                <span
                  className={`text-[11px] px-1.5 py-0.2 rounded-md ${active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                    }`}
                >
                  {categoryCounts[c.id] || 0}
                </span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="shrink-0 px-2.5 py-1.5 rounded-xl text-xs font-semibold border border-dashed border-slate-300 text-slate-500 hover:text-emerald-700 hover:border-emerald-400 bg-white transition"
            title="Agregar o editar categorías"
          >
            + Categoría
          </button>
        </div>

        {/* Barra de búsqueda y controles */}
        <div className="bg-white rounded-2xl p-3 border border-slate-200/80 shadow-sm flex flex-col md:flex-row gap-2.5 items-stretch md:items-center">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nombre, código, marca, categoría o tamaño..."
              className="w-full pl-9 pr-8 py-2 text-sm rounded-xl border border-slate-200 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="px-3 py-2 text-xs font-medium rounded-xl border border-slate-200 bg-white focus:border-emerald-600 outline-none flex-1 md:flex-none"
            >
              <option value="Todos">Estado: Todos</option>
              <option value="__hoy__">Actualizados hoy (fecha actual)</option>
              <option value="__pendientes__">Pendientes / 2do nivel</option>
              {config.statuses.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>

            <select
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              className="px-3 py-2 text-xs font-medium rounded-xl border border-slate-200 bg-white focus:border-emerald-600 outline-none flex-1 md:flex-none"
            >
              <option value="Todas">Ubicación: Todas</option>
              {availableLocations.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-2 text-xs font-medium rounded-xl border border-slate-200 bg-white focus:border-emerald-600 outline-none flex-1 md:flex-none"
            >
              <option value="original">Orden: Original</option>
              <option value="az">Orden: A → Z</option>
              <option value="valor_desc">Orden: Mayor valor RD$</option>
              <option value="stock_asc">Orden: Menor stock</option>
              <option value="reciente">Orden: Recién editados</option>
            </select>

            <button
              type="button"
              onClick={() => setOnlyLowStock((v) => !v)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold border transition flex items-center gap-1.5 ${onlyLowStock
                ? 'bg-rose-50 border-rose-300 text-rose-700'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              title="Mostrar solo artículos agotados o con stock bajo"
            >
              <AlertCircle className="w-3.5 h-3.5" />
              <span>Stock bajo ({lowStockCount})</span>
            </button>

            <button
              type="button"
              onClick={() => setOnlyWithoutPhoto((v) => !v)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold border transition flex items-center gap-1.5 ${onlyWithoutPhoto
                ? 'bg-amber-50 border-amber-300 text-amber-800'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              title="Mostrar solo artículos que aún no tienen foto"
            >
              <CameraOff className="w-3.5 h-3.5" />
              <span>Sin foto ({withoutPhotoCount})</span>
            </button>

            <div className="flex items-center bg-slate-100 p-0.5 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`p-1.5 rounded-lg transition ${viewMode === 'cards'
                  ? 'bg-white text-emerald-700 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
                  }`}
                title="Vista tarjetas con fotos"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-lg transition ${viewMode === 'table'
                  ? 'bg-white text-emerald-700 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
                  }`}
                title="Vista tabla compacta"
              >
                <TableIcon className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Contador de resultados */}
        <div className="flex items-center justify-between text-xs text-slate-500 px-1">
          <span>
            Mostrando <strong className="text-slate-800">{filteredProducts.length}</strong>{' '}
            de {products.length} artículos
          </span>
          {(search ||
            selectedCat !== 'Todas' ||
            selectedStatus !== 'Todos' ||
            selectedLocation !== 'Todas' ||
            sortBy !== 'original' ||
            onlyWithoutPhoto ||
            onlyLowStock) && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setSelectedCat('Todas');
                  setSelectedStatus('Todos');
                  setSelectedLocation('Todas');
                  setSortBy('original');
                  setOnlyWithoutPhoto(false);
                  setOnlyLowStock(false);
                }}
                className="text-emerald-700 hover:underline font-medium"
              >
                Limpiar filtros
              </button>
            )}
        </div>

        {/* Contenido principal */}
        {loading && products.length === 0 ? (
          <div className="py-20 flex flex-col items-center justify-center text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin text-emerald-600 mb-2" />
            <p className="text-sm">Cargando inventario...</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
            <p className="text-slate-600 font-medium">
              No se encontraron productos con estos filtros.
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Prueba cambiando la búsqueda o agrega un producto nuevo.
            </p>
          </div>
        ) : viewMode === 'cards' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
            {filteredProducts.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                imageUrl={resolveImg(p)}
                categories={config.categories}
                statuses={config.statuses}
                onEdit={setModalProduct}
                onQuickStep={handleQuickStep}
                onMarkToday={handleMarkToday}
                onZoom={setLightbox}
              />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500 font-semibold">
                  <th className="py-3 px-3">Producto</th>
                  <th className="py-3 px-3">Categoría</th>
                  <th className="py-3 px-3">Estado</th>
                  <th className="py-3 px-3 text-right">Cant. Unit.</th>
                  <th className="py-3 px-3 text-right">Precio Unit.</th>
                  <th className="py-3 px-3 text-right">Cant. Mayor</th>
                  <th className="py-3 px-3 text-right">Valor Total</th>
                  <th className="py-3 px-3 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProducts.map((p) => {
                  const cat = getCategoryMeta(p.categoria, config.categories);
                  const st = getDynamicStatusMeta(p, config.statuses);
                  const stockAlert = getStockAlert(p);
                  const realImg = resolveImg(p);
                  const img = realImg || cat.genericImage;
                  const isEnvase = p.categoria === 'Envases';
                  const stepField =
                    isEnvase ||
                    (p.cant_mayor !== null &&
                      p.cant_mayor !== undefined &&
                      p.cant_mayor !== '')
                      ? 'cant_mayor'
                      : 'cant_unitaria';
                  const currentStepVal = toNumber(p[stepField]);
                  const isAlreadyToday = isUpdatedToday(p);

                  return (
                    <tr
                      key={p.id}
                      onClick={() => setModalProduct(p)}
                      className="hover:bg-emerald-50/40 cursor-pointer transition"
                    >
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-2.5">
                          <div
                            onClick={(e) => {
                              if (!realImg) return;
                              e.stopPropagation();
                              setLightbox({
                                src: realImg,
                                title: p.descripcion,
                                subtitle: [
                                  p.codigo ? `#${p.codigo}` : null,
                                  p.subcategoria_tamano,
                                ]
                                  .filter(Boolean)
                                  .join(' · '),
                              });
                            }}
                            className={`w-9 h-9 rounded-lg bg-slate-100 overflow-hidden flex items-center justify-center shrink-0 ${
                              realImg ? 'cursor-zoom-in ring-1 ring-slate-200' : ''
                            }`}
                            title={realImg ? 'Ver foto ampliada' : undefined}
                          >
                            {img ? (
                              <img
                                src={img}
                                alt=""
                                loading="lazy"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <span>{cat.emoji}</span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-900 truncate max-w-[220px] flex items-center gap-1.5">
                              <span className="truncate">{p.descripcion}</span>
                              {stockAlert.isAlert && (
                                <span
                                  className="shrink-0 inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-100 text-rose-700"
                                  title={stockAlert.label}
                                >
                                  <AlertCircle className="w-3 h-3" />
                                  {stockAlert.level === 'out' ? '0' : 'Bajo'}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-400 truncate max-w-[220px]">
                              {[p.codigo ? `#${p.codigo}` : null, p.subcategoria_tamano, p.marca]
                                .filter(Boolean)
                                .join(' · ')}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap text-slate-600">
                        {cat.emoji} {cat.label}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full border ${st.badge}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                          {st.label}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-medium text-slate-800 whitespace-nowrap">
                        {p.cant_unitaria ?? '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-600 whitespace-nowrap">
                        {p.precio_unitario ? formatRD(p.precio_unitario) : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-medium text-slate-800 whitespace-nowrap">
                        {p.cant_mayor ?? '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-emerald-700 whitespace-nowrap">
                        {formatRD(calcValorTotal(p))}
                      </td>
                      <td
                        className="py-2.5 px-3 text-center"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          {!isAlreadyToday && (
                            <button
                              type="button"
                              onClick={() => handleMarkToday(p)}
                              className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition"
                              title="Marcar como Actualizado hoy"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <div className="inline-flex items-center bg-slate-100 rounded-lg p-0.5 border border-slate-200">
                            <button
                              type="button"
                              onClick={() => handleQuickStep(p, stepField, -1)}
                              disabled={currentStepVal <= 0}
                              className="w-6 h-6 flex items-center justify-center rounded hover:bg-white disabled:opacity-40 text-slate-700 transition"
                              aria-label="Restar 1"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-1 text-[11px] font-bold text-slate-800 min-w-[20px] text-center">
                              {currentStepVal}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleQuickStep(p, stepField, 1)}
                              className="w-6 h-6 flex items-center justify-center rounded hover:bg-white text-slate-700 transition"
                              aria-label="Sumar 1"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => setModalProduct(p)}
                            className="p-1.5 rounded-lg text-emerald-700 hover:bg-emerald-100 transition"
                            title="Editar producto"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {/* Modal de creación / edición */}
      {modalProduct && (
        <ProductModal
          key={
            modalProduct.id
              ? `${modalProduct.id}-${modalProduct.updated_at || ''}`
              : `new-${modalProduct._draftKey || 'draft'}`
          }
          product={modalProduct}
          liveProduct={
            modalProduct.id
              ? products.find((p) => p.id === modalProduct.id) || null
              : null
          }
          imageUrl={resolveImg(modalProduct)}
          config={config}
          onClose={() => setModalProduct(null)}
          onReloadLive={(fresh) => setModalProduct({ ...fresh })}
          onSave={handleSaveProduct}
          onDelete={handleDeleteProduct}
          onDuplicate={handleDuplicateProduct}
          onZoom={setLightbox}
        />
      )}

      {/* Modal de configuración dinámica */}
      {settingsOpen && (
        <SettingsModal
          config={config}
          products={products}
          onClose={() => setSettingsOpen(false)}
          onSave={handleSaveConfig}
        />
      )}

      {/* Modal de resumen por categoría e historial */}
      {summaryOpen && (
        <SummaryModal
          products={products}
          categories={config.categories}
          onSelectCategory={setSelectedCat}
          onClose={() => setSummaryOpen(false)}
        />
      )}

      {/* Vista ampliada de imagen (Zoom / Lightbox) */}
      {lightbox && (
        <ImageLightbox
          src={lightbox.src}
          title={lightbox.title}
          subtitle={lightbox.subtitle}
          onClose={() => setLightbox(null)}
        />
      )}

      {/* Notificación flotante */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl shadow-lg text-xs sm:text-sm font-semibold text-white transition ${toast.type === 'error' ? 'bg-red-600' : 'bg-slate-900'
            }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
