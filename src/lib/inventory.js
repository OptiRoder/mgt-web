export const CATEGORIES = [
  {
    id: 'Envases',
    label: 'Envases',
    emoji: '📦',
    defaultUnit: 'Unidad',
    defaultMayor: 'Faldo',
    subLabel: 'Tamaño',
  },
  {
    id: 'Ácidos',
    label: 'Ácidos',
    emoji: '🧪',
    defaultUnit: 'ml / L',
    defaultMayor: 'Galón / Caneca',
    subLabel: 'Subcategoría',
  },
  {
    id: 'Aceites y Siliconas',
    label: 'Aceites y Siliconas',
    emoji: '💧',
    defaultUnit: 'Oz / ml',
    defaultMayor: 'Galón / Caneca',
    subLabel: 'Subcategoría',
  },
  {
    id: 'Materias Primas',
    label: 'Materias Primas',
    emoji: '⚗️',
    defaultUnit: 'gr / Kg',
    defaultMayor: 'Saco / Caneca',
    subLabel: 'Subcategoría',
  },
  {
    id: 'Velas y Glicerina',
    label: 'Velas y Glicerina',
    emoji: '🕯️',
    defaultUnit: 'Unidad',
    defaultMayor: 'Paquete / Caja',
    subLabel: 'Subcategoría',
  },
  {
    id: 'Colores',
    label: 'Colores',
    emoji: '🎨',
    defaultUnit: 'gr / Oz',
    defaultMayor: 'Kg / Galón',
    subLabel: 'Subcategoría',
  },
  {
    id: 'Fragancias',
    label: 'Fragancias',
    emoji: '🌸',
    defaultUnit: 'Oz / ml',
    defaultMayor: 'Galón / Caneca',
    subLabel: 'Subcategoría',
  },
];

export const STATUSES = [
  {
    id: 'Actualizado hoy',
    label: 'Actualizado hoy',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    dot: 'bg-emerald-500',
  },
  {
    id: 'Posible en otra zona',
    label: 'Posible en otra zona',
    badge: 'bg-sky-100 text-sky-800 border-sky-200',
    dot: 'bg-sky-500',
  },
  {
    id: 'Pendiente detalle',
    label: 'Pendiente detalle',
    badge: 'bg-amber-100 text-amber-800 border-amber-200',
    dot: 'bg-amber-500',
  },
  {
    id: 'Sin actualizar 2do nivel',
    label: 'Sin actualizar 2do nivel',
    badge: 'bg-orange-100 text-orange-800 border-orange-200',
    dot: 'bg-orange-500',
  },
  {
    id: 'Sin estado',
    label: 'Sin estado',
    badge: 'bg-slate-100 text-slate-600 border-slate-200',
    dot: 'bg-slate-400',
  },
];

export function getCategoryMeta(catId) {
  return (
    CATEGORIES.find((c) => c.id === catId) || {
      id: catId,
      label: catId || 'General',
      emoji: '📦',
      defaultUnit: 'Unidad',
      defaultMayor: 'Caja',
      subLabel: 'Subcategoría',
    }
  );
}

export function getStatusMeta(statusId) {
  return (
    STATUSES.find((s) => s.id === statusId) || STATUSES[STATUSES.length - 1]
  );
}

export function toNumber(val) {
  if (val === null || val === undefined || val === '') return 0;
  const n = Number(val);
  return Number.isFinite(n) ? n : 0;
}

/**
 * Replica exactamente las fórmulas de tu hoja "App Inventario":
 * - En Envases: si hay cant_unitaria * precio_unitario > 0, usa eso; si no, cant_mayor * precio_mayor.
 * - En las demás categorías: suma (cant_unitaria * precio_unitario) + (cant_mayor * precio_mayor).
 */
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
    p.estado,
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
