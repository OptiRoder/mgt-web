export const COLOR_THEMES = {
  emerald: {
    label: 'Verde',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    dot: 'bg-emerald-500',
    swatch: 'bg-emerald-500',
  },
  sky: {
    label: 'Azul',
    badge: 'bg-sky-100 text-sky-800 border-sky-200',
    dot: 'bg-sky-500',
    swatch: 'bg-sky-500',
  },
  amber: {
    label: 'Amarillo',
    badge: 'bg-amber-100 text-amber-800 border-amber-200',
    dot: 'bg-amber-500',
    swatch: 'bg-amber-500',
  },
  orange: {
    label: 'Naranja',
    badge: 'bg-orange-100 text-orange-800 border-orange-200',
    dot: 'bg-orange-500',
    swatch: 'bg-orange-500',
  },
  rose: {
    label: 'Rojo',
    badge: 'bg-rose-100 text-rose-800 border-rose-200',
    dot: 'bg-rose-500',
    swatch: 'bg-rose-500',
  },
  purple: {
    label: 'Morado',
    badge: 'bg-purple-100 text-purple-800 border-purple-200',
    dot: 'bg-purple-500',
    swatch: 'bg-purple-500',
  },
  pink: {
    label: 'Rosa',
    badge: 'bg-pink-100 text-pink-800 border-pink-200',
    dot: 'bg-pink-500',
    swatch: 'bg-pink-500',
  },
  indigo: {
    label: 'Índigo',
    badge: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    dot: 'bg-indigo-500',
    swatch: 'bg-indigo-500',
  },
  slate: {
    label: 'Gris',
    badge: 'bg-slate-100 text-slate-600 border-slate-200',
    dot: 'bg-slate-400',
    swatch: 'bg-slate-400',
  },
};

export const GENERIC_IMAGE_BY_CATEGORY = {
  Envases: './img/genericas/envases.jpg',
  Ácidos: './img/genericas/acidos.jpg',
  'Aceites y Siliconas': './img/genericas/aceites.jpg',
  'Materias Primas': './img/genericas/materias_primas.jpg',
  'Velas y Glicerina': './img/genericas/velas_glicerina.jpg',
  Colores: './img/genericas/colores.jpg',
  Fragancias: './img/genericas/fragancias.jpg',
};

export const DEFAULT_CATEGORIES = [
  {
    id: 'Envases',
    label: 'Envases',
    emoji: '📦',
    defaultUnit: 'Unidad',
    defaultMayor: 'Faldo',
    subLabel: 'Tamaño',
    genericImage: './img/genericas/envases.jpg',
  },
  {
    id: 'Ácidos',
    label: 'Ácidos',
    emoji: '🧪',
    defaultUnit: 'ml / L',
    defaultMayor: 'Galón / Caneca',
    subLabel: 'Subcategoría',
    genericImage: './img/genericas/acidos.jpg',
  },
  {
    id: 'Aceites y Siliconas',
    label: 'Aceites y Siliconas',
    emoji: '💧',
    defaultUnit: 'Oz / ml',
    defaultMayor: 'Galón / Caneca',
    subLabel: 'Subcategoría',
    genericImage: './img/genericas/aceites.jpg',
  },
  {
    id: 'Materias Primas',
    label: 'Materias Primas',
    emoji: '⚗️',
    defaultUnit: 'gr / Kg',
    defaultMayor: 'Saco / Caneca',
    subLabel: 'Subcategoría',
    genericImage: './img/genericas/materias_primas.jpg',
  },
  {
    id: 'Velas y Glicerina',
    label: 'Velas y Glicerina',
    emoji: '🕯️',
    defaultUnit: 'Unidad',
    defaultMayor: 'Paquete / Caja',
    subLabel: 'Subcategoría',
    genericImage: './img/genericas/velas_glicerina.jpg',
  },
  {
    id: 'Colores',
    label: 'Colores',
    emoji: '🎨',
    defaultUnit: 'gr / Oz',
    defaultMayor: 'Kg / Galón',
    subLabel: 'Subcategoría',
    genericImage: './img/genericas/colores.jpg',
  },
  {
    id: 'Fragancias',
    label: 'Fragancias',
    emoji: '🌸',
    defaultUnit: 'Oz / ml',
    defaultMayor: 'Galón / Caneca',
    subLabel: 'Subcategoría',
    genericImage: './img/genericas/fragancias.jpg',
  },
];

export const DEFAULT_STATUSES = [
  { id: 'Actualizado hoy', label: 'Actualizado hoy', color: 'emerald' },
  { id: 'Posible en otra zona', label: 'Posible en otra zona', color: 'sky' },
  { id: 'Pendiente detalle', label: 'Pendiente detalle', color: 'amber' },
  { id: 'Sin actualizar 2do nivel', label: 'Sin actualizar 2do nivel', color: 'orange' },
  { id: 'Sin estado', label: 'Sin estado', color: 'slate' },
];

export const DEFAULT_LOCATIONS = [
  'Área Principal',
  'Segundo nivel',
  'Piso de abajo',
  'Almacén',
];

export const DEFAULT_UNITS = [
  'Unidad',
  'ml / L',
  'Oz / ml',
  'gr / Kg',
  'gr / Oz',
  'Libra',
];

export const DEFAULT_MAYOR_UNITS = [
  'Faldo',
  'Galón / Caneca',
  'Saco / Caneca',
  'Paquete / Caja',
  'Kg / Galón',
  'Tambor',
];

export const DEFAULT_CONFIG = {
  categories: DEFAULT_CATEGORIES,
  statuses: DEFAULT_STATUSES,
  locations: DEFAULT_LOCATIONS,
  units: DEFAULT_UNITS,
  mayorUnits: DEFAULT_MAYOR_UNITS,
};

// Compatibilidad
export const CATEGORIES = DEFAULT_CATEGORIES;
export const STATUSES = DEFAULT_STATUSES;

export function getCategoryMeta(catId, categories = DEFAULT_CATEGORIES) {
  const found = categories.find((c) => c.id === catId || c.label === catId);
  if (found) {
    return {
      ...found,
      genericImage: found.genericImage || GENERIC_IMAGE_BY_CATEGORY[found.id] || './img/genericas/materias_primas.jpg',
    };
  }
  return {
    id: catId,
    label: catId || 'General',
    emoji: '📦',
    defaultUnit: 'Unidad',
    defaultMayor: 'Caja',
    subLabel: 'Subcategoría',
    genericImage: GENERIC_IMAGE_BY_CATEGORY[catId] || './img/genericas/materias_primas.jpg',
  };
}

export function getStatusMeta(statusId, statuses = DEFAULT_STATUSES) {
  const found = statuses.find((s) => s.id === statusId || s.label === statusId);
  const colorKey = found?.color || 'slate';
  const theme = COLOR_THEMES[colorKey] || COLOR_THEMES.slate;
  return {
    id: found?.id || statusId || 'Sin estado',
    label: found?.label || statusId || 'Sin estado',
    color: colorKey,
    badge: theme.badge,
    dot: theme.dot,
  };
}

export function isUpdatedToday(p) {
  if (p?.estado !== 'Actualizado hoy') return false;
  if (!p?.updated_at) return true;
  const d = new Date(p.updated_at);
  if (Number.isNaN(d.getTime())) return true;
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

export const PENDING_STATUSES = [
  'Pendiente detalle',
  'Sin actualizar 2do nivel',
];

export function isPendingStatus(p) {
  return PENDING_STATUSES.includes(p?.estado);
}

export function normalizeText(str) {
  if (!str) return '';
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

/**
 * Devuelve la etiqueta visual del estado:
 * Si el estado es "Actualizado hoy" pero la última modificación fue otro día,
 * muestra dinámicamente "Actualizado 29 nov" (o con año si es otro año).
 */
export function getDynamicStatusMeta(product, statuses = DEFAULT_STATUSES) {
  const base = getStatusMeta(product?.estado, statuses);
  if (product?.estado !== 'Actualizado hoy' || !product?.updated_at) {
    return base;
  }
  const d = new Date(product.updated_at);
  if (Number.isNaN(d.getTime())) return base;
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();

  if (sameDay) {
    return { ...base, label: 'Actualizado hoy', isToday: true };
  }

  const sameYear = d.getFullYear() === now.getFullYear();
  const dateStr = d.toLocaleDateString('es-DO', {
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
  return {
    ...base,
    label: `Actualizado ${dateStr}`,
    isToday: false,
  };
}

export const PLACEHOLDER_LOGO = './img/logo-mgt.png';

export function toNumber(val) {
  if (val === null || val === undefined || val === '') return 0;
  const n = Number(val);
  return Number.isFinite(n) ? n : 0;
}

export function getPrimaryStock(p) {
  const hasMayor = p.cant_mayor !== null && p.cant_mayor !== undefined && p.cant_mayor !== '';
  const hasUnit = p.cant_unitaria !== null && p.cant_unitaria !== undefined && p.cant_unitaria !== '';
  if (p.categoria === 'Envases' || hasMayor) {
    return hasMayor ? toNumber(p.cant_mayor) : (hasUnit ? toNumber(p.cant_unitaria) : null);
  }
  return hasUnit ? toNumber(p.cant_unitaria) : null;
}

export function getStockAlert(p) {
  const stock = getPrimaryStock(p);
  const hasMin = p.stock_minimo !== null && p.stock_minimo !== undefined && p.stock_minimo !== '';
  const minVal = hasMin ? toNumber(p.stock_minimo) : null;

  if (stock !== null && stock <= 0) {
    return { isAlert: true, level: 'out', label: 'Agotado' };
  }
  if (minVal !== null && stock !== null && stock <= minVal) {
    return { isAlert: true, level: 'low', label: `Stock bajo (≤ ${minVal})` };
  }
  return { isAlert: false, level: 'ok', label: '' };
}

export function calcValorTotal(p) {
  const cantU = toNumber(p.cant_unitaria);
  const precioU = toNumber(p.precio_unitario);
  const cantM = toNumber(p.cant_mayor);
  const precioM = toNumber(p.precio_mayor);

  if (p.categoria === 'Envases') {
    const totalU = cantU * precioU;
    return totalU > 0 ? totalU : cantM * precioM;
  }
  return cantU * precioU + cantM * precioM;
}

export function formatRD(amount) {
  const n = toNumber(amount);
  return `RD$ ${n.toLocaleString('es-DO', {
    minimumFractionDigits: n % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function exportProductsToCSV(products) {
  const headers = [
    'Categoría',
    'Código',
    'Marca',
    'Descripción',
    'Subcategoría / Tamaño',
    'Ubicación',
    'Estado',
    'Cant. Unitaria',
    'Unidad Mínima',
    'Precio Unitario (RD$)',
    'Unid. / Faldo',
    'Cant. Mayor / Faldos',
    'Presentación Mayor',
    'Precio Mayor (RD$)',
    'Valor Total (RD$)',
    'Notas',
  ];

  const escape = (v) => {
    const s = v === null || v === undefined ? '' : String(v);
    return `"${s.replace(/"/g, '""')}"`;
  };

  const rows = products.map((p) => [
    p.categoria,
    p.codigo,
    p.marca,
    p.descripcion,
    p.subcategoria_tamano,
    p.ubicacion,
    getDynamicStatusMeta(p).label,
    p.cant_unitaria,
    p.unidad_minima,
    p.precio_unitario,
    p.unidades_por_mayor,
    p.cant_mayor,
    p.presentacion_mayor,
    p.precio_mayor,
    calcValorTotal(p),
    p.notas,
  ]);

  const csvContent =
    '\uFEFF' +
    [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join(
      '\n'
    );

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `MGT-Inventario-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
