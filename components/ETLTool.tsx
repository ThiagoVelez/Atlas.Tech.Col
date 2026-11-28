import React, { useState, useRef } from 'react';
import { X, Upload, Download, BarChart3, TrendingUp, Filter, Trash2, Edit, ArrowUpDown, Sparkles, Loader2 } from 'lucide-react';
import { BarChart, Bar, LineChart, Line, ScatterChart, Scatter, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { DataRow, TransformationHistory, ChartConfig, ColumnStats } from '../types/etl';
import {
  detectFileType,
  parseCSV,
  parseExcel,
  parseJSON,
  removeDuplicates,
  handleNulls,
  renameColumn,
  filterData,
  sortData,
  selectColumns,
  calculateStats,
  exportToCSV,
  exportToExcel,
  exportToJSON
} from '../utils/etlHelpers';

interface ETLToolProps {
  isOpen: boolean;
  onClose: () => void;
  onModalStateChange?: (hasActiveModal: boolean) => void;
}

const ETLTool: React.FC<ETLToolProps> = ({ isOpen, onClose, onModalStateChange }) => {
  const [originalData, setOriginalData] = useState<DataRow[]>([]);
  const [transformedData, setTransformedData] = useState<DataRow[]>([]);
  const [fileName, setFileName] = useState<string>('');
  const [history, setHistory] = useState<TransformationHistory[]>([]);
  const [activeTab, setActiveTab] = useState<'data' | 'transform' | 'visualize' | 'export'>('data');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showInstructions, setShowInstructions] = useState(false);
  
  // Transform states
  const [nullStrategy, setNullStrategy] = useState<'drop' | 'fillMean' | 'fillMedian' | 'fillMode' | 'fillCustom'>('drop');
  const [customNullValue, setCustomNullValue] = useState('');
  const [filterColumn, setFilterColumn] = useState('');
  const [filterOperator, setFilterOperator] = useState<'==' | '!=' | '>' | '<' | '>=' | '<=' | 'contains'>('==');
  const [filterValue, setFilterValue] = useState('');
  const [renameOldColumn, setRenameOldColumn] = useState('');
  const [renameNewColumn, setRenameNewColumn] = useState('');
  const [sortColumn, setSortColumn] = useState('');
  const [sortAscending, setSortAscending] = useState(true);
  
  // Chart states
  const [chartType, setChartType] = useState<'bar' | 'line' | 'scatter' | 'area'>('bar');
  const [chartXAxis, setChartXAxis] = useState('');
  const [chartYAxis, setChartYAxis] = useState('');
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const columns = transformedData.length > 0 ? Object.keys(transformedData[0]) : [];
  const stats = transformedData.length > 0 ? calculateStats(transformedData) : [];

  // AI State
  const [aiLoading, setAiLoading] = useState(false);
  const [aiRecommendation, setAiRecommendation] = useState<string | null>(null);

  const handleAIRecommendation = () => {
    if (transformedData.length === 0) return;
    setAiLoading(true);
    setAiRecommendation(null);

    const tips: string[] = [];
    
    // Inspección de valores nulos
    const colsWithNulls = stats.filter(s => s.nullCount > 0);
    if (colsWithNulls.length > 0) {
      colsWithNulls.forEach(c => {
        tips.push(`La columna "${c.column}" tiene ${c.nullCount} valores nulos (${c.nullPercentage.toFixed(1)}%). Se sugiere rellenar con la media o eliminar registros.`);
      });
    } else {
      tips.push('Integridad de datos óptima: No se detectaron valores nulos en el dataset.');
    }

    // Inspección de unicidad y llaves candidatas
    const potentialKeys = stats.filter(s => s.uniqueCount === transformedData.length);
    if (potentialKeys.length > 0) {
      tips.push(`La columna "${potentialKeys[0].column}" posee 100% de valores únicos y califica como llave primaria / identificador único.`);
    }

    // Sugerencias de tipado
    stats.forEach(s => {
      if (s.type === 'string') {
        const sampleValues = transformedData.slice(0, 10).map(r => String(r[s.column] || ''));
        const allNumbers = sampleValues.length > 0 && sampleValues.every(v => v !== '' && !isNaN(Number(v)));
        if (allNumbers) {
          tips.push(`La columna de texto "${s.column}" contiene valores numéricos detectados. Se recomienda convertirla a tipo numérico.`);
        }
      }
    });

    // Sugerencia de análisis numérico
    const numericCols = stats.filter(s => s.type === 'number');
    if (numericCols.length >= 2) {
      tips.push(`Análisis multivariable disponible: Puedes graficar dispersión o correlación entre "${numericCols[0].column}" y "${numericCols[1].column}".`);
    }

    const report = `**Diagnóstico de Calidad de Datos:**\n\n` + tips.map(t => `- ${t}`).join('\n');

    setTimeout(() => {
      setAiRecommendation(report);
      setAiLoading(false);
    }, 200);
  };

  // Block body scroll when modal is open
  React.useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      onModalStateChange?.(true);
    } else {
      document.body.style.overflow = 'unset';
      onModalStateChange?.(false);
    }
    return () => {
      document.body.style.overflow = 'unset';
      onModalStateChange?.(false);
    };
  }, [isOpen, onModalStateChange]);

  // ============================================================================
  // CARGA DE ARCHIVOS
  // ============================================================================

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setError(null);

    try {
      const fileType = detectFileType(file.name);
      let data: DataRow[] = [];

      if (fileType === 'csv') {
        data = await parseCSV(file);
      } else if (fileType === 'excel') {
        data = await parseExcel(file);
      } else if (fileType === 'json') {
        data = await parseJSON(file);
      } else {
        throw new Error('Formato de archivo no soportado. Use CSV, Excel o JSON.');
      }

      if (data.length === 0) {
        throw new Error('El archivo está vacío o no contiene datos válidos.');
      }

      setOriginalData(data);
      setTransformedData(data);
      setFileName(file.name);
      setHistory([]);
      setActiveTab('data');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar el archivo');
    } finally {
      setLoading(false);
    }
  };

  // ============================================================================
  // TRANSFORMACIONES
  // ============================================================================

  const addToHistory = (type: string, description: string) => {
    setHistory([...history, { type, description, timestamp: new Date() }]);
  };

  const handleRemoveDuplicates = () => {
    const cleaned = removeDuplicates(transformedData);
    const removed = transformedData.length - cleaned.length;
    setTransformedData(cleaned);
    addToHistory('Eliminar duplicados', `${removed} filas duplicadas eliminadas`);
  };

  const handleNullValues = () => {
    const cleaned = handleNulls(
      transformedData,
      nullStrategy,
      undefined,
      nullStrategy === 'fillCustom' ? customNullValue : undefined
    );
    setTransformedData(cleaned);
    addToHistory('Manejo de nulos', `Estrategia: ${nullStrategy}`);
  };

  const handleRenameColumn = () => {
    if (!renameOldColumn || !renameNewColumn) {
      setError('Debe especificar ambos nombres de columna');
      return;
    }
    const renamed = renameColumn(transformedData, renameOldColumn, renameNewColumn);
    setTransformedData(renamed);
    addToHistory('Renombrar columna', `"${renameOldColumn}" → "${renameNewColumn}"`);
    setRenameOldColumn('');
    setRenameNewColumn('');
  };

  const handleFilter = () => {
    if (!filterColumn || !filterValue) {
      setError('Debe especificar columna y valor');
      return;
    }
    const filtered = filterData(transformedData, filterColumn, filterOperator, filterValue);
    setTransformedData(filtered);
    addToHistory('Filtrar datos', `${filterColumn} ${filterOperator} ${filterValue} (${filtered.length} filas)`);
  };

  const handleSort = () => {
    if (!sortColumn) {
      setError('Debe especificar una columna');
      return;
    }
    const sorted = sortData(transformedData, sortColumn, sortAscending);
    setTransformedData(sorted);
    addToHistory('Ordenar datos', `Por ${sortColumn} (${sortAscending ? 'ascendente' : 'descendente'})`);
  };

  const handleReset = () => {
    setTransformedData(originalData);
    setHistory([]);
    addToHistory('Reset', 'Datos restaurados al estado original');
  };

  // ============================================================================
  // EXPORTACIÓN
  // ============================================================================

  const handleExport = (format: 'csv' | 'excel' | 'json') => {
    const baseName = fileName.split('.')[0] || 'data';
    
    if (format === 'csv') {
      exportToCSV(transformedData, `${baseName}_procesado.csv`);
    } else if (format === 'excel') {
      exportToExcel(transformedData, `${baseName}_procesado.xlsx`);
    } else if (format === 'json') {
      exportToJSON(transformedData, `${baseName}_procesado.json`);
    }
    
    addToHistory('Exportar', `Datos exportados a ${format.toUpperCase()}`);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-start justify-center p-0 sm:p-6 overflow-y-auto">
      <div className="bg-white sm:rounded-3xl shadow-2xl max-w-7xl w-full h-[100dvh] sm:h-[75vh] sm:max-h-[95vh] flex flex-col sm:my-auto">
        {/* Header - Fixed */}
        <div className="flex-shrink-0 bg-white border-b border-gray-200 px-4 sm:px-8 py-4 sm:py-6 flex justify-between items-center sm:rounded-t-3xl">
          <div>
            <h2 className="text-xl sm:text-3xl font-black text-gray-900">Herramienta ETL de Datos</h2>
            <p className="text-xs sm:text-sm text-gray-600 mt-1">Carga, transforma y visualiza tus datos</p>
          </div>
          <div className="flex gap-2 items-center">
            <button
              onClick={() => setShowInstructions(true)}
              className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-primary hover:bg-primary/90 flex items-center justify-center transition-colors flex-shrink-0"
              title="Instrucciones"
            >
              <span className="material-icons text-black text-lg sm:text-xl">help_outline</span>
            </button>
            <button
              onClick={onClose}
              className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors flex-shrink-0"
            >
              <X className="w-5 h-5 sm:w-6 sm:h-6 text-gray-700" />
            </button>
          </div>
        </div>

        {/* Content - Scrollable */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8">
          {/* File Upload Section */}
          {transformedData.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16">
              <div className="text-center max-w-2xl">
                <Upload className="w-20 h-20 text-primary mx-auto mb-6" />
                <h3 className="text-2xl font-bold text-gray-900 mb-4">
                  Comienza cargando tus datos
                </h3>
                <p className="text-gray-600 mb-8">
                  Soportamos archivos CSV, Excel (.xlsx, .xls) y JSON. Arrastra y suelta o haz clic para seleccionar.
                </p>
                
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.xlsx,.xls,.json"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={loading}
                  className="bg-primary text-white px-8 py-4 rounded-xl font-semibold hover:bg-primary/90 transition-all transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? 'Cargando...' : 'Seleccionar Archivo'}
                </button>

                {error && (
                  <div className="mt-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                    {error}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <>
              {/* Tabs */}
              <div className="grid grid-cols-4 sm:flex gap-1 sm:gap-2 mb-6 border-b border-gray-200" role="tablist">
                {[
                  { id: 'data', label: 'Datos', icon: BarChart3 },
                  { id: 'transform', label: 'Transformar', icon: Filter },
                  { id: 'visualize', label: 'Visualizar', icon: TrendingUp },
                  { id: 'export', label: 'Exportar', icon: Download }
                ].map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 px-1 sm:px-6 py-2.5 sm:py-3 text-[11px] sm:text-base font-semibold whitespace-nowrap transition-all ${
                      activeTab === tab.id
                        ? 'text-primary border-b-2 border-primary'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    <tab.icon className="w-4 h-4 sm:w-5 sm:h-5" />
                    {tab.label}
                  </button>
                ))}
              </div>

              {error && (
                <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex justify-between items-center">
                  <span>{error}</span>
                  <button onClick={() => setError(null)} className="text-red-900 hover:text-red-700">
                    <X className="w-5 h-5" />
                  </button>
                </div>
              )}

              {/* Tab Content */}
              {activeTab === 'data' && (
                <div className="space-y-6">
                  {/* Stats */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
                    <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-xl">
                      <p className="text-sm text-blue-600 font-semibold">Filas</p>
                      <p className="text-3xl font-bold text-blue-900">{transformedData.length}</p>
                    </div>
                    <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-xl">
                      <p className="text-sm text-green-600 font-semibold">Columnas</p>
                      <p className="text-3xl font-bold text-green-900">{columns.length}</p>
                    </div>
                    <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-xl">
                      <p className="text-sm text-purple-600 font-semibold">Archivo</p>
                      <p className="text-lg font-bold text-purple-900 truncate">{fileName}</p>
                    </div>
                    <div className="bg-gradient-to-br from-orange-50 to-orange-100 p-4 rounded-xl">
                      <p className="text-sm text-orange-600 font-semibold truncate">Transformaciones</p>
                      <p className="text-3xl font-bold text-orange-900">{history.length}</p>
                    </div>
                  </div>

                  {/* Data Table */}
                  <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-gray-50">
                          <tr>
                            {columns.map(col => (
                              <th key={col} className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">
                                {col}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {transformedData.slice(0, 10).map((row, idx) => (
                            <tr key={idx} className="hover:bg-gray-50">
                              {columns.map(col => (
                                <td key={col} className="px-4 py-3 text-sm text-gray-900 border-b">
                                  {String(row[col] ?? '')}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {transformedData.length > 10 && (
                      <div className="bg-gray-50 px-4 py-3 text-sm text-gray-600 text-center">
                        Mostrando 10 de {transformedData.length} filas
                      </div>
                    )}
                  </div>

                  {/* Column Stats */}
                  <div>
                    <h3 className="text-xl font-bold text-gray-900 mb-4">Estadísticas por Columna</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {stats.map(stat => (
                        <div key={stat.column} className="bg-gray-50 p-4 rounded-xl border border-gray-200">
                          <h4 className="font-bold text-gray-900 mb-2">{stat.column}</h4>
                          <div className="space-y-1 text-sm">
                            <p className="text-gray-600">Tipo: <span className="font-semibold text-gray-900">{stat.type}</span></p>
                            <p className="text-gray-600">Únicos: <span className="font-semibold text-gray-900">{stat.uniqueCount}</span></p>
                            <p className="text-gray-600">Nulos: <span className="font-semibold text-gray-900">{stat.nullCount} ({stat.nullPercentage.toFixed(1)}%)</span></p>
                            {stat.mean !== undefined && (
                              <>
                                <p className="text-gray-600">Media: <span className="font-semibold text-gray-900">{stat.mean.toFixed(2)}</span></p>
                                <p className="text-gray-600">Min/Max: <span className="font-semibold text-gray-900">{stat.min}/{stat.max}</span></p>
                              </>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'transform' && (
                <div className="space-y-6">
                  {/* Transformations Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Remove Duplicates */}
                    <div className="bg-gray-50 p-6 rounded-xl border border-gray-200">
                      <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                        <Trash2 className="w-5 h-5 text-red-500" />
                        Eliminar Duplicados
                      </h3>
                      <button
                        onClick={handleRemoveDuplicates}
                        className="w-full bg-red-500 text-white px-4 py-2 rounded-lg font-semibold hover:bg-red-600 transition-colors"
                      >
                        Eliminar Duplicados
                      </button>
                    </div>

                    {/* Handle Nulls */}
                    <div className="bg-gray-50 p-6 rounded-xl border border-gray-200">
                      <h3 className="text-lg font-bold text-gray-900 mb-4">Manejar Valores Nulos</h3>
                      <select
                        value={nullStrategy}
                        onChange={(e) => setNullStrategy(e.target.value as any)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg mb-3"
                      >
                        <option value="drop">Eliminar filas</option>
                        <option value="fillMean">Rellenar con media</option>
                        <option value="fillMedian">Rellenar con mediana</option>
                        <option value="fillMode">Rellenar con moda</option>
                        <option value="fillCustom">Valor personalizado</option>
                      </select>
                      {nullStrategy === 'fillCustom' && (
                        <input
                          type="text"
                          value={customNullValue}
                          onChange={(e) => setCustomNullValue(e.target.value)}
                          placeholder="Valor de relleno"
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg mb-3"
                        />
                      )}
                      <button
                        onClick={handleNullValues}
                        className="w-full bg-blue-500 text-white px-4 py-2 rounded-lg font-semibold hover:bg-blue-600 transition-colors"
                      >
                        Aplicar
                      </button>
                    </div>

                    {/* Rename Column */}
                    <div className="bg-gray-50 p-6 rounded-xl border border-gray-200">
                      <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                        <Edit className="w-5 h-5 text-purple-500" />
                        Renombrar Columna
                      </h3>
                      <select
                        value={renameOldColumn}
                        onChange={(e) => setRenameOldColumn(e.target.value)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg mb-3"
                      >
                        <option value="">Seleccionar columna</option>
                        {columns.map(col => (
                          <option key={col} value={col}>{col}</option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={renameNewColumn}
                        onChange={(e) => setRenameNewColumn(e.target.value)}
                        placeholder="Nuevo nombre"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg mb-3"
                      />
                      <button
                        onClick={handleRenameColumn}
                        className="w-full bg-purple-500 text-white px-4 py-2 rounded-lg font-semibold hover:bg-purple-600 transition-colors"
                      >
                        Renombrar
                      </button>
                    </div>

                    {/* Filter Data */}
                    <div className="bg-gray-50 p-6 rounded-xl border border-gray-200">
                      <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                        <Filter className="w-5 h-5 text-green-500" />
                        Filtrar Datos
                      </h3>
                      <select
                        value={filterColumn}
                        onChange={(e) => setFilterColumn(e.target.value)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg mb-3"
                      >
                        <option value="">Seleccionar columna</option>
                        {columns.map(col => (
                          <option key={col} value={col}>{col}</option>
                        ))}
                      </select>
                      <select
                        value={filterOperator}
                        onChange={(e) => setFilterOperator(e.target.value as any)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg mb-3"
                      >
                        <option value="==">Igual a (==)</option>
                        <option value="!=">Diferente de (!=)</option>
                        <option value=">">Mayor que (&gt;)</option>
                        <option value="<">Menor que (&lt;)</option>
                        <option value=">=">Mayor o igual (≥)</option>
                        <option value="<=">Menor o igual (≤)</option>
                        <option value="contains">Contiene</option>
                      </select>
                      <input
                        type="text"
                        value={filterValue}
                        onChange={(e) => setFilterValue(e.target.value)}
                        placeholder="Valor"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg mb-3"
                      />
                      <button
                        onClick={handleFilter}
                        className="w-full bg-green-500 text-white px-4 py-2 rounded-lg font-semibold hover:bg-green-600 transition-colors"
                      >
                        Filtrar
                      </button>
                    </div>

                    {/* Sort Data */}
                    <div className="bg-gray-50 p-6 rounded-xl border border-gray-200">
                      <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                        <ArrowUpDown className="w-5 h-5 text-orange-500" />
                        Ordenar Datos
                      </h3>
                      <select
                        value={sortColumn}
                        onChange={(e) => setSortColumn(e.target.value)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg mb-3"
                      >
                        <option value="">Seleccionar columna</option>
                        {columns.map(col => (
                          <option key={col} value={col}>{col}</option>
                        ))}
                      </select>
                      <select
                        value={sortAscending ? 'asc' : 'desc'}
                        onChange={(e) => setSortAscending(e.target.value === 'asc')}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg mb-3"
                      >
                        <option value="asc">Ascendente</option>
                        <option value="desc">Descendente</option>
                      </select>
                      <button
                        onClick={handleSort}
                        className="w-full bg-orange-500 text-white px-4 py-2 rounded-lg font-semibold hover:bg-orange-600 transition-colors"
                      >
                        Ordenar
                      </button>
                    </div>

                    {/* Reset */}
                    <div className="bg-gray-50 p-6 rounded-xl border border-gray-200">
                      <h3 className="text-lg font-bold text-gray-900 mb-4">Resetear Transformaciones</h3>
                      <p className="text-sm text-gray-600 mb-4">
                        Restaurar los datos al estado original
                      </p>
                      <button
                        onClick={handleReset}
                        className="w-full bg-gray-700 text-white px-4 py-2 rounded-lg font-semibold hover:bg-gray-800 transition-colors"
                      >
                        Resetear Todo
                      </button>
                    </div>

                    {/* Asistente IA */}
                    <div className="bg-gradient-to-br from-emerald-50 to-teal-50 p-6 rounded-xl border border-emerald-200 col-span-1 md:col-span-2">
                      <h3 className="text-lg font-bold text-emerald-900 mb-2 flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-emerald-600" />
                        Auditoría Automática de Calidad
                      </h3>
                      <p className="text-sm text-emerald-700 mb-4">
                        Evalúa automáticamente la integridad del dataset: detección de nulos, consistencia de tipos y sugerencias de transformación.
                      </p>
                      <button
                        onClick={handleAIRecommendation}
                        disabled={aiLoading}
                        className="w-full bg-emerald-600 text-white px-4 py-3 rounded-lg font-bold hover:bg-emerald-700 transition-colors shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
                      >
                        {aiLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
                        {aiLoading ? 'Auditando dataset...' : 'Ejecutar Diagnóstico de Datos'}
                      </button>
                      
                      {aiRecommendation && (
                        <div className="mt-4 bg-white/80 rounded-lg p-4 border border-emerald-200 text-sm text-emerald-900 shadow-sm prose prose-emerald prose-sm max-w-none [&>ul]:pl-4 [&>ul]:list-disc [&>ul]:my-2 [&>p]:my-2">
                          {aiRecommendation.split('\n').map((line, i) => (
                            <p key={i} className={line.startsWith('- ') || line.startsWith('* ') ? 'pl-4 relative before:content-["•"] before:absolute before:left-0 before:text-emerald-600 my-1' : ''}>
                              {line.replace(/^[-*]\s*/, '')}
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* History */}
                  {history.length > 0 && (
                    <div className="bg-white border border-gray-200 rounded-xl p-6">
                      <h3 className="text-lg font-bold text-gray-900 mb-4">Historial de Transformaciones</h3>
                      <div className="space-y-2">
                        {history.map((item, idx) => (
                          <div key={idx} className="flex items-start gap-3 text-sm">
                            <span className="bg-primary text-white w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 font-bold">
                              {idx + 1}
                            </span>
                            <div>
                              <p className="font-semibold text-gray-900">{item.type}</p>
                              <p className="text-gray-600">{item.description}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'visualize' && (
                <div className="space-y-6">
                  {/* Info Note */}
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <div className="flex items-start gap-3">
                      <TrendingUp className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                      <div className="text-sm text-blue-900">
                        <p className="font-semibold mb-1">💡 Consejos para gráficos:</p>
                        <ul className="list-disc list-inside space-y-1 text-blue-800">
                          <li><strong>Barras/Líneas/Área:</strong> Eje Y debe ser numérico (ej: VALOR). Eje X puede ser texto o fechas.</li>
                          <li><strong>Dispersión:</strong> Ambos ejes deben ser numéricos.</li>
                          <li>Los valores con formato de moneda ($1,234.56) se convierten automáticamente.</li>
                        </ul>
                      </div>
                    </div>
                  </div>

                  {/* Chart Config */}
                  <div className="bg-gray-50 p-4 sm:p-6 rounded-xl border border-gray-200">
                    <h3 className="text-base sm:text-lg font-bold text-gray-900 mb-4">Configuración del Gráfico</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-2">Tipo de Gráfico</label>
                        <select
                          value={chartType}
                          onChange={(e) => setChartType(e.target.value as any)}
                          className="w-full px-3 sm:px-4 py-2 text-sm sm:text-base border border-gray-300 rounded-lg"
                        >
                          <option value="bar">Barras</option>
                          <option value="line">Líneas</option>
                          <option value="scatter">Dispersión</option>
                          <option value="area">Área</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-2">Eje X</label>
                        <select
                          value={chartXAxis}
                          onChange={(e) => setChartXAxis(e.target.value)}
                          className="w-full px-3 sm:px-4 py-2 text-sm sm:text-base border border-gray-300 rounded-lg"
                        >
                          <option value="">Seleccionar</option>
                          {columns.map(col => (
                            <option key={col} value={col}>{col}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-2">Eje Y (Numérico)</label>
                        <select
                          value={chartYAxis}
                          onChange={(e) => setChartYAxis(e.target.value)}
                          className="w-full px-3 sm:px-4 py-2 text-sm sm:text-base border border-gray-300 rounded-lg"
                        >
                          <option value="">Seleccionar</option>
                          {columns.map(col => (
                            <option key={col} value={col}>{col}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Chart Display */}
                  {chartXAxis && chartYAxis ? (
                    <div className="bg-white border border-gray-200 rounded-xl p-6">
                      <h3 className="text-lg font-bold text-gray-900 mb-4">
                        {chartYAxis} vs {chartXAxis}
                      </h3>
                      {(() => {
                        // Prepare data for charting - convert to numbers where possible
                        const chartData = transformedData.slice(0, 50).map(row => {
                          const newRow: any = { ...row };
                          
                          // Helper function to clean and convert to number
                          const cleanNumber = (value: any): number | null => {
                            if (value === null || value === undefined || value === '') return null;
                            
                            // If already a number, return it
                            if (typeof value === 'number') return value;
                            
                            // Convert to string and clean
                            let cleaned = String(value)
                              .replace(/[$€£¥]/g, '') // Remove currency symbols
                              .replace(/,/g, '')       // Remove commas
                              .replace(/\s/g, '')      // Remove spaces
                              .trim();
                            
                            const num = Number(cleaned);
                            return isNaN(num) ? null : num;
                          };
                          
                          // Try to convert Y axis to number
                          const yValue = cleanNumber(row[chartYAxis]);
                          if (yValue !== null) {
                            newRow[chartYAxis] = yValue;
                          }
                          
                          // For scatter chart, also convert X axis
                          if (chartType === 'scatter') {
                            const xValue = cleanNumber(row[chartXAxis]);
                            if (xValue !== null) {
                              newRow[chartXAxis] = xValue;
                            }
                          }
                          
                          return newRow;
                        }).filter(row => {
                          // Filter out rows where Y value is not a valid number
                          const yVal = row[chartYAxis];
                          return typeof yVal === 'number' && !isNaN(yVal);
                        });

                        if (chartData.length === 0) {
                          return (
                            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-center">
                              <p className="text-yellow-800 font-semibold">⚠️ No hay datos numéricos válidos para graficar</p>
                              <p className="text-yellow-700 text-sm mt-2">
                                La columna "{chartYAxis}" no contiene valores numéricos. 
                                Por favor selecciona una columna con números.
                              </p>
                            </div>
                          );
                        }

                        return (
                          <>
                            <ResponsiveContainer width="100%" height={400}>
                              {chartType === 'bar' && (
                                <BarChart data={chartData}>
                                  <CartesianGrid strokeDasharray="3 3" />
                                  <XAxis dataKey={chartXAxis} angle={-45} textAnchor="end" height={80} />
                                  <YAxis />
                                  <Tooltip />
                                  <Legend />
                                  <Bar dataKey={chartYAxis} fill="#10b981" />
                                </BarChart>
                              )}
                              {chartType === 'line' && (
                                <LineChart data={chartData}>
                                  <CartesianGrid strokeDasharray="3 3" />
                                  <XAxis dataKey={chartXAxis} angle={-45} textAnchor="end" height={80} />
                                  <YAxis />
                                  <Tooltip />
                                  <Legend />
                                  <Line type="monotone" dataKey={chartYAxis} stroke="#10b981" strokeWidth={2} />
                                </LineChart>
                              )}
                              {chartType === 'scatter' && (
                                <ScatterChart>
                                  <CartesianGrid strokeDasharray="3 3" />
                                  <XAxis type="number" dataKey={chartXAxis} name={chartXAxis} />
                                  <YAxis type="number" dataKey={chartYAxis} name={chartYAxis} />
                                  <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                                  <Legend />
                                  <Scatter name={chartYAxis} data={chartData} fill="#10b981" />
                                </ScatterChart>
                              )}
                              {chartType === 'area' && (
                                <AreaChart data={chartData}>
                                  <CartesianGrid strokeDasharray="3 3" />
                                  <XAxis dataKey={chartXAxis} angle={-45} textAnchor="end" height={80} />
                                  <YAxis />
                                  <Tooltip />
                                  <Legend />
                                  <Area type="monotone" dataKey={chartYAxis} fill="#10b981" stroke="#10b981" />
                                </AreaChart>
                              )}
                            </ResponsiveContainer>
                            <p className="text-sm text-gray-600 mt-4 text-center">
                              Mostrando {chartData.length} registros con datos válidos
                            </p>
                          </>
                        );
                      })()}
                    </div>
                  ) : (
                    <div className="bg-gray-50 border-2 border-dashed border-gray-300 rounded-xl p-12 text-center">
                      <TrendingUp className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                      <p className="text-gray-600">Selecciona los ejes X e Y para generar el gráfico</p>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'export' && (
                <div className="space-y-6">
                  <div className="bg-gradient-to-br from-primary/10 to-primary/5 p-8 rounded-xl border border-primary/20">
                    <h3 className="text-2xl font-bold text-gray-900 mb-2">Exportar Datos Procesados</h3>
                    <p className="text-gray-600 mb-6">
                      Descarga tus datos transformados en el formato que prefieras
                    </p>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <button
                        onClick={() => handleExport('csv')}
                        className="bg-white border-2 border-primary text-primary px-6 py-4 rounded-xl font-semibold hover:bg-primary hover:text-white transition-all transform hover:scale-105 flex items-center justify-center gap-2"
                      >
                        <Download className="w-5 h-5" />
                        Exportar CSV
                      </button>
                      <button
                        onClick={() => handleExport('excel')}
                        className="bg-white border-2 border-green-500 text-green-600 px-6 py-4 rounded-xl font-semibold hover:bg-green-500 hover:text-white transition-all transform hover:scale-105 flex items-center justify-center gap-2"
                      >
                        <Download className="w-5 h-5" />
                        Exportar Excel
                      </button>
                      <button
                        onClick={() => handleExport('json')}
                        className="bg-white border-2 border-blue-500 text-blue-600 px-6 py-4 rounded-xl font-semibold hover:bg-blue-500 hover:text-white transition-all transform hover:scale-105 flex items-center justify-center gap-2"
                      >
                        <Download className="w-5 h-5" />
                        Exportar JSON
                      </button>
                    </div>
                  </div>

                  {/* Preview */}
                  <div className="bg-white border border-gray-200 rounded-xl p-6">
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Vista Previa de Exportación</h3>
                    <div className="bg-gray-50 p-4 rounded-lg">
                      <p className="text-sm text-gray-600 mb-2">
                        <span className="font-semibold">Archivo:</span> {fileName.split('.')[0]}_procesado
                      </p>
                      <p className="text-sm text-gray-600 mb-2">
                        <span className="font-semibold">Filas:</span> {transformedData.length}
                      </p>
                      <p className="text-sm text-gray-600">
                        <span className="font-semibold">Columnas:</span> {columns.length} ({columns.join(', ')})
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Instructions Modal */}
      {showInstructions && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[60] flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-gradient-to-r from-primary to-primary/80 text-black p-6 flex justify-between items-center rounded-t-2xl">
              <h3 className="text-2xl font-black">📚 Guía de Uso - Herramienta ETL</h3>
              <button
                onClick={() => setShowInstructions(false)}
                className="p-2 hover:bg-white/20 rounded-lg transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="p-6 space-y-6">
              {/* Paso 1 */}
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-5 rounded-xl border border-blue-200">
                <h4 className="text-lg font-bold text-blue-900 mb-3 flex items-center gap-2">
                  <span className="bg-blue-600 text-white w-7 h-7 rounded-full flex items-center justify-center text-sm">1</span>
                  Cargar Datos
                </h4>
                <ul className="space-y-2 text-sm text-blue-900 ml-9">
                  <li>• <strong>Formatos soportados:</strong> CSV, Excel (.xlsx, .xls), JSON</li>
                  <li>• Haz clic en "Seleccionar Archivo" o arrastra el archivo</li>
                  <li>• Los datos se cargarán automáticamente y verás una vista previa</li>
                </ul>
              </div>

              {/* Paso 2 */}
              <div className="bg-gradient-to-br from-green-50 to-green-100 p-5 rounded-xl border border-green-200">
                <h4 className="text-lg font-bold text-green-900 mb-3 flex items-center gap-2">
                  <span className="bg-green-600 text-white w-7 h-7 rounded-full flex items-center justify-center text-sm">2</span>
                  Explorar Datos (Tab: Datos)
                </h4>
                <ul className="space-y-2 text-sm text-green-900 ml-9">
                  <li>• Revisa las primeras 10 filas de tus datos</li>
                  <li>• Observa las estadísticas por columna (tipo, únicos, nulos)</li>
                  <li>• Identifica problemas como duplicados o valores faltantes</li>
                </ul>
              </div>

              {/* Paso 3 */}
              <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-5 rounded-xl border border-purple-200">
                <h4 className="text-lg font-bold text-purple-900 mb-3 flex items-center gap-2">
                  <span className="bg-purple-600 text-white w-7 h-7 rounded-full flex items-center justify-center text-sm">3</span>
                  Transformar Datos (Tab: Transformar)
                </h4>
                <div className="space-y-3 text-sm text-purple-900 ml-9">
                  <div>
                    <p className="font-semibold">Transformaciones disponibles:</p>
                    <ul className="mt-1 space-y-1">
                      <li>• <strong>Eliminar duplicados:</strong> Remueve filas idénticas</li>
                      <li>• <strong>Manejar nulos:</strong> Elimina o rellena valores vacíos (media, mediana, moda, personalizado)</li>
                      <li>• <strong>Renombrar columnas:</strong> Cambia nombres para mayor claridad</li>
                      <li>• <strong>Filtrar datos:</strong> Aplica condiciones (==, !=, &gt;, &lt;, &gt;=, &lt;=, contains)</li>
                      <li>• <strong>Ordenar:</strong> Organiza por columna (ascendente/descendente)</li>
                      <li>• <strong>Resetear:</strong> Vuelve a los datos originales</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Paso 4 */}
              <div className="bg-gradient-to-br from-orange-50 to-orange-100 p-5 rounded-xl border border-orange-200">
                <h4 className="text-lg font-bold text-orange-900 mb-3 flex items-center gap-2">
                  <span className="bg-orange-600 text-white w-7 h-7 rounded-full flex items-center justify-center text-sm">4</span>
                  Visualizar (Tab: Visualizar)
                </h4>
                <div className="space-y-3 text-sm text-orange-900 ml-9">
                  <div>
                    <p className="font-semibold mb-2">Tipos de gráficos:</p>
                    <ul className="space-y-2">
                      <li>
                        <strong>📊 Barras/Líneas/Área:</strong>
                        <ul className="ml-4 mt-1">
                          <li>- Eje Y: Debe ser numérico (ej: VALOR, Precio, Cantidad)</li>
                          <li>- Eje X: Puede ser texto o fechas (ej: Categoría, Fecha)</li>
                        </ul>
                      </li>
                      <li>
                        <strong>📈 Dispersión:</strong>
                        <ul className="ml-4 mt-1">
                          <li>- Ambos ejes deben ser numéricos</li>
                          <li>- Útil para correlaciones entre variables</li>
                        </ul>
                      </li>
                    </ul>
                  </div>
                  <div className="bg-orange-200/50 p-3 rounded-lg">
                    <p className="font-semibold">💡 Consejo:</p>
                    <p className="mt-1">Los valores con formato de moneda ($1,234.56) se convierten automáticamente a números.</p>
                  </div>
                </div>
              </div>

              {/* Paso 5 */}
              <div className="bg-gradient-to-br from-pink-50 to-pink-100 p-5 rounded-xl border border-pink-200">
                <h4 className="text-lg font-bold text-pink-900 mb-3 flex items-center gap-2">
                  <span className="bg-pink-600 text-white w-7 h-7 rounded-full flex items-center justify-center text-sm">5</span>
                  Exportar (Tab: Exportar)
                </h4>
                <ul className="space-y-2 text-sm text-pink-900 ml-9">
                  <li>• <strong>CSV:</strong> Compatible con Excel y otras herramientas</li>
                  <li>• <strong>Excel:</strong> Archivo .xlsx nativo</li>
                  <li>• <strong>JSON:</strong> Para integración con APIs</li>
                  <li>• El archivo incluye todas las transformaciones aplicadas</li>
                </ul>
              </div>

              {/* Ejemplo */}
              <div className="bg-gray-50 p-5 rounded-xl border-2 border-gray-300">
                <h4 className="text-lg font-bold text-gray-900 mb-3">📝 Ejemplo de Uso</h4>
                <div className="space-y-2 text-sm text-gray-700">
                  <p><strong>Escenario:</strong> Analizar ventas mensuales</p>
                  <ol className="list-decimal list-inside space-y-1 ml-2">
                    <li>Cargar archivo <code className="bg-gray-200 px-1 rounded">ventas.xlsx</code></li>
                    <li>Eliminar duplicados → 3 filas eliminadas</li>
                    <li>Rellenar nulos en "Precio" con media</li>
                    <li>Filtrar: Fecha &gt;= 2024-01-01</li>
                    <li>Crear gráfico de barras: Eje X = Mes, Eje Y = Ventas</li>
                    <li>Exportar a Excel como <code className="bg-gray-200 px-1 rounded">ventas_procesado.xlsx</code></li>
                  </ol>
                </div>
              </div>

              {/* Botón cerrar */}
              <button
                onClick={() => setShowInstructions(false)}
                className="w-full bg-primary text-black font-bold py-3 rounded-xl hover:bg-primary/90 transition-colors"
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

export default ETLTool;
