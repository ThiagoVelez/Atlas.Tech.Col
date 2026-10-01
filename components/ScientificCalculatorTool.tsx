import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  X, Calculator, ZoomIn, ZoomOut, Move, Trash2, HelpCircle, 
  Settings, Table as TableIcon, Activity, FunctionSquare, LayoutGrid, Home, ChevronRight, ChevronLeft, Keyboard, ChevronDown, ChevronUp,
  Plus, Crosshair, Sliders, Scissors, ArrowUpRight, TrendingUp, Target, LineChart
} from 'lucide-react';
import * as math from 'mathjs';

interface ScientificCalculatorProps {
  isOpen: boolean;
  onClose: () => void;
  onModalStateChange?: (hasActiveModal: boolean) => void;
}

type TabType = 'calculator' | 'grapher' | 'geometry' | 'tools' | 'table';
type ToolMode = 'none' | 'point' | 'intersect' | 'roots' | 'extremes' | 'linear_fit';

const COLORS = ['#4f46e5', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4'];

interface Equation { id: string; eq: string; color: string; }
interface Slider { id: string; value: number; min: number; max: number; step: number; }
interface Point { id: string; x: number; y: number; color: string; }
interface GeometricLine { id: string; eq: string; color: string; }

// --- MOTOR DE PRETTY MATH (AST a React) ---
const RenderMathNode = ({ node }: { node: any }): React.ReactElement => {
  if (!node) return <></>;
  
  if (node.isSymbolNode) return <span>{node.name}</span>;
  if (node.isConstantNode) return <span>{node.value}</span>;
  
  if (node.isOperatorNode) {
    if (node.op === '/') {
      return (
        <span className="inline-flex flex-col items-center justify-center align-middle mx-1 leading-none" style={{fontSize: '0.9em', verticalAlign: '-0.3em'}}>
          <span className="px-1 border-b border-gray-400 pb-0.5"><RenderMathNode node={node.args[0]} /></span>
          <span className="px-1 pt-0.5"><RenderMathNode node={node.args[1]} /></span>
        </span>
      );
    }
    if (node.op === '^') {
      return (
        <span>
          <RenderMathNode node={node.args[0]} />
          <sup className="text-[0.7em] -top-2 relative"><RenderMathNode node={node.args[1]} /></sup>
        </span>
      );
    }
    if (node.args.length === 1) {
      return <span>{node.op === '-' ? '−' : node.op}<RenderMathNode node={node.args[0]} /></span>;
    }
    return (
      <span>
        <RenderMathNode node={node.args[0]} /> <span className="mx-1 text-gray-400">{node.op === '*' ? '×' : node.op === '-' ? '−' : node.op}</span> <RenderMathNode node={node.args[1]} />
      </span>
    );
  }
  
  if (node.isFunctionNode) {
    return (
      <span>
        {node.fn.name}({node.args.map((arg: any, i: number) => <React.Fragment key={i}>{i > 0 && ', '}<RenderMathNode node={arg} /></React.Fragment>)})
      </span>
    );
  }
  
  if (node.isParenthesisNode) {
    return <span>(<RenderMathNode node={node.content} />)</span>;
  }
  
  return <span>{node.toString()}</span>;
};

const PrettyMath = ({ expr }: { expr: string }) => {
  if (!expr) return null;
  try {
    const parsed = math.parse(expr.replace(/\|([^|]+)\|/g, 'abs($1)'));
    return <RenderMathNode node={parsed} />;
  } catch(e) {
    return <span>{expr}</span>;
  }
};
// -------------------------------------------


const ScientificCalculatorTool: React.FC<ScientificCalculatorProps> = ({ isOpen, onClose, onModalStateChange }) => {
  const parseEq = (eq: string) => {
    if (!eq) return '';
    return eq.replace(/\|([^|]+)\|/g, 'abs($1)');
  };

  const [equations, setEquations] = useState<Equation[]>([
    { id: 'Y1', eq: '', color: COLORS[0] }, 
    { id: 'Y2', eq: '', color: COLORS[1] }
  ]);
  const [nextEqId, setNextEqId] = useState(3);
  const [activeEqIndex, setActiveEqIndex] = useState(0);
  const [result, setResult] = useState('');
  const [error, setError] = useState('');

  const [calcInput, setCalcInput] = useState('');
  const [calcHistory, setCalcHistory] = useState<{expr: string, res: string}[]>([]);

  const [activeTab, setActiveTab] = useState<TabType>('calculator');
  const [activeToolMode, setActiveToolMode] = useState<ToolMode>('none');
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(true);
  const [showInstructions, setShowInstructions] = useState(false);
  
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  
  const [bounds, setBounds] = useState({ xMin: -10, xMax: 10, yMin: -10, yMax: 10 });
  const [tracePoint, setTracePoint] = useState<{x: number, y: number, eqId: string, color: string} | null>(null);
  const [tableConfig, setTableConfig] = useState({ start: 0, step: 1 });
  
  const [sliders, setSliders] = useState<Slider[]>([]);
  const [points, setPoints] = useState<Point[]>([]);
  const [geometricLines, setGeometricLines] = useState<GeometricLine[]>([]);
  const [nextPointCode, setNextPointCode] = useState(65);
  const [nextSliderCode, setNextSliderCode] = useState(97);

  const [isDragging, setIsDragging] = useState(false);
  const [lastMousePos, setLastMousePos] = useState<{x: number, y: number} | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const lastTouchRef = useRef<{x: number, y: number} | null>(null);
  
  useEffect(() => {
    if (onModalStateChange) onModalStateChange(isOpen);
    document.body.style.overflow = isOpen ? 'hidden' : 'unset';
    return () => { document.body.style.overflow = 'unset'; };
  }, [isOpen, onModalStateChange]);

  const getScope = (xVal?: number) => {
     const scope: Record<string, number> = {};
     if (xVal !== undefined) scope.x = xVal;
     sliders.forEach(s => { scope[s.id] = s.value; });
     return scope;
  };

  useEffect(() => {
    const expr = parseEq(equations[activeEqIndex]?.eq || '');
    if (!expr) { setResult(''); setError(''); return; }
    try {
      if (expr.includes('x')) {
        const compiled = math.compile(expr);
        compiled.evaluate(getScope(0));
        setResult(`f(x) válida`); setError('');
      } else {
        const evalResult = math.evaluate(expr, getScope());
        if (typeof evalResult === 'number' || typeof evalResult === 'string' || typeof evalResult === 'boolean') {
           setResult(String(evalResult));
        } else { setResult(''); }
        setError('');
      }
    } catch (e) { setError('Error de sintaxis'); }
  }, [equations, activeEqIndex, sliders]);

  useEffect(() => {
     if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
     }
  }, [calcHistory, calcInput]);

  const handleTabChange = (tab: TabType) => {
     setActiveTab(tab);
     if (tab === 'calculator') {
        setIsPanelOpen(false);
     } else {
        setIsPanelOpen(true);
     }
  };

  const insert = (val: string) => {
    if (activeTab === 'calculator') {
       setCalcInput(prev => prev + val);
    } else {
       setEquations(prev => prev.map((item, idx) => idx === activeEqIndex ? { ...item, eq: item.eq + val } : item));
    }
  };
  const clear = () => {
    if (activeTab === 'calculator') {
       setCalcInput('');
       setCalcHistory([]);
    } else {
       setEquations(prev => prev.map((item, idx) => idx === activeEqIndex ? { ...item, eq: '' } : item));
    }
  };
  const backspace = () => {
    if (activeTab === 'calculator') {
       setCalcInput(prev => prev.slice(0, -1));
    } else {
       setEquations(prev => prev.map((item, idx) => idx === activeEqIndex ? { ...item, eq: item.eq.slice(0, -1) } : item));
    }
  };

  const calculateResult = () => {
     if (!calcInput.trim()) return;
     try {
        const parsed = parseEq(calcInput);
        const res = math.evaluate(parsed, getScope());
        if (typeof res !== 'undefined' && !isNaN(Number(res))) {
           setCalcHistory(prev => [...prev, {expr: calcInput, res: String(res)}]);
           setCalcInput(String(res));
        } else {
           setCalcHistory(prev => [...prev, {expr: calcInput, res: 'Error de Sintaxis'}]);
        }
     } catch(e) {
        setCalcHistory(prev => [...prev, {expr: calcInput, res: 'Error'}]);
     }
  };

  const addEquation = () => {
     setEquations([...equations, { id: `Y${nextEqId}`, eq: '', color: COLORS[(nextEqId - 1) % COLORS.length] }]);
     setActiveEqIndex(equations.length);
     setNextEqId(prev => prev + 1);
  };

  const removeEquation = (index: number) => {
     if (equations.length <= 1) return;
     setEquations(prev => prev.filter((_, i) => i !== index));
     if (activeEqIndex === index) setActiveEqIndex(Math.max(0, index - 1));
     else if (activeEqIndex > index) setActiveEqIndex(prev => prev - 1);
  };

  const zoomIn = () => setBounds(b => ({ xMin: b.xMin * 0.8, xMax: b.xMax * 0.8, yMin: b.yMin * 0.8, yMax: b.yMax * 0.8 }));
  const zoomOut = () => setBounds(b => ({ xMin: b.xMin * 1.25, xMax: b.xMax * 1.25, yMin: b.yMin * 1.25, yMax: b.yMax * 1.25 }));
  const resetZoom = () => setBounds({ xMin: -10, xMax: 10, yMin: -10, yMax: 10 });

  const drawGraph = useCallback(() => {
    if (activeTab === 'calculator') return;
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    
    canvas.width = container.clientWidth;
    canvas.height = container.clientHeight;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    ctx.beginPath();
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 1;
    const { xMin, xMax, yMin, yMax } = bounds;
    const xScale = width / (xMax - xMin);
    const yScale = height / (yMax - yMin);
    
    ctx.font = '10px monospace';
    ctx.fillStyle = '#6b7280';
    
    const xTick = Math.max(1, Math.floor((xMax - xMin) / 20));
    for (let x = Math.ceil(xMin); x <= Math.floor(xMax); x += xTick) {
      const px = (x - xMin) * xScale;
      ctx.moveTo(px, 0); ctx.lineTo(px, height);
      if (x !== 0) {
         ctx.textAlign = 'center'; ctx.textBaseline = 'top';
         const py = Math.max(0, Math.min(height - 15, height - (0 - yMin) * yScale + 5));
         ctx.fillText(x.toString(), px, py);
      }
    }
    const yTick = Math.max(1, Math.floor((yMax - yMin) / 20));
    for (let y = Math.ceil(yMin); y <= Math.floor(yMax); y += yTick) {
      const py = height - (y - yMin) * yScale;
      ctx.moveTo(0, py); ctx.lineTo(width, py);
      if (y !== 0) {
         ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
         const px = Math.max(15, Math.min(width, (0 - xMin) * xScale - 5));
         ctx.fillText(y.toString(), px, py);
      }
    }
    ctx.stroke();

    ctx.beginPath();
    ctx.strokeStyle = '#9ca3af';
    ctx.lineWidth = 2;
    if (xMin <= 0 && xMax >= 0) {
      const px = (0 - xMin) * xScale;
      ctx.moveTo(px, 0); ctx.lineTo(px, height);
    }
    if (yMin <= 0 && yMax >= 0) {
      const py = height - (0 - yMin) * yScale;
      ctx.moveTo(0, py); ctx.lineTo(width, py);
    }
    ctx.stroke();
    
    if (xMin <= 0 && xMax >= 0 && yMin <= 0 && yMax >= 0) {
       const px = (0 - xMin) * xScale;
       const py = height - (0 - yMin) * yScale;
       ctx.textAlign = 'right'; ctx.textBaseline = 'top';
       ctx.fillText('0', px - 4, py + 4);
    }

    [...equations, ...geometricLines].forEach(eqObj => {
      if (!eqObj.eq.includes('x')) return;
      try {
        const compiled = math.compile(parseEq(eqObj.eq));
        ctx.beginPath();
        ctx.strokeStyle = eqObj.color;
        ctx.lineWidth = 2.5;
        let first = true;
        for (let px = 0; px <= width; px += 2) {
          const x = xMin + (px / width) * (xMax - xMin);
          try {
            const y = compiled.evaluate(getScope(x));
            if (typeof y === 'number' && !isNaN(y) && isFinite(y)) {
              const py = height - (y - yMin) * yScale;
              if (py < -height || py > height * 2) { first = true; continue; }
              if (first) { ctx.moveTo(px, py); first = false; } else { ctx.lineTo(px, py); }
            } else { first = true; }
          } catch(e) { first = true; }
        }
        ctx.stroke();
      } catch(e) {}
    });

    points.forEach(p => {
       const px = (p.x - xMin) * xScale;
       const py = height - (p.y - yMin) * yScale;
       if (px >= 0 && px <= width && py >= 0 && py <= height) {
          ctx.beginPath();
          ctx.arc(px, py, 5, 0, 2 * Math.PI);
          ctx.fillStyle = p.color; ctx.fill();
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
          ctx.fillStyle = '#4b5563'; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
          ctx.fillText(p.id, px + 8, py - 8);
       }
    });

    if (tracePoint) {
       const px = (tracePoint.x - xMin) * xScale;
       const py = height - (tracePoint.y - yMin) * yScale;
       if (px >= 0 && px <= width && py >= 0 && py <= height) {
         ctx.beginPath();
         ctx.arc(px, py, 6, 0, 2 * Math.PI);
         ctx.fillStyle = tracePoint.color; ctx.fill();
         ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
         ctx.beginPath(); ctx.setLineDash([5, 5]); ctx.strokeStyle = tracePoint.color; ctx.lineWidth = 1;
         ctx.moveTo(px, 0); ctx.lineTo(px, height);
         ctx.moveTo(0, py); ctx.lineTo(width, py);
         ctx.stroke(); ctx.setLineDash([]);
       }
    }
  }, [equations, geometricLines, points, bounds, tracePoint, sliders, activeTab]);

  useEffect(() => { 
     drawGraph(); 
     window.addEventListener('resize', drawGraph);
     return () => window.removeEventListener('resize', drawGraph);
  }, [drawGraph]);

  useEffect(() => {
    const timer = setTimeout(drawGraph, 350);
    return () => clearTimeout(timer);
  }, [isPanelOpen, isKeyboardOpen, drawGraph]);

  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (activeTab === 'calculator') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    
    if (activeToolMode === 'point') {
       const width = canvas.width;
       const height = canvas.height;
       const logicalX = bounds.xMin + (px / width) * (bounds.xMax - bounds.xMin);
       const logicalY = bounds.yMax - (py / height) * (bounds.yMax - bounds.yMin);
       
       setPoints([...points, { 
          id: String.fromCharCode(nextPointCode), 
          x: logicalX, 
          y: logicalY, 
          color: '#2563eb' 
       }]);
       setNextPointCode(prev => prev >= 90 ? 65 : prev + 1);
       setActiveToolMode('none');
       return;
    }

    setIsDragging(true);
    setLastMousePos({ x: e.clientX, y: e.clientY });
  };

  const handleCanvasMouseUp = () => {
    setIsDragging(false);
    setLastMousePos(null);
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (activeTab === 'calculator') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    if (isDragging && lastMousePos) {
       const dx = e.clientX - lastMousePos.x;
       const dy = e.clientY - lastMousePos.y;
       
       const width = canvas.width;
       const height = canvas.height;
       
       const logicalDx = dx * ((bounds.xMax - bounds.xMin) / width);
       const logicalDy = dy * ((bounds.yMax - bounds.yMin) / height);
       
       setBounds(b => ({
         xMin: b.xMin - logicalDx, xMax: b.xMax - logicalDx,
         yMin: b.yMin + logicalDy, yMax: b.yMax + logicalDy,
       }));
       
       setLastMousePos({ x: e.clientX, y: e.clientY });
       setTracePoint(null);
       return;
    }

    if (activeToolMode === 'point') return;

    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const width = canvas.width;
    const { xMin, xMax } = bounds;
    const logicalX = px * (width / rect.width);
    const x = xMin + (logicalX / width) * (xMax - xMin);

    let bestPoint = null;
    [...equations, ...geometricLines].forEach(eqObj => {
       if (!eqObj.eq.includes('x')) return;
       try {
         const compiled = math.compile(parseEq(eqObj.eq));
         const y = compiled.evaluate(getScope(x));
         if (typeof y === 'number' && !isNaN(y) && isFinite(y)) {
             bestPoint = { x, y, eqId: eqObj.id, color: eqObj.color };
         }
       } catch(e) {}
    });
    if (bestPoint) setTracePoint(bestPoint); else setTracePoint(null);
  };
  
  const handleCanvasMouseLeave = () => {
    setTracePoint(null);
    setIsDragging(false);
    setLastMousePos(null);
  };

  // ── Touch handlers for mobile pan ──────────────────────────────────────────
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (activeTab === 'calculator') return;
    if (e.touches.length === 1) {
      lastTouchRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      setIsDragging(true);
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (activeTab === 'calculator' || !lastTouchRef.current || e.touches.length !== 1) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dx = e.touches[0].clientX - lastTouchRef.current.x;
    const dy = e.touches[0].clientY - lastTouchRef.current.y;
    const logicalDx = dx * ((bounds.xMax - bounds.xMin) / canvas.width);
    const logicalDy = dy * ((bounds.yMax - bounds.yMin) / canvas.height);
    setBounds(b => ({
      xMin: b.xMin - logicalDx, xMax: b.xMax - logicalDx,
      yMin: b.yMin + logicalDy, yMax: b.yMax + logicalDy,
    }));
    lastTouchRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    setTracePoint(null);
  };

  const handleTouchEnd = () => {
    lastTouchRef.current = null;
    setIsDragging(false);
  };

  const addSlider = () => {
     const letter = String.fromCharCode(nextSliderCode);
     setSliders([...sliders, { id: letter, value: 1, min: -5, max: 5, step: 0.1 }]);
     setNextSliderCode(prev => prev >= 122 ? 97 : prev + 1);
  };

  const removeSlider = (id: string) => {
     setSliders(prev => prev.filter(s => s.id !== id));
  };

  const updateSlider = (id: string, val: number) => {
     setSliders(prev => prev.map(s => s.id === id ? { ...s, value: val } : s));
  };

  const calcLinearFit = () => {
     if (points.length < 2) return;
     let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
     const n = points.length;
     points.forEach(p => {
        sumX += p.x; sumY += p.y; sumXY += p.x * p.y; sumX2 += p.x * p.x;
     });
     const m = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
     const b = (sumY - m * sumX) / n;
     
     if (isNaN(m) || isNaN(b)) return;
     
     const eqStr = `${m.toFixed(2)}*x ${b >= 0 ? '+' : '-'} ${Math.abs(b).toFixed(2)}`;
     setGeometricLines([{ id: 'Ajuste', eq: eqStr, color: '#ec4899' }]);
     setActiveToolMode('none');
  };

  const calcRoots = () => {
     const eqObj = equations[activeEqIndex];
     if (!eqObj.eq.includes('x')) return;
     try {
        const compiled = math.compile(parseEq(eqObj.eq));
        const { xMin, xMax } = bounds;
        const steps = 1000;
        const dx = (xMax - xMin) / steps;
        let prevY = compiled.evaluate(getScope(xMin));
        let newRoots: Point[] = [];
        let rCode = nextPointCode;
        
        for (let i = 1; i <= steps; i++) {
           const x = xMin + i * dx;
           const y = compiled.evaluate(getScope(x));
           if (typeof y === 'number' && typeof prevY === 'number') {
              if (y === 0 || (y * prevY < 0 && Math.abs(y - prevY) < 100)) {
                 const rootX = x - y * (dx / (y - prevY));
                 newRoots.push({ id: String.fromCharCode(rCode++), x: rootX, y: 0, color: '#f59e0b' });
              }
           }
           prevY = y;
        }
        setPoints([...points, ...newRoots]);
        setNextPointCode(rCode >= 90 ? 65 : rCode);
     } catch(e) {}
     setActiveToolMode('none');
  };

  if (!isOpen) return null;

  // Detect if it's a mobile device (screen width < 640px)
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 640;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-6 font-sans">
      <div className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm" onClick={onClose} />

      {/* Mobile PC recommendation banner — only shows on small screens when grapher tab is open */}
      {isMobile && activeTab !== 'calculator' && (
        <div className="fixed top-0 left-0 right-0 z-[70] flex items-center justify-between gap-3 px-4 py-3 bg-gradient-to-r from-indigo-700 to-indigo-900 shadow-lg animate-in slide-in-from-top duration-300">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <div className="shrink-0 w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
            </div>
            <div className="min-w-0">
              <p className="text-white font-black text-[13px] leading-tight">¡Mejor experiencia en PC!</p>
              <p className="text-indigo-200 text-[11px] leading-tight mt-0.5 truncate">Abre la graficadora en tu computador o laptop</p>
            </div>
          </div>
          <button
            onClick={() => handleTabChange('calculator')}
            className="shrink-0 bg-white/20 hover:bg-white/30 text-white text-[11px] font-bold px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap"
          >
            Usar Calc →
          </button>
        </div>
      )}
      
      <div className="relative w-full h-full bg-white sm:rounded-3xl shadow-2xl flex overflow-hidden animate-in fade-in zoom-in-95 duration-300 border border-gray-200">

        {/* Top Right Controls — inside the modal to avoid overlapping the display */}
        <div className="absolute top-3 right-3 sm:top-4 sm:right-4 flex items-center gap-2 z-50">
          <button onClick={() => setShowInstructions(true)} className="w-9 h-9 sm:w-10 sm:h-10 bg-white/90 rounded-full flex items-center justify-center text-indigo-500 hover:text-indigo-600 hover:bg-indigo-50 shadow-md transition-all hover:scale-110" title="Guía de Uso">
            <HelpCircle size={18} />
          </button>
          <button onClick={onClose} className="w-9 h-9 sm:w-10 sm:h-10 bg-white/90 rounded-full flex items-center justify-center text-gray-500 hover:text-rose-500 hover:bg-rose-50 shadow-md transition-all hover:scale-110" title="Cerrar">
            <X size={18} />
          </button>
        </div>
        
        {/* SIDEBAR NAVIGATION */}
        <div className="w-14 sm:w-[72px] bg-gray-50 border-r border-gray-200 flex flex-col items-center py-2 sm:py-4 z-30 shrink-0">
           <button onClick={() => handleTabChange('calculator')} className={`w-11 h-11 sm:w-14 sm:h-14 rounded-2xl flex flex-col items-center justify-center mb-1 sm:mb-2 transition-all ${activeTab === 'calculator' ? 'bg-indigo-100 text-indigo-700 shadow-inner' : 'text-gray-500 hover:bg-gray-100 hover:text-gray-900'}`}>
              <Calculator size={20} className="mb-0.5" />
              <span className="text-[8px] sm:text-[9px] font-bold">Calc</span>
           </button>
           <button onClick={() => handleTabChange('grapher')} className={`w-11 h-11 sm:w-14 sm:h-14 rounded-2xl flex flex-col items-center justify-center mb-1 sm:mb-2 transition-all ${activeTab === 'grapher' && isPanelOpen ? 'bg-indigo-100 text-indigo-700 shadow-inner' : 'text-gray-500 hover:bg-gray-100 hover:text-gray-900'}`}>
              <LineChart size={20} className="mb-0.5" />
              <span className="text-[8px] sm:text-[9px] font-bold">Gráfico</span>
           </button>
           <button onClick={() => handleTabChange('geometry')} className={`w-11 h-11 sm:w-14 sm:h-14 rounded-2xl flex flex-col items-center justify-center mb-1 sm:mb-2 transition-all ${activeTab === 'geometry' && isPanelOpen ? 'bg-indigo-100 text-indigo-700 shadow-inner' : 'text-gray-500 hover:bg-gray-100 hover:text-gray-900'}`}>
              <Target size={20} className="mb-0.5" />
              <span className="text-[8px] sm:text-[10px] font-bold">Geo</span>
           </button>
           <button onClick={() => handleTabChange('tools')} className={`w-11 h-11 sm:w-14 sm:h-14 rounded-2xl flex flex-col items-center justify-center mb-1 sm:mb-2 transition-all ${activeTab === 'tools' && isPanelOpen ? 'bg-indigo-100 text-indigo-700 shadow-inner' : 'text-gray-500 hover:bg-gray-100 hover:text-gray-900'}`}>
              <Settings size={20} className="mb-0.5" />
              <span className="text-[8px] sm:text-[10px] font-bold">Ajustes</span>
           </button>
           <button onClick={() => handleTabChange('table')} className={`w-11 h-11 sm:w-14 sm:h-14 rounded-2xl flex flex-col items-center justify-center mb-auto transition-all ${activeTab === 'table' && isPanelOpen ? 'bg-indigo-100 text-indigo-700 shadow-inner' : 'text-gray-500 hover:bg-gray-100 hover:text-gray-900'}`}>
              <TableIcon size={20} className="mb-0.5" />
              <span className="text-[8px] sm:text-[10px] font-bold">Tabla</span>
           </button>
        </div>

        {/* EXPANDABLE LEFT PANEL — full screen overlay on mobile, sidebar on desktop */}
        <div className={`bg-white flex flex-col z-20 transition-all duration-300 ease-in-out
          ${isPanelOpen && activeTab !== 'calculator'
            ? 'absolute inset-0 sm:relative sm:inset-auto sm:w-[380px] sm:border-r sm:border-gray-200'
            : 'w-0 overflow-hidden absolute h-full -translate-x-full sm:-translate-x-0'
          }`}>
           <div className="p-4 sm:p-5 flex justify-between items-center border-b border-gray-100 bg-white/80 backdrop-blur sticky top-0 z-10 shrink-0">
              <h2 className="text-xl font-black text-gray-800 tracking-tight">
                 {activeTab === 'grapher' ? 'Graficador' : activeTab === 'geometry' ? 'Geometría' : activeTab === 'tools' ? 'Ajustes' : 'Tabla de Valores'}
              </h2>
              <button onClick={() => setIsPanelOpen(false)} className="p-2 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-full transition-colors flex items-center gap-1">
                <span className="sm:hidden"><X size={18}/></span>
                <span className="hidden sm:block"><ChevronLeft size={20}/></span>
              </button>
           </div>
           
           <div className="flex-1 overflow-y-auto p-4 sm:p-5 pb-32">
              
              {/* TAB: ALGEBRA / GRAPHER */}
              {activeTab === 'grapher' && (
                 <div className="space-y-4">
                    {equations.map((eqObj, idx) => (
                       <div key={eqObj.id} onClick={() => setActiveEqIndex(idx)} className={`p-4 rounded-2xl border-2 transition-all cursor-text flex gap-3 relative group ${activeEqIndex === idx ? 'border-indigo-400 bg-indigo-50/30 shadow-md scale-[1.02]' : 'border-gray-100 bg-gray-50 hover:border-gray-200'}`}>
                          <div className="flex flex-col items-center gap-2">
                             <div className="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold shadow-sm" style={{backgroundColor: eqObj.color}}>
                                {eqObj.id}
                             </div>
                          </div>
                          <div className="flex-1">
                             <div className="text-gray-500 font-medium mb-1 text-sm">=</div>
                             <div className="font-mono text-lg text-gray-800 min-h-[40px] border border-gray-200 bg-white p-2 rounded-lg shadow-inner flex items-center overflow-x-auto">
                                {eqObj.eq ? <PrettyMath expr={eqObj.eq} /> : <span className="text-gray-300">Entrada...</span>}
                             </div>
                             {activeEqIndex === idx && error && <div className="text-rose-500 text-xs mt-2 font-medium bg-rose-50 p-1.5 rounded-md inline-block">{error}</div>}
                             {activeEqIndex === idx && !error && result && <div className="text-indigo-600 text-xs mt-2 font-medium bg-indigo-50 p-1.5 rounded-md inline-block">= {result}</div>}
                          </div>
                          
                          {equations.length > 1 && (
                             <button onClick={(e) => { e.stopPropagation(); removeEquation(idx); }} className="absolute -top-2 -right-2 w-7 h-7 bg-white border border-gray-200 rounded-full text-gray-400 hover:text-rose-500 hover:border-rose-200 flex items-center justify-center shadow-sm opacity-0 group-hover:opacity-100 transition-opacity">
                                <X size={14} />
                             </button>
                          )}
                       </div>
                    ))}
                    <button onClick={addEquation} className="w-full py-4 border-2 border-dashed border-gray-200 rounded-2xl text-gray-500 font-bold hover:bg-gray-50 hover:text-indigo-600 hover:border-indigo-300 transition-colors flex items-center justify-center gap-2">
                       <Plus size={20} /> Agregar Entrada
                    </button>
                 </div>
              )}

              {/* TAB: GEOMETRY */}
              {activeTab === 'geometry' && (
                 <div className="space-y-6">
                    <div>
                       <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Herramientas Básicas</h3>
                       <div className="grid grid-cols-2 gap-3">
                          <button onClick={() => setActiveToolMode('point')} className={`p-4 rounded-2xl flex flex-col items-center gap-2 border-2 transition-all ${activeToolMode === 'point' ? 'border-indigo-500 bg-indigo-50 text-indigo-700 shadow-md' : 'border-gray-100 bg-gray-50 text-gray-600 hover:bg-white hover:border-gray-200 hover:shadow-sm'}`}>
                             <Crosshair size={24} /> <span className="font-bold text-sm">Punto</span>
                          </button>
                          <button onClick={addSlider} className="p-4 rounded-2xl flex flex-col items-center gap-2 border-2 border-gray-100 bg-gray-50 text-gray-600 hover:bg-white hover:border-gray-200 hover:shadow-sm transition-all active:scale-95">
                             <Sliders size={24} /> <span className="font-bold text-sm">Deslizador</span>
                          </button>
                       </div>
                    </div>
                    
                    <div>
                       <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Análisis</h3>
                       <div className="grid grid-cols-2 gap-3">
                          <button onClick={calcRoots} className="p-4 rounded-2xl flex flex-col items-center gap-2 border-2 border-gray-100 bg-gray-50 text-gray-600 hover:bg-white hover:border-gray-200 hover:shadow-sm transition-all active:scale-95">
                             <Activity size={24} /> <span className="font-bold text-sm">Raíces (Y{activeEqIndex + 1})</span>
                          </button>
                          <button onClick={calcLinearFit} disabled={points.length < 2} className={`p-4 rounded-2xl flex flex-col items-center gap-2 border-2 transition-all active:scale-95 ${points.length < 2 ? 'opacity-50 cursor-not-allowed border-gray-100 bg-gray-50 text-gray-400' : 'border-gray-100 bg-gray-50 text-gray-600 hover:bg-white hover:border-gray-200 hover:shadow-sm'}`}>
                             <TrendingUp size={24} /> <span className="font-bold text-sm">Ajuste Lineal</span>
                          </button>
                       </div>
                    </div>

                    {sliders.length > 0 && (
                       <div>
                          <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Deslizadores Activos</h3>
                          <div className="space-y-3">
                             {sliders.map(s => (
                                <div key={s.id} className="p-4 rounded-xl bg-gray-50 border border-gray-200 relative group">
                                   <div className="flex justify-between items-center mb-2">
                                      <span className="font-black text-indigo-700 font-mono">{s.id} = {s.value.toFixed(1)}</span>
                                      <button onClick={() => removeSlider(s.id)} className="text-gray-400 hover:text-rose-500"><Trash2 size={16} /></button>
                                   </div>
                                   <input type="range" min={s.min} max={s.max} step={s.step} value={s.value} onChange={(e) => updateSlider(s.id, parseFloat(e.target.value))} className="w-full accent-indigo-600" />
                                </div>
                             ))}
                          </div>
                       </div>
                    )}

                    {points.length > 0 && (
                       <div>
                          <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Puntos en Plano</h3>
                          <div className="grid grid-cols-2 gap-2">
                             {points.map((p, i) => (
                                <div key={i} className="px-3 py-2 bg-white border border-gray-200 rounded-lg shadow-sm flex items-center justify-between">
                                   <span className="font-bold text-sm flex items-center gap-2"><div className="w-2 h-2 rounded-full" style={{backgroundColor: p.color}}></div>{p.id}</span>
                                   <span className="text-xs font-mono text-gray-500">({p.x.toFixed(1)}, {p.y.toFixed(1)})</span>
                                </div>
                             ))}
                          </div>
                       </div>
                    )}
                 </div>
              )}

              {/* TAB: TOOLS */}
              {activeTab === 'tools' && (
                 <div className="space-y-6">
                    <div className="bg-gray-50 p-5 rounded-2xl border border-gray-100">
                       <h3 className="text-gray-800 font-bold mb-4 flex items-center gap-2"><Move size={18} className="text-indigo-600"/> Ajustes de Ventana</h3>
                       <div className="grid grid-cols-2 gap-4">
                          <div>
                             <label className="text-xs text-gray-500 font-bold uppercase mb-1 block">X Mínimo</label>
                             <input type="number" value={bounds.xMin} onChange={(e) => setBounds({...bounds, xMin: Number(e.target.value)})} className="w-full bg-white border border-gray-200 rounded-xl p-2.5 font-mono text-gray-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition-all shadow-sm" />
                          </div>
                          <div>
                             <label className="text-xs text-gray-500 font-bold uppercase mb-1 block">X Máximo</label>
                             <input type="number" value={bounds.xMax} onChange={(e) => setBounds({...bounds, xMax: Number(e.target.value)})} className="w-full bg-white border border-gray-200 rounded-xl p-2.5 font-mono text-gray-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition-all shadow-sm" />
                          </div>
                          <div>
                             <label className="text-xs text-gray-500 font-bold uppercase mb-1 block">Y Mínimo</label>
                             <input type="number" value={bounds.yMin} onChange={(e) => setBounds({...bounds, yMin: Number(e.target.value)})} className="w-full bg-white border border-gray-200 rounded-xl p-2.5 font-mono text-gray-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition-all shadow-sm" />
                          </div>
                          <div>
                             <label className="text-xs text-gray-500 font-bold uppercase mb-1 block">Y Máximo</label>
                             <input type="number" value={bounds.yMax} onChange={(e) => setBounds({...bounds, yMax: Number(e.target.value)})} className="w-full bg-white border border-gray-200 rounded-xl p-2.5 font-mono text-gray-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition-all shadow-sm" />
                          </div>
                       </div>
                    </div>
                 </div>
              )}

              {/* TAB: TABLE */}
              {activeTab === 'table' && (
                 <div className="space-y-6">
                    <div className="bg-gray-50 p-5 rounded-2xl border border-gray-100">
                       <h3 className="text-gray-800 font-bold mb-4 flex items-center gap-2"><LayoutGrid size={18} className="text-indigo-600"/> Configuración de Tabla</h3>
                       <div className="flex gap-4">
                          <div className="flex-1">
                             <label className="text-xs text-gray-500 font-bold uppercase mb-1 block">Inicio (X)</label>
                             <input type="number" value={tableConfig.start} onChange={(e) => setTableConfig({...tableConfig, start: Number(e.target.value)})} className="w-full bg-white border border-gray-200 rounded-xl p-2.5 font-mono outline-none focus:border-indigo-500 shadow-sm" />
                          </div>
                          <div className="flex-1">
                             <label className="text-xs text-gray-500 font-bold uppercase mb-1 block">Paso (ΔX)</label>
                             <input type="number" value={tableConfig.step} onChange={(e) => setTableConfig({...tableConfig, step: Number(e.target.value)})} className="w-full bg-white border border-gray-200 rounded-xl p-2.5 font-mono outline-none focus:border-indigo-500 shadow-sm" />
                          </div>
                       </div>
                    </div>

                    <div className="border border-gray-200 rounded-2xl overflow-hidden shadow-sm bg-white">
                       <table className="w-full text-center text-sm">
                         <thead className="bg-gray-50 border-b border-gray-200">
                           <tr>
                             <th className="py-3 text-gray-700 font-black border-r border-gray-200">x</th>
                             {equations.map(eq => eq.eq.includes('x') ? <th key={eq.id} style={{color: eq.color}} className="py-3 font-black">{eq.id}(x)</th> : null)}
                           </tr>
                         </thead>
                         <tbody className="divide-y divide-gray-100">
                           {Array.from({length: 50}).map((_, i) => {
                              const x = tableConfig.start + i * Math.max(0.001, tableConfig.step);
                              return (
                                <tr key={i} className="hover:bg-indigo-50/50 transition-colors">
                                  <td className="py-2.5 font-bold bg-gray-50/30 border-r border-gray-100 text-gray-600">{parseFloat(x.toFixed(4))}</td>
                                  {equations.map(eqObj => {
                                     if (!eqObj.eq.includes('x')) return null;
                                     let yStr = 'Err';
                                     try {
                                        const y = math.compile(parseEq(eqObj.eq)).evaluate(getScope(x));
                                        yStr = (typeof y === 'number' && !isNaN(y)) ? parseFloat(y.toFixed(4)).toString() : '-';
                                     } catch(e) {}
                                     return <td key={eqObj.id} className="py-2.5 text-gray-700">{yStr}</td>
                                  })}
                                </tr>
                              )
                           })}
                         </tbody>
                       </table>
                    </div>
                 </div>
              )}
           </div>
        </div>

        {/* Restore Panel Button */}
        {!isPanelOpen && activeTab !== 'calculator' && (
           <button onClick={() => setIsPanelOpen(true)} className="absolute left-14 sm:left-[72px] top-4 sm:top-6 bg-white border border-gray-200 border-l-0 p-2 rounded-r-xl shadow-md z-20 text-gray-500 hover:text-indigo-600 transition-colors">
              <ChevronRight size={20} />
           </button>
        )}

        {/* MAIN DISPLAY AREA */}
        <div className="flex-1 relative bg-white overflow-hidden flex flex-col">
           
           {/* MODE: CALCULATOR (Classic view) */}
           {activeTab === 'calculator' && (
              <div className="flex-1 flex flex-col bg-gray-50 relative pb-[240px] sm:pb-[280px]">
                 <div ref={scrollRef} className="flex-1 p-4 sm:p-6 md:p-12 overflow-y-auto space-y-4 sm:space-y-6">
                    {calcHistory.map((item, idx) => (
                       <div key={idx} className="flex flex-col items-end gap-1.5 mb-3 animate-in fade-in slide-in-from-bottom-2">
                          <div className="text-gray-500 font-mono text-base sm:text-xl md:text-2xl"><PrettyMath expr={item.expr} /></div>
                          <div className="text-indigo-700 font-bold text-2xl sm:text-3xl md:text-5xl">= {item.res}</div>
                       </div>
                    ))}
                    <div className="flex flex-col items-end gap-2 mt-auto border-t border-gray-200 pt-4">
                       <div className="text-gray-800 font-mono text-3xl sm:text-4xl md:text-6xl min-h-[60px] sm:min-h-[80px] flex items-center tracking-wider overflow-x-auto w-full justify-end">
                          {calcInput ? <PrettyMath expr={calcInput} /> : <span className="text-gray-300">0</span>}
                       </div>
                    </div>
                 </div>
              </div>
           )}

           {/* MODE: GRAPHER (Canvas) — with touch support */}
           {activeTab !== 'calculator' && (
              <div
                className={`flex-1 relative ${isDragging ? 'cursor-grabbing' : activeToolMode === 'point' ? 'cursor-crosshair' : 'cursor-grab'}`}
                ref={containerRef}
                onMouseMove={handleCanvasMouseMove}
                onMouseLeave={handleCanvasMouseLeave}
                onMouseDown={handleCanvasMouseDown}
                onMouseUp={handleCanvasMouseUp}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
                style={{ touchAction: 'none' }}
              >
                 <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />

                 {/* Drag hint on mobile */}
                 <div className="sm:hidden absolute top-3 left-1/2 -translate-x-1/2 bg-gray-900/60 text-white text-[10px] px-3 py-1 rounded-full pointer-events-none z-10 font-medium">
                   Arrastra para mover · Usa +/− para zoom
                 </div>
                 
                 {tracePoint && activeToolMode === 'none' && (
                    <div className="absolute top-4 left-4 bg-white/95 backdrop-blur-md border shadow-xl px-3 py-2 rounded-xl font-mono text-xs sm:text-sm pointer-events-none z-10" style={{borderColor: tracePoint.color, color: tracePoint.color, borderWidth: '2px'}}>
                       <div className="font-bold border-b border-gray-100 pb-1 mb-1 opacity-70 uppercase text-[10px] tracking-wider">Trace: {tracePoint.eqId}</div>
                       <div className="text-gray-800">X: {tracePoint.x.toFixed(3)}</div>
                       <div className="text-gray-800">Y: {tracePoint.y.toFixed(3)}</div>
                    </div>
                 )}

                 {activeToolMode === 'point' && (
                    <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-gray-900/80 text-white backdrop-blur-md px-4 py-2 rounded-full font-bold text-xs sm:text-sm pointer-events-none z-10 shadow-lg animate-pulse flex items-center gap-2">
                       <Crosshair size={14} /> Toca el plano para colocar un punto
                    </div>
                 )}

                 {/* Zoom Controls — always visible, positioned relative to keyboard */}
                 <div className={`absolute right-3 flex flex-col bg-white/95 backdrop-blur rounded-2xl shadow-xl border border-gray-200 overflow-hidden z-10 transition-all duration-300
                   ${isKeyboardOpen ? 'bottom-[220px] sm:bottom-[300px]' : 'bottom-14 sm:bottom-16'}`}>
                    <button onClick={zoomIn} className="p-2.5 sm:p-3 text-gray-600 hover:bg-gray-100 hover:text-indigo-600 border-b border-gray-200 transition-colors"><ZoomIn size={18} className="sm:w-[22px] sm:h-[22px]"/></button>
                    <button onClick={resetZoom} className="p-2.5 sm:p-3 text-gray-600 hover:bg-gray-100 hover:text-indigo-600 border-b border-gray-200 transition-colors"><Home size={18} className="sm:w-[22px] sm:h-[22px]"/></button>
                    <button onClick={zoomOut} className="p-2.5 sm:p-3 text-gray-600 hover:bg-gray-100 hover:text-indigo-600 transition-colors"><ZoomOut size={18} className="sm:w-[22px] sm:h-[22px]"/></button>
                 </div>
              </div>
           )}

           {/* VIRTUAL KEYBOARD CONTAINER */}
           <div className={`absolute bottom-0 left-0 w-full bg-gray-100/98 backdrop-blur-md border-t border-gray-300 shadow-[0_-8px_30px_rgba(0,0,0,0.1)] transition-transform duration-300 ease-in-out z-20 ${isKeyboardOpen ? 'translate-y-0' : 'translate-y-full'}`}>

              <button onClick={() => setIsKeyboardOpen(!isKeyboardOpen)} className={`absolute right-4 sm:right-6 bg-gray-100/98 backdrop-blur-md border border-gray-300 border-b-0 px-4 sm:px-6 py-1.5 sm:py-2 rounded-t-2xl text-gray-600 font-bold flex items-center gap-2 hover:bg-white transition-colors shadow-[0_-5px_10px_rgba(0,0,0,0.05)] ${isKeyboardOpen ? '-top-9 sm:-top-10' : '-top-9 sm:-top-[42px] bg-white text-indigo-700'}`}>
                 <Keyboard size={16} className="sm:w-5 sm:h-5" />
                 {isKeyboardOpen ? <ChevronDown size={16} className="sm:w-5 sm:h-5"/> : <span className="uppercase text-[10px] sm:text-xs tracking-wider">Teclado</span>}
              </button>

              {/* Mobile: compact stacked layout. Desktop: side by side */}
              <div className="p-2 sm:p-4 max-w-6xl mx-auto flex flex-col md:flex-row gap-2 sm:gap-4">
                 {/* Functions Area */}
                 <div className="grid grid-cols-4 gap-1.5 sm:gap-2 md:flex-1">
                    {['sin(', 'cos(', 'tan(', 'log(', 'sqrt(', 'pi', 'e', 'abs(', '^2', '^', '(', ')', 'x'].map((k, i) => (
                       <button key={i}
                         onClick={() => insert(k === 'abs(' ? '|' : k)}
                         disabled={activeTab === 'calculator' && k === 'x'}
                         className={`bg-white border border-gray-200 rounded-xl font-mono font-bold transition-all shadow-sm active:scale-95
                           text-sm sm:text-base
                           ${activeTab === 'calculator' && k === 'x' ? 'opacity-30 cursor-not-allowed' : 'hover:bg-indigo-50'}
                           ${k === 'x' ? 'col-span-4 bg-indigo-600 text-white shadow-md shadow-indigo-600/20 py-2' : 'py-2.5 sm:py-3.5 text-gray-700'}`}>
                          {k === 'abs(' ? '|x|' : k === 'sqrt(' ? '√' : k === '^2' ? 'x²' : k === '^' ? 'xⁿ' : k}
                       </button>
                    ))}
                 </div>
                 {/* Numpad Area */}
                 <div className="grid grid-cols-5 gap-1.5 sm:gap-2 md:flex-[1.5]">
                    {['7','8','9','*','/','4','5','6','+','-','1','2','3','=','','0','.',''].map((k, i) => {
                       if (i === 14) return <button key={i} onClick={backspace} className="bg-white border border-rose-200 hover:bg-rose-50 active:scale-95 text-rose-500 rounded-xl flex items-center justify-center col-span-2 transition-all shadow-sm py-2.5"><Trash2 size={18} className="sm:w-6 sm:h-6"/></button>;
                       if (i === 17) return <button key={i} onClick={clear} className="bg-rose-500 hover:bg-rose-600 active:scale-95 text-white rounded-xl col-span-2 font-black shadow-md shadow-rose-500/20 transition-all text-base sm:text-lg py-2.5">AC</button>;
                       if (k === '=') return <button key={i} onClick={activeTab === 'calculator' ? calculateResult : () => {}} disabled={activeTab !== 'calculator'} className={`rounded-xl row-span-2 font-black shadow-md transition-all text-xl sm:text-2xl active:scale-95 ${activeTab === 'calculator' ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-600/30' : 'bg-gray-200 text-gray-400 cursor-not-allowed'}`}>=</button>;
                       return (
                         <button key={i} onClick={() => k && insert(k)} className={`bg-white border border-gray-200 rounded-xl py-2.5 sm:py-3.5 text-base sm:text-xl font-bold transition-all active:scale-95 shadow-sm ${['*','/','+','-'].includes(k) ? 'text-indigo-600 bg-indigo-50/50 border-indigo-100' : 'text-gray-800 hover:bg-gray-50'}`}>
                            {k === '*' ? '×' : k === '/' ? 'a/b' : k}
                         </button>
                       );
                    })}
                 </div>
              </div>
           </div>
        </div>

      </div>



      {/* Instructions Modal */}
      {showInstructions && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[60] flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="sticky top-0 bg-gradient-to-r from-indigo-600 to-indigo-800 text-white p-6 flex justify-between items-center shadow-md z-10">
              <h3 className="text-2xl font-black flex items-center gap-3"><FunctionSquare /> Cómo usar la Calculadora</h3>
              <button onClick={() => setShowInstructions(false)} className="text-white/80 hover:text-white bg-white/10 hover:bg-white/20 p-2 rounded-full transition-colors"><X size={20}/></button>
            </div>
            <div className="p-8 space-y-6">
              <div className="bg-indigo-50 border border-indigo-100 rounded-2xl p-5">
                <h4 className="font-bold text-indigo-800 mb-2 flex items-center gap-2"><Calculator size={18}/> Expresiones Matemáticas</h4>
                <p className="text-gray-600 text-sm leading-relaxed">
                  Para graficar una función, utiliza la variable <span className="font-mono bg-white px-1.5 py-0.5 rounded text-indigo-600 shadow-sm border border-indigo-100 border-b-2">x</span>. 
                  El gráfico se actualizará automáticamente. Puedes agregar nuevas ecuaciones haciendo clic en <b>"Agregar Entrada"</b>.
                </p>
              </div>
              
              <div className="bg-rose-50 border border-rose-100 rounded-2xl p-5">
                <h4 className="font-bold text-rose-800 mb-2 flex items-center gap-2"><Target size={18}/> Geometría Dinámica</h4>
                <ul className="text-gray-600 text-sm space-y-3 list-disc pl-5">
                  <li><b>Puntos:</b> Activa la herramienta y haz clic en el plano.</li>
                  <li><b>Deslizadores:</b> Crea variables (a, b, c) y úsalas en tus ecuaciones para ver cambios en tiempo real.</li>
                  <li><b>Raíces:</b> Encuentra automáticamente dónde la función cruza el eje X.</li>
                  <li><b>Ajuste Lineal:</b> Crea múltiples puntos y usa esta herramienta para trazar su línea de tendencia.</li>
                </ul>
              </div>

              <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-5">
                <h4 className="font-bold text-emerald-800 mb-2 flex items-center gap-2"><Move size={18}/> Navegación en el Plano</h4>
                <p className="text-gray-600 text-sm leading-relaxed mb-2">Haz <b>clic y arrastra</b> el plano para moverte libremente.</p>
                <p className="text-gray-600 text-sm leading-relaxed">Usa los botones de lupa a la derecha para acercar (<ZoomIn size={14} className="inline"/>) o alejar (<ZoomOut size={14} className="inline"/>) la vista. El botón (<Home size={14} className="inline"/>) centra el gráfico.</p>
              </div>
            </div>
            <div className="p-6 bg-gray-50 border-t border-gray-100">
               <button onClick={() => setShowInstructions(false)} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-indigo-600/30 transition-all hover:scale-[1.02] active:scale-95">¡Entendido!</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default ScientificCalculatorTool;
