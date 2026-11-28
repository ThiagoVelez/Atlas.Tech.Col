import React, { useState, useCallback, useMemo } from 'react';
import * as XLSX from 'xlsx';
import {
  X, Plus, Trash2, Download, Filter, TrendingDown, ShoppingCart,
  DollarSign, BarChart4, FileText, Menu, RefreshCw, HelpCircle
} from 'lucide-react';

interface AdminEmpresasProps {
  isOpen: boolean;
  onClose: () => void;
  onModalStateChange?: (hasActiveModal: boolean) => void;
}

/* ─────────── Tipos ─────────── */
const CATEGORIAS_GASTO = [
  'Salarios', 'Servicios Públicos', 'Arrendamiento', 'Transporte', 'Marketing',
  'Tecnología', 'Mantenimiento', 'Capacitación', 'Seguros', 'Impuestos',
  'Suministros de oficina', 'Alimentación', 'Comunicaciones', 'Otro',
] as const;

const METODOS_PAGO = ['Efectivo', 'Transferencia', 'Tarjeta Débito', 'Tarjeta Crédito', 'Cheque', 'PSE'] as const;
const ESTADOS_COMPRA = ['Pendiente', 'Recibido', 'Parcial', 'Cancelado', 'En tránsito'] as const;

interface GastoRow {
  id: number;
  fecha: string;
  descripcion: string;
  categoria: string;
  monto: string;
  metodoPago: string;
  responsable: string;
  factura: string;
  observacion: string;
}

interface CompraRow {
  id: number;
  fecha: string;
  proveedor: string;
  producto: string;
  cantidad: string;
  precioUnitario: string;
  iva: string;
  estado: string;
  factura: string;
  observacion: string;
}

const today = new Date().toISOString().split('T')[0];

const emptyGasto = (id: number): GastoRow => ({
  id, fecha: today, descripcion: '', categoria: 'Otro', monto: '',
  metodoPago: 'Efectivo', responsable: '', factura: '', observacion: '',
});

const emptyCompra = (id: number): CompraRow => ({
  id, fecha: today, proveedor: '', producto: '', cantidad: '', precioUnitario: '',
  iva: '', estado: 'Pendiente', factura: '', observacion: '',
});

/* ─────────── Sub-components ─────────── */
const SidebarItem: React.FC<{
  id: string; label: string; icon: React.ReactNode;
  active: boolean; onClick: () => void;
}> = ({ id, label, icon, active, onClick }) => (
  <button
    key={id}
    onClick={onClick}
    className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all ${
      active
        ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
        : 'text-gray-600 hover:bg-indigo-50 hover:text-indigo-700'
    }`}
  >
    <span className={active ? 'text-white' : 'text-gray-400'}>{icon}</span>
    <span className="font-medium text-sm">{label}</span>
  </button>
);

/* ─────────── MÓDULO GASTOS ─────────── */
const GastosModule: React.FC = () => {
  const [rows, setRows] = useState<GastoRow[]>([emptyGasto(1)]);
  const [nextId, setNextId] = useState(2);
  const [filterCat, setFilterCat] = useState('Todos');

  const addRow = useCallback(() => {
    setRows(p => [...p, emptyGasto(nextId)]);
    setNextId(n => n + 1);
  }, [nextId]);

  const removeRow = useCallback((id: number) => {
    setRows(p => p.length > 1 ? p.filter(r => r.id !== id) : p);
  }, []);

  const update = useCallback(<K extends keyof GastoRow>(id: number, field: K, val: GastoRow[K]) => {
    setRows(p => p.map(r => r.id === id ? { ...r, [field]: val } : r));
  }, []);

  const visibleRows = useMemo(() =>
    filterCat === 'Todos' ? rows : rows.filter(r => r.categoria === filterCat),
    [rows, filterCat]
  );

  const totalGastos = useMemo(() =>
    rows.reduce((s, r) => s + (parseFloat(r.monto) || 0), 0), [rows]
  );

  const totalPorCategoria = useMemo(() => {
    const map: Record<string, number> = {};
    rows.forEach(r => {
      const m = parseFloat(r.monto) || 0;
      map[r.categoria] = (map[r.categoria] || 0) + m;
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [rows]);

  const exportExcel = () => {
    const header = ['#', 'Fecha', 'Descripción', 'Categoría', 'Monto ($)', 'Método de Pago', 'Responsable', 'N° Factura', 'Observación'];
    const data = rows.map((r, i) => [
      i + 1, r.fecha, r.descripcion, r.categoria,
      parseFloat(r.monto) || 0, r.metodoPago, r.responsable, r.factura, r.observacion,
    ]);
    const ws = XLSX.utils.aoa_to_sheet([
      ['REGISTRO DE GASTOS — Administración de Empresas - Atlas Tech Col'],
      [`Fecha de exportación: ${new Date().toLocaleDateString('es-CO')}`],
      [`Total de Gastos: $${totalGastos.toLocaleString('es-CO', { minimumFractionDigits: 2 })}`],
      [],
      header,
      ...data,
      [],
      ['RESUMEN POR CATEGORÍA'],
      ['Categoría', 'Total ($)'],
      ...totalPorCategoria,
    ]);
    ws['!cols'] = header.map((_, i) => ({ wch: i === 0 ? 4 : 22 }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Gastos');
    XLSX.writeFile(wb, `RegistroGastos_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  return (
    <div className="animate-in fade-in duration-300 space-y-6">
      {/* Header — sm:pr-12 para no solaparse con la X (solo visible en desktop) */}
      <div className="sm:pr-12">
        <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2 mb-3">
          <TrendingDown className="text-red-500" size={24} /> Registro de Gastos
        </h2>
        <button
          onClick={exportExcel}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-medium text-sm transition-colors shadow-md shadow-indigo-600/20"
        >
          <Download size={16} /> Exportar Excel
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-gradient-to-br from-red-500 to-rose-600 rounded-2xl p-4 text-white shadow-lg shadow-red-500/20">
          <DollarSign size={20} className="opacity-70 mb-1" />
          <div className="text-2xl font-black">${totalGastos.toLocaleString('es-CO', { maximumFractionDigits: 0 })}</div>
          <div className="text-xs opacity-80 font-medium">Total Gastos</div>
        </div>
        <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm">
          <FileText size={20} className="text-gray-400 mb-1" />
          <div className="text-2xl font-black text-gray-800">{rows.length}</div>
          <div className="text-xs text-gray-500 font-medium">Registros</div>
        </div>
        <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm">
          <BarChart4 size={20} className="text-gray-400 mb-1" />
          <div className="text-lg font-black text-gray-800 truncate">{totalPorCategoria[0]?.[0] || '—'}</div>
          <div className="text-xs text-gray-500 font-medium">Mayor Categoría</div>
        </div>
        <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm">
          <DollarSign size={20} className="text-gray-400 mb-1" />
          <div className="text-2xl font-black text-gray-800">
            ${rows.length > 0 ? (totalGastos / rows.length).toLocaleString('es-CO', { maximumFractionDigits: 0 }) : 0}
          </div>
          <div className="text-xs text-gray-500 font-medium">Promedio/registro</div>
        </div>
      </div>

      {/* Filtro */}
      <div className="flex items-center gap-2 flex-wrap">
        <Filter size={14} className="text-gray-400" />
        <span className="text-sm text-gray-500 font-medium">Filtrar por:</span>
        {['Todos', ...CATEGORIAS_GASTO].map(c => (
          <button
            key={c}
            onClick={() => setFilterCat(c)}
            className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
              filterCat === c
                ? 'bg-indigo-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-indigo-50 hover:text-indigo-600'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="bg-gradient-to-r from-indigo-700 to-purple-800 px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
          <h3 className="text-white font-bold text-sm">💰 Gastos Registrados ({visibleRows.length})</h3>
          <button
            onClick={addRow}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white/20 hover:bg-white/30 text-white rounded-lg text-sm font-medium transition-colors shrink-0"
          >
            <Plus size={14} /> Agregar
          </button>
        </div>
        {/* Vista móvil: una tarjeta por gasto */}
        <div className="md:hidden divide-y divide-gray-100">
          {visibleRows.map((row, idx) => (
            <div key={row.id} className="p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Gasto #{idx + 1}</span>
                <button onClick={() => removeRow(row.id)} aria-label={`Eliminar gasto ${idx + 1}`} className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                  <Trash2 size={16} />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <label className="col-span-2 space-y-1"><span className="block text-[11px] font-semibold text-gray-500">Descripción</span>
                  <input value={row.descripcion} onChange={e => update(row.id, 'descripcion', e.target.value)} placeholder="Descripción del gasto" className="w-full px-2.5 py-2 bg-gray-50 border border-gray-200 rounded-lg outline-none text-sm focus:border-indigo-500" /></label>
                <label className="space-y-1"><span className="block text-[11px] font-semibold text-gray-500">Fecha</span>
                  <input type="date" value={row.fecha} onChange={e => update(row.id, 'fecha', e.target.value)} className="w-full px-2.5 py-2 bg-gray-50 border border-gray-200 rounded-lg outline-none text-sm focus:border-indigo-500" /></label>
                <label className="space-y-1"><span className="block text-[11px] font-semibold text-gray-500">Monto ($)</span>
                  <input type="number" inputMode="decimal" min="0" value={row.monto} onChange={e => update(row.id, 'monto', e.target.value)} placeholder="0.00" className="w-full px-2.5 py-2 bg-gray-50 border border-gray-200 rounded-lg outline-none text-sm font-bold focus:border-indigo-500" /></label>
                <label className="space-y-1"><span className="block text-[11px] font-semibold text-gray-500">Categoría</span>
                  <select value={row.categoria} onChange={e => update(row.id, 'categoria', e.target.value)} className="w-full px-2.5 py-2 bg-gray-50 border border-gray-200 rounded-lg outline-none text-sm focus:border-indigo-500">
                    {CATEGORIAS_GASTO.map(c => <option key={c} value={c}>{c}</option>)}
                  </select></label>
                <label className="space-y-1"><span className="block text-[11px] font-semibold text-gray-500">Método de pago</span>
                  <select value={row.metodoPago} onChange={e => update(row.id, 'metodoPago', e.target.value)} className="w-full px-2.5 py-2 bg-gray-50 border border-gray-200 rounded-lg outline-none text-sm focus:border-indigo-500">
                    {METODOS_PAGO.map(m => <option key={m} value={m}>{m}</option>)}
                  </select></label>
                <label className="space-y-1"><span className="block text-[11px] font-semibold text-gray-500">Responsable</span>
                  <input value={row.responsable} onChange={e => update(row.id, 'responsable', e.target.value)} placeholder="Nombre" className="w-full px-2.5 py-2 bg-gray-50 border border-gray-200 rounded-lg outline-none text-sm focus:border-indigo-500" /></label>
                <label className="space-y-1"><span className="block text-[11px] font-semibold text-gray-500">N° factura</span>
                  <input value={row.factura} onChange={e => update(row.id, 'factura', e.target.value)} placeholder="N°..." className="w-full px-2.5 py-2 bg-gray-50 border border-gray-200 rounded-lg outline-none text-sm focus:border-indigo-500" /></label>
                <label className="col-span-2 space-y-1"><span className="block text-[11px] font-semibold text-gray-500">Observación</span>
                  <input value={row.observacion} onChange={e => update(row.id, 'observacion', e.target.value)} placeholder="Notas..." className="w-full px-2.5 py-2 bg-gray-50 border border-gray-200 rounded-lg outline-none text-sm focus:border-indigo-500" /></label>
              </div>
            </div>
          ))}
          <div className="p-4 bg-gradient-to-r from-indigo-50 to-purple-50 flex items-center justify-between font-black text-indigo-800">
            <span className="text-sm">TOTAL</span>
            <span className="text-sm text-red-600">${totalGastos.toLocaleString('es-CO', { minimumFractionDigits: 2 })}</span>
          </div>
        </div>
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                {['#', 'Fecha', 'Descripción', 'Categoría', 'Monto ($)', 'Método Pago', 'Responsable', 'N° Factura', 'Observación', '–'].map(h => (
                  <th key={h} className="px-3 py-3 text-left font-bold text-gray-500 whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {visibleRows.map((row, idx) => (
                <tr key={row.id} className="hover:bg-indigo-50/30 transition-colors">
                  <td className="px-3 py-2 font-bold text-gray-400">{idx + 1}</td>
                  <td className="px-3 py-2">
                    <input type="date" value={row.fecha} onChange={e => update(row.id, 'fecha', e.target.value)}
                      className="w-32 px-2 py-1.5 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-indigo-500 text-xs" />
                  </td>
                  <td className="px-3 py-2">
                    <input value={row.descripcion} onChange={e => update(row.id, 'descripcion', e.target.value)}
                      placeholder="Descripción del gasto"
                      className="w-44 px-2 py-1.5 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-indigo-500 text-xs" />
                  </td>
                  <td className="px-3 py-2">
                    <select value={row.categoria} onChange={e => update(row.id, 'categoria', e.target.value)}
                      className="w-36 px-2 py-1.5 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-indigo-500 text-xs">
                      {CATEGORIAS_GASTO.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </td>
                  <td className="px-3 py-2">
                    <input type="number" min="0" value={row.monto} onChange={e => update(row.id, 'monto', e.target.value)}
                      placeholder="0.00"
                      className="w-24 px-2 py-1.5 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-indigo-500 text-xs font-bold" />
                  </td>
                  <td className="px-3 py-2">
                    <select value={row.metodoPago} onChange={e => update(row.id, 'metodoPago', e.target.value)}
                      className="w-32 px-2 py-1.5 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-indigo-500 text-xs">
                      {METODOS_PAGO.map(m => <option key={m} value={m}>{m}</option>)}
                    </select>
                  </td>
                  <td className="px-3 py-2">
                    <input value={row.responsable} onChange={e => update(row.id, 'responsable', e.target.value)}
                      placeholder="Nombre"
                      className="w-28 px-2 py-1.5 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-indigo-500 text-xs" />
                  </td>
                  <td className="px-3 py-2">
                    <input value={row.factura} onChange={e => update(row.id, 'factura', e.target.value)}
                      placeholder="N°..."
                      className="w-24 px-2 py-1.5 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-indigo-500 text-xs" />
                  </td>
                  <td className="px-3 py-2">
                    <input value={row.observacion} onChange={e => update(row.id, 'observacion', e.target.value)}
                      placeholder="Notas..."
                      className="w-36 px-2 py-1.5 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-indigo-500 text-xs" />
                  </td>
                  <td className="px-3 py-2">
                    <button onClick={() => removeRow(row.id)} className="p-1.5 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-gradient-to-r from-indigo-50 to-purple-50 border-t-2 border-indigo-200 font-black text-indigo-800">
                <td colSpan={4} className="px-3 py-3 text-sm font-bold">TOTAL</td>
                <td className="px-3 py-3 text-sm text-red-600">${totalGastos.toLocaleString('es-CO', { minimumFractionDigits: 2 })}</td>
                <td colSpan={5} className="px-3 py-3 text-xs text-gray-500">{rows.length} registros</td>
              </tr>
            </tfoot>
          </table>
        </div>
        <div className="px-4 sm:px-6 py-3 bg-gray-50 border-t border-gray-100 flex justify-between items-center gap-3 flex-wrap">
          <button onClick={addRow} className="flex items-center gap-2 text-indigo-600 hover:text-indigo-800 text-sm font-medium">
            <Plus size={16} /> Agregar fila
          </button>
          <span className="text-xs text-gray-400">{rows.length} gastos · Total: ${totalGastos.toLocaleString('es-CO', { maximumFractionDigits: 0 })}</span>
        </div>
      </div>

      {/* Top categorías */}
      {totalPorCategoria.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <h4 className="font-bold text-sm text-gray-700 mb-4 flex items-center gap-2">
            <BarChart4 size={16} className="text-indigo-500" /> Distribución por Categoría
          </h4>
          <div className="space-y-2">
            {totalPorCategoria.slice(0, 8).map(([cat, val]) => (
              <div key={cat} className="flex items-center gap-3">
                <span className="text-xs font-medium text-gray-600 w-20 sm:w-36 truncate shrink-0">{cat}</span>
                <div className="flex-1 bg-gray-100 rounded-full h-2 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full transition-all duration-500"
                    style={{ width: totalGastos > 0 ? `${(val / totalGastos) * 100}%` : '0%' }}
                  />
                </div>
                <span className="text-xs font-bold text-gray-700 w-16 sm:w-20 text-right shrink-0">${val.toLocaleString('es-CO', { maximumFractionDigits: 0 })}</span>
                <span className="text-xs text-gray-400 w-10 sm:w-12 text-right shrink-0">{totalGastos > 0 ? ((val / totalGastos) * 100).toFixed(1) : 0}%</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

/* ─────────── MÓDULO COMPRAS ─────────── */
const ComprasModule: React.FC = () => {
  const [rows, setRows] = useState<CompraRow[]>([emptyCompra(1)]);
  const [nextId, setNextId] = useState(2);

  const addRow = useCallback(() => {
    setRows(p => [...p, emptyCompra(nextId)]);
    setNextId(n => n + 1);
  }, [nextId]);

  const removeRow = useCallback((id: number) => {
    setRows(p => p.length > 1 ? p.filter(r => r.id !== id) : p);
  }, []);

  const update = useCallback(<K extends keyof CompraRow>(id: number, field: K, val: CompraRow[K]) => {
    setRows(p => p.map(r => r.id === id ? { ...r, [field]: val } : r));
  }, []);

  const calcTotal = (r: CompraRow) => {
    const cant = parseFloat(r.cantidad) || 0;
    const pu = parseFloat(r.precioUnitario) || 0;
    const iva = parseFloat(r.iva) || 0;
    const subtotal = cant * pu;
    return { subtotal: +subtotal.toFixed(2), iva: +(subtotal * iva / 100).toFixed(2), total: +(subtotal * (1 + iva / 100)).toFixed(2) };
  };

  const totalCompras = useMemo(() => rows.reduce((s, r) => s + calcTotal(r).total, 0), [rows]);
  const totalSinIVA = useMemo(() => rows.reduce((s, r) => s + calcTotal(r).subtotal, 0), [rows]);
  const totalIVA = useMemo(() => rows.reduce((s, r) => s + calcTotal(r).iva, 0), [rows]);

  const estadoColor: Record<string, string> = {
    'Pendiente': 'text-amber-700 bg-amber-50 border-amber-200',
    'Recibido': 'text-emerald-700 bg-emerald-50 border-emerald-200',
    'Parcial': 'text-blue-700 bg-blue-50 border-blue-200',
    'Cancelado': 'text-red-700 bg-red-50 border-red-200',
    'En tránsito': 'text-purple-700 bg-purple-50 border-purple-200',
  };

  const exportExcel = () => {
    const header = ['#', 'Fecha', 'Proveedor', 'Producto/Servicio', 'Cantidad', 'Precio Unitario ($)', 'IVA (%)', 'Subtotal ($)', 'IVA ($)', 'Total ($)', 'Estado', 'N° Factura', 'Observación'];
    const data = rows.map((r, i) => {
      const c = calcTotal(r);
      return [i + 1, r.fecha, r.proveedor, r.producto, parseFloat(r.cantidad) || 0,
        parseFloat(r.precioUnitario) || 0, parseFloat(r.iva) || 0, c.subtotal, c.iva, c.total,
        r.estado, r.factura, r.observacion];
    });
    const ws = XLSX.utils.aoa_to_sheet([
      ['REGISTRO DE COMPRAS — Administración de Empresas - Atlas Tech Col'],
      [`Fecha de exportación: ${new Date().toLocaleDateString('es-CO')}`],
      [`Total Compras (con IVA): $${totalCompras.toLocaleString('es-CO', { minimumFractionDigits: 2 })}`],
      [],
      header,
      ...data,
      [],
      ['', 'Subtotal (sin IVA)', `$${totalSinIVA.toFixed(2)}`],
      ['', 'Total IVA', `$${totalIVA.toFixed(2)}`],
      ['', 'TOTAL CON IVA', `$${totalCompras.toFixed(2)}`],
    ]);
    ws['!cols'] = header.map((_, i) => ({ wch: i === 0 ? 4 : 20 }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Compras');
    XLSX.writeFile(wb, `RegistroCompras_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  return (
    <div className="animate-in fade-in duration-300 space-y-6">
      {/* Header — pr-12 para no solaparse con la X */}
      <div className="pr-12">
        <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2 mb-3">
          <ShoppingCart className="text-emerald-600" size={24} /> Registro de Compras
        </h2>
        <button
          onClick={exportExcel}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-medium text-sm transition-colors shadow-md shadow-indigo-600/20"
        >
          <Download size={16} /> Exportar Excel
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl p-4 text-white shadow-lg shadow-emerald-500/20">
          <ShoppingCart size={20} className="opacity-70 mb-1" />
          <div className="text-2xl font-black">${totalCompras.toLocaleString('es-CO', { maximumFractionDigits: 0 })}</div>
          <div className="text-xs opacity-80 font-medium">Total Compras</div>
        </div>
        <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm">
          <FileText size={20} className="text-gray-400 mb-1" />
          <div className="text-2xl font-black text-gray-800">${totalSinIVA.toLocaleString('es-CO', { maximumFractionDigits: 0 })}</div>
          <div className="text-xs text-gray-500 font-medium">Sin IVA</div>
        </div>
        <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm">
          <DollarSign size={20} className="text-gray-400 mb-1" />
          <div className="text-2xl font-black text-gray-800">${totalIVA.toLocaleString('es-CO', { maximumFractionDigits: 0 })}</div>
          <div className="text-xs text-gray-500 font-medium">Total IVA</div>
        </div>
        <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm">
          <BarChart4 size={20} className="text-gray-400 mb-1" />
          <div className="text-2xl font-black text-gray-800">{rows.length}</div>
          <div className="text-xs text-gray-500 font-medium">Órdenes</div>
        </div>
      </div>

      {/* Estado resumen */}
      <div className="flex flex-wrap gap-2">
        {(ESTADOS_COMPRA as readonly string[]).map(est => {
          const count = rows.filter(r => r.estado === est).length;
          return (
            <span key={est} className={`px-3 py-1.5 rounded-full text-xs font-bold border ${estadoColor[est]}`}>
              {est}: {count}
            </span>
          );
        })}
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="bg-gradient-to-r from-emerald-700 to-teal-800 px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
          <h3 className="text-white font-bold text-sm">🛒 Compras Registradas ({rows.length})</h3>
          <button onClick={addRow} className="flex items-center gap-1.5 px-3 py-1.5 bg-white/20 hover:bg-white/30 text-white rounded-lg text-sm font-medium transition-colors shrink-0">
            <Plus size={14} /> Agregar
          </button>
        </div>
        {/* Vista móvil: una tarjeta por compra */}
        <div className="md:hidden divide-y divide-gray-100">
          {rows.map((row, idx) => {
            const c = calcTotal(row);
            return (
              <div key={row.id} className="p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Compra #{idx + 1}</span>
                  <div className="flex items-center gap-1">
                    <select value={row.estado} onChange={e => update(row.id, 'estado', e.target.value)}
                      aria-label="Estado de la compra"
                      className={`pl-2 pr-7 py-1 rounded-lg text-xs font-bold border outline-none ${estadoColor[row.estado]}`}>
                      {ESTADOS_COMPRA.map(st => <option key={st} value={st}>{st}</option>)}
                    </select>
                    <button onClick={() => removeRow(row.id)} aria-label={`Eliminar compra ${idx + 1}`} className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="col-span-2 space-y-1"><span className="block text-[11px] font-semibold text-gray-500">Producto o servicio</span>
                    <input value={row.producto} onChange={e => update(row.id, 'producto', e.target.value)} placeholder="Producto o servicio" className="w-full px-2.5 py-2 bg-gray-50 border border-gray-200 rounded-lg outline-none text-sm focus:border-emerald-500" /></label>
                  <label className="space-y-1"><span className="block text-[11px] font-semibold text-gray-500">Proveedor</span>
                    <input value={row.proveedor} onChange={e => update(row.id, 'proveedor', e.target.value)} placeholder="Proveedor" className="w-full px-2.5 py-2 bg-gray-50 border border-gray-200 rounded-lg outline-none text-sm focus:border-emerald-500" /></label>
                  <label className="space-y-1"><span className="block text-[11px] font-semibold text-gray-500">Fecha</span>
                    <input type="date" value={row.fecha} onChange={e => update(row.id, 'fecha', e.target.value)} className="w-full px-2.5 py-2 bg-gray-50 border border-gray-200 rounded-lg outline-none text-sm focus:border-emerald-500" /></label>
                  <label className="space-y-1"><span className="block text-[11px] font-semibold text-gray-500">Cantidad</span>
                    <input type="number" inputMode="decimal" min="0" value={row.cantidad} onChange={e => update(row.id, 'cantidad', e.target.value)} placeholder="0" className="w-full px-2.5 py-2 bg-gray-50 border border-gray-200 rounded-lg outline-none text-sm focus:border-emerald-500" /></label>
                  <label className="space-y-1"><span className="block text-[11px] font-semibold text-gray-500">Precio unit. ($)</span>
                    <input type="number" inputMode="decimal" min="0" value={row.precioUnitario} onChange={e => update(row.id, 'precioUnitario', e.target.value)} placeholder="0.00" className="w-full px-2.5 py-2 bg-gray-50 border border-gray-200 rounded-lg outline-none text-sm focus:border-emerald-500" /></label>
                  <label className="space-y-1"><span className="block text-[11px] font-semibold text-gray-500">IVA (%)</span>
                    <input type="number" inputMode="decimal" min="0" max="100" value={row.iva} onChange={e => update(row.id, 'iva', e.target.value)} placeholder="19" className="w-full px-2.5 py-2 bg-gray-50 border border-gray-200 rounded-lg outline-none text-sm focus:border-emerald-500" /></label>
                  <label className="space-y-1"><span className="block text-[11px] font-semibold text-gray-500">N° factura</span>
                    <input value={row.factura} onChange={e => update(row.id, 'factura', e.target.value)} placeholder="N°..." className="w-full px-2.5 py-2 bg-gray-50 border border-gray-200 rounded-lg outline-none text-sm focus:border-emerald-500" /></label>
                  <label className="col-span-2 space-y-1"><span className="block text-[11px] font-semibold text-gray-500">Observación</span>
                    <input value={row.observacion} onChange={e => update(row.id, 'observacion', e.target.value)} placeholder="Notas..." className="w-full px-2.5 py-2 bg-gray-50 border border-gray-200 rounded-lg outline-none text-sm focus:border-emerald-500" /></label>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg bg-gray-50 px-2 py-2"><p className="text-[10px] font-semibold text-gray-500">Subtotal</p><p className="text-xs font-bold text-gray-700 break-words">{c.subtotal > 0 ? `$${c.subtotal.toLocaleString('es-CO')}` : '—'}</p></div>
                  <div className="rounded-lg bg-amber-50 px-2 py-2"><p className="text-[10px] font-semibold text-amber-700">IVA</p><p className="text-xs font-bold text-amber-700 break-words">{c.iva > 0 ? `$${c.iva.toLocaleString('es-CO')}` : '—'}</p></div>
                  <div className="rounded-lg bg-emerald-50 px-2 py-2"><p className="text-[10px] font-semibold text-emerald-700">Total</p><p className="text-xs font-black text-emerald-700 break-words">{c.total > 0 ? `$${c.total.toLocaleString('es-CO')}` : '—'}</p></div>
                </div>
              </div>
            );
          })}
          <div className="p-4 bg-gradient-to-r from-emerald-50 to-teal-50 grid grid-cols-3 gap-2 text-xs font-bold text-emerald-800">
            <p className="col-span-3 text-sm font-black">TOTALES</p>
            <p>Sin IVA<br /><span className="text-gray-700">${totalSinIVA.toLocaleString('es-CO', { minimumFractionDigits: 0 })}</span></p>
            <p>IVA<br /><span className="text-amber-600">${totalIVA.toLocaleString('es-CO', { minimumFractionDigits: 0 })}</span></p>
            <p>Total<br /><span className="text-emerald-700">${totalCompras.toLocaleString('es-CO', { minimumFractionDigits: 0 })}</span></p>
          </div>
        </div>
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                {['#', 'Fecha', 'Proveedor', 'Producto/Servicio', 'Cantidad', 'Precio Unit. ($)', 'IVA (%)', 'Subtotal', 'IVA $', 'TOTAL', 'Estado', 'N° Factura', 'Observación', '–'].map(h => (
                  <th key={h} className={`px-3 py-3 text-left font-bold whitespace-nowrap ${h === 'TOTAL' ? 'text-emerald-700 bg-emerald-50' : 'text-gray-500'}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {rows.map((row, idx) => {
                const c = calcTotal(row);
                return (
                  <tr key={row.id} className="hover:bg-emerald-50/20 transition-colors">
                    <td className="px-3 py-2 font-bold text-gray-400">{idx + 1}</td>
                    <td className="px-3 py-2">
                      <input type="date" value={row.fecha} onChange={e => update(row.id, 'fecha', e.target.value)}
                        className="w-32 px-2 py-1.5 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-emerald-500 text-xs" />
                    </td>
                    <td className="px-3 py-2">
                      <input value={row.proveedor} onChange={e => update(row.id, 'proveedor', e.target.value)}
                        placeholder="Proveedor" className="w-36 px-2 py-1.5 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-emerald-500 text-xs" />
                    </td>
                    <td className="px-3 py-2">
                      <input value={row.producto} onChange={e => update(row.id, 'producto', e.target.value)}
                        placeholder="Producto o servicio" className="w-40 px-2 py-1.5 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-emerald-500 text-xs" />
                    </td>
                    <td className="px-3 py-2">
                      <input type="number" min="0" value={row.cantidad} onChange={e => update(row.id, 'cantidad', e.target.value)}
                        placeholder="0" className="w-16 px-2 py-1.5 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-emerald-500 text-xs" />
                    </td>
                    <td className="px-3 py-2">
                      <input type="number" min="0" value={row.precioUnitario} onChange={e => update(row.id, 'precioUnitario', e.target.value)}
                        placeholder="0.00" className="w-24 px-2 py-1.5 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-emerald-500 text-xs" />
                    </td>
                    <td className="px-3 py-2">
                      <input type="number" min="0" max="100" value={row.iva} onChange={e => update(row.id, 'iva', e.target.value)}
                        placeholder="19"
                        className="w-14 px-2 py-1.5 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-emerald-500 text-xs" />
                    </td>
                    <td className="px-3 py-2 text-gray-600 font-medium">${c.subtotal > 0 ? c.subtotal.toLocaleString('es-CO') : '—'}</td>
                    <td className="px-3 py-2 text-amber-600 font-medium">${c.iva > 0 ? c.iva.toLocaleString('es-CO') : '—'}</td>
                    <td className="px-3 py-2 bg-emerald-50/50">
                      <span className="font-black text-emerald-700">${c.total > 0 ? c.total.toLocaleString('es-CO') : '—'}</span>
                    </td>
                    <td className="px-3 py-2">
                      <select value={row.estado} onChange={e => update(row.id, 'estado', e.target.value)}
                        className={`px-2 py-1 rounded-lg text-xs font-bold border outline-none ${estadoColor[row.estado]}`}>
                        {ESTADOS_COMPRA.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </td>
                    <td className="px-3 py-2">
                      <input value={row.factura} onChange={e => update(row.id, 'factura', e.target.value)}
                        placeholder="N°..." className="w-20 px-2 py-1.5 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-emerald-500 text-xs" />
                    </td>
                    <td className="px-3 py-2">
                      <input value={row.observacion} onChange={e => update(row.id, 'observacion', e.target.value)}
                        placeholder="Notas..." className="w-32 px-2 py-1.5 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-emerald-500 text-xs" />
                    </td>
                    <td className="px-3 py-2">
                      <button onClick={() => removeRow(row.id)} className="p-1.5 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-gradient-to-r from-emerald-50 to-teal-50 border-t-2 border-emerald-200 font-black text-emerald-800">
                <td colSpan={7} className="px-3 py-3 text-sm font-bold">TOTALES</td>
                <td className="px-3 py-3 text-sm text-gray-600">${totalSinIVA.toLocaleString('es-CO', { minimumFractionDigits: 0 })}</td>
                <td className="px-3 py-3 text-sm text-amber-600">${totalIVA.toLocaleString('es-CO', { minimumFractionDigits: 0 })}</td>
                <td className="px-3 py-3 text-sm text-emerald-700">${totalCompras.toLocaleString('es-CO', { minimumFractionDigits: 0 })}</td>
                <td colSpan={4} className="px-3 py-3 text-xs text-gray-500">{rows.length} órdenes</td>
              </tr>
            </tfoot>
          </table>
        </div>
        <div className="px-4 sm:px-6 py-3 bg-gray-50 border-t border-gray-100 flex justify-between items-center gap-3 flex-wrap">
          <button onClick={addRow} className="flex items-center gap-2 text-emerald-600 hover:text-emerald-800 text-sm font-medium">
            <Plus size={16} /> Agregar fila
          </button>
          <span className="text-xs text-gray-400">{rows.length} compra(s) · Total: ${totalCompras.toLocaleString('es-CO', { maximumFractionDigits: 0 })}</span>
        </div>
      </div>
    </div>
  );
};

/* ─────────── DASHBOARD ─────────── */
const Dashboard: React.FC<{ onTabChange: (t: string) => void }> = ({ onTabChange }) => (
  <div className="animate-in fade-in duration-500 space-y-6">
    <div className="bg-gradient-to-br from-indigo-800 via-purple-800 to-blue-900 rounded-3xl p-5 sm:p-8 text-white shadow-xl relative overflow-hidden">
      <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -mr-20 -mt-20" />
      <div className="absolute bottom-0 left-0 w-48 h-48 bg-indigo-400/20 rounded-full blur-2xl -ml-10 -mb-10" />
      <div className="relative z-10">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
            <BarChart4 size={26} className="text-white" />
          </div>
          <div>
            <h2 className="text-2xl sm:text-3xl font-black break-words">Administración de Empresas</h2>
            <p className="text-indigo-200 text-sm">Gestión financiera y contable — Atlas Tech Col</p>
          </div>
        </div>
        <p className="text-indigo-100 max-w-2xl">
          Plataforma para el control financiero de tu empresa: registro de gastos, gestión de compras, análisis de flujo y exportación a Excel para reportes contables.
        </p>
      </div>
    </div>

    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
      {[
        {
          icon: <TrendingDown size={28} />,
          color: 'bg-red-500',
          title: 'Registro de Gastos',
          desc: 'Registra todos los gastos de tu empresa con categorías, métodos de pago y análisis visual por categoría. Exporta a Excel.',
          tab: 'gastos',
          badge: 'Financiero',
          badgeColor: 'bg-red-100 text-red-700',
        },
        {
          icon: <ShoppingCart size={28} />,
          color: 'bg-emerald-500',
          title: 'Registro de Compras',
          desc: 'Gestiona órdenes de compra con cálculo automático de IVA, seguimiento de estados y exportación de reportes contables.',
          tab: 'compras',
          badge: 'Contable',
          badgeColor: 'bg-emerald-100 text-emerald-700',
        },
      ].map(mod => (
        <div
          key={mod.tab}
          onClick={() => onTabChange(mod.tab)}
          className="bg-white rounded-2xl p-6 border border-gray-100 hover:border-indigo-200 hover:shadow-xl transition-all cursor-pointer group"
        >
          <div className="flex items-start justify-between mb-4">
            <div className={`w-14 h-14 ${mod.color} rounded-2xl flex items-center justify-center text-white group-hover:scale-110 transition-transform shadow-lg`}>
              {mod.icon}
            </div>
            <span className={`px-3 py-1 rounded-full text-xs font-bold ${mod.badgeColor}`}>{mod.badge}</span>
          </div>
          <h3 className="text-lg font-bold text-gray-900 mb-2">{mod.title}</h3>
          <p className="text-sm text-gray-500 mb-4">{mod.desc}</p>
          <div className="text-indigo-600 font-bold flex items-center text-sm gap-1 group-hover:gap-2 transition-all">
            Abrir módulo <span>→</span>
          </div>
        </div>
      ))}
    </div>

    {/* Features */}
    <div className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-2xl p-6 border border-indigo-100">
      <h3 className="font-bold text-gray-800 mb-4">✨ Funcionalidades Disponibles</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
        {[
          '📊 Tablas editables tipo Excel', '📥 Exportación a .xlsx real',
          '🔢 Cálculos automáticos (IVA, totales, promedios)', '🔍 Filtros por categoría',
          '📈 Gráficas de distribución de gastos', '🏷️ Estados de compras en tiempo real',
          '💰 KPIs financieros en tiempo real', '🗃️ Organización por categorías y fechas',
        ].map(f => (
          <div key={f} className="flex items-center gap-2 text-gray-700">
            <span>{f}</span>
          </div>
        ))}
      </div>
    </div>
  </div>
);

/* ─────────── ROOT ─────────── */
const AdminEmpresasTool: React.FC<AdminEmpresasProps> = ({ isOpen, onClose, onModalStateChange }) => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);

  React.useEffect(() => {
    if (onModalStateChange) onModalStateChange(isOpen);
    document.body.style.overflow = isOpen ? 'hidden' : 'unset';
    return () => { document.body.style.overflow = 'unset'; };
  }, [isOpen, onModalStateChange]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-start justify-center p-0 sm:p-6 sm:pt-24 overflow-y-auto">
      <div className="bg-gray-50 flex flex-col sm:flex-row w-full max-w-7xl h-[100dvh] sm:max-h-[95vh] sm:h-[88vh] sm:rounded-3xl shadow-2xl relative sm:my-auto overflow-hidden">

        {/* Mobile header */}
        <div className="sm:hidden flex items-center justify-between bg-white px-5 py-4 border-b border-gray-100">
          <div className="font-black text-xl text-indigo-800 flex items-center gap-2">
            <BarChart4 size={22} className="text-indigo-500" /> Admin. Empresas
          </div>
          <div className="flex gap-2">
            <button onClick={() => setShowInstructions(true)} className="p-2 bg-indigo-100 text-indigo-600 rounded-lg">
              <HelpCircle size={20} />
            </button>
            <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="p-2 bg-gray-100 rounded-lg">
              <Menu size={20} />
            </button>
            <button onClick={onClose} className="p-2 bg-rose-100 text-rose-600 rounded-lg">
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Sidebar */}
        <div className={`${mobileMenuOpen ? 'block' : 'hidden'} sm:flex flex-col w-full sm:w-72 bg-white border-r border-gray-100 shrink-0`}>
          <div className="hidden sm:flex items-center gap-3 p-6 pb-2">
            <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center">
              <BarChart4 size={22} className="text-indigo-600" />
            </div>
            <div>
              <h1 className="font-black text-lg text-gray-900 tracking-tight leading-tight">Adm. Empresas</h1>
              <p className="text-xs text-gray-400">Atlas Tech Col</p>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-1">
            <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3 px-4 mt-4">General</div>
            <SidebarItem id="dashboard" label="Dashboard" active={activeTab === 'dashboard'}
              icon={<BarChart4 size={20} />} onClick={() => { setActiveTab('dashboard'); setMobileMenuOpen(false); }} />

            <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3 px-4 mt-6">Módulos</div>
            <SidebarItem id="gastos" label="Registro de Gastos" active={activeTab === 'gastos'}
              icon={<TrendingDown size={20} />} onClick={() => { setActiveTab('gastos'); setMobileMenuOpen(false); }} />
            <SidebarItem id="compras" label="Registro de Compras" active={activeTab === 'compras'}
              icon={<ShoppingCart size={20} />} onClick={() => { setActiveTab('compras'); setMobileMenuOpen(false); }} />
          </div>

          {/* Sidebar footer */}
          <div className="p-4 border-t border-gray-100">
            <div className="bg-indigo-50 rounded-xl p-3 text-xs text-indigo-700">
              <div className="font-bold mb-1">💡 Tip</div>
              <div className="opacity-80">Haz clic en "Exportar Excel" para descargar todos tus datos en un archivo .xlsx.</div>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto bg-gray-50/50 p-4 sm:p-8 relative">
          <div className="hidden sm:flex absolute top-6 right-6 gap-2 z-10">
            <button
              onClick={() => setShowInstructions(true)}
              className="w-10 h-10 bg-white border border-gray-200 rounded-full flex items-center justify-center text-indigo-500 hover:text-indigo-700 hover:bg-indigo-50 transition-colors shadow-sm"
              title="Instrucciones de Uso"
            >
              <HelpCircle size={20} />
            </button>
            <button
              onClick={onClose}
              className="w-10 h-10 bg-white border border-gray-200 rounded-full flex items-center justify-center text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-colors shadow-sm"
            >
              <X size={20} />
            </button>
          </div>
          <div className="max-w-5xl mx-auto pb-10">
            {activeTab === 'dashboard' && <Dashboard onTabChange={setActiveTab} />}
            {activeTab === 'gastos' && <GastosModule />}
            {activeTab === 'compras' && <ComprasModule />}
          </div>
        </div>
      </div>

      {/* Instructions Modal */}
      {showInstructions && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[60] flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-gradient-to-r from-indigo-700 to-indigo-800 text-white p-6 flex justify-between items-center rounded-t-2xl">
              <h3 className="text-2xl font-black">📚 Guía de Uso - Administración de Empresas</h3>
              <button
                onClick={() => setShowInstructions(false)}
                className="p-2 hover:bg-white/20 rounded-lg transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="p-6 space-y-6">
              <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 p-5 rounded-xl border border-indigo-200">
                <h4 className="text-lg font-bold text-indigo-900 mb-3 flex items-center gap-2">
                  <span className="bg-indigo-600 text-white w-7 h-7 rounded-full flex items-center justify-center text-sm">1</span>
                  Dashboard Principal
                </h4>
                <ul className="space-y-2 text-sm text-indigo-900 ml-9">
                  <li>• Selecciona los diferentes módulos desde el panel lateral izquierdo.</li>
                  <li>• Revisa un resumen rápido de las herramientas disponibles.</li>
                </ul>
              </div>

              <div className="bg-gradient-to-br from-red-50 to-red-100 p-5 rounded-xl border border-red-200">
                <h4 className="text-lg font-bold text-red-900 mb-3 flex items-center gap-2">
                  <span className="bg-red-600 text-white w-7 h-7 rounded-full flex items-center justify-center text-sm">2</span>
                  Registro de Gastos
                </h4>
                <div className="space-y-3 text-sm text-red-900 ml-9">
                  <p className="font-semibold">Controla los egresos de la empresa:</p>
                  <ul className="space-y-1">
                    <li>• <strong>Agregar Fila:</strong> Añade un nuevo gasto especificando fecha, categoría, monto y método de pago.</li>
                    <li>• <strong>Filtrar:</strong> Usa los botones superiores para ver gastos por categorías específicas.</li>
                    <li>• <strong>Distribución:</strong> Revisa la barra de progreso inferior para ver qué categorías consumen más presupuesto.</li>
                    <li>• <strong>Exportar:</strong> Descarga el resumen de gastos y distribución en un archivo Excel.</li>
                  </ul>
                </div>
              </div>

              <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 p-5 rounded-xl border border-emerald-200">
                <h4 className="text-lg font-bold text-emerald-900 mb-3 flex items-center gap-2">
                  <span className="bg-emerald-600 text-white w-7 h-7 rounded-full flex items-center justify-center text-sm">3</span>
                  Registro de Compras
                </h4>
                <div className="space-y-3 text-sm text-emerald-900 ml-9">
                  <p className="font-semibold">Gestiona órdenes de compra a proveedores:</p>
                  <ul className="space-y-1">
                    <li>• <strong>Cálculos Automáticos:</strong> Ingresa cantidad, precio unitario e IVA (%) y el sistema calculará Subtotal, IVA ($) y Total.</li>
                    <li>• <strong>Estados:</strong> Controla si la compra está "Pendiente", "En Tránsito", "Recibida", etc.</li>
                    <li>• <strong>KPIs:</strong> Observa en la parte superior el total acumulado sin IVA y con IVA de todas las órdenes.</li>
                  </ul>
                </div>
              </div>

              <div className="bg-gray-50 p-5 rounded-xl border-2 border-gray-300">
                <h4 className="text-lg font-bold text-gray-900 mb-3">💡 Tip Adicional</h4>
                <p className="text-sm text-gray-700">
                  Ambos módulos permiten exportar un <strong>archivo Excel consolidado</strong> con los totales calculados y fórmulas listas para tu contabilidad.
                </p>
              </div>

              <button
                onClick={() => setShowInstructions(false)}
                className="w-full bg-indigo-600 text-white font-bold py-3 rounded-xl hover:bg-indigo-700 transition-colors"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminEmpresasTool;
