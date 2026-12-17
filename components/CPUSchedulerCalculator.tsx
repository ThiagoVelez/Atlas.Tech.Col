import React, { useState, useEffect, useRef } from 'react';
import { BarChart3, Calculator as IconCalculator, CircleHelp as IconCircleHelp, Download, Download as IconDownload, Hash, Info as IconInfo, Lightbulb as IconLightbulb, Minus as IconMinus, Plus as IconPlus, Sigma as IconSigma, Target, X as IconX } from 'lucide-react';
import * as XLSX from 'xlsx';
import html2canvas from 'html2canvas';

interface Process {
  id: string;
  arrivalTime: number | string;
  burstTime: number | string;
  priority: number | string;
}

interface GanttBlock {
  processId: string;
  start: number;
  end: number;
  color: string;
}

interface Results {
  processId: string;
  arrivalTime: number;
  burstTime: number;
  completionTime: number;
  turnaroundTime: number;
  waitingTime: number;
  responseTime: number;
}

const CPUSchedulerCalculator: React.FC<{ onClose: () => void; onModalStateChange?: (hasActiveModal: boolean) => void }> = ({ onClose, onModalStateChange }) => {
  const [processes, setProcesses] = useState<Process[]>([
    { id: 'P1', arrivalTime: '', burstTime: '', priority: '' },
    { id: 'P2', arrivalTime: '', burstTime: '', priority: '' },
    { id: 'P3', arrivalTime: '', burstTime: '', priority: '' },
  ]);
  const [algorithm, setAlgorithm] = useState<'FCFS' | 'SJF' | 'SRTF' | 'RR' | 'Priority'>('FCFS');
  const [quantum, setQuantum] = useState(2);
  const [processCount, setProcessCount] = useState(3);
  const [ganttChart, setGanttChart] = useState<GanttBlock[]>([]);
  const [results, setResults] = useState<Results[]>([]);
  const [showInstructions, setShowInstructions] = useState(false);

  const colors = ['#00d26a', '#065f46', '#34d399', '#111827', '#059669', '#6b7280', '#a7f3d0', '#047857'];

  const ganttChartRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    onModalStateChange?.(true);
    return () => onModalStateChange?.(false);
  }, []);

  // Notify parent when instructions modal state changes
  useEffect(() => {
    onModalStateChange?.(true); // Calculator is always open, but instructions might be open too
  }, [showInstructions]);

  const addProcess = () => {
    const newId = `P${processes.length + 1}`;
    setProcesses([...processes, { id: newId, arrivalTime: '', burstTime: '', priority: '' }]);
    setProcessCount(processes.length + 1);
  };

  const removeProcess = (index: number) => {
    setProcesses(processes.filter((_, i) => i !== index));
    setProcessCount(processes.length - 1);
  };

  const updateProcess = (index: number, field: keyof Process, value: string | number) => {
    const updated = [...processes];
    updated[index] = { ...updated[index], [field]: value };
    setProcesses(updated);
  };

  const handleProcessCountChange = (value: string) => {
    // Allow empty string for deletion
    if (value === '') {
      setProcessCount(1);
      setProcesses([{ id: 'P1', arrivalTime: '', burstTime: '', priority: '' }]);
      return;
    }
    
    const newCount = Number(value);
    if (isNaN(newCount) || newCount < 1) return;
    
    setProcessCount(newCount);
    
    if (newCount > processes.length) {
      // Add new processes
      const newProcesses = [...processes];
      for (let i = processes.length; i < newCount; i++) {
        newProcesses.push({
          id: `P${i + 1}`,
          arrivalTime: '',
          burstTime: '',
          priority: '',
        });
      }
      setProcesses(newProcesses);
    } else if (newCount < processes.length) {
      // Remove excess processes
      setProcesses(processes.slice(0, newCount));
    }
  };

  const calculateFCFS = () => {
    const sorted = [...processes]
      .map(p => ({
        ...p,
        arrivalTime: Number(p.arrivalTime) || 0,
        burstTime: Number(p.burstTime) || 1,
        priority: Number(p.priority) || 1,
      }))
      .sort((a, b) => a.arrivalTime - b.arrivalTime);
    let currentTime = 0;
    const gantt: GanttBlock[] = [];
    const res: Results[] = [];

    sorted.forEach((process, idx) => {
      const start = Math.max(currentTime, process.arrivalTime);
      const end = start + process.burstTime;
      
      gantt.push({
        processId: process.id,
        start,
        end,
        color: colors[idx % colors.length],
      });

      res.push({
        processId: process.id,
        arrivalTime: process.arrivalTime,
        burstTime: process.burstTime,
        completionTime: end,
        turnaroundTime: end - process.arrivalTime,
        waitingTime: start - process.arrivalTime,
        responseTime: start - process.arrivalTime,
      });

      currentTime = end;
    });

    setGanttChart(gantt);
    setResults(res);
  };

  const calculateSJF = () => {
    const sorted = [...processes]
      .map(p => ({
        ...p,
        arrivalTime: Number(p.arrivalTime) || 0,
        burstTime: Number(p.burstTime) || 1,
        priority: Number(p.priority) || 1,
      }))
      .sort((a, b) => {
      if (a.arrivalTime === b.arrivalTime) return a.burstTime - b.burstTime;
      return a.arrivalTime - b.arrivalTime;
    });
    
    let currentTime = 0;
    const gantt: GanttBlock[] = [];
    const res: Results[] = [];
    const remaining = [...sorted];

    while (remaining.length > 0) {
      const available = remaining.filter(p => p.arrivalTime <= currentTime);
      
      if (available.length === 0) {
        currentTime = remaining[0].arrivalTime;
        continue;
      }

      const shortest = available.reduce((prev, curr) => 
        prev.burstTime < curr.burstTime ? prev : curr
      );

      const idx = processes.findIndex(p => p.id === shortest.id);
      const start = currentTime;
      const end = start + shortest.burstTime;

      gantt.push({
        processId: shortest.id,
        start,
        end,
        color: colors[idx % colors.length],
      });

      res.push({
        processId: shortest.id,
        arrivalTime: shortest.arrivalTime,
        burstTime: shortest.burstTime,
        completionTime: end,
        turnaroundTime: end - shortest.arrivalTime,
        waitingTime: start - shortest.arrivalTime,
        responseTime: start - shortest.arrivalTime,
      });

      currentTime = end;
      const removeIdx = remaining.findIndex(p => p.id === shortest.id);
      remaining.splice(removeIdx, 1);
    }

    setGanttChart(gantt);
    setResults(res);
  };

  const calculateSRTF = () => {
    const queue = [...processes]
      .map(p => ({
        ...p,
        arrivalTime: Number(p.arrivalTime) || 0,
        burstTime: Number(p.burstTime) || 1,
      }))
      .sort((a, b) => a.arrivalTime - b.arrivalTime);
    
    let currentTime = 0;
    const gantt: GanttBlock[] = [];
    const res: Results[] = [];
    
    const remaining = queue.map(p => ({ ...p, remainingTime: p.burstTime, firstResponse: -1 }));
    let completed = 0;
    let prevId = '';
    
    while (completed < processes.length) {
      const available = remaining.filter(p => p.arrivalTime <= currentTime && p.remainingTime > 0);
      
      if (available.length === 0) {
        const nextArrival = remaining.find(p => p.arrivalTime > currentTime && p.remainingTime > 0)?.arrivalTime;
        if (nextArrival !== undefined) {
          currentTime = nextArrival;
        } else {
          currentTime++;
        }
        continue;
      }
      
      // Sort to get the shortest remaining time. If equal, pick the one that arrived earlier.
      available.sort((a, b) => {
        if (a.remainingTime === b.remainingTime) return a.arrivalTime - b.arrivalTime;
        return a.remainingTime - b.remainingTime;
      });
      const shortest = available[0];
      
      if (shortest.firstResponse === -1) {
        shortest.firstResponse = currentTime;
      }
      
      const upcomingArrivals = remaining.filter(p => p.arrivalTime > currentTime && p.remainingTime > 0)
        .sort((a, b) => a.arrivalTime - b.arrivalTime);
      
      let timeStep = shortest.remainingTime;
      
      for (const upcoming of upcomingArrivals) {
        const timeUntilArrival = upcoming.arrivalTime - currentTime;
        if (timeUntilArrival < timeStep) {
          if (upcoming.remainingTime < (shortest.remainingTime - timeUntilArrival)) {
            timeStep = timeUntilArrival;
            break;
          }
        }
      }
      
      if (shortest.id !== prevId) {
        const idx = processes.findIndex(p => p.id === shortest.id);
        gantt.push({
          processId: shortest.id,
          start: currentTime,
          end: currentTime + timeStep,
          color: colors[idx % colors.length]
        });
        prevId = shortest.id;
      } else {
        if (gantt.length > 0) {
          gantt[gantt.length - 1].end = currentTime + timeStep;
        }
      }
      
      shortest.remainingTime -= timeStep;
      currentTime += timeStep;
      
      if (shortest.remainingTime <= 0) {
        completed++;
        res.push({
          processId: shortest.id,
          arrivalTime: shortest.arrivalTime,
          burstTime: shortest.burstTime,
          completionTime: currentTime,
          turnaroundTime: currentTime - shortest.arrivalTime,
          waitingTime: currentTime - shortest.arrivalTime - shortest.burstTime,
          responseTime: shortest.firstResponse - shortest.arrivalTime,
        });
        prevId = '';
      }
    }
    
    setGanttChart(gantt);
    setResults(res);
  };

  const calculateRoundRobin = () => {
    const queue = [...processes]
      .map(p => ({
        ...p,
        arrivalTime: Number(p.arrivalTime) || 0,
        burstTime: Number(p.burstTime) || 1,
        priority: Number(p.priority) || 1,
      }))
      .sort((a, b) => a.arrivalTime - b.arrivalTime);
    let currentTime = 0;
    const gantt: GanttBlock[] = [];
    const res: Results[] = [];
    const remaining = queue.map(p => ({ ...p, remainingTime: p.burstTime, firstResponse: -1 }));
    const readyQueue: typeof remaining = [];

    while (remaining.length > 0 || readyQueue.length > 0) {
      const newArrivals = remaining.filter(p => p.arrivalTime <= currentTime);
      readyQueue.push(...newArrivals);
      remaining.splice(0, newArrivals.length);

      if (readyQueue.length === 0) {
        currentTime = remaining[0]?.arrivalTime || currentTime;
        continue;
      }

      const current = readyQueue.shift()!;
      const idx = processes.findIndex(p => p.id === current.id);
      const start = currentTime;
      const executeTime = Math.min(quantum, current.remainingTime);
      const end = start + executeTime;

      if (current.firstResponse === -1) {
        current.firstResponse = start;
      }

      gantt.push({
        processId: current.id,
        start,
        end,
        color: colors[idx % colors.length],
      });

      current.remainingTime -= executeTime;
      currentTime = end;

      const moreArrivals = remaining.filter(p => p.arrivalTime <= currentTime);
      readyQueue.push(...moreArrivals);
      remaining.splice(0, moreArrivals.length);

      if (current.remainingTime > 0) {
        readyQueue.push(current);
      } else {
        res.push({
          processId: current.id,
          arrivalTime: queue.find(p => p.id === current.id)!.arrivalTime,
          burstTime: queue.find(p => p.id === current.id)!.burstTime,
          completionTime: end,
          turnaroundTime: end - queue.find(p => p.id === current.id)!.arrivalTime,
          waitingTime: end - queue.find(p => p.id === current.id)!.arrivalTime - queue.find(p => p.id === current.id)!.burstTime,
          responseTime: current.firstResponse - queue.find(p => p.id === current.id)!.arrivalTime,
        });
      }
    }

    setGanttChart(gantt);
    setResults(res);
  };

  const calculatePriority = () => {
    const sorted = [...processes]
      .map(p => ({
        ...p,
        arrivalTime: Number(p.arrivalTime) || 0,
        burstTime: Number(p.burstTime) || 1,
        priority: Number(p.priority) || 1,
      }))
      .sort((a, b) => {
      if (a.arrivalTime === b.arrivalTime) return a.priority - b.priority;
      return a.arrivalTime - b.arrivalTime;
    });
    
    let currentTime = 0;
    const gantt: GanttBlock[] = [];
    const res: Results[] = [];
    const remaining = [...sorted];

    while (remaining.length > 0) {
      const available = remaining.filter(p => p.arrivalTime <= currentTime);
      
      if (available.length === 0) {
        currentTime = remaining[0].arrivalTime;
        continue;
      }

      const highest = available.reduce((prev, curr) => 
        prev.priority < curr.priority ? prev : curr
      );

      const idx = processes.findIndex(p => p.id === highest.id);
      const start = currentTime;
      const end = start + highest.burstTime;

      gantt.push({
        processId: highest.id,
        start,
        end,
        color: colors[idx % colors.length],
      });

      res.push({
        processId: highest.id,
        arrivalTime: highest.arrivalTime,
        burstTime: highest.burstTime,
        completionTime: end,
        turnaroundTime: end - highest.arrivalTime,
        waitingTime: start - highest.arrivalTime,
        responseTime: start - highest.arrivalTime,
      });

      currentTime = end;
      const removeIdx = remaining.findIndex(p => p.id === highest.id);
      remaining.splice(removeIdx, 1);
    }

    setGanttChart(gantt);
    setResults(res);
  };

  const calculate = () => {
    switch (algorithm) {
      case 'FCFS':
        calculateFCFS();
        break;
      case 'SJF':
        calculateSJF();
        break;
      case 'SRTF':
        calculateSRTF();
        break;
      case 'RR':
        calculateRoundRobin();
        break;
      case 'Priority':
        calculatePriority();
        break;
    }
  };

  const downloadGanttImage = async () => {
    if (!ganttChartRef.current) return;

    try {
      const canvas = await html2canvas(ganttChartRef.current, {
        backgroundColor: '#f9fafb',
        scale: 2,
        logging: false,
      });

      // Convert canvas to blob and download
      canvas.toBlob((blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `Diagrama_Gantt_${algorithm}.png`;
          link.click();
          URL.revokeObjectURL(url);
        }
      });
    } catch (error) {
      console.error('Error generating Gantt chart image:', error);
    }
  };

  const exportToExcel = () => {
    const wb = XLSX.utils.book_new();

    // Calculate averages
    const avgTurnaround = Math.round(results.reduce((sum, r) => sum + r.turnaroundTime, 0) / results.length);
    const avgWaiting = Math.round(results.reduce((sum, r) => sum + r.waitingTime, 0) / results.length);
    const avgResponse = Math.round(results.reduce((sum, r) => sum + r.responseTime, 0) / results.length);

    // Results sheet with formulas
    const wsData: any[][] = [
      ['Calculadora de Planificación de Procesos del CPU'],
      [`Algoritmo: ${algorithm}`],
      [],
      ['Proceso', 'Tiempo Llegada', 'Tiempo Ráfaga', 'Tiempo Completado', 'Tiempo Retorno', 'Tiempo Espera', 'Tiempo Respuesta'],
    ];

    results.forEach((r, idx) => {
      const row = idx + 5; // Starting from row 5 (1-indexed)
      wsData.push([
        r.processId,
        r.arrivalTime,
        r.burstTime,
        r.completionTime,
        { f: `D${row}-B${row}`, v: r.turnaroundTime }, // Turnaround = Completion - Arrival
        { f: `E${row}-C${row}`, v: r.waitingTime }, // Waiting = Turnaround - Burst
        r.responseTime,
      ]);
    });

    wsData.push([]);
    wsData.push(['FÓRMULAS Y CÁLCULOS']);
    wsData.push([]);
    wsData.push(['Tiempo de Retorno (Turnaround Time)', '= Tiempo Completado - Tiempo Llegada']);
    wsData.push(['Tiempo de Espera (Waiting Time)', '= Tiempo Retorno - Tiempo Ráfaga']);
    wsData.push(['Tiempo de Respuesta (Response Time)', '= Tiempo Primera Ejecución - Tiempo Llegada']);
    wsData.push([]);
    wsData.push(['SUMATORIAS']);
    
    const startRow = 5;
    const endRow = startRow + results.length - 1;
    
    wsData.push(['Σ Tiempo Retorno', { f: `SUM(E${startRow}:E${endRow})`, v: results.reduce((sum, r) => sum + r.turnaroundTime, 0) }]);
    wsData.push(['Σ Tiempo Espera', { f: `SUM(F${startRow}:F${endRow})`, v: results.reduce((sum, r) => sum + r.waitingTime, 0) }]);
    wsData.push(['Σ Tiempo Respuesta', { f: `SUM(G${startRow}:G${endRow})`, v: results.reduce((sum, r) => sum + r.responseTime, 0) }]);
    wsData.push([]);
    wsData.push(['PROMEDIOS']);
    wsData.push(['Tiempo Retorno Promedio', { f: `ROUND(AVERAGE(E${startRow}:E${endRow}),0)`, v: avgTurnaround }, `${avgTurnaround} ms`]);
    wsData.push(['Tiempo Espera Promedio', { f: `ROUND(AVERAGE(F${startRow}:F${endRow}),0)`, v: avgWaiting }, `${avgWaiting} ms`]);
    wsData.push(['Tiempo Respuesta Promedio', { f: `ROUND(AVERAGE(G${startRow}:G${endRow}),0)`, v: avgResponse }, `${avgResponse} ms`]);
    wsData.push([]);
    wsData.push(['Número de Procesos', results.length]);

    const ws = XLSX.utils.aoa_to_sheet(wsData);
    XLSX.utils.book_append_sheet(wb, ws, 'Resultados');

    // Gantt chart sheet with data table
    const ganttSheetData: any[][] = [
      ['DIAGRAMA DE GANTT'],
      [],
      ['Proceso', 'Inicio', 'Fin', 'Duración'],
      ...ganttChart.map(g => [g.processId, g.start, g.end, g.end - g.start]),
    ];
    
    const wsGantt = XLSX.utils.aoa_to_sheet(ganttSheetData);
    XLSX.utils.book_append_sheet(wb, wsGantt, 'Diagrama Gantt');

    XLSX.writeFile(wb, `Planificacion_CPU_${algorithm}.xlsx`);
    
    // Download Gantt chart image separately
    setTimeout(() => {
      downloadGanttImage();
    }, 500);
  };

  const avgTurnaround = results.length > 0 ? Math.round(results.reduce((sum, r) => sum + r.turnaroundTime, 0) / results.length) : 0;
  const avgWaiting = results.length > 0 ? Math.round(results.reduce((sum, r) => sum + r.waitingTime, 0) / results.length) : 0;
  const avgResponse = results.length > 0 ? Math.round(results.reduce((sum, r) => sum + r.responseTime, 0) / results.length) : 0;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-start justify-center p-0 sm:p-6 overflow-y-auto">
      <div className="bg-white sm:rounded-3xl shadow-2xl max-w-7xl w-full h-[100dvh] sm:h-[75vh] sm:max-h-[95vh] flex flex-col sm:my-auto">
        {/* Header - Fixed */}
        <div className="flex-shrink-0 bg-white border-b border-gray-200 px-4 sm:px-8 py-4 sm:py-6 flex justify-between items-center sm:rounded-t-3xl">
          <div>
            <h2 className="text-xl sm:text-3xl font-black text-gray-900">Calculadora de Planificación CPU</h2>
            <p className="text-xs sm:text-sm text-gray-600 mt-1">Algoritmos de planificación de procesos del procesador</p>
          </div>
          <div className="flex gap-2 items-center">
            <button
              onClick={() => setShowInstructions(true)}
              className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-primary hover:bg-primary/90 flex items-center justify-center transition-colors flex-shrink-0"
              title="Instrucciones"
            >
              <IconCircleHelp className="text-black w-[18px] h-[18px] sm:w-5 sm:h-5 shrink-0" aria-hidden="true" />
            </button>
            <button
              data-tool-close
              onClick={onClose}
              className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors flex-shrink-0"
            >
              <IconX className="text-gray-700 w-[18px] h-[18px] sm:w-5 sm:h-5 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Content - Scrollable */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8">
          {/* Configuration */}
          <div className="mb-8">
            {/* Algorithm Selection Buttons */}
            <div className="mb-6">
              <label className="block text-sm font-bold text-gray-700 mb-3">Algoritmo de Planificación</label>
              <div className="grid grid-cols-2 gap-2 sm:gap-3">
                <button
                  onClick={() => setAlgorithm('FCFS')}
                  className={`px-3 py-2 sm:px-4 sm:py-3 rounded-lg sm:rounded-xl font-bold text-xs sm:text-sm transition-all ${
                    algorithm === 'FCFS'
                      ? 'bg-primary text-black shadow-lg scale-105'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  FCFS
                </button>
                <button
                  onClick={() => setAlgorithm('SJF')}
                  className={`px-3 py-2 sm:px-4 sm:py-3 rounded-lg sm:rounded-xl font-bold text-xs sm:text-sm transition-all flex flex-col items-center justify-center ${
                    algorithm === 'SJF'
                      ? 'bg-primary text-black shadow-lg scale-105'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  <span>SJF</span>
                  <span className="text-[10px] sm:text-xs opacity-75">(No expulsivo)</span>
                </button>
                <button
                  onClick={() => setAlgorithm('SRTF')}
                  className={`px-3 py-2 sm:px-4 sm:py-3 rounded-lg sm:rounded-xl font-bold text-xs sm:text-sm transition-all flex flex-col items-center justify-center ${
                    algorithm === 'SRTF'
                      ? 'bg-primary text-black shadow-lg scale-105'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  <span>SRTF</span>
                  <span className="text-[10px] sm:text-xs opacity-75">(SJF Expulsivo)</span>
                </button>
                <button
                  onClick={() => setAlgorithm('RR')}
                  className={`px-3 py-2 sm:px-4 sm:py-3 rounded-lg sm:rounded-xl font-bold text-xs sm:text-sm transition-all ${
                    algorithm === 'RR'
                      ? 'bg-primary text-black shadow-lg scale-105'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Round Robin
                </button>
                <button
                  onClick={() => setAlgorithm('Priority')}
                  className={`px-3 py-2 sm:px-4 sm:py-3 rounded-lg sm:rounded-xl font-bold text-xs sm:text-sm transition-all ${
                    algorithm === 'Priority'
                      ? 'bg-primary text-black shadow-lg scale-105'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Priority
                </button>
              </div>
            </div>

            {/* Quantum and Process Count */}
            <div className="grid md:grid-cols-2 gap-6">
              {algorithm === 'RR' && (
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">Quantum</label>
                  <div className="flex gap-2 items-center">
                    <input
                      type="number"
                      value={quantum}
                      onChange={(e) => setQuantum(Number(e.target.value))}
                      readOnly
                      min="1"
                      className="flex-1 px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent cursor-pointer bg-gray-50"
                    />
                    <button
                      onClick={() => setQuantum(quantum + 1)}
                      className="px-4 py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-xl transition-colors flex items-center gap-1"
                      title="Incrementar Quantum"
                    >
                      <IconPlus className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
                    </button>
                    <button
                      onClick={() => {
                        if (quantum > 1) setQuantum(quantum - 1);
                      }}
                      disabled={quantum <= 1}
                      className="px-4 py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-xl transition-colors flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed"
                      title="Decrementar Quantum"
                    >
                      <IconMinus className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Número de Procesos</label>
                <div className="flex gap-2 items-center">
                  <input
                    type="number"
                    value={processCount}
                    onChange={(e) => handleProcessCountChange(e.target.value)}
                    readOnly
                    placeholder="0"
                    min="1"
                    max="20"
                    className="flex-1 px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent cursor-pointer bg-gray-50"
                  />
                  <button
                    onClick={addProcess}
                    className="px-4 py-3 bg-green-500 hover:bg-green-600 text-white font-bold rounded-xl transition-colors flex items-center gap-2 whitespace-nowrap"
                    title="Agregar Proceso"
                  >
                    <IconPlus className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
                    <span className="hidden sm:inline">Agregar</span>
                  </button>
                  <button
                    onClick={() => {
                      if (processes.length > 1) {
                        removeProcess(processes.length - 1);
                      }
                    }}
                    disabled={processes.length <= 1}
                    className="px-4 py-3 bg-red-500 hover:bg-red-600 text-white font-bold rounded-xl transition-colors flex items-center gap-2 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                    title="Eliminar Proceso"
                  >
                    <IconMinus className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
                    <span className="hidden sm:inline">Eliminar</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Process Table */}
          <div className="mb-6 sm:mb-8">
            <h3 className="text-lg sm:text-xl font-black text-gray-900 mb-3 sm:mb-4">Procesos</h3>

            <div className="overflow-x-auto -mx-4 sm:mx-0">
              <div className="inline-block min-w-full align-middle px-4 sm:px-0">
                <table className="w-full sm:min-w-[600px]">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="px-2 sm:px-4 py-2 sm:py-3 text-left text-xs sm:text-sm font-bold text-gray-700">ID</th>
                    <th className="px-2 sm:px-4 py-2 sm:py-3 text-left text-xs sm:text-sm font-bold text-gray-700">T. Llegada</th>
                    <th className="px-2 sm:px-4 py-2 sm:py-3 text-left text-xs sm:text-sm font-bold text-gray-700">T. Ráfaga</th>
                    <th className="px-2 sm:px-4 py-2 sm:py-3 text-left text-xs sm:text-sm font-bold text-gray-700">Prioridad</th>
                  </tr>
                </thead>
                <tbody>
                  {processes.map((process, idx) => (
                    <tr key={idx} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="px-2 sm:px-4 py-2 sm:py-3">
                        <input
                          type="text"
                          value={process.id}
                          onChange={(e) => updateProcess(idx, 'id', e.target.value)}
                          className="w-full max-w-[4.5rem] sm:w-20 sm:max-w-none px-2 sm:px-3 py-1 sm:py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                        />
                      </td>
                      <td className="px-2 sm:px-4 py-2 sm:py-3">
                        <input
                          type="number"
                          value={process.arrivalTime}
                          onChange={(e) => updateProcess(idx, 'arrivalTime', e.target.value)}
                          onFocus={(e) => e.target.select()}
                          placeholder="0"
                          min="0"
                          className="w-full max-w-[4.5rem] sm:w-24 sm:max-w-none px-2 sm:px-3 py-1 sm:py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                        />
                      </td>
                      <td className="px-2 sm:px-4 py-2 sm:py-3">
                        <input
                          type="number"
                          value={process.burstTime}
                          onChange={(e) => updateProcess(idx, 'burstTime', e.target.value)}
                          onFocus={(e) => e.target.select()}
                          placeholder="0"
                          min="1"
                          className="w-full max-w-[4.5rem] sm:w-24 sm:max-w-none px-2 sm:px-3 py-1 sm:py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                        />
                      </td>
                      <td className="px-2 sm:px-4 py-2 sm:py-3">
                        <input
                          type="number"
                          value={process.priority}
                          onChange={(e) => updateProcess(idx, 'priority', e.target.value)}
                          onFocus={(e) => e.target.select()}
                          placeholder="0"
                          min="1"
                          className="w-full max-w-[4.5rem] sm:w-24 sm:max-w-none px-2 sm:px-3 py-1 sm:py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                        />
                      </td>

                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </div>
          </div>

          {/* Calculate Button */}
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 mb-6 sm:mb-8">
            <button
              onClick={calculate}
              className="flex-1 px-4 sm:px-6 py-3 sm:py-4 bg-primary text-black font-black text-base sm:text-lg rounded-xl hover:bg-opacity-90 transition-all shadow-lg hover:shadow-xl"
            >
              Calcular Planificación
            </button>
            {results.length > 0 && (
              <button
                onClick={exportToExcel}
                className="flex-1 sm:flex-initial px-4 sm:px-6 py-3 sm:py-4 bg-green-500 text-white font-black text-base sm:text-lg rounded-xl hover:bg-green-600 transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
              >
                <IconDownload className="w-[18px] h-[18px] sm:w-5 sm:h-5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Exportar (Excel + Imagen)</span>
                <span className="sm:hidden">Exportar</span>
              </button>
            )}
          </div>

          {/* Results */}
          {results.length > 0 && (
            <div>
              {/* Gantt Chart */}
              <div className="mb-8" ref={ganttChartRef}>
                <h3 className="text-xl font-black text-gray-900 mb-4">Diagrama de Gantt</h3>
                <div className="bg-gray-50 p-6 rounded-2xl border border-gray-200 overflow-x-auto">
                  <div className="min-w-max">
                    <div className="flex items-center mb-4 relative">
                      {ganttChart.map((block, idx) => (
                        <div
                          key={idx}
                          style={{
                            backgroundColor: block.color,
                            width: `${((block.end - block.start) / ganttChart[ganttChart.length - 1].end) * 800}px`,
                            minWidth: '60px',
                          }}
                          className="h-16 flex items-center justify-center text-white font-bold border-r-2 border-white relative flex-shrink-0"
                        >
                          <span className="text-sm">{block.processId}</span>
                          <div className="absolute -bottom-8 left-0 text-xs text-gray-600 whitespace-nowrap">{block.start}</div>
                          {idx === ganttChart.length - 1 && (
                            <div className="absolute -bottom-8 right-0 text-xs text-gray-600 whitespace-nowrap">{block.end}</div>
                          )}
                        </div>
                      ))}
                    </div>
                    <div className="h-8"></div>
                  </div>
                </div>
              </div>

              {/* Metrics */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-8">
                <div className="bg-emerald-50 p-4 sm:p-6 rounded-2xl border border-emerald-200 flex sm:block items-center justify-between gap-3">
                  <p className="text-sm font-bold text-emerald-600 sm:mb-2">Tiempo Retorno Promedio</p>
                  <p className="text-2xl sm:text-3xl font-black text-emerald-900 whitespace-nowrap">{avgTurnaround} <span className="text-lg">ms</span></p>
                </div>
                <div className="bg-green-50 p-4 sm:p-6 rounded-2xl border border-green-200 flex sm:block items-center justify-between gap-3">
                  <p className="text-sm font-bold text-green-600 sm:mb-2">Tiempo Espera Promedio</p>
                  <p className="text-2xl sm:text-3xl font-black text-green-900 whitespace-nowrap">{avgWaiting} <span className="text-lg">ms</span></p>
                </div>
                <div className="bg-teal-50 p-4 sm:p-6 rounded-2xl border border-teal-200 flex sm:block items-center justify-between gap-3">
                  <p className="text-sm font-bold text-teal-600 sm:mb-2">Tiempo Respuesta Promedio</p>
                  <p className="text-2xl sm:text-3xl font-black text-teal-900 whitespace-nowrap">{avgResponse} <span className="text-lg">ms</span></p>
                </div>
              </div>

              {/* Results Table */}
              <div>
                <h3 className="text-xl font-black text-gray-900 mb-4">Tabla de Resultados</h3>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[560px] text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-gray-900 text-white">
                        <th className="px-2 sm:px-4 py-2 sm:py-3 text-left font-bold whitespace-nowrap">Proceso</th>
                        <th className="px-2 sm:px-4 py-2 sm:py-3 text-left font-bold whitespace-nowrap">T. Llegada</th>
                        <th className="px-2 sm:px-4 py-2 sm:py-3 text-left font-bold whitespace-nowrap">T. Ráfaga</th>
                        <th className="px-2 sm:px-4 py-2 sm:py-3 text-left font-bold whitespace-nowrap">T. Completado</th>
                        <th className="px-2 sm:px-4 py-2 sm:py-3 text-left font-bold whitespace-nowrap">T. Retorno</th>
                        <th className="px-2 sm:px-4 py-2 sm:py-3 text-left font-bold whitespace-nowrap">T. Espera</th>
                        <th className="px-2 sm:px-4 py-2 sm:py-3 text-left font-bold whitespace-nowrap">T. Respuesta</th>
                      </tr>
                    </thead>
                    <tbody>
                      {results.map((result, idx) => (
                        <tr key={idx} className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="px-2 sm:px-4 py-2 sm:py-3 font-bold">{result.processId}</td>
                          <td className="px-2 sm:px-4 py-2 sm:py-3">{result.arrivalTime}</td>
                          <td className="px-2 sm:px-4 py-2 sm:py-3">{result.burstTime}</td>
                          <td className="px-2 sm:px-4 py-2 sm:py-3">{result.completionTime}</td>
                          <td className="px-2 sm:px-4 py-2 sm:py-3 text-emerald-600 font-bold">{result.turnaroundTime}</td>
                          <td className="px-2 sm:px-4 py-2 sm:py-3 text-green-600 font-bold">{result.waitingTime}</td>
                          <td className="px-2 sm:px-4 py-2 sm:py-3 text-teal-600 font-bold">{result.responseTime}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Formulas and Summations Section */}
              <div className="mt-8 grid md:grid-cols-2 gap-6">
                {/* Formulas */}
                <div className="bg-gradient-to-br from-emerald-50 to-green-50 p-6 rounded-2xl border border-emerald-200">
                  <h4 className="text-lg font-black text-gray-900 mb-4 flex items-center gap-2">
                    <IconSigma className="w-6 h-6 text-emerald-600 shrink-0" aria-hidden="true" />
                    Fórmulas de Cálculo
                  </h4>
                  <div className="space-y-3 text-sm">
                    <div className="bg-white p-3 rounded-lg border border-emerald-100">
                      <p className="font-bold text-emerald-900">Tiempo de Retorno (Turnaround Time)</p>
                      <p className="text-gray-700 mt-1">= Tiempo Completado - Tiempo Llegada</p>
                    </div>
                    <div className="bg-white p-3 rounded-lg border border-emerald-100">
                      <p className="font-bold text-green-900">Tiempo de Espera (Waiting Time)</p>
                      <p className="text-gray-700 mt-1">= Tiempo Retorno - Tiempo Ráfaga</p>
                    </div>
                    <div className="bg-white p-3 rounded-lg border border-emerald-100">
                      <p className="font-bold text-teal-900">Tiempo de Respuesta (Response Time)</p>
                      <p className="text-gray-700 mt-1">= Tiempo Primera Ejecución - Tiempo Llegada</p>
                    </div>
                  </div>
                </div>

                {/* Summations */}
                <div className="bg-gradient-to-br from-green-50 to-emerald-50 p-6 rounded-2xl border border-green-200">
                  <h4 className="text-lg font-black text-gray-900 mb-4 flex items-center gap-2">
                    <IconCalculator className="w-6 h-6 text-green-600 shrink-0" aria-hidden="true" />
                    Sumatorias y Promedios
                  </h4>
                  <div className="space-y-3 text-sm">
                    <div className="bg-white p-3 rounded-lg border border-green-100">
                      <p className="font-bold text-emerald-900">Σ Tiempo Retorno</p>
                      <p className="text-gray-700 mt-1 flex flex-wrap gap-1 items-center">
                        <span>=</span>
                        {results.map((r, i) => {
                          const pIdx = processes.findIndex(p => p.id === r.processId);
                          const color = pIdx >= 0 ? colors[pIdx % colors.length] : '#000';
                          return (
                            <React.Fragment key={i}>
                              <span style={{ color }} className="font-bold">{r.turnaroundTime}</span>
                              {i < results.length - 1 && <span>+</span>}
                            </React.Fragment>
                          );
                        })}
                      </p>
                      <p className="text-emerald-600 font-black text-lg mt-1">
                        = {results.reduce((sum, r) => sum + r.turnaroundTime, 0)} ms
                      </p>
                    </div>
                    <div className="bg-white p-3 rounded-lg border border-green-100">
                      <p className="font-bold text-green-900">Σ Tiempo Espera</p>
                      <p className="text-gray-700 mt-1 flex flex-wrap gap-1 items-center">
                        <span>=</span>
                        {results.map((r, i) => {
                          const pIdx = processes.findIndex(p => p.id === r.processId);
                          const color = pIdx >= 0 ? colors[pIdx % colors.length] : '#000';
                          return (
                            <React.Fragment key={i}>
                              <span style={{ color }} className="font-bold">{r.waitingTime}</span>
                              {i < results.length - 1 && <span>+</span>}
                            </React.Fragment>
                          );
                        })}
                      </p>
                      <p className="text-green-600 font-black text-lg mt-1">
                        = {results.reduce((sum, r) => sum + r.waitingTime, 0)} ms
                      </p>
                    </div>
                    <div className="bg-white p-3 rounded-lg border border-green-100">
                      <p className="font-bold text-teal-900">Σ Tiempo Respuesta</p>
                      <p className="text-gray-700 mt-1 flex flex-wrap gap-1 items-center">
                        <span>=</span>
                        {results.map((r, i) => {
                          const pIdx = processes.findIndex(p => p.id === r.processId);
                          const color = pIdx >= 0 ? colors[pIdx % colors.length] : '#000';
                          return (
                            <React.Fragment key={i}>
                              <span style={{ color }} className="font-bold">{r.responseTime}</span>
                              {i < results.length - 1 && <span>+</span>}
                            </React.Fragment>
                          );
                        })}
                      </p>
                      <p className="text-teal-600 font-black text-lg mt-1">
                        = {results.reduce((sum, r) => sum + r.responseTime, 0)} ms
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Instructions Modal */}
      {showInstructions && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[60] flex items-start justify-center p-2 sm:p-6 pt-4 sm:pt-6 overflow-y-auto">
          <div className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl max-w-4xl w-full max-h-[95vh] sm:h-[75vh] flex flex-col my-auto">
            <div className="flex-shrink-0 bg-white border-b border-gray-200 px-4 sm:px-6 py-4 sm:py-5 flex justify-between items-center rounded-t-2xl sm:rounded-t-3xl">
              <h3 className="text-xl sm:text-2xl font-black text-gray-900">Instrucciones de Uso</h3>
              <button
                onClick={() => setShowInstructions(false)}
                className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors flex-shrink-0"
              >
                <IconX className="text-gray-700 w-[18px] h-[18px] sm:w-5 sm:h-5 shrink-0" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
              {/* General Instructions */}
              <div className="bg-gradient-to-br from-primary/10 to-primary/5 p-5 rounded-2xl border border-primary/20">
                <h4 className="text-lg font-black text-gray-900 mb-3 flex items-center gap-2">
                  <IconInfo className="w-6 h-6 text-primary shrink-0" aria-hidden="true" />
                  Instrucciones Generales
                </h4>
                <ul className="space-y-2 text-sm text-gray-700">
                  <li className="flex gap-2">
                    <span className="text-primary font-bold">1.</span>
                    <span><strong>Selecciona un algoritmo</strong> de planificación (FCFS, SJF, Round Robin, o Priority)</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-primary font-bold">2.</span>
                    <span><strong>Define el número de procesos</strong> que deseas simular</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-primary font-bold">3.</span>
                    <span><strong>Ingresa los datos</strong> de cada proceso en la tabla</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-primary font-bold">4.</span>
                    <span><strong>Haz clic en "Calcular"</strong> para ver los resultados</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-primary font-bold">5.</span>
                    <span><strong>Exporta los resultados</strong> a Excel con el diagrama de Gantt incluido</span>
                  </li>
                </ul>
              </div>

              {/* Field Descriptions */}
              <div className="bg-gray-50 p-5 rounded-2xl border border-gray-200">
                <h4 className="text-lg font-black text-gray-900 mb-3">Descripción de Campos</h4>
                <div className="space-y-3 text-sm">
                  <div className="bg-white p-3 rounded-lg border border-gray-200">
                    <p className="font-bold text-gray-900">Tiempo de Llegada (Arrival Time)</p>
                    <p className="text-gray-600 mt-1">Momento en que el proceso llega a la cola de espera. Medido en milisegundos (ms).</p>
                  </div>
                  <div className="bg-white p-3 rounded-lg border border-gray-200">
                    <p className="font-bold text-gray-900">Tiempo de Ráfaga (Burst Time)</p>
                    <p className="text-gray-600 mt-1">Tiempo total que el proceso necesita del CPU para completarse. Medido en ms.</p>
                  </div>
                  <div className="bg-white p-3 rounded-lg border border-gray-200">
                    <p className="font-bold text-gray-900">Prioridad (Priority)</p>
                    <p className="text-gray-600 mt-1">Nivel de importancia del proceso. <strong>Valores más bajos = Mayor prioridad</strong>. Solo se usa en el algoritmo "Priority".</p>
                  </div>
                </div>
              </div>

              {/* Algorithm Explanations */}
              <div className="space-y-4">
                <h4 className="text-lg font-black text-gray-900">Algoritmos de Planificación</h4>

                {/* FCFS */}
                <div className="bg-emerald-50 p-5 rounded-2xl border border-emerald-200">
                  <h5 className="font-black text-emerald-900 mb-2 flex items-center gap-2">
                    <span className="bg-emerald-500 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs">1</span>
                    FCFS (First Come First Served)
                  </h5>
                  <p className="text-sm text-gray-700 mb-2">
                    <strong>Descripción:</strong> El primer proceso que llega es el primero en ser atendido.
                  </p>
                  <p className="text-sm text-gray-700 mb-2">
                    <strong>Cómo funciona:</strong> Los procesos se ejecutan en orden de llegada, sin interrupciones.
                  </p>
                  <p className="text-sm text-gray-700">
                    <strong>Campos necesarios:</strong> Tiempo de Llegada, Tiempo de Ráfaga
                  </p>
                </div>

                {/* SJF */}
                <div className="bg-green-50 p-5 rounded-2xl border border-green-200">
                  <h5 className="font-black text-green-900 mb-2 flex items-center gap-2">
                    <span className="bg-green-500 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs">2</span>
                    SJF (Shortest Job First)
                  </h5>
                  <p className="text-sm text-gray-700 mb-2">
                    <strong>Descripción:</strong> El proceso con el menor tiempo de ráfaga se ejecuta primero.
                  </p>
                  <p className="text-sm text-gray-700 mb-2">
                    <strong>Cómo funciona:</strong> Entre los procesos disponibles, se selecciona el que requiere menos tiempo de CPU.
                  </p>
                  <p className="text-sm text-gray-700">
                    <strong>Campos necesarios:</strong> Tiempo de Llegada, Tiempo de Ráfaga
                  </p>
                </div>

                {/* Round Robin */}
                <div className="bg-orange-50 p-5 rounded-2xl border border-orange-200">
                  <h5 className="font-black text-orange-900 mb-2 flex items-center gap-2">
                    <span className="bg-orange-500 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs">3</span>
                    Round Robin (RR)
                  </h5>
                  <p className="text-sm text-gray-700 mb-2">
                    <strong>Descripción:</strong> Cada proceso recibe un tiempo fijo (quantum) de CPU de forma rotativa.
                  </p>
                  <p className="text-sm text-gray-700 mb-2">
                    <strong>Cómo funciona:</strong> Los procesos se ejecutan por turnos durante el tiempo del quantum. Si no terminan, vuelven al final de la cola.
                  </p>
                  <p className="text-sm text-gray-700 mb-2">
                    <strong>Campos necesarios:</strong> Tiempo de Llegada, Tiempo de Ráfaga, <strong>Quantum</strong>
                  </p>
                  <p className="text-sm text-orange-700 font-bold">
                    Recuerda configurar el valor del Quantum antes de calcular
                  </p>
                </div>

                {/* Priority */}
                <div className="bg-teal-50 p-5 rounded-2xl border border-teal-200">
                  <h5 className="font-black text-teal-900 mb-2 flex items-center gap-2">
                    <span className="bg-teal-500 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs">4</span>
                    Priority (Por Prioridad)
                  </h5>
                  <p className="text-sm text-gray-700 mb-2">
                    <strong>Descripción:</strong> Los procesos se ejecutan según su nivel de prioridad.
                  </p>
                  <p className="text-sm text-gray-700 mb-2">
                    <strong>Cómo funciona:</strong> El proceso con mayor prioridad (número más bajo) se ejecuta primero.
                  </p>
                  <p className="text-sm text-gray-700 mb-2">
                    <strong>Campos necesarios:</strong> Tiempo de Llegada, Tiempo de Ráfaga, <strong>Prioridad</strong>
                  </p>
                  <p className="text-sm text-teal-700 font-bold">
                    Ejemplo: Prioridad 1 {">"} Prioridad 2 {">"} Prioridad 3
                  </p>
                </div>
              </div>

              {/* Tips */}
              <div className="bg-gradient-to-br from-yellow-50 to-amber-50 p-5 rounded-2xl border border-yellow-200">
                <h4 className="text-lg font-black text-gray-900 mb-3 flex items-center gap-2">
                  <IconLightbulb className="w-6 h-6 text-yellow-600 shrink-0" aria-hidden="true" />
                  Consejos Útiles
                </h4>
                <ul className="space-y-2 text-sm text-gray-700">
                  <li className="flex gap-2">
                    <Download size={16} className="shrink-0 mt-0.5 text-emerald-700" aria-hidden="true" />
                    <span>Usa el botón <strong>"Exportar"</strong> para descargar los resultados en Excel junto con el diagrama de Gantt en imagen</span>
                  </li>
                  <li className="flex gap-2">
                    <Hash size={16} className="shrink-0 mt-0.5 text-emerald-700" aria-hidden="true" />
                    <span>Los tiempos se miden en milisegundos (ms) para mayor precisión</span>
                  </li>
                  <li className="flex gap-2">
                    <BarChart3 size={16} className="shrink-0 mt-0.5 text-emerald-700" aria-hidden="true" />
                    <span>El diagrama de Gantt muestra visualmente el orden y tiempo de ejecución de cada proceso</span>
                  </li>
                  <li className="flex gap-2">
                    <Target size={16} className="shrink-0 mt-0.5 text-emerald-700" aria-hidden="true" />
                    <span>Los promedios te ayudan a comparar la eficiencia de diferentes algoritmos</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CPUSchedulerCalculator;
