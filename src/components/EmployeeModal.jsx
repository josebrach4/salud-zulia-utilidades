import React, { useState, useEffect } from 'react';
import { X, UserPlus, UserCheck, Trash2 } from 'lucide-react';
import { formatBs, cleanNumber } from '../utils/formatters';

const SEDES_LIST = [
  'SABANETA',
  'NORTE',
  'COBRANZA',
  'LA LIMPIA',
  'SUR',
  'LOS PUERTOS',
  'SALUD MOVIL',
  'ZULIA SALUD',
  'GERENCIA',
  'POLICIAS'
];

export default function EmployeeModal({
  isOpen,
  onClose,
  employeeToEdit,
  onSave,
  onDelete
}) {
  const isEditing = Boolean(employeeToEdit);

  const [formData, setFormData] = useState({
    nombre: '',
    cedula: '',
    cargo: '',
    departamento: 'HOSPITALIZACION',
    sede: 'SABANETA',
    fechaIngreso: '',
    sueldoMensualNum: 160920,
    diasCalcular: 45,
    descuentosNum: 0
  });

  useEffect(() => {
    if (employeeToEdit) {
      setFormData({
        nombre: employeeToEdit.nombre || '',
        cedula: employeeToEdit.cedula || '',
        cargo: employeeToEdit.cargo || '',
        departamento: employeeToEdit.departamento || 'GENERAL',
        sede: employeeToEdit.sede || 'SABANETA',
        fechaIngreso: employeeToEdit.fechaIngreso || '',
        sueldoMensualNum: employeeToEdit.sueldoMensualNum || 0,
        diasCalcular: employeeToEdit.diasCalcular || 45,
        descuentosNum: employeeToEdit.descuentosNum || 0
      });
    } else {
      setFormData({
        nombre: '',
        cedula: '',
        cargo: '',
        departamento: 'HOSPITALIZACION',
        sede: 'SABANETA',
        fechaIngreso: new Date().toLocaleDateString('es-VE'),
        sueldoMensualNum: 160920,
        diasCalcular: 45,
        descuentosNum: 0
      });
    }
  }, [employeeToEdit, isOpen]);

  if (!isOpen) return null;

  const sueldoMensual = cleanNumber(formData.sueldoMensualNum);
  const salarioDiario = sueldoMensual / 30;
  const dias = parseInt(formData.diasCalcular, 10) || 45;
  const utilidadesBruto = salarioDiario * dias;
  const inces = utilidadesBruto * 0.005;
  const descuentos = cleanNumber(formData.descuentosNum);
  const totalNeto = utilidadesBruto - inces - descuentos;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.nombre.trim()) return;

    const savedEmployee = {
      ...(employeeToEdit || {}),
      id: employeeToEdit ? employeeToEdit.id : Date.now(),
      nombre: formData.nombre.trim(),
      cedula: formData.cedula.trim(),
      cargo: formData.cargo.trim() || 'EMPLEADO',
      departamento: formData.departamento.trim() || 'GENERAL',
      sede: formData.sede.trim() || 'SABANETA',
      fechaIngreso: formData.fechaIngreso.trim() || '01/01/2025',
      sueldoMensual: formatBs(sueldoMensual),
      sueldoMensualNum: sueldoMensual,
      salarioDiario: formatBs(salarioDiario),
      salarioDiarioNum: salarioDiario,
      diasCalcular: dias,
      utilidadesBruto: formatBs(utilidadesBruto),
      utilidadesBrutoNum: utilidadesBruto,
      dctoInces: formatBs(inces),
      dctoIncesNum: inces,
      descuentos: formatBs(descuentos),
      descuentosNum: descuentos,
      totalCancelar: formatBs(totalNeto),
      totalCancelarNum: totalNeto
    };

    onSave(savedEmployee);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="no-print bg-white rounded-xl shadow-2xl max-w-lg w-full max-h-[92vh] flex flex-col border border-slate-200">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50 rounded-t-xl">
          <div className="flex items-center gap-2">
            {isEditing ? (
              <UserCheck className="w-5 h-5 text-blue-600" />
            ) : (
              <UserPlus className="w-5 h-5 text-emerald-600" />
            )}
            <div>
              <h2 className="text-sm font-bold text-slate-800">
                {isEditing ? 'Editar Datos del Trabajador' : 'Agregar Nuevo Trabajador'}
              </h2>
              <p className="text-[11px] text-slate-500">
                Los cálculos de utilidades, salario diario e INCES se realizan automáticamente
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 space-y-3.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Nombres y Apellidos *
              </label>
              <input
                type="text"
                required
                value={formData.nombre}
                onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                placeholder="Ej. Juan Pérez"
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Cédula de Identidad *
              </label>
              <input
                type="text"
                required
                value={formData.cedula}
                onChange={(e) => setFormData({ ...formData, cedula: e.target.value })}
                placeholder="Ej. 22.174.172"
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Sede *
              </label>
              <select
                value={formData.sede}
                onChange={(e) => setFormData({ ...formData, sede: e.target.value })}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none font-medium"
              >
                {SEDES_LIST.map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Departamento *
              </label>
              <input
                type="text"
                required
                value={formData.departamento}
                onChange={(e) => setFormData({ ...formData, departamento: e.target.value })}
                placeholder="Ej. HOSPITALIZACION, EMERGENCIA..."
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Cargo
              </label>
              <input
                type="text"
                value={formData.cargo}
                onChange={(e) => setFormData({ ...formData, cargo: e.target.value })}
                placeholder="Ej. ENFERMERA, CAMARERA..."
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Fecha de Ingreso
              </label>
              <input
                type="text"
                value={formData.fechaIngreso}
                onChange={(e) => setFormData({ ...formData, fechaIngreso: e.target.value })}
                placeholder="DD/MM/AAAA"
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Sueldo Mensual (Bs.) *
              </label>
              <input
                type="number"
                step="0.01"
                required
                value={formData.sueldoMensualNum}
                onChange={(e) => setFormData({ ...formData, sueldoMensualNum: e.target.value })}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none font-bold text-slate-800"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Días a Calcular
              </label>
              <input
                type="number"
                value={formData.diasCalcular}
                onChange={(e) => setFormData({ ...formData, diasCalcular: e.target.value })}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Descuentos (Bs.)
              </label>
              <input
                type="number"
                step="0.01"
                value={formData.descuentosNum}
                onChange={(e) => setFormData({ ...formData, descuentosNum: e.target.value })}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none"
              />
            </div>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5 text-[11px]">
            <div className="font-bold text-slate-700 text-xs mb-1">
              Desglose Calculado para el Recibo:
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Salario Diario (Mensual / 30):</span>
              <span className="font-semibold">{formatBs(salarioDiario)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Total Utilidades Bruto ({dias} días):</span>
              <span className="font-semibold text-blue-700">{formatBs(utilidadesBruto)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Retención INCES 0.5%:</span>
              <span className="font-semibold text-amber-700">{formatBs(inces)}</span>
            </div>
            {descuentos > 0 && (
              <div className="flex justify-between text-slate-600">
                <span>Descuentos y Adelantos:</span>
                <span className="font-semibold text-red-600">{formatBs(descuentos)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-900 font-bold border-t border-slate-200 pt-1 text-xs">
              <span>NETO A COBRAR EN RECIBO:</span>
              <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                {formatBs(totalNeto)}
              </span>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between">
            {isEditing && onDelete ? (
              <button
                type="button"
                onClick={() => {
                  if (confirm(`¿Estás seguro de eliminar a ${formData.nombre}?`)) {
                    onDelete(employeeToEdit.id);
                    onClose();
                  }
                }}
                className="flex items-center gap-1 text-red-600 hover:text-red-700 text-xs font-semibold px-2 py-1 rounded hover:bg-red-50 transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Eliminar
              </button>
            ) : <div></div>}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 rounded-lg border border-slate-300 font-semibold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold shadow-xs transition cursor-pointer"
              >
                {isEditing ? 'Guardar Cambios' : 'Agregar Trabajador'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
