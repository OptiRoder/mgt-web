import {
  calcValorTotal,
  getCategoryMeta,
  getDynamicStatusMeta,
  isUpdatedToday,
  toNumber,
} from './inventory';

const EXCELJS_CDN =
  'https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js';

let excelJsPromise = null;

function loadExcelJS() {
  if (typeof window !== 'undefined' && window.ExcelJS) {
    return Promise.resolve(window.ExcelJS);
  }
  if (!excelJsPromise) {
    excelJsPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = EXCELJS_CDN;
      script.async = true;
      script.onload = () => {
        if (window.ExcelJS) resolve(window.ExcelJS);
        else reject(new Error('No se pudo inicializar ExcelJS'));
      };
      script.onerror = () =>
        reject(new Error('No se pudo cargar la librería de Excel. Revisa tu conexión.'));
      document.head.appendChild(script);
    });
  }
  return excelJsPromise;
}

const STATUS_EXCEL_COLORS = {
  emerald: { fill: 'FFD1FAE5', font: 'FF065F46' },
  sky: { fill: 'FFE0F2FE', font: 'FF075985' },
  amber: { fill: 'FFFEF3C7', font: 'FF92400E' },
  orange: { fill: 'FFFFEDD5', font: 'FF9A3412' },
  rose: { fill: 'FFFFE4E6', font: 'FF9F1239' },
  purple: { fill: 'FFF3E8FF', font: 'FF6B21A8' },
  pink: { fill: 'FFFCE7F3', font: 'FF9D174D' },
  indigo: { fill: 'FFE0E7FF', font: 'FF3730A3' },
  slate: { fill: 'FFF1F5F9', font: 'FF475569' },
};

/**
 * Descarga una imagen y la convierte en un thumbnail JPEG compacto (120x120) en base64
 * para incrustarla en Excel sin inflar el tamaño del archivo ni romper el layout.
 */
async function fetchThumbnailBase64(url) {
  try {
    const res = await fetch(url, { mode: 'cors' });
    if (!res.ok) return null;
    const blob = await res.blob();
    const objUrl = URL.createObjectURL(blob);
    return await new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const size = 120;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, size, size);

        // Ajuste "contain" centrado para no recortar ni deformar el producto
        const scale = Math.min(size / img.width, size / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        const dx = (size - dw) / 2;
        const dy = (size - dh) / 2;
        ctx.drawImage(img, dx, dy, dw, dh);

        URL.revokeObjectURL(objUrl);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
        canvas.width = 0;
        canvas.height = 0;
        resolve(dataUrl.split(',')[1]);
      };
      img.onerror = () => {
        URL.revokeObjectURL(objUrl);
        resolve(null);
      };
      img.src = objUrl;
    });
  } catch {
    return null;
  }
}

const THIN_BORDER = {
  top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
  left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
  bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
  right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
};

const RD_FMT = '"RD$" #,##0.00';

/**
 * Exporta el inventario a un archivo Excel (.xlsx) real replicando el diseño
 * de tu hoja "App Inventario" (KPIs, resumen por categoría, tablas por categoría,
 * colores de estado, fórmulas de valor total e imágenes opcionales sin romper el layout).
 */
export async function exportProductsToExcel({
  products,
  categories,
  statuses,
  resolveImg,
  includeImages = true,
  onProgress,
}) {
  const ExcelJS = await loadExcelJS();
  const wb = new ExcelJS.Workbook();
  wb.creator = 'MGT Inventario';
  wb.created = new Date();

  const ws = wb.addWorksheet('App Inventario', {
    views: [{ showGridLines: true }],
  });

  // Definición de anchos de columna (A = FOTO si includeImages, B..M = datos)
  const colOffset = includeImages ? 1 : 0; // 1 => B..N, 0 => A..L (mantenemos B..M con margen A si sin fotos)
  // Siempre usamos col A para FOTO (cuando includeImages) o margen limpio, y B..M para las 12 columnas del Sheet!
  ws.columns = [
    { key: 'foto', width: includeImages ? 11 : 3 }, // A
    { key: 'codigo', width: 13 }, // B
    { key: 'marca', width: 16 }, // C
    { key: 'descripcion', width: 36 }, // D
    { key: 'sub', width: 24 }, // E
    { key: 'colF', width: 20 }, // F (Ubicación en Envases / Estado en otros)
    { key: 'colG', width: 22 }, // G (Estado en Envases / Cant. Mín en otros)
    { key: 'colH', width: 15 }, // H (Cant. Unit en Envases / Unidad Mín en otros)
    { key: 'colI', width: 16 }, // I (Precio Unit en Envases / Precio Mín en otros)
    { key: 'colJ', width: 17 }, // J (Unid/Faldo en Envases / Pres. Mayor en otros)
    { key: 'colK', width: 15 }, // K (Cant Faldos / Cant Mayor)
    { key: 'colL', width: 16 }, // L (Precio Faldo / Precio Mayor)
    { key: 'colM', width: 18 }, // M (Valor Total)
  ];

  // =========================================================================
  // 1. CABECERA Y DASHBOARD SUPERIOR (replicando App Inventario)
  // =========================================================================
  ws.mergeCells('B2:F2');
  const titleCell = ws.getCell('B2');
  titleCell.value = 'INVENTARIO — MGT';
  titleCell.font = { name: 'Calibri', size: 16, bold: true, color: { argb: 'FFFFFFFF' } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F5132' } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  ws.getRow(2).height = 28;

  ws.mergeCells('B3:F3');
  const subCell = ws.getCell('B3');
  subCell.value = `Control centralizado por categorías, precios y estado · Exportado ${new Date().toLocaleDateString('es-DO')}`;
  subCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF14532D' } };
  subCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFECFDF5' } };
  subCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  ws.getRow(3).height = 20;

  // Leyenda de colores en fila 4
  const legendItems = [
    { cell: 'B4', text: 'Verde: Actualizado hoy', color: STATUS_EXCEL_COLORS.emerald },
    { cell: 'C4', text: 'Azul: Otra zona', color: STATUS_EXCEL_COLORS.sky },
    { cell: 'D4', text: 'Amarillo: Pendiente detalle', color: STATUS_EXCEL_COLORS.amber },
    { cell: 'E4', text: 'Naranja: 2do nivel', color: STATUS_EXCEL_COLORS.orange },
  ];
  for (const l of legendItems) {
    const c = ws.getCell(l.cell);
    c.value = l.text;
    c.font = { name: 'Calibri', size: 9, bold: true, color: { argb: l.color.font } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: l.color.fill } };
    c.alignment = { vertical: 'middle', horizontal: 'center' };
    c.border = THIN_BORDER;
  }
  ws.getRow(4).height = 19;

  // KPIs en G2:M6
  const totalArticulos = products.length;
  const actualizadosHoy = products.filter((p) => isUpdatedToday(p)).length;
  const otraZona = products.filter((p) => p.estado === 'Posible en otra zona').length;
  const pendientes = products.filter(
    (p) => p.estado === 'Pendiente detalle' || p.estado === 'Sin actualizar 2do nivel'
  ).length;
  const valorEstimado = products.reduce((acc, p) => acc + calcValorTotal(p), 0);

  const styleKpi = (labelRange, valRange, label, value, numFmt, accentArgb) => {
    ws.mergeCells(labelRange);
    ws.mergeCells(valRange);
    const lc = ws.getCell(labelRange.split(':')[0]);
    const vc = ws.getCell(valRange.split(':')[0]);
    lc.value = label;
    lc.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF475569' } };
    lc.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
    lc.alignment = { vertical: 'middle', horizontal: 'center' };
    lc.border = THIN_BORDER;

    vc.value = value;
    vc.font = { name: 'Calibri', size: 13, bold: true, color: { argb: accentArgb } };
    vc.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
    vc.alignment = { vertical: 'middle', horizontal: 'center' };
    if (numFmt) vc.numFmt = numFmt;
    vc.border = THIN_BORDER;
  };

  styleKpi('G2:H2', 'G3:H3', 'TOTAL ARTÍCULOS', totalArticulos, '#,##0', 'FF0F172A');
  styleKpi('I2:J2', 'I3:J3', 'ACTUALIZADOS HOY', actualizadosHoy, '#,##0', 'FF059669');
  styleKpi('K2:M2', 'K3:M3', 'REVISAR OTRA ZONA', otraZona, '#,##0', 'FF0284C7');
  styleKpi('G5:I5', 'G6:I6', 'VALOR TOTAL ESTIMADO', valorEstimado, RD_FMT, 'FF0F5132');
  styleKpi('J5:M5', 'J6:M6', 'PENDIENTE / SIN ACTUALIZAR', pendientes, '#,##0', 'FFD97706');
  ws.getRow(5).height = 19;
  ws.getRow(6).height = 24;

  // =========================================================================
  // 2. TABLA RESUMEN POR CATEGORÍA (Filas 8+)
  // =========================================================================
  // Construir lista de categorías respetando el orden configurado + extras
  const catIds = [...categories.map((c) => c.id)];
  for (const p of products) {
    if (p.categoria && !catIds.includes(p.categoria)) catIds.push(p.categoria);
  }

  let curRow = 8;
  const sumHeaders = [
    'CATEGORÍA',
    'ARTÍCULOS',
    'ACTUALIZADO HOY',
    'OTRA ZONA',
    'PENDIENTE',
    'SIN ESTADO',
    'VALOR ESTIMADO',
  ];
  const sumHeaderRow = ws.getRow(curRow);
  sumHeaderRow.height = 20;
  sumHeaders.forEach((h, idx) => {
    const cell = ws.getCell(curRow, 2 + idx);
    cell.value = h;
    cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
    cell.alignment = { vertical: 'middle', horizontal: idx === 0 ? 'left' : 'center' };
    cell.border = THIN_BORDER;
  });
  curRow++;

  for (const catId of catIds) {
    const list = products.filter((p) => p.categoria === catId);
    if (list.length === 0) continue;
    const meta = getCategoryMeta(catId, categories);
    const r = ws.getRow(curRow);
    r.height = 18;
    const vals = [
      `${meta.emoji} ${meta.label}`,
      list.length,
      list.filter((p) => p.estado === 'Actualizado hoy').length,
      list.filter((p) => p.estado === 'Posible en otra zona').length,
      list.filter(
        (p) => p.estado === 'Pendiente detalle' || p.estado === 'Sin actualizar 2do nivel'
      ).length,
      list.filter((p) => !p.estado || p.estado === 'Sin estado').length,
      list.reduce((acc, p) => acc + calcValorTotal(p), 0),
    ];
    vals.forEach((v, idx) => {
      const cell = ws.getCell(curRow, 2 + idx);
      cell.value = v;
      cell.font = { name: 'Calibri', size: 9.5, bold: idx === 0 || idx === 6 };
      cell.alignment = {
        vertical: 'middle',
        horizontal: idx === 0 ? 'left' : idx === 6 ? 'right' : 'center',
      };
      if (idx === 6) cell.numFmt = RD_FMT;
      cell.border = THIN_BORDER;
    });
    curRow++;
  }

  curRow += 2; // Espacio antes de las tablas detalladas

  // =========================================================================
  // 3. TABLAS DETALLADAS POR CATEGORÍA (con fórmulas reales y fotos en col A)
  // =========================================================================
  const subtotalCells = [];
  const imageCache = new Map();
  let processedPhotos = 0;
  const totalWithPhotos = includeImages
    ? products.filter((p) => Boolean(resolveImg(p))).length
    : 0;

  for (const catId of catIds) {
    const list = products.filter((p) => p.categoria === catId);
    if (list.length === 0) continue;
    const meta = getCategoryMeta(catId, categories);
    const isEnvase = catId === 'Envases';

    // Banner de categoría
    ws.mergeCells(curRow, includeImages ? 1 : 2, curRow, 13);
    const catBanner = ws.getCell(curRow, includeImages ? 1 : 2);
    catBanner.value = `${meta.emoji} ${meta.label.toUpperCase()} (${list.length})`;
    catBanner.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
    catBanner.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F5132' } };
    catBanner.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
    ws.getRow(curRow).height = 24;
    curRow++;

    // Encabezados de columnas exactos del Google Sheet
    const headers = isEnvase
      ? [
          ...(includeImages ? ['FOTO'] : []),
          'CÓDIGO',
          'MARCA',
          'DESCRIPCIÓN',
          'TAMAÑO',
          'UBICACIÓN',
          'ESTADO',
          'CANT. UNITARIA',
          'PRECIO UNITARIO',
          'UNID. / FALDO',
          'CANT. FALDOS',
          'PRECIO / FALDO',
          'VALOR TOTAL',
        ]
      : [
          ...(includeImages ? ['FOTO'] : []),
          'CÓDIGO',
          'MARCA / PROVEEDOR',
          'DESCRIPCIÓN',
          'SUBCATEGORÍA',
          'ESTADO',
          'CANT. UNID. MÍN.',
          'UNIDAD MÍNIMA',
          'PRECIO UNIT. / MÍN.',
          'PRESENTACIÓN MAYOR',
          'CANT. MAYOR',
          'PRECIO MAYOR',
          'VALOR TOTAL',
        ];

    const startCol = includeImages ? 1 : 2;
    const hRow = ws.getRow(curRow);
    hRow.height = 22;
    headers.forEach((h, idx) => {
      const cell = ws.getCell(curRow, startCol + idx);
      cell.value = h;
      cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF1E293B' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      cell.border = THIN_BORDER;
    });
    curRow++;

    const dataStartRow = curRow;

    for (const p of list) {
      const row = ws.getRow(curRow);
      const realImgUrl = includeImages ? resolveImg(p) : null;
      row.height = includeImages && realImgUrl ? 46 : 21;

      const stMeta = getDynamicStatusMeta(p, statuses);
      const stColor = STATUS_EXCEL_COLORS[stMeta.color] || STATUS_EXCEL_COLORS.slate;

      if (isEnvase) {
        ws.getCell(curRow, 2).value = p.codigo || '';
        ws.getCell(curRow, 3).value = p.marca || '';
        ws.getCell(curRow, 4).value = p.descripcion || '';
        ws.getCell(curRow, 5).value = p.subcategoria_tamano || '';
        ws.getCell(curRow, 6).value = p.ubicacion || '';
        ws.getCell(curRow, 7).value = stMeta.label;

        const hasJ = p.unidades_por_mayor !== null && p.unidades_por_mayor !== undefined && p.unidades_por_mayor !== '';
        const hasK = p.cant_mayor !== null && p.cant_mayor !== undefined && p.cant_mayor !== '';
        ws.getCell(curRow, 8).value =
          hasJ && hasK
            ? { formula: `J${curRow}*K${curRow}`, result: toNumber(p.unidades_por_mayor) * toNumber(p.cant_mayor) }
            : p.cant_unitaria !== null && p.cant_unitaria !== undefined
            ? Number(p.cant_unitaria)
            : null;
        ws.getCell(curRow, 9).value =
          p.precio_unitario !== null && p.precio_unitario !== undefined ? Number(p.precio_unitario) : null;
        ws.getCell(curRow, 10).value = hasJ ? Number(p.unidades_por_mayor) : null;
        ws.getCell(curRow, 11).value = hasK ? Number(p.cant_mayor) : null;
        ws.getCell(curRow, 12).value =
          p.precio_mayor !== null && p.precio_mayor !== undefined ? Number(p.precio_mayor) : null;
        ws.getCell(curRow, 13).value = {
          formula: `IFERROR(IF(AND(ISNUMBER(H${curRow}),ISNUMBER(I${curRow}),H${curRow}*I${curRow}>0),H${curRow}*I${curRow},K${curRow}*L${curRow}),0)`,
          result: calcValorTotal(p),
        };
      } else {
        ws.getCell(curRow, 2).value = p.codigo || '';
        ws.getCell(curRow, 3).value = p.marca || '';
        ws.getCell(curRow, 4).value = p.descripcion || '';
        ws.getCell(curRow, 5).value = p.subcategoria_tamano || '';
        ws.getCell(curRow, 6).value = stMeta.label;
        ws.getCell(curRow, 7).value =
          p.cant_unitaria !== null && p.cant_unitaria !== undefined ? Number(p.cant_unitaria) : null;
        ws.getCell(curRow, 8).value = p.unidad_minima || '';
        ws.getCell(curRow, 9).value =
          p.precio_unitario !== null && p.precio_unitario !== undefined ? Number(p.precio_unitario) : null;
        ws.getCell(curRow, 10).value = p.presentacion_mayor || '';
        ws.getCell(curRow, 11).value =
          p.cant_mayor !== null && p.cant_mayor !== undefined ? Number(p.cant_mayor) : null;
        ws.getCell(curRow, 12).value =
          p.precio_mayor !== null && p.precio_mayor !== undefined ? Number(p.precio_mayor) : null;
        ws.getCell(curRow, 13).value = {
          formula: `IFERROR((N(G${curRow})*N(I${curRow}))+(N(K${curRow})*N(L${curRow})),0)`,
          result: calcValorTotal(p),
        };
      }

      // Estilos de celdas de la fila
      const statusCol = isEnvase ? 7 : 6;
      for (let col = startCol; col <= 13; col++) {
        const cell = ws.getCell(curRow, col);
        cell.font = { name: 'Calibri', size: 9.5, color: { argb: 'FF0F172A' } };
        cell.border = THIN_BORDER;
        cell.alignment = {
          vertical: 'middle',
          horizontal:
            col === 4 || col === 5 || col === 3
              ? 'left'
              : col >= 9 && col <= 13
              ? 'right'
              : 'center',
          wrapText: col === 4,
        };
      }

      // Color de estado
      const stCell = ws.getCell(curRow, statusCol);
      stCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: stColor.fill } };
      stCell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: stColor.font } };

      // Formatos de moneda RD$
      ws.getCell(curRow, 9).numFmt = RD_FMT;
      ws.getCell(curRow, 12).numFmt = RD_FMT;
      const totCell = ws.getCell(curRow, 13);
      totCell.numFmt = RD_FMT;
      totCell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF065F46' } };

      // Incrustar imagen en columna A sin dañar el layout (oneCell, centrada 50x50px)
      if (includeImages && realImgUrl) {
        let base64 = imageCache.get(realImgUrl);
        if (base64 === undefined) {
          base64 = await fetchThumbnailBase64(realImgUrl);
          imageCache.set(realImgUrl, base64);
        }
        if (base64) {
          const imgId = wb.addImage({ base64, extension: 'jpeg' });
          ws.addImage(imgId, {
            tl: { col: 0.14, row: curRow - 1 + 0.08 },
            ext: { width: 52, height: 52 },
            editAs: 'oneCell',
          });
        }
        processedPhotos++;
        if (onProgress && totalWithPhotos > 0) {
          onProgress(Math.round((processedPhotos / totalWithPhotos) * 100));
        }
      }

      curRow++;
    }

    const dataEndRow = curRow - 1;

    // Fila de Subtotal de la categoría
    ws.mergeCells(curRow, startCol, curRow, 12);
    const subLbl = ws.getCell(curRow, startCol);
    subLbl.value = `Subtotal ${meta.label}`;
    subLbl.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF334155' } };
    subLbl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
    subLbl.alignment = { vertical: 'middle', horizontal: 'right' };
    subLbl.border = THIN_BORDER;

    const subTot = ws.getCell(curRow, 13);
    subTot.value = {
      formula: `SUM(M${dataStartRow}:M${dataEndRow})`,
      result: list.reduce((acc, p) => acc + calcValorTotal(p), 0),
    };
    subTot.numFmt = RD_FMT;
    subTot.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F5132' } };
    subTot.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFECFDF5' } };
    subTot.alignment = { vertical: 'middle', horizontal: 'right' };
    subTot.border = THIN_BORDER;
    ws.getRow(curRow).height = 21;

    subtotalCells.push(`M${curRow}`);
    curRow += 2;
  }

  // Vincular KPI de Valor Total Estimado (G6) con fórmula real a los subtotales
  if (subtotalCells.length > 0) {
    ws.getCell('G6').value = {
      formula: subtotalCells.join('+'),
      result: valorEstimado,
    };
  }

  // Generar descarga
  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `MGT-Inventario-${new Date().toISOString().slice(0, 10)}${
    includeImages ? '-con-fotos' : ''
  }.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}
