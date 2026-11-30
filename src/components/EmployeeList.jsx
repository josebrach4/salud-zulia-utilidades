import React, { useState, useMemo } from 'react';
import { Search, Filter, MapPin, UserPlus, Building2 } from 'lucide-react';
import { formatBs, formatCedula } from '../utils/formatters';

export default function EmployeeList({
  employees,
  selectedId,
  onSelectEmployee,
  onOpenAddEmployee
}) {
  const [search, setSearch] = useState('');
  const [selectedSede, setSelectedSede] = useState('ALL');
  const [selectedDept, setSelectedDept] = useState('ALL');

  // Unique Sedes with counts
  const sedesWithCounts = useMemo(() => {
    const counts = {};
    employees.forEach(e => {
      const s = (e.sede || 'SABANETA').trim();
      counts[s] = (counts[s] || 0) + 1;
    });
    return counts;
  }, [employees]);

  const sedesList = useMemo(() => Object.keys(sedesWithCounts).sort(), [sedesWithCounts]);

  // Unique departments for current sede
  const departments = useMemo(() => {
    const set = new Set();
    employees.forEach(e => {
      if (selectedSede === 'ALL' || (e.sede || 'SABANETA') === selectedSede) {
        if (e.departamento) set.add(e.departamento);
      }
    });
    return Array.from(set).sort();
  }, [employees, selectedSede]);

  // Filtered employees
  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return employees.filter(emp => {
      const matchText =
        !q ||
        emp.nombre.toLowerCase().includes(q) ||
        emp.cedula.includes(q) ||
        emp.cargo.toLowerCase().includes(q);

      const matchSede = selectedSede === 'ALL' || (emp.sede || 'SABANETA') === selectedSede;
      const matchDept = selectedDept === 'ALL' || emp.departamento === selectedDept;

      return matchText && matchSede && matchDept;
    });
  }, [employees, search, selectedSede, selectedDept]);

  return (
    <aside className="no-print w-full md:w-80 lg:w-96 bg-white border-r border-slate-200 flex flex-col h-[calc(100vh-57px)]">
      {/* Search & Filter Header */}
      <div className="p-3 border-b border-slate-200 bg-slate-50/70 space-y-2">
        {/* Add Employee Button & Title */}
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
            <Building2 className="w-4 h-4 text-emerald-600" />
            Nómina de Sedes
          </span>
          <button
            onClick={onOpenAddEmployee}
            className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white rounded-md shadow-2xs transition active:scale-95 cursor-pointer"
            title="Agregar un nuevo empleado a la nómina"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>+ Agregar</span>
          </button>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre, cédula o cargo..."
            className="w-full pl-9 pr-7 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-2.5 top-2 text-xs text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              ✕
            </button>
          )}
        </div>

        {/* Sede Selector */}
        <div className="flex items-center gap-1.5 text-xs text-slate-700">
          <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <select
            value={selectedSede}
            onChange={(e) => {
              setSelectedSede(e.target.value);
              setSelectedDept('ALL');
            }}
            className="w-full text-xs py-1.5 px-2 bg-emerald-50/60 font-semibold text-emerald-950 border border-emerald-300 rounded-md focus:outline-none focus:border-emerald-600 truncate cursor-pointer"
          >
            <option value="ALL">📍 Todas las Sedes ({employees.length})</option>
            {sedesList.map((s) => (
              <option key={s} value={s}>
                {s} ({sedesWithCounts[s]} trabajadores)
              </option>
            ))}
          </select>
        </div>

        {/* Department Filter */}
        <div className="flex items-center gap-1.5 text-xs text-slate-600">
          <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className="w-full text-xs py-1 px-2 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-emerald-500 truncate cursor-pointer"
          >
            <option value="ALL">Todos los Departamentos ({departments.length})</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Results Count Banner */}
      <div className="px-3 py-1.5 bg-slate-100 text-[11px] text-slate-600 flex justify-between items-center font-medium border-b border-slate-200">
        <span>
          Mostrando <strong>{filtered.length}</strong> de {employees.length}
        </span>
        {selectedSede !== 'ALL' && (
          <span className="text-[10px] bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded font-bold">
            {selectedSede}
          </span>
        )}
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
        {filtered.length === 0 ? (
          <div className="p-6 text-center text-slate-400 text-xs">
            No se encontraron trabajadores en este criterio.
          </div>
        ) : (
          filtered.map((emp) => {
            const isSelected = emp.id === selectedId;
            return (
              <button
                key={emp.id}
                onClick={() => onSelectEmployee(emp)}
                className={`w-full text-left p-2.5 sm:p-3 transition-colors flex items-start gap-2.5 cursor-pointer ${
                  isSelected
                    ? 'bg-emerald-50/90 border-l-4 border-emerald-600'
                    : 'hover:bg-slate-50'
                }`}
              >
                <div
                  className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-bold ${
                    isSelected
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 border border-slate-200'
                  }`}
                >
                  {emp.nombre.charAt(0)}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-center mb-0.5">
                    <span className="font-semibold text-xs text-slate-900 truncate">
                      {emp.nombre}
                    </span>
                    <span className="text-[11px] font-bold text-slate-800 ml-1 shrink-0">
                      {emp.totalCancelar || formatBs(emp.totalCancelarNum)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span className="truncate pr-1">{emp.cargo}</span>
                    <span className="text-slate-400 shrink-0 font-mono">{formatCedula(emp.cedula)}</span>
                  </div>

                  <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                    <span className="inline-block text-[9.5px] bg-emerald-100/80 text-emerald-900 font-bold px-1.5 py-0.2 rounded">
                      {emp.sede || 'SABANETA'}
                    </span>
                    <span className="inline-block text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded truncate max-w-[130px]">
                      {emp.departamento}
                    </span>
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
}
