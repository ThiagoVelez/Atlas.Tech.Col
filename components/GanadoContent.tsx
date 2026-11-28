import React, { useState, useCallback } from 'react';
import * as XLSX from 'xlsx';
import { Plus, Trash2, Download, BarChart4, AlertTriangle, TrendingUp, DollarSign } from 'lucide-react';

/* ─────────── Constants ─────────── */
const SECTORES = ['Bovino', 'Ovino', 'Equino', 'Avícola', 'Piscicultura'] as const;
type Sector = typeof SECTORES[number];

const TIPOS_GANADO: Record<Sector, string[]> = {
  Bovino: ['Cebú', 'Angus', 'Holstein', 'Brahman', 'Simmental', 'Limousin', 'Criollo'],
  Ovino: ['Merino', 'Dorper', 'Suffolk', 'Corriedale', 'Hampshire', 'Katahdin'],
  Equino: ['Cuarto de Milla', 'Pura Sangre', 'Paso Colombiano', 'Andaluz', 'Criollo Colombiano'],
  Avícola: ['Broiler', 'Ponedora Comercial', 'Pavo', 'Pato', 'Codorniz', 'Gallina Criolla'],
  Piscicultura: ['Tilapia', 'Trucha', 'Cachama', 'Bagre', 'Bocachico', 'Mojarra'],
};

// Ganancia de peso diaria en kg por sector (datos técnicos reales)
const GANANCIA_DIARIA: Record<Sector, number> = {
  Bovino: 0.8,
  Ovino: 0.15,
  Equino: 0.3,
  Avícola: 0.078,
  Piscicultura: 0.05,
};

// Consumo alimento estimado por kg de peso (% PV)
const CONSUMO_PV: Record<Sector, number> = {
  Bovino: 0.03,
  Ovino: 0.04,
  Equino: 0.025,
  Avícola: 0.1,
  Piscicultura: 0.05,
};

// ICAs (Índice de Conversión Alimenticia) reales por sector
const ICA: Record<Sector, number> = {
  Bovino: 6.5,
  Ovino: 5.0,
  Equino: 8.0,
  Avícola: 1.8,
  Piscicultura: 1.6,
};

/* ─────────── Types ─────────── */
interface GanadoRow {
  id: number;
  sector: Sector;
  tipoGanado: string;
  raza: string;
  cantidad: string;
  pesoProm: string;
  edadMeses: string;
  consumoAlimento: string;
  costoAlimentoDia: string;
  costoOtros: string;
  observaciones: string;
}

const emptyRow = (id: number, sector: Sector = 'Bovino'): GanadoRow => ({
  id,
  sector,
  tipoGanado: TIPOS_GANADO[sector][0],
  raza: '',
  cantidad: '',
  pesoProm: '',
  edadMeses: '',
  consumoAlimento: '',
  costoAlimentoDia: '',
  costoOtros: '',
  observaciones: '',
});

/* ─────────── Calc helpers ─────────── */
const safeNum = (v: string) => {
  const n = parseFloat(v);
  return isNaN(n) || n < 0 ? 0 : n;
};

interface RowCalc {
  consumoTotal: number;    // kg/día total del lote
  costoTotal: number;      // costo total diario $
  costoMensual: number;
  gananciaDiaria: number;  // kg/día del lote (biomasa)
  gananciaSemanal: number;
  icaReal: number;
  eficiencia: string;      // 'Muy Buena' | 'Buena' | 'Regular' | 'Mejorable'
}

const calcRow = (row: GanadoRow): RowCalc => {
  const cant = safeNum(row.cantidad);
  const peso = safeNum(row.pesoProm);
  const consumo = safeNum(row.consumoAlimento) || +(peso * CONSUMO_PV[row.sector]).toFixed(2);
  const costoAlim = safeNum(row.costoAlimentoDia);
  const costoOtros = safeNum(row.costoOtros);

  const consumoTotal = +(cant * consumo).toFixed(2);
  const costoTotal = +(cant * (costoAlim + costoOtros)).toFixed(2);
  const costoMensual = +(costoTotal * 30).toFixed(2);
  const gananciaDiaria = +(cant * GANANCIA_DIARIA[row.sector]).toFixed(3);
  const gananciaSemanal = +(gananciaDiaria * 7).toFixed(2);
  const icaReal = consumoTotal > 0 && gananciaDiaria > 0
    ? +(consumoTotal / gananciaDiaria).toFixed(2)
    : ICA[row.sector];

  const diff = ((ICA[row.sector] - icaReal) / ICA[row.sector]) * 100;
  const eficiencia = diff >= 10 ? 'Muy Buena' : diff >= 0 ? 'Buena' : diff >= -15 ? 'Regular' : 'Mejorable';

  return { consumoTotal, costoTotal, costoMensual, gananciaDiaria, gananciaSemanal, icaReal, eficiencia };
};

/* ─────────── Component ─────────── */
const GanadoContent: React.FC = () => {
  const [rows, setRows] = useState<GanadoRow[]>([emptyRow(1)]);
  const [nextId, setNextId] = useState(2);
  const [showCalcs, setShowCalcs] = useState(false);
  const [activeFilter, setActiveFilter] = useState<Sector | 'Todos'>('Todos');

  const addRow = useCallback(() => {
    const sector: Sector = activeFilter === 'Todos' ? 'Bovino' : activeFilter;
    setRows(prev => [...prev, emptyRow(nextId, sector)]);
    setNextId(n => n + 1);
  }, [nextId, activeFilter]);

  const removeRow = useCallback((id: number) => {
    setRows(prev => prev.length > 1 ? prev.filter(r => r.id !== id) : prev);
  }, []);

  const updateRow = useCallback(<K extends keyof GanadoRow>(id: number, field: K, value: GanadoRow[K]) => {
    setRows(prev => prev.map(r => {
      if (r.id !== id) return r;
      const updated = { ...r, [field]: value };
      // Auto-populate tipo ganado when sector changes
      if (field === 'sector') {
        updated.tipoGanado = TIPOS_GANADO[value as Sector][0];
      }
      return updated;
    }));
  }, []);

  const filteredRows = activeFilter === 'Todos' ? rows : rows.filter(r => r.sector === activeFilter);

  // Aggregate KPIs
  const calcs = rows.map(calcRow);
  const totalAnimales = rows.reduce((s, r) => s + safeNum(r.cantidad), 0);
  const totalCostoDiario = calcs.reduce((s, c) => s + c.costoTotal, 0);
  const totalCostoMensual = calcs.reduce((s, c) => s + c.costoMensual, 0);
  const totalBiomasaSemanal = calcs.reduce((s, c) => s + c.gananciaSemanal, 0);
  const totalConsumo = calcs.reduce((s, c) => s + c.consumoTotal, 0);

  const exportToExcel = () => {
    const header = [
      '#', 'Sector Agropecuario', 'Tipo de Ganado', 'Raza', 'Cantidad',
      'Peso Prom (kg)', 'Edad (meses)', 'Consumo Alimento (kg/día/animal)',
      'Costo Alimento ($/día/animal)', 'Otros Costos ($/día/animal)',
      'Consumo Total Lote (kg/día)', 'Costo Total Diario ($)', 'Costo Mensual ($)',
      'Ganancia Diaria Biomasa (kg)', 'Ganancia Semanal (kg)', 'ICA Real', 'Eficiencia', 'Observaciones',
    ];

    const data = rows.map((r, i) => {
      const c = calcRow(r);
      return [
        i + 1, r.sector, r.tipoGanado, r.raza || '—', safeNum(r.cantidad),
        safeNum(r.pesoProm), safeNum(r.edadMeses), safeNum(r.consumoAlimento),
        safeNum(r.costoAlimentoDia), safeNum(r.costoOtros),
        c.consumoTotal, c.costoTotal, c.costoMensual,
        c.gananciaDiaria, c.gananciaSemanal, c.icaReal, c.eficiencia, r.observaciones || '—',
      ];
    });

    const summaryHeader = ['', 'RESUMEN GENERAL', ''];
    const summary = [
      ['Total Animales', totalAnimales, 'cabezas'],
      ['Consumo Total Diario', +totalConsumo.toFixed(2), 'kg/día'],
      ['Costo Diario Total', +totalCostoDiario.toFixed(2), '$'],
      ['Costo Mensual Total', +totalCostoMensual.toFixed(2), '$'],
      ['Ganancia Biomasa Semanal', +totalBiomasaSemanal.toFixed(2), 'kg'],
    ];

    const ws = XLSX.utils.aoa_to_sheet([
      ['REGISTRO DE GANADO — AgroTech 360'],
      [`Fecha: ${new Date().toLocaleDateString('es-CO')}`],
      [],
      header,
      ...data,
      [],
      summaryHeader,
      ...summary,
    ]);

    // Column widths
    ws['!cols'] = header.map((_, i) => ({ wch: i === 0 ? 4 : i > 11 ? 20 : 22 }));

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Registro Ganado');
    XLSX.writeFile(wb, `RegistroGanado_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const eficienciaColor: Record<string, string> = {
    'Muy Buena': 'text-emerald-600 bg-emerald-50',
    'Buena': 'text-blue-600 bg-blue-50',
    'Regular': 'text-amber-600 bg-amber-50',
    'Mejorable': 'text-red-600 bg-red-50',
  };

  return (
    <div className="animate-in fade-in duration-300 space-y-6">
      {/* Header — sm:pr-12 para no solaparse con la X (solo visible en desktop) */}
      <div className="sm:pr-12">
        <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2 mb-3">
          <span style={{ fontSize: 28 }}>🐄</span> Gestión Ganadera
        </h2>
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => setShowCalcs(v => !v)}
            className="flex items-center gap-2 px-4 py-2 bg-amber-50 hover:bg-amber-100 text-amber-700 rounded-xl font-medium text-sm transition-colors border border-amber-200"
          >
            <BarChart4 size={16} /> {showCalcs ? 'Ocultar KPIs' : 'Ver KPIs'}
          </button>
          <button
            onClick={exportToExcel}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-medium text-sm transition-colors shadow-md shadow-emerald-600/20"
          >
            <Download size={16} /> Exportar Excel
          </button>
        </div>
      </div>

      {/* KPI Panel */}
      {showCalcs && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {[
            { label: 'Total Animales', value: totalAnimales.toLocaleString('es-CO'), unit: 'cabezas', icon: '🐮', color: 'bg-amber-50 border-amber-200 text-amber-800' },
            { label: 'Consumo Alimento', value: totalConsumo.toFixed(1), unit: 'kg/día', icon: '🌾', color: 'bg-green-50 border-green-200 text-green-800' },
            { label: 'Costo Diario', value: `$${totalCostoDiario.toLocaleString('es-CO', { minimumFractionDigits: 2 })}`, unit: '/día', icon: '💵', color: 'bg-rose-50 border-rose-200 text-rose-800' },
            { label: 'Costo Mensual', value: `$${totalCostoMensual.toLocaleString('es-CO', { minimumFractionDigits: 0 })}`, unit: 'estimado', icon: '📅', color: 'bg-purple-50 border-purple-200 text-purple-800' },
            { label: 'Ganancia Semanal', value: totalBiomasaSemanal.toFixed(1), unit: 'kg biomasa', icon: '📈', color: 'bg-blue-50 border-blue-200 text-blue-800' },
          ].map(k => (
            <div key={k.label} className={`${k.color} border rounded-2xl p-3 text-center`}>
              <div className="text-2xl mb-1">{k.icon}</div>
              <div className="font-black text-lg leading-tight">{k.value}</div>
              <div className="text-xs font-medium opacity-70">{k.label}</div>
              <div className="text-xs opacity-50">{k.unit}</div>
            </div>
          ))}
        </div>
      )}

      {/* Filtro por sector — botones interactivos */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setActiveFilter('Todos')}
          className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
            activeFilter === 'Todos'
              ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
              : 'bg-white text-gray-600 border-gray-200 hover:border-emerald-400 hover:text-emerald-700'
          }`}
        >
          🐄 Todos
        </button>
        {SECTORES.map(s => (
          <button
            key={s}
            onClick={() => setActiveFilter(activeFilter === s ? 'Todos' : s)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
              activeFilter === s
                ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                : 'bg-white text-gray-600 border-gray-200 hover:border-emerald-400 hover:text-emerald-700'
            }`}
          >
            {s === 'Bovino' ? '🐄' : s === 'Ovino' ? '🐑' : s === 'Equino' ? '🐎' : s === 'Avícola' ? '🐔' : '🐟'} {s}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="bg-gradient-to-r from-emerald-700 to-teal-800 px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
          <h3 className="text-white font-bold text-base">📋 Registro de Ganado</h3>
          <button
            onClick={addRow}
            className="flex items-center gap-2 px-3 py-1.5 bg-white/20 hover:bg-white/30 text-white rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <Plus size={15} /> Agregar fila
          </button>
        </div>

        {/* Vista móvil: una tarjeta por lote en lugar de la tabla ancha */}
        <div className="md:hidden divide-y divide-gray-100">
          {filteredRows.map((row, idx) => {
            const c = calcRow(row);
            const hasData = safeNum(row.cantidad) > 0;
            const fieldCls = 'w-full px-2.5 py-2 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-200 text-sm';
            return (
              <div key={row.id} className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Lote #{idx + 1}</span>
                  <button
                    onClick={() => removeRow(row.id)}
                    aria-label={`Eliminar lote ${idx + 1}`}
                    className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="space-y-1">
                    <span className="block text-[11px] font-semibold text-gray-500">Sector</span>
                    <select value={row.sector} onChange={e => updateRow(row.id, 'sector', e.target.value as Sector)} className={fieldCls}>
                      {SECTORES.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="block text-[11px] font-semibold text-gray-500">Tipo ganado</span>
                    <select value={row.tipoGanado} onChange={e => updateRow(row.id, 'tipoGanado', e.target.value)} className={fieldCls}>
                      {TIPOS_GANADO[row.sector].map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </label>
                  <label className="col-span-2 space-y-1">
                    <span className="block text-[11px] font-semibold text-gray-500">Raza</span>
                    <input value={row.raza} onChange={e => updateRow(row.id, 'raza', e.target.value)} placeholder="Opcional" className={fieldCls} />
                  </label>
                  {([
                    { field: 'cantidad' as const, label: 'Cantidad', placeholder: '0' },
                    { field: 'pesoProm' as const, label: 'Peso prom. (kg)', placeholder: 'kg' },
                    { field: 'edadMeses' as const, label: 'Edad (meses)', placeholder: 'meses' },
                    { field: 'consumoAlimento' as const, label: 'Alimento (kg/día/animal)', placeholder: 'auto' },
                    { field: 'costoAlimentoDia' as const, label: 'Costo alim. ($/día)', placeholder: '$' },
                    { field: 'costoOtros' as const, label: 'Otros costos ($/día)', placeholder: '$' },
                  ]).map(({ field, label, placeholder }) => (
                    <label key={field} className="space-y-1">
                      <span className="block text-[11px] font-semibold text-gray-500 leading-tight">{label}</span>
                      <input
                        type="number"
                        inputMode="decimal"
                        min="0"
                        value={(row as GanadoRow)[field]}
                        onChange={e => updateRow(row.id, field, e.target.value)}
                        placeholder={placeholder}
                        className={fieldCls}
                      />
                    </label>
                  ))}
                  <label className="col-span-2 space-y-1">
                    <span className="block text-[11px] font-semibold text-gray-500">Observaciones</span>
                    <input value={row.observaciones} onChange={e => updateRow(row.id, 'observaciones', e.target.value)} placeholder="Notas..." className={fieldCls} />
                  </label>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  {[
                    { label: 'Consumo', value: c.consumoTotal > 0 ? `${c.consumoTotal} kg` : '—', tone: 'bg-emerald-50 text-emerald-700' },
                    { label: 'Costo/día', value: c.costoTotal > 0 ? `$${c.costoTotal.toLocaleString('es-CO')}` : '—', tone: 'bg-emerald-50 text-emerald-700' },
                    { label: 'Costo/mes', value: c.costoMensual > 0 ? `$${c.costoMensual.toLocaleString('es-CO')}` : '—', tone: 'bg-emerald-50 text-emerald-700' },
                    { label: 'Gan. diaria', value: hasData ? `+${c.gananciaDiaria} kg` : '—', tone: 'bg-blue-50 text-blue-700' },
                    { label: 'ICA', value: hasData ? String(c.icaReal) : '—', tone: 'bg-blue-50 text-blue-700' },
                  ].map(m => (
                    <div key={m.label} className={`rounded-lg px-2 py-2 ${m.tone}`}>
                      <p className="text-[10px] font-semibold opacity-80">{m.label}</p>
                      <p className="text-xs font-bold break-words">{m.value}</p>
                    </div>
                  ))}
                  <div className="rounded-lg px-2 py-2 bg-blue-50 flex flex-col items-center justify-center">
                    <p className="text-[10px] font-semibold text-blue-700 opacity-80">Eficiencia</p>
                    {hasData ? (
                      <span className={`mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold ${eficienciaColor[c.eficiencia]}`}>{c.eficiencia}</span>
                    ) : <span className="text-xs text-gray-300">—</span>}
                  </div>
                </div>
              </div>
            );
          })}
          <div className="p-4 bg-gradient-to-r from-emerald-50 to-teal-50 text-emerald-800 grid grid-cols-2 gap-2 text-xs">
            <p className="col-span-2 text-sm font-black">TOTALES</p>
            <p>Consumo: <strong>{totalConsumo.toFixed(1)} kg</strong></p>
            <p>Animales: <strong>{totalAnimales} cab.</strong></p>
            <p>Costo diario: <strong>${totalCostoDiario.toLocaleString('es-CO', { minimumFractionDigits: 2 })}</strong></p>
            <p>Costo mensual: <strong>${totalCostoMensual.toLocaleString('es-CO', { minimumFractionDigits: 0 })}</strong></p>
            <p className="col-span-2 text-emerald-600">Biomasa: <strong>+{totalBiomasaSemanal.toFixed(1)} kg/sem</strong></p>
          </div>
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="px-3 py-3 text-left font-bold text-gray-500 whitespace-nowrap">#</th>
                <th className="px-3 py-3 text-left font-bold text-gray-500 whitespace-nowrap">Sector</th>
                <th className="px-3 py-3 text-left font-bold text-gray-500 whitespace-nowrap">Tipo Ganado</th>
                <th className="px-3 py-3 text-left font-bold text-gray-500 whitespace-nowrap">Raza</th>
                <th className="px-3 py-3 text-left font-bold text-gray-500 whitespace-nowrap">Cantidad</th>
                <th className="px-3 py-3 text-left font-bold text-gray-500 whitespace-nowrap">Peso Prom. (kg)</th>
                <th className="px-3 py-3 text-left font-bold text-gray-500 whitespace-nowrap">Edad (meses)</th>
                <th className="px-3 py-3 text-left font-bold text-gray-500 whitespace-nowrap">Alimento (kg/día/animal)</th>
                <th className="px-3 py-3 text-left font-bold text-gray-500 whitespace-nowrap">Costo Alim. ($/día)</th>
                <th className="px-3 py-3 text-left font-bold text-gray-500 whitespace-nowrap">Otros Costos ($/día)</th>
                <th className="px-3 py-3 text-left font-bold text-emerald-600 whitespace-nowrap bg-emerald-50">Consumo Total (kg/día)</th>
                <th className="px-3 py-3 text-left font-bold text-emerald-600 whitespace-nowrap bg-emerald-50">Costo Diario ($)</th>
                <th className="px-3 py-3 text-left font-bold text-emerald-600 whitespace-nowrap bg-emerald-50">Costo Mensual ($)</th>
                <th className="px-3 py-3 text-left font-bold text-blue-600 whitespace-nowrap bg-blue-50">Gan. Diaria (kg)</th>
                <th className="px-3 py-3 text-left font-bold text-blue-600 whitespace-nowrap bg-blue-50">ICA</th>
                <th className="px-3 py-3 text-left font-bold text-blue-600 whitespace-nowrap bg-blue-50">Eficiencia</th>
                <th className="px-3 py-3 text-left font-bold text-gray-500 whitespace-nowrap">Observaciones</th>
                <th className="px-3 py-3 text-left font-bold text-gray-500 whitespace-nowrap">–</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredRows.map((row, idx) => {
                const c = calcRow(row);
                return (
                  <tr key={row.id} className="hover:bg-gray-50/80 transition-colors">
                    <td className="px-3 py-2 font-bold text-gray-400">{idx + 1}</td>

                    {/* Sector */}
                    <td className="px-3 py-2">
                      <select
                        value={row.sector}
                        onChange={e => updateRow(row.id, 'sector', e.target.value as Sector)}
                        className="w-28 px-2 py-1.5 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-200 text-xs"
                      >
                        {SECTORES.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </td>

                    {/* Tipo Ganado */}
                    <td className="px-3 py-2">
                      <select
                        value={row.tipoGanado}
                        onChange={e => updateRow(row.id, 'tipoGanado', e.target.value)}
                        className="w-28 px-2 py-1.5 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-200 text-xs"
                      >
                        {TIPOS_GANADO[row.sector].map(t => <option key={t} value={t}>{t}</option>)}
                      </select>
                    </td>

                    {/* Raza libre */}
                    <td className="px-3 py-2">
                      <input
                        value={row.raza}
                        onChange={e => updateRow(row.id, 'raza', e.target.value)}
                        placeholder="Opcional"
                        className="w-24 px-2 py-1.5 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-emerald-500 text-xs"
                      />
                    </td>

                    {/* Número campos */}
                    {([
                      { field: 'cantidad' as const, placeholder: '0', w: 'w-16' },
                      { field: 'pesoProm' as const, placeholder: 'kg', w: 'w-16' },
                      { field: 'edadMeses' as const, placeholder: 'meses', w: 'w-16' },
                      { field: 'consumoAlimento' as const, placeholder: 'auto', w: 'w-20' },
                      { field: 'costoAlimentoDia' as const, placeholder: '$', w: 'w-20' },
                      { field: 'costoOtros' as const, placeholder: '$', w: 'w-20' },
                    ] as const).map(({ field, placeholder, w }) => (
                      <td key={field} className="px-3 py-2">
                        <input
                          type="number"
                          min="0"
                          value={(row as GanadoRow)[field]}
                          onChange={e => updateRow(row.id, field, e.target.value)}
                          placeholder={placeholder}
                          className={`${w} px-2 py-1.5 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-emerald-500 text-xs`}
                        />
                      </td>
                    ))}

                    {/* Calculated cells */}
                    <td className="px-3 py-2 bg-emerald-50/50">
                      <span className="font-bold text-emerald-700">{c.consumoTotal > 0 ? c.consumoTotal : '—'}</span>
                    </td>
                    <td className="px-3 py-2 bg-emerald-50/50">
                      <span className="font-bold text-emerald-700">{c.costoTotal > 0 ? `$${c.costoTotal.toLocaleString('es-CO')}` : '—'}</span>
                    </td>
                    <td className="px-3 py-2 bg-emerald-50/50">
                      <span className="font-bold text-emerald-700">{c.costoMensual > 0 ? `$${c.costoMensual.toLocaleString('es-CO')}` : '—'}</span>
                    </td>
                    <td className="px-3 py-2 bg-blue-50/50">
                      <span className="font-bold text-blue-700">{safeNum(row.cantidad) > 0 ? `+${c.gananciaDiaria}` : '—'}</span>
                    </td>
                    <td className="px-3 py-2 bg-blue-50/50">
                      <span className="font-bold text-blue-700">{safeNum(row.cantidad) > 0 ? c.icaReal : '—'}</span>
                    </td>
                    <td className="px-3 py-2 bg-blue-50/50">
                      {safeNum(row.cantidad) > 0 ? (
                        <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${eficienciaColor[c.eficiencia]}`}>
                          {c.eficiencia}
                        </span>
                      ) : <span className="text-gray-300">—</span>}
                    </td>

                    {/* Observaciones */}
                    <td className="px-3 py-2">
                      <input
                        value={row.observaciones}
                        onChange={e => updateRow(row.id, 'observaciones', e.target.value)}
                        placeholder="Notas..."
                        className="w-32 px-2 py-1.5 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-emerald-500 text-xs"
                      />
                    </td>

                    {/* Delete */}
                    <td className="px-3 py-2">
                      <button
                        onClick={() => removeRow(row.id)}
                        className="p-1.5 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>

            {/* Totals row */}
            <tfoot>
              <tr className="bg-gradient-to-r from-emerald-50 to-teal-50 border-t-2 border-emerald-200 font-black text-emerald-800">
                <td colSpan={10} className="px-3 py-3 text-sm font-bold">TOTALES</td>
                <td className="px-3 py-3 text-sm">{totalConsumo.toFixed(1)} kg</td>
                <td className="px-3 py-3 text-sm">${totalCostoDiario.toLocaleString('es-CO', { minimumFractionDigits: 2 })}</td>
                <td className="px-3 py-3 text-sm">${totalCostoMensual.toLocaleString('es-CO', { minimumFractionDigits: 0 })}</td>
                <td className="px-3 py-3 text-sm">{totalAnimales} cab.</td>
                <td colSpan={4} className="px-3 py-3 text-sm text-emerald-600">+{totalBiomasaSemanal.toFixed(1)} kg/sem</td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="px-6 py-3 bg-gray-50 border-t border-gray-100 flex justify-between items-center">
          <button onClick={addRow} className="flex items-center gap-2 text-emerald-600 hover:text-emerald-800 text-sm font-medium">
            <Plus size={16} /> Agregar fila
          </button>
          <span className="text-xs text-gray-400">{rows.length} lote(s) registrado(s)</span>
        </div>
      </div>

      {/* Info Card */}
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5">
        <div className="flex items-start gap-3">
          <AlertTriangle size={18} className="text-amber-600 mt-0.5 shrink-0" />
          <div className="text-sm text-amber-800 space-y-1">
            <p className="font-bold">Notas técnicas sobre los cálculos:</p>
            <ul className="list-disc list-inside space-y-0.5 opacity-80 text-xs">
              <li>El consumo de alimento se calcula automáticamente si el campo está vacío (usando % del peso vivo por especie).</li>
              <li>La ganancia de peso usa valores técnicos reales: Bovino 0.8 kg/día, Ovino 0.15 kg/día, Equino 0.3 kg/día, Avícola 0.078 kg/día, Piscicultura 0.05 kg/día.</li>
              <li>El ICA (Índice de Conversión Alimenticia) refleja kg de alimento necesarios por kg de peso ganado.</li>
              <li>Costos expresados en la moneda local. Todos los cálculos son por lote completo.</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Referencia rápida */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {SECTORES.map(sector => (
          <div key={sector} className="bg-white rounded-xl border border-gray-100 p-4">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xl">{sector === 'Bovino' ? '🐄' : sector === 'Ovino' ? '🐑' : sector === 'Equino' ? '🐎' : sector === 'Avícola' ? '🐔' : '🐟'}</span>
              <h4 className="font-bold text-sm text-gray-700">{sector}</h4>
            </div>
            <div className="space-y-1 text-xs text-gray-500">
              <div className="flex justify-between"><span>ICA referencia:</span><span className="font-semibold text-gray-700">{ICA[sector]}</span></div>
              <div className="flex justify-between"><span>Ganancia/día:</span><span className="font-semibold text-gray-700">{GANANCIA_DIARIA[sector]} kg</span></div>
              <div className="flex justify-between"><span>Consumo (% PV):</span><span className="font-semibold text-gray-700">{(CONSUMO_PV[sector] * 100).toFixed(1)}%</span></div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default GanadoContent;
