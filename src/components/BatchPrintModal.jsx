import React, { useState, useMemo } from 'react';
import { Printer, X, Layers, MapPin } from 'lucide-react';
import ReceiptView, { SingleReceiptSlip } from './ReceiptView';

export default function BatchPrintModal({
  isOpen,
  onClose,
  employees,
  companyConfig
}) {
  const [selectedSede, setSelectedSede] = useState('ALL');
  const [selectedIds, setSelectedIds] = useState(() => new Set(employees.map(e => e.id)));
  const [batchMode, setBatchMode] = useState('two_different_workers'); // 'two_different_workers', 'two_per_worker', 'single'
  const [isPrinting, setIsPrinting] = useState(false);

  // Sedes list
  const sedesList = useMemo(() => {
    const s = new Set();
    employees.forEach(e => s.add((e.sede || 'SABANETA').trim()));
    return Array.from(s).sort();
  }, [employees]);

  // Handle changing sede filter in modal
  const handleSedeChange = (sede) => {
    setSelectedSede(sede);
    if (sede === 'ALL') {
      setSelectedIds(new Set(employees.map(e => e.id)));
    } else {
      const filtered = employees.filter(e => (e.sede || 'SABANETA') === sede);
      setSelectedIds(new Set(filtered.map(e => e.id)));
    }
  };

  if (!isOpen) return null;

  const handleToggle = (id) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSelectAllVisible = () => {
    const visible = employees.filter(e => selectedSede === 'ALL' || (e.sede || 'SABANETA') === selectedSede);
    setSelectedIds(prev => {
      const next = new Set(prev);
      visible.forEach(e => next.add(e.id));
      return next;
    });
  };

  const handleDeselectAllVisible = () => {
    const visibleIds = new Set(employees.filter(e => selectedSede === 'ALL' || (e.sede || 'SABANETA') === selectedSede).map(e => e.id));
    setSelectedIds(prev => {
      const next = new Set(prev);
      visibleIds.forEach(id => next.delete(id));
      return next;
    });
  };

  const selectedList = employees.filter(e => selectedIds.has(e.id) && (selectedSede === 'ALL' || (e.sede || 'SABANETA') === selectedSede));

  const handlePrint = () => {
    setIsPrinting(true);
    setTimeout(() => {
      window.print();
      setIsPrinting(false);
    }, 400);
  };

  // Group into pairs for two different workers per page
  const pairs = [];
  if (batchMode === 'two_different_workers') {
    for (let i = 0; i < selectedList.length; i += 2) {
      pairs.push([selectedList[i], selectedList[i + 1]]);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="no-print bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[92vh] flex flex-col border border-slate-200">
        {/* Header */}
        <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50 rounded-t-xl">
          <div className="flex items-center gap-2">
            <Printer className="w-5 h-5 text-blue-600" />
            <div>
              <h2 className="text-sm font-bold text-slate-800">
                Impresión Masiva de Recibos
              </h2>
              <p className="text-xs text-slate-500">
                Imprima la nómina completa o filtre por una sede específica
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

        {/* Filter by Sede */}
        <div className="p-3 bg-emerald-50/70 border-b border-emerald-100 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-emerald-700" />
            Filtrar por Sede:
          </span>
          <select
            value={selectedSede}
            onChange={(e) => handleSedeChange(e.target.value)}
            className="text-xs py-1 px-2.5 bg-white font-bold text-emerald-950 border border-emerald-300 rounded-md focus:outline-none cursor-pointer"
          >
            <option value="ALL">Todas las Sedes ({employees.length} trabajadores)</option>
            {sedesList.map(s => {
              const count = employees.filter(e => (e.sede || 'SABANETA') === s).length;
              return (
                <option key={s} value={s}>{s} ({count} trabajadores)</option>
              );
            })}
          </select>
        </div>

        {/* Print Layout Options */}
        <div className="p-3 bg-blue-50/70 border-b border-blue-100 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-blue-900 flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-blue-600" />
            Formato de Hoja:
          </span>
          <div className="flex items-center gap-1.5 text-xs">
            <button
              onClick={() => setBatchMode('two_different_workers')}
              className={`px-2.5 py-1 rounded-md font-semibold transition cursor-pointer ${
                batchMode === 'two_different_workers'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              2 personas distintas x hoja
            </button>
            <button
              onClick={() => setBatchMode('two_per_worker')}
              className={`px-2.5 py-1 rounded-md font-semibold transition cursor-pointer ${
                batchMode === 'two_per_worker'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              Misma persona (Orig + Copia)
            </button>
            <button
              onClick={() => setBatchMode('single')}
              className={`px-2.5 py-1 rounded-md font-semibold transition cursor-pointer ${
                batchMode === 'single'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              1 por hoja
            </button>
          </div>
        </div>

        {/* Selection Controls */}
        <div className="p-3 border-b border-slate-100 bg-white flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <button
              onClick={handleSelectAllVisible}
              className="text-blue-600 hover:underline font-semibold cursor-pointer"
            >
              Seleccionar Todos ({selectedList.length})
            </button>
            <span className="text-slate-300">|</span>
            <button
              onClick={handleDeselectAllVisible}
              className="text-slate-500 hover:underline cursor-pointer"
            >
              Deseleccionar
            </button>
          </div>

          <div className="font-semibold text-slate-700">
            {selectedList.length} seleccionados
            {batchMode === 'two_different_workers' && (
              <span className="text-emerald-700 font-bold ml-1">
                (ocupará {Math.ceil(selectedList.length / 2)} hojas)
              </span>
            )}
          </div>
        </div>

        {/* Employee Checkboxes */}
        <div className="flex-1 overflow-y-auto p-3 divide-y divide-slate-100 max-h-[350px]">
          {employees
            .filter(e => selectedSede === 'ALL' || (e.sede || 'SABANETA') === selectedSede)
            .map(emp => {
              const checked = selectedIds.has(emp.id);
              return (
                <label
                  key={emp.id}
                  className="flex items-center gap-3 p-2 hover:bg-slate-50 rounded-lg cursor-pointer transition select-none"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => handleToggle(emp.id)}
                    className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4 cursor-pointer"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-xs text-slate-900 truncate">
                      {emp.nombre}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {emp.cargo} • V-{emp.cedula}
                      <span className="ml-2 font-semibold text-emerald-800 bg-emerald-50 px-1.5 py-0.2 rounded">
                        {emp.sede || 'SABANETA'}
                      </span>
                    </div>
                  </div>
                  <div className="text-xs font-bold text-slate-800 shrink-0">
                    {emp.totalCancelar || emp.utilidadesBruto}
                  </div>
                </label>
              );
            })}
        </div>

        {/* Footer Actions */}
        <div className="p-3 border-t border-slate-200 bg-slate-50 rounded-b-xl flex justify-between items-center">
          <div className="text-xs text-slate-500">
            {batchMode === 'two_different_workers' && 'Imprime 2 trabajadores distintos por hoja para ahorrar 50% de hojas.'}
            {batchMode === 'two_per_worker' && 'Cada hoja carta contiene 2 copias con línea de corte.'}
            {batchMode === 'single' && 'Cada empleado se imprimirá en 1 hoja completa.'}
          </div>
          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
            >
              Cancelar
            </button>
            <button
              disabled={selectedList.length === 0}
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold shadow transition active:scale-95 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Imprimir {selectedList.length} Recibos
            </button>
          </div>
        </div>
      </div>

      {/* Hidden printable container for batch printing */}
      <div className="hidden print:block print-container">
        {batchMode === 'two_different_workers' && (
          pairs.map((pair, idx) => (
            <div key={idx} className={idx < pairs.length - 1 ? 'page-break' : ''}>
              <div className="receipt-page bg-white text-black max-w-[800px] mx-auto">
                {pair[0] && (
                  <SingleReceiptSlip
                    employee={pair[0]}
                    companyConfig={companyConfig}
                    compact={true}
                  />
                )}
                {pair[1] && (
                  <>
                    <div className="relative py-1.5 select-none my-0.5">
                      <div className="border-b-2 border-dashed border-gray-400 w-full"></div>
                      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-white px-3 text-[10px] text-gray-500 font-semibold tracking-wider flex items-center gap-1.5 border border-dashed border-gray-300 rounded-full">
                        <span>✂</span>
                        <span>CORTAR AQUÍ</span>
                        <span>✂</span>
                      </div>
                    </div>
                    <SingleReceiptSlip
                      employee={pair[1]}
                      companyConfig={companyConfig}
                      compact={true}
                    />
                  </>
                )}
              </div>
            </div>
          ))
        )}

        {batchMode === 'two_per_worker' && (
          selectedList.map((emp, idx) => (
            <div key={emp.id} className={idx < selectedList.length - 1 ? 'page-break' : ''}>
              <ReceiptView employee={emp} companyConfig={companyConfig} printMode="two_same_worker" />
            </div>
          ))
        )}

        {batchMode === 'single' && (
          selectedList.map((emp, idx) => (
            <div key={emp.id} className={idx < selectedList.length - 1 ? 'page-break' : ''}>
              <ReceiptView employee={emp} companyConfig={companyConfig} printMode="single_page" />
            </div>
          ))
        )}
      </div>
    </div>
  );
}
