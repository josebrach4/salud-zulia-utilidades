import { cleanNumber, formatBs } from './formatters.js';

/**
 * Parsea una línea CSV respetando comillas y preservando celdas vacías (,,).
 */
function splitCSVLine(line) {
  const cols = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cols.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cols.push(current.trim());
  return cols;
}

/**
 * Normaliza fechas a DD/MM/AAAA:
 * - Convierte YYYY-MM-DD -> DD/MM/AAAA
 * - Convierte serial de Excel (ej. 44725) -> DD/MM/AAAA
 * - Convierte M/D/AAAA (cuando el segundo número > 12, ej. 11/30/2024) -> DD/MM/AAAA
 * - Asegura ceros a la izquierda (ej. 8/1/2023 -> 08/01/2023)
 */
export function parseDateField(value) {
  if (!value) return '';
  const str = String(value).trim();

  // Formato ISO: YYYY-MM-DD
  const isoMatch = str.match(/^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})$/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    return `${d.padStart(2, '0')}/${m.padStart(2, '0')}/${y}`;
  }

  // Formato con barras o guiones: A/B/YYYY
  const slashMatch = str.match(/^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2,4})$/);
  if (slashMatch) {
    let p1 = parseInt(slashMatch[1], 10);
    let p2 = parseInt(slashMatch[2], 10);
    let y = slashMatch[3];
    if (y.length === 2) y = `20${y}`;

    // Si p2 > 12, claramente es MM/DD/YYYY (ej. 11/30/2024 -> 30/11/2024)
    let day = p1;
    let month = p2;
    if (p2 > 12 && p1 <= 12) {
      day = p2;
      month = p1;
    }

    return `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${y}`;
  }

  // Serial numérico de Excel (días desde 30/12/1899)
  const serial = parseFloat(str);
  if (!isNaN(serial) && serial > 1000 && serial < 100000) {
    const date = new Date(Math.round((serial - 25569) * 86400 * 1000));
    if (!isNaN(date.getTime())) {
      const d = String(date.getUTCDate()).padStart(2, '0');
      const m = String(date.getUTCMonth() + 1).padStart(2, '0');
      const y = date.getUTCFullYear();
      return `${d}/${m}/${y}`;
    }
  }

  return str;
}

/**
 * Formatea una cédula limpia con puntos venezolanos (ej. "22174172" -> "22.174.172")
 * Mantiene textos especiales como "NO TIENE".
 */
function cleanCedula(raw) {
  if (!raw) return '';
  const str = String(raw).trim();
  const digits = str.replace(/[^0-9]/g, '');
  if (!digits) return str.toUpperCase();
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function parseCSVData(csvText, sede = 'SABANETA') {
  const lines = csvText.split(/\r?\n/);
  const rows = [];
  let recording = false;

  for (const line of lines) {
    if (line.includes('Nombres y Apellidos')) {
      recording = true;
    }
    if (recording && line.trim()) {
      const cols = splitCSVLine(line);
      if (cols.length > 2) {
        rows.push(cols);
      }
    }
  }

  if (rows.length < 2) return [];

  // Detectar dinámicamente el índice de cada columna por su encabezado
  const header = rows[0];
  const colIdx = {
    nombre:          header.findIndex(h => /nombres/i.test(h)),
    cedula:          header.findIndex(h => /c[eé]dula/i.test(h)),
    cargo:           header.findIndex(h => /cargo/i.test(h)),
    fechaIngreso:    header.findIndex(h => /fecha/i.test(h)),
    antiguedad:      header.findIndex(h => /antig/i.test(h)),
    sueldoMensual:   header.findIndex(h => /sueldo mensual/i.test(h)),
    salarioDiario:   header.findIndex(h => /salario diario/i.test(h)),
    diasCalcular:    header.findIndex(h => /d[ií]as a calcular/i.test(h)),
    utilidadesBruto: header.findIndex(h => /utilidades bruto/i.test(h)),
    dctoInces:       header.findIndex(h => /inces/i.test(h)),
    descuentos:      header.findIndex(h => /descuentos/i.test(h)),
    totalCancelar:   header.findIndex(h => /total a cancelar/i.test(h)),
    tasaCambio:      header.findIndex(h => /tasa/i.test(h)),
    usdEquiv:        header.findIndex(h => /equivalente/i.test(h)),
  };

  // Fallback a índices por defecto si algún encabezado falta
  if (colIdx.nombre < 0)          colIdx.nombre          = 2;
  if (colIdx.cargo < 0)           colIdx.cargo           = 3;
  if (colIdx.cedula < 0)          colIdx.cedula          = 4;
  if (colIdx.fechaIngreso < 0)    colIdx.fechaIngreso    = 5;
  if (colIdx.antiguedad < 0)      colIdx.antiguedad      = 6;
  if (colIdx.sueldoMensual < 0)   colIdx.sueldoMensual   = 7;
  if (colIdx.salarioDiario < 0)   colIdx.salarioDiario   = 8;
  if (colIdx.diasCalcular < 0)    colIdx.diasCalcular    = 9;
  if (colIdx.utilidadesBruto < 0) colIdx.utilidadesBruto = 10;
  if (colIdx.dctoInces < 0)       colIdx.dctoInces       = 11;
  if (colIdx.descuentos < 0)      colIdx.descuentos      = 12;
  if (colIdx.totalCancelar < 0)   colIdx.totalCancelar   = 13;
  if (colIdx.tasaCambio < 0)      colIdx.tasaCambio      = 14;
  if (colIdx.usdEquiv < 0)        colIdx.usdEquiv        = 15;

  const employees = [];
  let id = 1;

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const name = row[colIdx.nombre] || '';
    if (!name || name.includes('TOTAL') || name.includes('NOTAS') || name.includes('Nombres y Apellidos')) {
      continue;
    }

    const cargo = row[colIdx.cargo] || '';
    const cedula = cleanCedula(row[colIdx.cedula] || '');
    const fechaIngreso = parseDateField(row[colIdx.fechaIngreso] || '');
    const antiguedad = row[colIdx.antiguedad] || '';
    const sueldoMensual = row[colIdx.sueldoMensual] || '';
    const salarioDiario = row[colIdx.salarioDiario] || '';
    const diasCalcular = parseInt(row[colIdx.diasCalcular] || '45', 10) || 45;
    const utilidadesBruto = row[colIdx.utilidadesBruto] || '';
    const dctoInces = row[colIdx.dctoInces] || '';
    const descuentos = row[colIdx.descuentos] || 'Bs. 0,00';
    const totalCancelar = row[colIdx.totalCancelar] || '';
    const tasaCambio = row[colIdx.tasaCambio] || '1.006,00';
    const usdEquiv = row[colIdx.usdEquiv] || '';

    const sueldoMensualNum = cleanNumber(sueldoMensual);
    const salarioDiarioNum = cleanNumber(salarioDiario) || (sueldoMensualNum / 30);
    const utilidadesBrutoNum = cleanNumber(utilidadesBruto) || (salarioDiarioNum * diasCalcular);
    const dctoIncesNum = cleanNumber(dctoInces) || (utilidadesBrutoNum * 0.005);
    const descuentosNum = cleanNumber(descuentos);
    const totalCancelarNum = cleanNumber(totalCancelar) || (utilidadesBrutoNum - dctoIncesNum - descuentosNum);

    // Department helper
    let dept = 'GENERAL';
    const cu = cargo.toUpperCase();
    if (cargo.includes('/')) {
      dept = cargo.split('/')[1].trim();
    } else if (cu.includes('HOSP')) dept = 'HOSPITALIZACION';
    else if (cu.includes('EMERG')) dept = 'EMERGENCIA';
    else if (cu.includes('LAB')) dept = 'LABORATORIO';
    else if (cu.includes('RX') || cu.includes('RADIO')) dept = 'IMAGENOLOGIA Y RX';
    else if (cu.includes('QUIROFANO') || cu.includes('PABELLON')) dept = 'QUIROFANO';
    else if (cu.includes('CARDIO')) dept = 'CARDIOLOGIA';
    else if (cu.includes('ECOG')) dept = 'ECOGRAFIA';
    else if (cu.includes('ADMIN') || cu.includes('COMPRAS') || cu.includes('RRHH') || cu.includes('PLANIF')) dept = 'ADMINISTRACION';
    else if (cu.includes('SEGURIDAD') || cu.includes('ESCOLTA')) dept = 'SEGURIDAD';
    else if (cu.includes('MANT') || cu.includes('LIMPIEZA') || cu.includes('CAMARERA')) dept = 'MANTENIMIENTO Y SERVICIOS';
    else if (cu.includes('ODONT')) dept = 'ODONTOLOGIA';

    employees.push({
      id: id++,
      nombre: name,
      cargo: cargo.split('/')[0].trim(),
      departamento: dept,
      sede,
      cedula,
      fechaIngreso,
      antiguedad,
      sueldoMensual: sueldoMensual || formatBs(sueldoMensualNum),
      sueldoMensualNum,
      salarioDiario: salarioDiario || formatBs(salarioDiarioNum),
      salarioDiarioNum,
      diasCalcular,
      utilidadesBruto: utilidadesBruto || formatBs(utilidadesBrutoNum),
      utilidadesBrutoNum,
      dctoInces: dctoInces || formatBs(dctoIncesNum),
      dctoIncesNum,
      descuentos,
      descuentosNum,
      totalCancelar: totalCancelar || formatBs(totalCancelarNum),
      totalCancelarNum,
      tasaCambio,
      tasaCambioNum: cleanNumber(tasaCambio),
      usdEquiv
    });
  }

  return employees;
}
