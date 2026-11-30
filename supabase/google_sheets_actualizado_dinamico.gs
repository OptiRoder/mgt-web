/**
 * MGT INVENTARIO - Google Apps Script para estado "Actualizado hoy" dinamico
 *
 * Como instalarlo en tu Google Sheet (1 sola vez):
 * 1. Abre tu hoja "MGT Inventario" en Google Sheets.
 * 2. Ve al menu superior: Extensiones -> Apps Script.
 * 3. Borra cualquier codigo de ejemplo, pega TODO este archivo y dale a Guardar (Ctrl+S).
 * 4. Listo: cada vez que pongas "Actualizado hoy" en un producto, guarda la fecha del dia;
 *    y cuando alguien abra la hoja al dia siguiente, cambia automaticamente a "Actualizado 29 nov".
 */

var SHEET_NAME = 'App Inventario';
var MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

function hoyIso_() {
  var tz = Session.getScriptTimeZone();
  return Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
}

function formatearFechaCorta_(isoDate) {
  var parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  var anio = parseInt(parts[0], 10);
  var mes = parseInt(parts[1], 10) - 1;
  var dia = parseInt(parts[2], 10);
  var anioActual = new Date().getFullYear();
  return anio === anioActual
    ? dia + ' ' + MESES[mes]
    : dia + ' ' + MESES[mes] + ' ' + anio;
}

/**
 * Se ejecuta automaticamente cuando editas cualquier celda.
 * Si escribes o eliges "Actualizado hoy", guarda la fecha de hoy en una nota discreta.
 */
function onEdit(e) {
  if (!e || !e.range) return;
  var sheet = e.range.getSheet();
  if (sheet.getName() !== SHEET_NAME) return;

  var row = e.range.getRow();
  var col = e.range.getColumn();
  // Columna G (7) en Envases (filas 30..113) o Columna F (6) en el resto (fila 116+)
  var esColEstado = (row >= 30 && row <= 113 && col === 7) || (row >= 116 && col === 6);
  if (!esColEstado) return;

  var val = String(e.range.getValue() || '').trim();
  if (val === 'Actualizado hoy') {
    e.range.setNote('Fecha: ' + hoyIso_());
  } else if (val.indexOf('Actualizado ') !== 0) {
    e.range.clearNote();
  }
}

/**
 * Se ejecuta automaticamente al abrir la hoja de calculo.
 * Convierte cualquier "Actualizado hoy" de dias anteriores en "Actualizado <dia mes>".
 */
function onOpen() {
  actualizarEstadosPasados();
}

function actualizarEstadosPasados() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) return;

  var hoy = hoyIso_();
  var lastRow = sheet.getLastRow();
  if (lastRow < 30) return;

  // Rangos de estado: G30:G113 (Envases) y F116:F<lastRow> (demas categorias)
  var rangos = [sheet.getRange(30, 7, Math.min(84, lastRow - 29), 1)];
  if (lastRow >= 116) {
    rangos.push(sheet.getRange(116, 6, lastRow - 115, 1));
  }

  for (var rIdx = 0; rIdx < rangos.length; rIdx++) {
    var range = rangos[rIdx];
    var values = range.getValues();
    var notes = range.getNotes();
    var changed = false;

    for (var i = 0; i < values.length; i++) {
      var val = String(values[i][0] || '').trim();
      if (val === 'Actualizado hoy') {
        var note = String(notes[i][0] || '').trim();
        var match = note.match(/(\d{4}-\d{2}-\d{2})/);
        if (!match) {
          // Si ya existia de antes sin nota, le asignamos hoy para que mañana cambie solo
          range.getCell(i + 1, 1).setNote('Fecha: ' + hoy);
        } else if (match[1] !== hoy) {
          values[i][0] = 'Actualizado ' + formatearFechaCorta_(match[1]);
          changed = true;
        }
      }
    }

    if (changed) {
      range.setValues(values);
    }
  }
}
