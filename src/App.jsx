import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import EmployeeList from './components/EmployeeList';
import ReceiptView from './components/ReceiptView';
import BatchPrintModal from './components/BatchPrintModal';
import SettingsModal from './components/SettingsModal';
import SheetSyncModal from './components/SheetSyncModal';
import EmployeeModal from './components/EmployeeModal';
import defaultEmployees from './data/defaultEmployees.json';
import { Printer, Check, Copy, Edit3, UserPlus, Users, Scissors, ArrowRight } from 'lucide-react';
import { formatBs, formatCedula } from './utils/formatters';

const DEFAULT_CONFIG = {
  companyName: 'PLAN MEDICO SALUD ZULIA, C.A',
  rif: 'J 29767801-8',
  address: 'Calle 100 Casa Nro. 19F-200 Urb. Urdaneta Sector Sabaneta, Maracaibo',
  periodFrom: '01/01/2025',
  periodTo: '31/12/2026'
};

export default function App() {
  const [employees, setEmployees] = useState(() => {
    const saved = localStorage.getItem('sz_employees_v3');
    return saved ? JSON.parse(saved) : defaultEmployees;
  });

  const [selectedEmployee, setSelectedEmployee] = useState(() => employees[0] || null);
  const [secondEmployee, setSecondEmployee] = useState(() => employees[1] || employees[0]);

  const [companyConfig, setCompanyConfig] = useState(() => {
    const saved = localStorage.getItem('sz_config_v1');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.periodTo === '31/12/2025') parsed.periodTo = '31/12/2026';
        return parsed;
      } catch (e) {
        return DEFAULT_CONFIG;
      }
    }
    return DEFAULT_CONFIG;
  });

  // Print mode: 'two_different_workers', 'two_same_worker', 'single_page'
  const [printMode, setPrintMode] = useState('two_different_workers');

  // Modals state
  const [isBatchPrintOpen, setIsBatchPrintOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isSyncOpen, setIsSyncOpen] = useState(false);
  const [isEmployeeModalOpen, setIsEmployeeModalOpen] = useState(false);
  const [employeeToEdit, setEmployeeToEdit] = useState(null); // null = Agregar nuevo
  const [copiedLink, setCopiedLink] = useState(false);

  // Persistence
  useEffect(() => {
    localStorage.setItem('sz_employees_v3', JSON.stringify(employees));
  }, [employees]);

  useEffect(() => {
    localStorage.setItem('sz_config_v1', JSON.stringify(companyConfig));
  }, [companyConfig]);

  // URL param selection e.g. ?ci=22174172 or ?id=1
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ciParam = params.get('ci');
    const idParam = params.get('id');

    if (ciParam) {
      const found = employees.find(e => e.cedula.replace(/\D/g, '') === ciParam.replace(/\D/g, ''));
      if (found) setSelectedEmployee(found);
    } else if (idParam) {
      const found = employees.find(e => String(e.id) === idParam);
      if (found) setSelectedEmployee(found);
    }
  }, [employees]);

  // Selection handlers
  const handleSelectFirstEmployee = (emp) => {
    setSelectedEmployee(emp);
    const currIdx = employees.findIndex(e => e.id === emp.id);
    if (currIdx !== -1 && employees[currIdx + 1]) {
      setSecondEmployee(employees[currIdx + 1]);
    }
  };

  const handleSelectNextForSecond = () => {
    if (!secondEmployee) return;
    const currIdx = employees.findIndex(e => e.id === secondEmployee.id);
    if (currIdx !== -1 && employees[currIdx + 1]) {
      setSecondEmployee(employees[currIdx + 1]);
    } else {
      setSecondEmployee(employees[0]);
    }
  };

  // Add / Edit Employee
  const handleOpenAddEmployee = () => {
    setEmployeeToEdit(null);
    setIsEmployeeModalOpen(true);
  };

  const handleOpenEditEmployee = (emp) => {
    setEmployeeToEdit(emp || selectedEmployee);
    setIsEmployeeModalOpen(true);
  };

  const handleSaveEmployee = (savedEmp) => {
    setEmployees(prev => {
      const exists = prev.some(e => e.id === savedEmp.id);
      if (exists) {
        return prev.map(e => e.id === savedEmp.id ? savedEmp : e);
      } else {
        return [savedEmp, ...prev];
      }
    });

    if (selectedEmployee?.id === savedEmp.id || !selectedEmployee) {
      setSelectedEmployee(savedEmp);
    }
    if (secondEmployee?.id === savedEmp.id) {
      setSecondEmployee(savedEmp);
    }
  };

  const handleDeleteEmployee = (id) => {
    setEmployees(prev => prev.filter(e => e.id !== id));
    if (selectedEmployee?.id === id) {
      setSelectedEmployee(employees.find(e => e.id !== id) || null);
    }
    if (secondEmployee?.id === id) {
      setSecondEmployee(employees.find(e => e.id !== id) || null);
    }
  };

  const handlePrintCurrent = () => {
    window.print();
  };

  const handleCopyDirectLink = () => {
    if (!selectedEmployee) return;
    const cleanCI = selectedEmployee.cedula.replace(/\D/g, '');
    const url = `${window.location.origin}${window.location.pathname}?ci=${cleanCI}`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const totalNetoBs = employees.reduce((sum, e) => sum + (e.totalCancelarNum || 0), 0);

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans">
      {/* Top Navigation */}
      <Header
        employeesCount={employees.length}
        totalNetoBs={totalNetoBs}
        currentEmployee={selectedEmployee}
        onOpenBatchPrint={() => setIsBatchPrintOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenSync={() => setIsSyncOpen(true)}
        onPrintCurrent={handlePrintCurrent}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        {/* Left Sidebar */}
        <EmployeeList
          employees={employees}
          selectedId={selectedEmployee?.id}
          onSelectEmployee={handleSelectFirstEmployee}
          onOpenAddEmployee={handleOpenAddEmployee}
        />

        {/* Right / Center: Receipt View */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 flex flex-col items-center">
          {/* Quick Action Bar */}
          <div className="no-print w-full max-w-[800px] mb-4 bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs space-y-3">
            {/* Row 1: Mode selector and action buttons */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs font-bold text-slate-700 flex items-center gap-1 mr-1">
                  <Scissors className="w-3.5 h-3.5 text-emerald-600" />
                  Formato:
                </span>
                <div className="bg-slate-100 p-0.5 rounded-lg flex flex-wrap gap-1 text-xs">
                  <button
                    onClick={() => setPrintMode('two_different_workers')}
                    className={`px-2.5 py-1 rounded-md font-semibold transition cursor-pointer flex items-center gap-1 ${
                      printMode === 'two_different_workers'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                    title="2 personas distintas en una sola hoja carta (una arriba y otra abajo)"
                  >
                    <Users className="w-3.5 h-3.5" />
                    2 personas distintas
                  </button>

                  <button
                    onClick={() => setPrintMode('two_same_worker')}
                    className={`px-2.5 py-1 rounded-md font-semibold transition cursor-pointer ${
                      printMode === 'two_same_worker'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                    title="Mismo empleado 2 veces en 1 hoja (Original para trabajador + Copia para empresa)"
                  >
                    Misma persona (Orig. + Copia)
                  </button>

                  <button
                    onClick={() => setPrintMode('single_page')}
                    className={`px-2.5 py-1 rounded-md font-semibold transition cursor-pointer ${
                      printMode === 'single_page'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                    title="1 recibo por hoja completa"
                  >
                    1 por hoja
                  </button>
                </div>
              </div>

              {/* Actions: Edit, Share & Print */}
              <div className="flex items-center gap-2">
                {selectedEmployee && (
                  <button
                    onClick={() => handleOpenEditEmployee(selectedEmployee)}
                    className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg border border-blue-200 transition cursor-pointer"
                    title="Editar datos, salario o deducciones de este trabajador"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Editar</span>
                  </button>
                )}

                <button
                  onClick={handleCopyDirectLink}
                  className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg border border-slate-200 transition cursor-pointer"
                  title="Copiar enlace directo"
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="text-emerald-700 font-semibold">Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-slate-500" />
                      <span>Compartir</span>
                    </>
                  )}
                </button>

                <button
                  onClick={handlePrintCurrent}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg shadow-xs transition active:scale-95 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  Imprimir / PDF
                </button>
              </div>
            </div>

            {/* Row 2: Selectors when in two_different_workers mode */}
            {printMode === 'two_different_workers' && (
              <div className="pt-2 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50/80 p-2.5 rounded-lg">
                {/* Persona Arriba */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center justify-between">
                    <span className="flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-blue-600"></span>
                      Persona Arriba (Superior):
                    </span>
                    <span className="text-[10px] text-slate-500 font-normal">
                      Sede: <strong>{selectedEmployee?.sede || 'SABANETA'}</strong>
                    </span>
                  </label>
                  <select
                    value={selectedEmployee?.id || ''}
                    onChange={(e) => {
                      const emp = employees.find(x => x.id === parseInt(e.target.value, 10));
                      if (emp) setSelectedEmployee(emp);
                    }}
                    className="w-full bg-white border border-slate-300 rounded-md py-1 px-2 text-xs font-medium focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none cursor-pointer"
                  >
                    {employees.map(e => (
                      <option key={e.id} value={e.id}>
                        [{e.sede || 'SABANETA'}] {e.nombre} ({formatCedula(e.cedula)})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Persona Abajo */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
                      Persona Abajo (Inferior):
                    </label>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-slate-500 font-normal">
                        Sede: <strong>{secondEmployee?.sede || 'SABANETA'}</strong>
                      </span>
                      <button
                        onClick={handleSelectNextForSecond}
                        className="text-[10px] text-emerald-700 hover:text-emerald-800 font-semibold flex items-center gap-0.5 cursor-pointer"
                        title="Seleccionar el siguiente trabajador"
                      >
                        <span>Siguiente</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  <select
                    value={secondEmployee?.id || ''}
                    onChange={(e) => {
                      const emp = employees.find(x => x.id === parseInt(e.target.value, 10));
                      if (emp) setSecondEmployee(emp);
                    }}
                    className="w-full bg-white border border-slate-300 rounded-md py-1 px-2 text-xs font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none cursor-pointer"
                  >
                    {employees.map(e => (
                      <option key={e.id} value={e.id}>
                        [{e.sede || 'SABANETA'}] {e.nombre} ({formatCedula(e.cedula)})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* Paper View Container */}
          <div className="receipt-container w-full max-w-[800px] bg-white rounded-xl shadow-lg border border-slate-200/80 print:shadow-none print:border-none print:w-full print:max-w-none print:m-0 print:p-0">
            {selectedEmployee ? (
              <ReceiptView
                employee={selectedEmployee}
                secondEmployee={secondEmployee}
                companyConfig={companyConfig}
                printMode={printMode}
              />
            ) : (
              <div className="p-12 text-center text-slate-400">
                Seleccione un empleado de la lista para ver su recibo.
              </div>
            )}
          </div>

          {/* Tips */}
          <div className="no-print mt-6 text-center text-xs text-slate-500 max-w-lg">
            💡 <strong>Gestión por Sedes:</strong> En la barra izquierda puedes filtrar por <strong>SABANETA, NORTE, COBRANZA, LA LIMPIA, SUR, LOS PUERTOS, SALUD MOVIL, ZULIA SALUD, GERENCIA o POLICIAS</strong>. También puedes hacer clic en <em>+ Agregar</em> o en <em>Editar</em> para modificar cualquier dato.
          </div>
        </main>
      </div>

      {/* Modals */}
      <EmployeeModal
        isOpen={isEmployeeModalOpen}
        onClose={() => setIsEmployeeModalOpen(false)}
        employeeToEdit={employeeToEdit}
        onSave={handleSaveEmployee}
        onDelete={handleDeleteEmployee}
      />

      <BatchPrintModal
        isOpen={isBatchPrintOpen}
        onClose={() => setIsBatchPrintOpen(false)}
        employees={employees}
        companyConfig={companyConfig}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        companyConfig={companyConfig}
        onSave={(cfg) => setCompanyConfig(cfg)}
      />

      <SheetSyncModal
        isOpen={isSyncOpen}
        onClose={() => setIsSyncOpen(false)}
        currentCount={employees.length}
        onUpdateEmployees={(newEmps) => {
          setEmployees(newEmps);
          if (newEmps.length > 0) {
            setSelectedEmployee(newEmps[0]);
            setSecondEmployee(newEmps[1] || newEmps[0]);
          }
        }}
      />
    </div>
  );
}
