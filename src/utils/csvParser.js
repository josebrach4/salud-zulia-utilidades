import { cleanNumber } from './formatters';

/**
 * Convierte un número serial de fecha Excel/Sheets (ej. 44725) a DD/MM/AAAA.
 * Si ya es texto con formato de fecha, lo devuelve tal cual.
 */
function parseDateField(value) {
  if (!value) return '';
  const str = String(value).trim();
  // Si ya tiene barras o guiones, es texto de fecha — devolver tal cual
  if (/\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4}/.test(str)) {
    // Normalizar separadores a /
    return str.replace(/[-\.]/g, '/');
  }
  // Si es un número puro, puede ser serial de Excel (días desde 30/12/1899)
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

export function parseCSVData(csvText) {
  const lines = csvText.split(/\r?\n/);
  const rows = [];
  let recording = false;

  for (let line of lines) {
    if (line.includes('Nombres y Apellidos')) {
      recording = true;
    }
    if (recording && line.trim()) {
      // Regex CSV parse taking quotes into account
      const matches = line.match(/(\".*?\"|[^\",]+)(?=\s*,|\s*$)/g) || [];
      const cleanCols = matches.map(m => m.replace(/^\"|\"$/g, '').trim());
      if (cleanCols.length > 2) {
        rows.push(cleanCols);
      }
    }
  }

  if (rows.length < 2) return [];

  // Detectar dinámicamente el índice de cada columna por su encabezado
  const header = rows[0];
  const colIdx = {
    nombre:          header.findIndex(h => /nombres/i.test(h)),
    cedula:          header.findIndex(h => /cedula/i.test(h)),
    cargo:           header.findIndex(h => /cargo/i.test(h)),
    fechaIngreso:    header.findIndex(h => /fecha/i.test(h)),
    antiguedad:      header.findIndex(h => /antig/i.test(h)),
    sueldoMensual:   header.findIndex(h => /sueldo mensual/i.test(h)),
    salarioDiario:   header.findIndex(h => /salario diario/i.test(h)),
    diasCalcular:    header.findIndex(h => /d.as a calcular/i.test(h)),
    utilidadesBruto: header.findIndex(h => /utilidades bruto/i.test(h)),
    dctoInces:       header.findIndex(h => /inces/i.test(h)),
    descuentos:      header.findIndex(h => /descuentos/i.test(h)),
    totalCancelar:   header.findIndex(h => /total a cancelar/i.test(h)),
    tasaCambio:      header.findIndex(h => /tasa/i.test(h)),
    usdEquiv:        header.findIndex(h => /equivalente/i.test(h)),
  };

  // Fallback a indices fijos si la deteccion falla (CSV con primera col vacia)
  // Col vacia=0, N=1, Nombre=2, Cedula=3, Cargo=4, Fecha=5, Antig=6, Sueldo=7...
  if (colIdx.nombre < 0)          colIdx.nombre          = 2;
  if (colIdx.cedula < 0)          colIdx.cedula          = 3;
  if (colIdx.cargo < 0)           colIdx.cargo           = 4;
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

    // Cedula: quitar puntos/comas que Google Sheets agrega como separador de miles
    // Ejemplo: "22,174,172" -> "22174172", o "22.174.172" -> "22174172"
    const rawCedula = row[colIdx.cedula] || '';
    const cedula = rawCedula
      .replace(/\./g, '')    // quitar puntos (separador de miles)
      .replace(/,/g, '')     // quitar comas (separador de miles en es-VE)
      .trim();

    // Fecha de ingreso: soporta texto DD/MM/AAAA y numeros seriales Excel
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
    else if (cu.includes('SEGURIDAD')) dept = 'SEGURIDAD';
    else if (cu.includes('MANT') || cu.includes('LIMPIEZA') || cu.includes('CAMARERA')) dept = 'MANTENIMIENTO Y SERVICIOS';
    else if (cu.includes('ODONT')) dept = 'ODONTOLOGIA';

    employees.push({
      id: id++,
      nombre: name,
      cargo: cargo.split('/')[0].trim(),
      departamento: dept,
      cedula,
      fechaIngreso,
      antiguedad,
      sueldoMensual,
      sueldoMensualNum: cleanNumber(sueldoMensual),
      salarioDiario,
      salarioDiarioNum: cleanNumber(salarioDiario),
      diasCalcular,
      utilidadesBruto,
      utilidadesBrutoNum: cleanNumber(utilidadesBruto),
      dctoInces,
      dctoIncesNum: cleanNumber(dctoInces),
      descuentos,
      descuentosNum: cleanNumber(descuentos),
      totalCancelar,
      totalCancelarNum: cleanNumber(totalCancelar),
      tasaCambio,
      tasaCambioNum: cleanNumber(tasaCambio),
      usdEquiv
    });
  }

  return employees;
}
