import React, { useState } from 'react';
import {
  X, Activity, Droplets, Wheat, Target, Factory, Leaf,
  BarChart4, Calculator, LayoutDashboard, Map, TestTube,
  LineChart, Menu, TreePine, Sun, ThermometerSun, FileText,
  CheckCircle, AlertTriangle, Download, Plus, Trash2, HelpCircle,
  Sparkles, Loader2, Stethoscope
} from 'lucide-react';
import GanadoContent from './GanadoContent';

interface AgroTechProps {
  isOpen: boolean;
  onClose: () => void;
  onModalStateChange?: (hasActiveModal: boolean) => void;
}

/* ─────────────────────────── helpers ─────────────────────────── */
const ResultBox = ({ children }: { children: React.ReactNode }) => (
  <div className="mt-4 bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-sm text-emerald-900 space-y-1">
    {children}
  </div>
);

const Row = ({ label, value }: { label: string; value: string }) => (
  <div className="flex justify-between">
    <span className="font-medium text-gray-600">{label}</span>
    <span className="font-bold">{value}</span>
  </div>
);

/* ════════════════════════════════════════════════════════════════
   MÓDULO 1 – MODELACIÓN MATEMÁTICA
════════════════════════════════════════════════════════════════ */
const MathContent = () => {
  // Gompertz
  const [gA, setGA] = useState('');
  const [gK, setGK] = useState('');
  const [gResult, setGResult] = useState<{ age: number; weight: number }[] | null>(null);

  const simulateGompertz = () => {
    const A = parseFloat(gA);
    const K = parseFloat(gK);
    if (isNaN(A) || isNaN(K) || A <= 0 || K <= 0) return;
    const rows = [1, 2, 3, 4, 6, 8, 10].map(t => ({
      age: t,
      weight: +(A * Math.exp(-Math.exp(-K * (t - A / 2)))).toFixed(3),
    }));
    setGResult(rows);
  };

  // Raciones Mínimo Costo (Prog. Lineal simplificada)
  const [ingredients, setIngredients] = useState([
    { name: 'Maíz', protein: 8.5, energy: 3300, cost: 0.35 },
    { name: 'Soya', protein: 44, energy: 2450, cost: 0.65 },
  ]);
  const [proteinReq, setProteinReq] = useState('');
  const [energyReq, setEnergyReq] = useState('');
  const [dietResult, setDietResult] = useState<{ maiz: number; soya: number; cost: number } | null>(null);

  const calcDiet = () => {
    const pReq = parseFloat(proteinReq);
    const eReq = parseFloat(energyReq);
    if (isNaN(pReq) || isNaN(eReq) || pReq <= 0 || eReq <= 0) return;
    const [a, b] = ingredients;
    const x = (pReq - b.protein) / (a.protein - b.protein);
    if (x < 0 || x > 1) {
      setDietResult(null);
      alert('No se puede formular la dieta con los ingredientes actuales. Revisa los requerimientos.');
      return;
    }
    const cost = +(x * a.cost + (1 - x) * b.cost).toFixed(4);
    setDietResult({ maiz: +(x * 100).toFixed(1), soya: +((1 - x) * 100).toFixed(1), cost });
  };

  const addIngredient = () =>
    setIngredients(prev => [...prev, { name: 'Ingrediente', protein: 0, energy: 0, cost: 0 }]);

  // Capacidad Hídrica
  const [volume, setVolume] = useState('');
  const [oxygen, setOxygen] = useState('');
  const [fcr, setFcr] = useState('');
  const [carryResult, setCarryResult] = useState<string | null>(null);

  const calcCarry = () => {
    const V = parseFloat(volume);
    const O = parseFloat(oxygen);
    const F = parseFloat(fcr);
    if (isNaN(V) || isNaN(O) || isNaN(F) || V <= 0 || O <= 0 || F <= 0) return;
    // Simplified model: K = (V * O * 0.8 / F)  [kg/año estimado]
    const K = +((V * O * 0.8) / F).toFixed(2);
    setCarryResult(`Capacidad estimada: ${K} kg/año de biomasa en el cuerpo de agua.`);
  };

  return (
    <div className="animate-in fade-in duration-300 space-y-8">
      <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
        <Calculator className="text-blue-500" /> Modelación Matemática
      </h2>

      {/* Gompertz */}
      <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
        <h3 className="font-bold text-lg mb-1 text-gray-800 flex items-center gap-2">
          <LineChart className="text-emerald-500" size={20} /> Simulador Gompertz
        </h3>
        <p className="text-sm text-gray-500 mb-4">Proyección de crecimiento y peso asintótico en aves.</p>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Peso Asintótico A (kg)</label>
            <input type="number" value={gA} onChange={e => setGA(e.target.value)}
              placeholder="Ej: 2.5" className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-blue-500" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Tasa de Crecimiento K</label>
            <input type="number" value={gK} onChange={e => setGK(e.target.value)}
              placeholder="Ej: 0.15" className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-blue-500" />
          </div>
        </div>
        <button onClick={simulateGompertz}
          className="mt-4 w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium transition-colors">
          Simular Crecimiento
        </button>
        {gResult && (
          <ResultBox>
            <p className="font-semibold text-blue-700 mb-2">Proyección de peso por semana:</p>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-center">
                <thead><tr className="text-gray-500"><th className="py-1">Semana</th>{gResult.map(r => <th key={r.age}>{r.age}</th>)}</tr></thead>
                <tbody><tr className="font-bold text-emerald-800"><td>Peso (kg)</td>{gResult.map(r => <td key={r.age}>{r.weight}</td>)}</tr></tbody>
              </table>
            </div>
          </ResultBox>
        )}
      </div>

      {/* Raciones Mínimo Costo */}
      <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
        <h3 className="font-bold text-lg mb-1 text-gray-800 flex items-center gap-2">
          <TestTube className="text-purple-500" size={20} /> Raciones de Mínimo Costo
        </h3>
        <p className="text-sm text-gray-500 mb-4">Programación Lineal para dietas balanceadas.</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-3">
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Proteína requerida (%)</label>
            <input type="number" value={proteinReq} onChange={e => setProteinReq(e.target.value)}
              placeholder="Ej: 18"
              className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-purple-500" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Energía requerida (kcal/kg)</label>
            <input type="number" value={energyReq} onChange={e => setEnergyReq(e.target.value)}
              placeholder="Ej: 2900"
              className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-purple-500" />
          </div>
        </div>
        <div className="space-y-2 mb-3">
          {ingredients.map((ing, i) => (
            <div key={i} className="grid grid-cols-2 sm:grid-cols-4 gap-2 items-center text-xs">
              <input value={ing.name} onChange={e => { const arr = [...ingredients]; arr[i].name = e.target.value; setIngredients(arr); }}
                className="px-3 py-2 border border-gray-200 rounded-lg" placeholder="Nombre" />
              <input type="number" value={ing.protein} onChange={e => { const arr = [...ingredients]; arr[i].protein = +e.target.value; setIngredients(arr); }}
                className="px-3 py-2 border border-gray-200 rounded-lg" placeholder="Prot %" />
              <input type="number" value={ing.cost} onChange={e => { const arr = [...ingredients]; arr[i].cost = +e.target.value; setIngredients(arr); }}
                className="px-3 py-2 border border-gray-200 rounded-lg" placeholder="$/kg" />
              <button onClick={() => setIngredients(prev => prev.filter((_, j) => j !== i))}
                className="text-rose-500 hover:text-rose-700 flex justify-center col-span-2 sm:col-span-1"><Trash2 size={16} /></button>
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <button onClick={addIngredient} className="flex items-center gap-1 text-xs text-purple-600 hover:text-purple-800 font-medium px-3 py-2 border border-purple-200 rounded-lg">
            <Plus size={14} /> Ingrediente
          </button>
          <button onClick={calcDiet} className="flex-1 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-medium text-sm transition-colors">
            Calcular Dieta Óptima
          </button>
        </div>
        {dietResult && (
          <ResultBox>
            <p className="font-semibold text-purple-700 mb-2">Fórmula Óptima:</p>
            <Row label={ingredients[0]?.name ?? 'Ing. 1'} value={`${dietResult.maiz}%`} />
            <Row label={ingredients[1]?.name ?? 'Ing. 2'} value={`${dietResult.soya}%`} />
            <div className="border-t border-emerald-200 mt-2 pt-2">
              <Row label="Costo estimado" value={`$${dietResult.cost}/kg`} />
            </div>
          </ResultBox>
        )}
      </div>

      {/* Capacidad Hídrica */}
      <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
        <h3 className="font-bold text-lg mb-1 text-gray-800 flex items-center gap-2">
          <Droplets className="text-cyan-500" size={20} /> Capacidad Hídrica (Piscicultura)
        </h3>
        <p className="text-sm text-gray-500 mb-4">Calcula la carga máxima para cuerpos de agua.</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { label: 'Volumen agua (m³)', val: volume, set: setVolume, ph: '500' },
            { label: 'Oxígeno (mg/L)', val: oxygen, set: setOxygen, ph: '7' },
            { label: 'FCR (kg alim/kg pez)', val: fcr, set: setFcr, ph: '1.5' },
          ].map(({ label, val, set, ph }) => (
            <div key={label}>
              <label className="block text-xs font-semibold text-gray-500 mb-1">{label}</label>
              <input type="number" value={val} onChange={e => set(e.target.value)} placeholder={ph}
                className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-cyan-500" />
            </div>
          ))}
        </div>
        <button onClick={calcCarry}
          className="mt-4 w-full py-3 bg-cyan-600 hover:bg-cyan-700 text-white rounded-xl font-medium transition-colors">
          Calcular Capacidad de Carga
        </button>
        {carryResult && (
          <ResultBox>
            <p className="font-bold text-cyan-700">{carryResult}</p>
          </ResultBox>
        )}
      </div>
    </div>
  );
};

/* ════════════════════════════════════════════════════════════════
   MÓDULO 2 – AGRICULTURA DE PRECISIÓN
════════════════════════════════════════════════════════════════ */
const AgricultureContent = () => {
  const [soilData, setSoilData] = useState<{ ph: number; n: number; p: number; k: number } | null>(null);
  const [density, setDensity] = useState('');
  const [spacing, setSpacing] = useState('');
  const [waterRate, setWaterRate] = useState('');
  const [cropResult, setCropResult] = useState<{ plants: number; water: number; dose: number } | null>(null);
  const [etp, setEtp] = useState('');
  const [kc, setKc] = useState('');
  const [etcResult, setEtcResult] = useState<string | null>(null);

  // AI State
  const [symptoms, setSymptoms] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiDiagnostic, setAiDiagnostic] = useState<string | null>(null);

  const handleAIDiagnostic = () => {
    if (!symptoms.trim()) return;
    setAiLoading(true);
    setAiDiagnostic(null);

    const query = symptoms.toLowerCase();
    let diagnosticTitle = "Diagnóstico Agronómico General";
    let causes: string[] = [];
    let actions: string[] = [];
    let prevention: string[] = [];

    if (query.includes('amarill') || query.includes('clorosis')) {
      diagnosticTitle = "Clorosis Foliar / Deficiencia Nutricional (N o Fe)";
      causes = [
        "Deficiencia de nitrógeno si el amarillamiento inicia en hojas maduras.",
        "Deficiencia de hierro o magnesio si ocurre entre nervaduras de hojas jóvenes.",
        "Asfixia radicular por exceso de riego o drenaje deficiente."
      ];
      actions = [
        "Aplicar fertilización foliar correctiva con quelatos y nitrógeno balanceado.",
        "Evaluar la humedad del perfil del suelo y espaciar los ciclos de riego.",
        "Medir pH del sustrato (rango óptimo agronómico: 6.0 a 6.8)."
      ];
      prevention = ["Plan de nutrición fraccionado según etapa fenológica", "Monitoreo de conductividad eléctrica"];
    } else if (query.includes('mancha') || query.includes('negra') || query.includes('tizón') || query.includes('humedad')) {
      diagnosticTitle = "Afección Fúngica / Tizón / Antracnosis";
      causes = [
        "Presencia de inóculo fúngico activo favorecido por alta humedad relativa (>80%).",
        "Salpicaduras de agua sobre hojas basales por riego o lluvia directa."
      ];
      actions = [
        "Poda fitosanitaria de material vegetal afectado y desinfección de herramientas.",
        "Aplicación preventiva/curativa de caldo bordelés o fungicida a base de cobre.",
        "Mejorar ventilación del cultivo mediante deshoje de aireación."
      ];
      prevention = ["Densidad de siembra adecuada", "Tratamiento biológico preventivo con Trichoderma harzianum"];
    } else if (query.includes('blanca') || query.includes('polvo') || query.includes('ceniza') || query.includes('oídio')) {
      diagnosticTitle = "Oídio / Mildiú Ectoparásito";
      causes = [
        "Desarrollo fúngico superficial estimulado por sombreamiento y estrés térmico."
      ];
      actions = [
        "Fumigación con azufre micronizado o bicarbonato de potasio al 0.5%.",
        "Aumentar penetración de radiación solar en el dosel vegetal."
      ];
      prevention = ["Rotación de cultivos", "Eliminación de malezas hospederas"];
    } else if (query.includes('plaga') || query.includes('insecto') || query.includes('mosca') || query.includes('ácaro') || query.includes('gusano')) {
      diagnosticTitle = "Monitoreo y Control de Plagas Artrópodas";
      causes = [
        "Población de insectos plaga sobrepasando el umbral económico de tolerancia."
      ];
      actions = [
        "Instalación de trampas cromáticas para captura masiva y monitoreo.",
        "Aplicación de extracto botánico (Neem) o jabón potásico al 2% al atardecer.",
        "Introducción de parasitoides o depredadores benéficos."
      ];
      prevention = ["Corredores biológicos", "Muestreo semanal sistemático"];
    } else {
      diagnosticTitle = "Evaluación Fisiológica y Fitopatológica";
      causes = [
        "Estrés abiótico (hídrico, térmico) o interacción patogénica temprana."
      ];
      actions = [
        "Revisar el sistema radicular descartando pudrición o nematodos.",
        "Monitorear temperatura del microclima y régimen de riego.",
        "Aplicar bioestimulante con aminoácidos libres para recuperar vigor."
      ];
      prevention = ["Mantenimiento de materia orgánica del suelo", "Análisis foliar periódico"];
    }

    const report = `**${diagnosticTitle}**\n\n` +
      `**Causas identificadas:**\n` + causes.map(c => `- ${c}`).join('\n') + `\n\n` +
      `**Plan de acción técnico:**\n` + actions.map(a => `- ${a}`).join('\n') + `\n\n` +
      `**Medidas preventivas:**\n` + prevention.map(p => `- ${p}`).join('\n');

    setTimeout(() => {
      setAiDiagnostic(report);
      setAiLoading(false);
    }, 250);
  };

  const importSoil = () => {
    setSoilData({ ph: 6.2, n: 45, p: 28, k: 180 });
  };

  const calcAgro = () => {
    const d = parseFloat(density);
    const s = parseFloat(spacing);
    const w = parseFloat(waterRate) || 4.5;
    if (isNaN(d) || isNaN(s) || d <= 0 || s <= 0) return;
    const area = 10000;
    const plants = Math.round(area / (s * s));
    const water = +(plants * w * 0.001).toFixed(1);
    const dose = +(d * 0.05).toFixed(0);
    setCropResult({ plants, water, dose });
  };

  const calcETP = () => {
    const E = parseFloat(etp);
    const K = parseFloat(kc);
    if (isNaN(E) || isNaN(K)) return;
    setEtcResult(`ETc = ${(E * K).toFixed(2)} mm/día — Lámina neta: ${(E * K * 7).toFixed(1)} mm/semana`);
  };

  return (
    <div className="animate-in fade-in duration-300 space-y-8">
      <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
        <Target className="text-amber-500" /> Agricultura de Precisión
      </h2>

      {/* VRA */}
      <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
        <div className="h-48 bg-amber-50 rounded-xl mb-4 flex items-center justify-center border-2 border-dashed border-amber-200 relative overflow-hidden">
          {soilData ? (
            <div className="grid grid-cols-4 gap-3 p-4 w-full">
              {[
                { label: 'pH', value: soilData.ph, color: 'bg-blue-100 text-blue-800' },
                { label: 'N (mg/kg)', value: soilData.n, color: 'bg-green-100 text-green-800' },
                { label: 'P (mg/kg)', value: soilData.p, color: 'bg-amber-100 text-amber-800' },
                { label: 'K (mg/kg)', value: soilData.k, color: 'bg-purple-100 text-purple-800' },
              ].map(item => (
                <div key={item.label} className={`${item.color} rounded-xl p-3 text-center`}>
                  <div className="text-xs font-semibold opacity-70">{item.label}</div>
                  <div className="text-2xl font-black">{item.value}</div>
                </div>
              ))}
            </div>
          ) : (
            <Map className="text-amber-400" size={48} />
          )}
        </div>
        <h3 className="font-bold text-lg mb-1 text-gray-800">Mapas de Dosis Variable (VRA)</h3>
        <p className="text-sm text-gray-600 mb-3">Importa datos de suelo para generar mapas de fertilización por zonas.</p>
        <button onClick={importSoil}
          className="flex items-center gap-2 text-amber-700 font-medium text-sm px-4 py-2 bg-amber-50 border border-amber-200 rounded-lg hover:bg-amber-100 transition-colors">
          <TestTube size={16} /> {soilData ? 'Datos cargados ✓' : 'Importar datos de suelo'}
        </button>
        {soilData && (
          <ResultBox>
            <p className="font-semibold text-amber-700">Recomendación VRA:</p>
            <Row label="N aplicar" value={`${Math.max(0, 80 - soilData.n).toFixed(0)} kg/ha`} />
            <Row label="P aplicar" value={`${Math.max(0, 40 - soilData.p).toFixed(0)} kg/ha`} />
            <Row label="K aplicar" value={`${Math.max(0, 200 - soilData.k).toFixed(0)} kg/ha`} />
          </ResultBox>
        )}
      </div>

      {/* Calculadora Agronómica */}
      <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
        <h3 className="font-bold text-lg mb-1 text-gray-800 flex items-center gap-2">
          <Wheat className="text-green-500" size={20} /> Calculadora Agronómica
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
          {[
            { label: 'Densidad (pl/ha)', val: density, set: setDensity, ph: 'Ej: 25000' },
            { label: 'Espaciado (m)', val: spacing, set: setSpacing, ph: 'Ej: 0.4' },
            { label: 'Agua (L/pl/día)', val: waterRate, set: setWaterRate, ph: 'Ej: 4.5' },
          ].map(({ label, val, set, ph }) => (
            <div key={label}>
              <label className="block text-xs font-semibold text-gray-500 mb-1">{label}</label>
              <input type="number" value={val} onChange={e => set(e.target.value)} placeholder={ph}
                className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-green-500" />
            </div>
          ))}
        </div>
        <button onClick={calcAgro}
          className="w-full py-3 bg-green-600 hover:bg-green-700 text-white rounded-xl font-medium transition-colors">
          Calcular
        </button>
        {cropResult && (
          <ResultBox>
            <Row label="Plantas/ha (real)" value={`${cropResult.plants.toLocaleString()}`} />
            <Row label="Agua requerida" value={`${cropResult.water} m³/ha/día`} />
            <Row label="Dosis N sugerida" value={`${cropResult.dose} kg/ha`} />
          </ResultBox>
        )}
      </div>

      {/* Evapotranspiración */}
      <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
        <h3 className="font-bold text-lg mb-1 text-gray-800 flex items-center gap-2">
          <ThermometerSun className="text-orange-500" size={20} /> Evapotranspiración y Clima
        </h3>
        <p className="text-sm text-gray-500 mb-4">Calcula la ETc (cultivo) a partir de la ETo y el coeficiente Kc.</p>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">ETo (mm/día)</label>
            <input type="number" value={etp} onChange={e => setEtp(e.target.value)} placeholder="Ej: 5.2"
              className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-orange-500" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Kc cultivo</label>
            <input type="number" value={kc} onChange={e => setKc(e.target.value)} placeholder="Ej: 1.15"
              className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-orange-500" />
          </div>
        </div>
        <button onClick={calcETP}
          className="mt-4 w-full py-3 bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-medium transition-colors">
          Calcular ETc
        </button>
        {etcResult && (
          <ResultBox>
            <p className="font-bold text-orange-700">{etcResult}</p>
          </ResultBox>
        )}
      </div>

      {/* Sistema Experto de Diagnóstico Agronómico */}
      <div className="bg-gradient-to-br from-emerald-50 to-teal-50 rounded-2xl p-6 border border-emerald-200 shadow-sm">
        <h3 className="font-bold text-lg mb-1 text-emerald-900 flex items-center gap-2">
          <Stethoscope className="text-emerald-600" size={20} /> Sistema Experto de Diagnóstico Fitopatológico
        </h3>
        <p className="text-sm text-emerald-700 mb-4">
          Describe los síntomas observados en tu cultivo (hojas amarillas, manchas, plagas, marchitez) y obtén un protocolo técnico de manejo fitosanitario.
        </p>
        
        <textarea 
          value={symptoms}
          onChange={e => setSymptoms(e.target.value)}
          placeholder="Ej: Las hojas de mi tomate tienen manchas negras con bordes amarillos en las hojas inferiores, y hace mucha humedad..."
          className="w-full h-24 px-4 py-3 bg-white border border-emerald-300 rounded-xl outline-none focus:border-emerald-500 text-sm mb-3 resize-none shadow-inner"
        />
        
        <button 
          onClick={handleAIDiagnostic}
          disabled={aiLoading || !symptoms.trim()}
          className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {aiLoading ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
          {aiLoading ? 'Analizando síntomas...' : 'Generar Diagnóstico Experto'}
        </button>

        {aiDiagnostic && (
          <div className="mt-4 bg-white/80 rounded-xl p-5 border border-emerald-200 shadow-sm">
            <div className="flex items-center gap-2 mb-3 border-b border-emerald-100 pb-2">
              <Sparkles size={16} className="text-emerald-500" />
              <span className="font-black text-emerald-800 text-sm uppercase tracking-wide">Reporte Agronómico</span>
            </div>
            <div className="text-sm text-gray-700 prose prose-emerald prose-sm max-w-none [&>ul]:pl-4 [&>ul]:list-disc [&>ul]:my-2 [&>p]:my-2">
              {aiDiagnostic.split('\n').map((line, i) => (
                <p key={i} className={line.startsWith('- ') || line.startsWith('* ') ? 'pl-4 relative before:content-["•"] before:absolute before:left-0 before:text-emerald-500 my-1' : ''}>
                  {line.replace(/^[-*]\s*/, '')}
                </p>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/* ════════════════════════════════════════════════════════════════
   MÓDULO 3 – PRODUCCIÓN PECUARIA
════════════════════════════════════════════════════════════════ */
const LivestockContent = () => {
  const [alerts, setAlerts] = useState<string[]>([]);
  const [checklist, setChecklist] = useState([
    { label: 'Desinfección de entrada', done: false },
    { label: 'Control de plagas', done: false },
    { label: 'Registro de mortalidad', done: false },
    { label: 'Limpieza de comederos', done: false },
    { label: 'Revisión de bebederos', done: false },
  ]);
  const [integratedResult, setIntegratedResult] = useState<string | null>(null);
  const [peces, setPeces] = useState('');
  const [aves, setAves] = useState('');

  const toggleCheck = (i: number) => {
    const next = [...checklist];
    next[i].done = !next[i].done;
    setChecklist(next);
    const done = next.filter(c => c.done).length;
    if (done === next.length) setAlerts(['✅ Protocolo de bioseguridad completado al 100%.']);
    else if (next.length - done <= 2) setAlerts(['⚠️ Faltan pocas tareas para completar el protocolo.']);
    else setAlerts([]);
  };

  const calcIntegrated = () => {
    const p = parseFloat(peces);
    const a = parseFloat(aves);
    if (isNaN(p) || isNaN(a)) return;
    const efluente = +(a * 0.12).toFixed(1); // kg N/día
    const capacidad = +(p * 0.015).toFixed(1); // kg N absorbido/día
    const balance = +(efluente - capacidad).toFixed(1);
    setIntegratedResult(
      `Excreta avícola: ${efluente} kg N/día | Absorción piscícola: ${capacidad} kg N/día | Balance: ${balance > 0 ? `+${balance} (exceso, aumentar peces)` : `${balance} (equilibrado)`}`
    );
  };

  return (
    <div className="animate-in fade-in duration-300 space-y-8">
      <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
        <Activity className="text-rose-500" /> Producción Pecuaria
      </h2>

      {/* Gráfico de producción */}
      <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
        <h3 className="font-bold text-lg mb-4 text-gray-800">Control de Producción Avícola</h3>
        <div className="h-48 bg-gray-50 rounded-xl flex items-end p-4 gap-2 mb-4">
          {[60, 45, 80, 50, 95, 70, 85].map((h, i) => (
            <div key={i} className="flex-1 flex flex-col items-center gap-1">
              <span className="text-xs text-gray-500">{h}%</span>
              <div className="w-full bg-rose-400 rounded-t-md hover:bg-rose-500 transition-colors" style={{ height: `${h * 1.6}px` }}></div>
              <span className="text-xs text-gray-400">S{i + 1}</span>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-4 text-sm">
          <div className="bg-rose-50 px-4 py-2 rounded-lg text-rose-800 font-medium">Mortalidad: 2.1%</div>
          <div className="bg-green-50 px-4 py-2 rounded-lg text-green-800 font-medium">Conversión: 1.5</div>
          <div className="bg-blue-50 px-4 py-2 rounded-lg text-blue-800 font-medium">Uniformidad: 82%</div>
        </div>
      </div>

      {/* Bioseguridad */}
      <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
        <h3 className="font-bold text-lg mb-1 text-gray-800 flex items-center gap-2">
          <TreePine className="text-sky-500" size={20} /> Protocolos de Bioseguridad
        </h3>
        <p className="text-sm text-gray-500 mb-4">Marca las tareas completadas en tu granja hoy.</p>
        {alerts.map((a, i) => (
          <div key={i} className="mb-3 p-3 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-800">{a}</div>
        ))}
        <div className="space-y-2">
          {checklist.map((item, i) => (
            <button key={i} onClick={() => toggleCheck(i)}
              className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-all text-left ${item.done ? 'bg-green-50 border-green-200 text-green-800' : 'bg-gray-50 border-gray-200 text-gray-700 hover:border-sky-300'}`}>
              <CheckCircle size={18} className={item.done ? 'text-green-500' : 'text-gray-300'} />
              <span className={`font-medium text-sm ${item.done ? 'line-through opacity-60' : ''}`}>{item.label}</span>
            </button>
          ))}
        </div>
        <div className="mt-3 text-xs text-gray-400 text-right">
          {checklist.filter(c => c.done).length}/{checklist.length} completadas
        </div>
      </div>

      {/* Integrado Acuapónico */}
      <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
        <h3 className="font-bold text-lg mb-1 text-gray-800 flex items-center gap-2">
          <Droplets className="text-blue-500" size={20} /> Gestión Integrada (Acuapónica)
        </h3>
        <p className="text-sm text-gray-500 mb-4">Acople piscicultura y avicultura para sistemas circulares. Evalúa el balance de nitrógeno.</p>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">N° de aves</label>
            <input type="number" value={aves} onChange={e => setAves(e.target.value)} placeholder="Ej: 500"
              className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-blue-500" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">N° de peces</label>
            <input type="number" value={peces} onChange={e => setPeces(e.target.value)} placeholder="Ej: 1000"
              className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-blue-500" />
          </div>
        </div>
        <button onClick={calcIntegrated}
          className="mt-4 w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium transition-colors">
          Calcular Balance
        </button>
        {integratedResult && (
          <ResultBox>
            <p className="font-medium text-blue-800">{integratedResult}</p>
          </ResultBox>
        )}
      </div>
    </div>
  );
};

/* ════════════════════════════════════════════════════════════════
   TRAZABILIDAD DE LA CADENA — componente funcional
════════════════════════════════════════════════════════════════ */
const ETAPAS_TRAZ = [
  { label: 'Finca Productora', emoji: '🌾' },
  { label: 'Acopio', emoji: '🏭' },
  { label: 'Transformación', emoji: '⚙️' },
  { label: 'Distribuidor', emoji: '🚚' },
  { label: 'Consumidor', emoji: '🏪' },
] as const;

const ESTADOS_TRAZ = ['En tránsito', 'Procesando', 'Almacenado', 'Entregado', 'Devuelto'];

interface LoteTraz {
  id: string;
  producto: string;
  etapa: number;
  temperatura: string;
  estado: string;
  responsable: string;
  observacion: string;
  historial: { etapaIdx: number; fecha: string; responsable: string; nota: string }[];
}

const TrazabilidadPanel: React.FC = () => {
  const [lotes, setLotes] = React.useState<LoteTraz[]>([]);
  const [activeEtapa, setActiveEtapa] = React.useState<number | null>(null);
  const [showForm, setShowForm] = React.useState(false);
  const [expanded, setExpanded] = React.useState<string | null>(null);
  const [nextNum, setNextNum] = React.useState(1);
  // form fields
  const [fProd, setFProd] = React.useState('');
  const [fTemp, setFTemp] = React.useState('');
  const [fEst, setFEst] = React.useState('En tránsito');
  const [fResp, setFResp] = React.useState('');
  const [fObs, setFObs] = React.useState('');

  const now = () => new Date().toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' });

  const addLote = () => {
    if (!fProd.trim()) return;
    const id = `L-${new Date().getFullYear()}-${String(nextNum).padStart(3, '0')}`;
    setLotes(p => [...p, {
      id, producto: fProd, etapa: 0,
      temperatura: fTemp, estado: fEst, responsable: fResp, observacion: fObs,
      historial: [{ etapaIdx: 0, fecha: now(), responsable: fResp, nota: `Lote creado en ${ETAPAS_TRAZ[0].label}` }],
    }]);
    setNextNum(n => n + 1);
    setFProd(''); setFTemp(''); setFEst('En tránsito'); setFResp(''); setFObs('');
    setShowForm(false);
  };

  const advance = (id: string) =>
    setLotes(p => p.map(l => {
      if (l.id !== id || l.etapa >= ETAPAS_TRAZ.length - 1) return l;
      const ne = l.etapa + 1;
      return { ...l, etapa: ne,
        estado: ne === ETAPAS_TRAZ.length - 1 ? 'Entregado' : l.estado,
        historial: [...l.historial, { etapaIdx: ne, fecha: now(), responsable: l.responsable, nota: `Avanzó a ${ETAPAS_TRAZ[ne].label}` }] };
    }));

  const retreat = (id: string) =>
    setLotes(p => p.map(l => {
      if (l.id !== id || l.etapa <= 0) return l;
      const ne = l.etapa - 1;
      return { ...l, etapa: ne,
        historial: [...l.historial, { etapaIdx: ne, fecha: now(), responsable: l.responsable, nota: `Retrocedió a ${ETAPAS_TRAZ[ne].label}` }] };
    }));

  const updateLote = (id: string, field: 'temperatura' | 'estado' | 'responsable', val: string) =>
    setLotes(p => p.map(l => l.id === id ? { ...l, [field]: val } : l));

  const removeLote = (id: string) => setLotes(p => p.filter(l => l.id !== id));

  const visible = activeEtapa === null ? lotes : lotes.filter(l => l.etapa === activeEtapa);
  const counts = ETAPAS_TRAZ.map((_, i) => lotes.filter(l => l.etapa === i).length);

  const estadoColor: Record<string, string> = {
    'En tránsito': 'bg-amber-100 text-amber-800',
    'Procesando': 'bg-blue-100 text-blue-800',
    'Almacenado': 'bg-gray-100 text-gray-700',
    'Entregado': 'bg-emerald-100 text-emerald-800',
    'Devuelto': 'bg-red-100 text-red-800',
  };

  return (
    <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between sm:pr-10">
        <h3 className="font-bold text-lg text-gray-800">🔗 Trazabilidad de la Cadena</h3>
        <button onClick={() => setShowForm(v => !v)}
          className="flex items-center gap-1.5 px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-colors">
          <Plus size={14} /> Nuevo Lote
        </button>
      </div>

      {/* Formulario nuevo lote */}
      {showForm && (
        <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-4 space-y-3 animate-in fade-in duration-200">
          <p className="font-bold text-indigo-700 text-sm">Registrar nuevo lote</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1">Producto *</label>
              <input value={fProd} onChange={e => setFProd(e.target.value)} placeholder="Ej: Leche cruda, Queso..."
                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg outline-none focus:border-indigo-500 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1">Responsable</label>
              <input value={fResp} onChange={e => setFResp(e.target.value)} placeholder="Nombre"
                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg outline-none focus:border-indigo-500 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1">Temperatura (°C)</label>
              <input type="number" value={fTemp} onChange={e => setFTemp(e.target.value)} placeholder="Ej: 4.0"
                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg outline-none focus:border-indigo-500 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1">Estado inicial</label>
              <select value={fEst} onChange={e => setFEst(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg outline-none focus:border-indigo-500 text-sm">
                {ESTADOS_TRAZ.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-gray-500 mb-1">Observación</label>
              <input value={fObs} onChange={e => setFObs(e.target.value)} placeholder="Notas iniciales del lote"
                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg outline-none focus:border-indigo-500 text-sm" />
            </div>
          </div>
          <div className="flex gap-2 pt-1">
            <button onClick={addLote}
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm transition-colors">Registrar</button>
            <button onClick={() => setShowForm(false)}
              className="px-4 py-2 bg-white border border-gray-200 hover:bg-gray-50 text-gray-600 rounded-xl text-sm transition-colors">Cancelar</button>
          </div>
        </div>
      )}

      {/* Filtros de etapa */}
      <div className="flex flex-wrap gap-2">
        <button onClick={() => setActiveEtapa(null)}
          className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
            activeEtapa === null ? 'bg-gray-800 text-white border-gray-800' : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'
          }`}>
          Todos ({lotes.length})
        </button>
        {ETAPAS_TRAZ.map((et, i) => (
          <button key={i} onClick={() => setActiveEtapa(activeEtapa === i ? null : i)}
            className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
              activeEtapa === i
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                : 'bg-white text-gray-600 border-gray-200 hover:border-indigo-300 hover:text-indigo-700'
            }`}>
            <span>{et.emoji}</span>
            <span className="hidden sm:inline">{et.label}</span>
            {counts[i] > 0 && (
              <span className={`px-1.5 rounded-full font-black ${
                activeEtapa === i ? 'bg-white/30 text-white' : 'bg-indigo-100 text-indigo-700'
              }`}>{counts[i]}</span>
            )}
          </button>
        ))}
      </div>

      {/* Visualización de cadena */}
      <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto pb-1 text-xs">
        {ETAPAS_TRAZ.map((et, i) => (
          <React.Fragment key={i}>
            <button
              onClick={() => setActiveEtapa(activeEtapa === i ? null : i)}
              className={`flex items-center gap-1 px-3 py-2 rounded-xl border-2 whitespace-nowrap font-semibold transition-all ${
                activeEtapa === i
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-lg'
                  : 'border-gray-200 text-gray-600 hover:border-indigo-300 bg-white'
              }`}>
              {et.emoji} <span className="hidden sm:inline">{et.label}</span>
              {counts[i] > 0 && (
                <span className={`ml-1 px-1.5 rounded-full font-black text-xs ${
                  activeEtapa === i ? 'bg-white/30 text-white' : 'bg-indigo-100 text-indigo-700'
                }`}>{counts[i]}</span>
              )}
            </button>
            {i < ETAPAS_TRAZ.length - 1 && (
              <span className="text-gray-300 font-bold shrink-0">→</span>
            )}
          </React.Fragment>
        ))}
      </div>

      {/* Lista de lotes */}
      {visible.length === 0 ? (
        <div className="text-center py-10 text-gray-400">
          <div className="text-4xl mb-2">📦</div>
          <p className="text-sm font-medium">
            {lotes.length === 0
              ? 'No hay lotes registrados. Usa “Nuevo Lote” para comenzar.'
              : 'No hay lotes en esta etapa.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map(lote => {
            const et = ETAPAS_TRAZ[lote.etapa];
            const isExp = expanded === lote.id;
            return (
              <div key={lote.id} className="border border-gray-200 rounded-xl overflow-hidden">
                {/* Card body */}
                <div className="flex items-start gap-3 p-4 bg-white">
                  <div className="text-2xl shrink-0 mt-0.5">{et.emoji}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <div>
                        <span className="font-black text-gray-900 text-sm">{lote.id}</span>
                        <span className="ml-2 text-sm text-gray-600">{lote.producto}</span>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold shrink-0 ${estadoColor[lote.estado] || 'bg-gray-100 text-gray-700'}`}>
                        {lote.estado}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-3 mt-1 text-xs text-gray-500">
                      <span><span className="font-semibold text-gray-700">Etapa:</span> {et.label}</span>
                      {lote.temperatura && <span>🌡️ <span className="font-semibold text-blue-700">{lote.temperatura} °C</span></span>}
                      {lote.responsable && <span>👤 {lote.responsable}</span>}
                      {lote.observacion && <span className="italic opacity-70">{lote.observacion}</span>}
                    </div>
                    {/* Editable inline */}
                    <div className="flex flex-wrap gap-2 mt-3">
                      <input type="number" value={lote.temperatura}
                        onChange={e => updateLote(lote.id, 'temperatura', e.target.value)}
                        placeholder="Temp °C"
                        className="w-24 px-2 py-1.5 bg-blue-50 border border-blue-200 rounded-lg text-xs outline-none focus:border-blue-500" />
                      <select value={lote.estado}
                        onChange={e => updateLote(lote.id, 'estado', e.target.value)}
                        className="px-2 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs outline-none focus:border-indigo-500">
                        {ESTADOS_TRAZ.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                  </div>
                </div>
                {/* Actions */}
                <div className="flex items-center gap-2 px-4 py-2 bg-gray-50 border-t border-gray-100 flex-wrap">
                  <button onClick={() => retreat(lote.id)} disabled={lote.etapa === 0}
                    className="px-3 py-1.5 text-xs font-semibold border rounded-lg bg-white text-gray-600 border-gray-200 hover:border-gray-400 disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
                    ← Retroceder
                  </button>
                  {/* Barra de progreso */}
                  <div className="flex-1 flex items-center gap-1 min-w-16">
                    {ETAPAS_TRAZ.map((_, idx) => (
                      <div key={idx} className={`h-2 rounded-full flex-1 transition-all duration-300 ${
                        idx <= lote.etapa ? 'bg-indigo-500' : 'bg-gray-200'
                      }`} />
                    ))}
                  </div>
                  <button onClick={() => advance(lote.id)} disabled={lote.etapa === ETAPAS_TRAZ.length - 1}
                    className="px-3 py-1.5 text-xs font-bold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
                    Avanzar →
                  </button>
                  <button onClick={() => setExpanded(isExp ? null : lote.id)}
                    className="px-3 py-1.5 text-xs font-semibold border border-gray-200 bg-white text-gray-500 rounded-lg hover:bg-gray-100 transition-colors">
                    {isExp ? 'Ocultar' : '📜 Historial'} ({lote.historial.length})
                  </button>
                  <button onClick={() => removeLote(lote.id)}
                    className="p-1.5 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors ml-auto">
                    <Trash2 size={14} />
                  </button>
                </div>
                {/* Historial */}
                {isExp && (
                  <div className="border-t border-gray-100 p-4 bg-indigo-50/40 space-y-3 animate-in fade-in duration-200">
                    <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">Historial de movimientos</p>
                    {lote.historial.map((h, idx) => (
                      <div key={idx} className="flex gap-3 items-start text-xs">
                        <div className="w-6 h-6 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center font-black shrink-0 mt-0.5 text-xs">
                          {idx + 1}
                        </div>
                        <div>
                          <span className="font-bold text-gray-700">
                            {ETAPAS_TRAZ[h.etapaIdx]?.emoji} {ETAPAS_TRAZ[h.etapaIdx]?.label}
                          </span>
                          <span className="text-gray-400 ml-2">{h.fecha}</span>
                          <p className="text-gray-500 mt-0.5">{h.nota}{h.responsable ? ` — ${h.responsable}` : ''}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* ════════════════════════════════════════════════════════════════
   MÓDULO 4 – AGROINDUSTRIA (with interactive thermal calc)
════════════════════════════════════════════════════════════════ */
const IndustryContent = () => {
  const [temp, setTemp] = useState('');
  const [dRef, setDRef] = useState('');
  const [zVal, setZVal] = useState('');
  const [targetLog, setTargetLog] = useState('');
  const [thermalResult, setThermalResult] = useState<{ D: number; F: number; safe: boolean } | null>(null);

  const calcThermal = () => {
    const T = parseFloat(temp);
    const D = parseFloat(dRef);
    const z = parseFloat(zVal);
    const n = parseFloat(targetLog);
    if (isNaN(T) || isNaN(D) || isNaN(z) || isNaN(n) || z === 0) return;
    const Dop = +(D * Math.pow(10, -(T - 72) / z)).toFixed(4);
    const F = +(Dop * n).toFixed(3);
    setThermalResult({ D: Dop, F, safe: T >= 65 && F < 60 });
  };

  return (
    <div className="animate-in fade-in duration-300 space-y-8">
      <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
        <Factory className="text-indigo-500" /> Agroindustria y Valor
      </h2>

      {/* Tratamiento Térmico */}
      <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
        <h3 className="font-bold text-lg mb-1 text-gray-800">Procesamiento Térmico (Lácteos)</h3>
        <p className="text-sm text-gray-600 mb-4">Parámetros cinéticos para pasteurización y esterilización.</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
          {[
            { label: 'Temperatura (°C)', val: temp, set: setTemp, ph: 'Ej: 72' },
            { label: 'D ref (min) a 72°C', val: dRef, set: setDRef, ph: 'Ej: 1.2' },
            { label: 'Valor z (°C)', val: zVal, set: setZVal, ph: 'Ej: 10' },
            { label: 'Reducción log', val: targetLog, set: setTargetLog, ph: 'Ej: 5' },
          ].map(({ label, val, set, ph }) => (
            <div key={label}>
              <label className="block text-xs font-semibold text-gray-500 mb-1">{label}</label>
              <input type="number" value={val} onChange={e => set(e.target.value)} placeholder={ph}
                className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg outline-none text-sm focus:border-indigo-500" />
            </div>
          ))}
        </div>
        <button onClick={calcThermal}
          className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-medium transition-colors">
          Calcular Tratamiento Térmico
        </button>
        {thermalResult && (
          <ResultBox>
            <Row label={`D a ${temp}°C`} value={`${thermalResult.D} min`} />
            <Row label="Tiempo total F" value={`${thermalResult.F} min`} />
            <div className={`flex items-center gap-2 mt-2 font-bold ${thermalResult.safe ? 'text-green-700' : 'text-red-700'}`}>
              {thermalResult.safe ? <CheckCircle size={16} /> : <AlertTriangle size={16} />}
              {thermalResult.safe ? 'Proceso seguro según norma HTST' : 'Revisar parámetros — proceso fuera de norma'}
            </div>
          </ResultBox>
        )}
      </div>

      {/* Trazabilidad — componente funcional */}
      <TrazabilidadPanel />
    </div>
  );
};

/* ════════════════════════════════════════════════════════════════
   MÓDULO 5 – SOSTENIBILIDAD
════════════════════════════════════════════════════════════════ */
const SustainabilityContent = () => {
  const [esgGenerated, setEsgGenerated] = useState(false);
  const [foodAnalysis, setFoodAnalysis] = useState(false);
  const [co2, setCo2] = useState('');
  const [area, setArea] = useState('');
  const [co2Result, setCo2Result] = useState<string | null>(null);

  const generateESG = () => setEsgGenerated(true);
  const analyzeFood = () => setFoodAnalysis(true);

  const calcCO2 = () => {
    const c = parseFloat(co2);
    const a = parseFloat(area);
    if (isNaN(c) || isNaN(a) || a <= 0) return;
    const perHa = (c / a).toFixed(2);
    const trees = Math.ceil(c / 21.77);
    setCo2Result(`${perHa} t CO2e/ha — Se requieren ${trees} árboles/año para compensar.`);
  };

  const downloadReport = () => {
    const content = `REPORTE ESG – AgroTech 360\n\nFecha: ${new Date().toLocaleDateString('es-CO')}\n\nIndicadores ambientales:\n- Huella de carbono: 14.2 kg CO2e/kg\n- Reducción vs semestre anterior: -12%\n- Eficiencia hídrica: 87%\n\nIndicadores sociales:\n- Empleos directos: 45\n- Capacitaciones: 12\n\nGobernanza:\n- Auditorías completadas: 3/3\n- Certificaciones vigentes: ISO 14001\n`;
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'Reporte_ESG_AgroTech360.txt'; a.click();
  };

  return (
    <div className="animate-in fade-in duration-300 space-y-8">
      <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
        <Leaf className="text-emerald-500" /> Sostenibilidad
      </h2>

      {/* Huella de Carbono calculable */}
      <div className="bg-emerald-900 rounded-2xl p-8 text-white relative overflow-hidden">
        <Leaf className="absolute -right-10 -bottom-10 text-emerald-800 opacity-50" size={150} />
        <div className="relative z-10">
          <h3 className="font-bold text-xl mb-2 text-emerald-50">Huella de Carbono</h3>
          <p className="text-emerald-200 text-sm mb-4">Metodología Agrecalc. Ingresa tus datos:</p>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-xs font-semibold text-emerald-300 mb-1">Emisiones totales (t CO2e)</label>
              <input type="number" value={co2} onChange={e => setCo2(e.target.value)} placeholder="Ej: 142"
                className="w-full px-4 py-2 bg-emerald-800/50 border border-emerald-700 rounded-lg text-white placeholder:text-emerald-500 outline-none focus:border-emerald-400" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-emerald-300 mb-1">Área productiva (ha)</label>
              <input type="number" value={area} onChange={e => setArea(e.target.value)} placeholder="Ej: 10"
                className="w-full px-4 py-2 bg-emerald-800/50 border border-emerald-700 rounded-lg text-white placeholder:text-emerald-500 outline-none focus:border-emerald-400" />
            </div>
          </div>
          <button onClick={calcCO2}
            className="px-6 py-2 bg-white text-emerald-900 font-bold rounded-xl hover:bg-emerald-50 transition-colors text-sm">
            Calcular huella
          </button>
          {co2Result && (
            <div className="mt-4 bg-emerald-800/50 rounded-xl p-4 text-emerald-100 font-medium text-sm">
              {co2Result}
            </div>
          )}
          {!co2Result && (
            <div className="mt-4 text-5xl font-black tracking-tighter">14.2 <span className="text-lg font-medium text-emerald-300">kg CO2e/kg</span></div>
          )}
        </div>
      </div>

      {/* ESG y Seguridad Alimentaria */}
      <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm flex flex-col gap-4">
        <button onClick={generateESG}
          className="w-full p-4 border border-gray-200 rounded-xl flex items-center justify-between hover:bg-gray-50 transition-colors">
          <span className="font-bold text-gray-700 flex items-center gap-2">
            <FileText className="text-blue-500" /> Generar Reporte ESG
          </span>
          <BarChart4 className="text-gray-400" />
        </button>

        {esgGenerated && (
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 space-y-3">
            <p className="font-semibold text-blue-700 text-sm">📋 Reporte ESG generado:</p>
            <div className="grid grid-cols-3 gap-3 text-xs text-center">
              {[
                { label: 'Ambiental', score: '87/100', color: 'bg-green-100 text-green-800' },
                { label: 'Social', score: '74/100', color: 'bg-blue-100 text-blue-800' },
                { label: 'Gobernanza', score: '91/100', color: 'bg-purple-100 text-purple-800' },
              ].map(item => (
                <div key={item.label} className={`${item.color} p-3 rounded-xl`}>
                  <div className="font-bold text-lg">{item.score}</div>
                  <div className="opacity-70">{item.label}</div>
                </div>
              ))}
            </div>
            <button onClick={downloadReport}
              className="w-full flex items-center justify-center gap-2 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-medium transition-colors">
              <Download size={16} /> Descargar reporte (.txt)
            </button>
          </div>
        )}

        <button onClick={analyzeFood}
          className="w-full p-4 border border-gray-200 rounded-xl flex items-center justify-between hover:bg-gray-50 transition-colors">
          <span className="font-bold text-gray-700 flex items-center gap-2">
            <Sun className="text-amber-500" /> Análisis de Seguridad Alimentaria
          </span>
          <Activity className="text-gray-400" />
        </button>

        {foodAnalysis && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-2 text-sm">
            <p className="font-semibold text-amber-800">🌾 Análisis completado:</p>
            {[
              { label: 'Disponibilidad', status: 'Adecuada', ok: true },
              { label: 'Acceso económico', status: 'Moderado — requiere atención', ok: false },
              { label: 'Utilización biológica', status: 'Buena', ok: true },
              { label: 'Estabilidad de suministro', status: 'Alta', ok: true },
            ].map(item => (
              <div key={item.label} className="flex justify-between items-center">
                <span className="text-gray-600">{item.label}</span>
                <span className={`font-semibold text-xs px-2 py-1 rounded-full ${item.ok ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                  {item.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

/* ════════════════════════════════════════════════════════════════
   ROOT COMPONENT
════════════════════════════════════════════════════════════════ */
const AgroTech360Tool: React.FC<AgroTechProps> = ({ isOpen, onClose, onModalStateChange }) => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);

  React.useEffect(() => {
    if (onModalStateChange) onModalStateChange(isOpen);
    document.body.style.overflow = isOpen ? 'hidden' : 'unset';
    return () => { document.body.style.overflow = 'unset'; };
  }, [isOpen, onModalStateChange]);

  if (!isOpen) return null;

  const SidebarItem = ({ id, icon: Icon, label }: { id: string; icon: any; label: string }) => (
    <button
      onClick={() => { setActiveTab(id); setMobileMenuOpen(false); }}
      className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all ${
        activeTab === id
          ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/20'
          : 'text-gray-600 hover:bg-emerald-50 hover:text-emerald-700'
      }`}
    >
      <Icon size={20} className={activeTab === id ? 'text-white' : 'text-gray-500'} />
      <span className="font-medium text-sm sm:text-base">{label}</span>
    </button>
  );

  const DashboardContent = () => (
    <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-500">
      <div className="bg-gradient-to-br from-emerald-700 via-teal-800 to-green-900 rounded-3xl p-6 sm:p-10 text-white shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-72 h-72 bg-white/10 rounded-full blur-3xl -mr-24 -mt-24" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-emerald-400/20 rounded-full blur-2xl -ml-10 -mb-10" />
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
              <Leaf size={26} className="text-white" />
            </div>
            <div>
              <h2 className="text-2xl sm:text-4xl font-black">AgroTech 360</h2>
              <p className="text-emerald-200 text-xs sm:text-sm">Plataforma Agropecuaria Integral</p>
            </div>
          </div>
          <p className="text-emerald-100 max-w-2xl text-sm sm:text-base">
            Modelación matemática, agricultura de precisión, gestión ganadera y pecuaria, agroindustria y sostenibilidad — todo en un solo lugar.
          </p>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {[
          { color: 'bg-blue-500', gradient: 'from-blue-500 to-blue-600', icon: Calculator, title: 'Modelación Matemática', desc: 'Gompertz, Programación lineal y Capacidad hídrica.', tab: 'math', badge: 'Cálculos' },
          { color: 'bg-amber-500', gradient: 'from-amber-500 to-orange-500', icon: Target, title: 'Agricultura de Precisión', desc: 'VRA, Calculadora agronómica y Evapotranspiración.', tab: 'agriculture', badge: 'Precisión' },
          { color: 'bg-rose-500', gradient: 'from-rose-500 to-pink-600', icon: Activity, title: 'Producción Pecuaria', desc: 'Control avícola, Bioseguridad y Acuapónica.', tab: 'livestock', badge: 'Pecuario' },
          { color: 'bg-green-600', gradient: 'from-green-500 to-emerald-600', icon: () => <span style={{fontSize:22}}>🐄</span>, title: 'Gestión Ganadera', desc: 'Registro de ganado por sector (Bovino, Ovino, Equino, Avícola, Piscicultura) con cálculos y exportación Excel.', tab: 'ganado', badge: '¡NUEVO!' },
          { color: 'bg-indigo-500', gradient: 'from-indigo-500 to-indigo-600', icon: Factory, title: 'Agroindustria', desc: 'Tratamientos térmicos y Trazabilidad de cadena.', tab: 'industry', badge: 'Industria' },
          { color: 'bg-emerald-500', gradient: 'from-emerald-500 to-teal-600', icon: Leaf, title: 'Sostenibilidad', desc: 'Huella de Carbono, Reporte ESG y Seguridad alimentaria.', tab: 'sustainability', badge: 'ESG' },
        ].map((mod, idx) => (
          <div
            key={idx} onClick={() => setActiveTab(mod.tab)}
            className="bg-white rounded-2xl p-6 border border-gray-100 hover:border-emerald-300 hover:shadow-xl transition-all cursor-pointer group relative overflow-hidden"
          >
            {mod.badge === '¡NUEVO!' && (
              <span className="absolute top-3 right-3 px-2 py-0.5 bg-emerald-500 text-white text-xs font-black rounded-full animate-pulse">¡NUEVO!</span>
            )}
            {mod.badge !== '¡NUEVO!' && (
              <span className="absolute top-3 right-3 px-2 py-0.5 bg-gray-100 text-gray-500 text-xs font-semibold rounded-full">{mod.badge}</span>
            )}
            <div className={`w-12 h-12 bg-gradient-to-br ${mod.gradient} rounded-xl flex items-center justify-center text-white mb-4 group-hover:scale-110 transition-transform shadow-lg`}>
              <mod.icon size={24} />
            </div>
            <h3 className="text-base font-bold text-gray-900 mb-2 pr-12">{mod.title}</h3>
            <p className="text-xs text-gray-500 leading-relaxed">{mod.desc}</p>
            <div className="mt-3 text-emerald-600 font-bold flex items-center text-xs gap-1 group-hover:gap-2 transition-all">
              Abrir módulo <span>→</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-start justify-center p-0 sm:p-6 sm:pt-24 overflow-y-auto">
      <div className="bg-gray-50 flex flex-col sm:flex-row w-full max-w-7xl h-[100dvh] sm:max-h-[95vh] sm:h-[85vh] sm:rounded-3xl shadow-2xl relative sm:my-auto overflow-hidden">

        {/* Mobile Header */}
        <div className="sm:hidden flex items-center justify-between bg-white px-5 py-4 border-b border-gray-100">
          <div className="font-black text-xl text-emerald-800 flex items-center gap-2">
            <Leaf size={24} className="text-emerald-500" /> AgroTech 360
          </div>
          <div className="flex gap-2">
            <button onClick={() => setShowInstructions(true)} className="p-2 bg-emerald-100 text-emerald-600 rounded-lg">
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
            <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center">
              <Leaf size={24} className="text-emerald-600" />
            </div>
            <h1 className="font-black text-xl text-gray-900 tracking-tight">AgroTech 360</h1>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-1">
            <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3 px-4 mt-4">General</div>
            <SidebarItem id="dashboard" icon={LayoutDashboard} label="Dashboard" />
            <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3 px-4 mt-6">Módulos</div>
            <SidebarItem id="math" icon={Calculator} label="Mod. Matemática" />
            <SidebarItem id="agriculture" icon={Target} label="Agric. Precisión" />
            <SidebarItem id="livestock" icon={Activity} label="Prod. Pecuaria" />
            <SidebarItem id="ganado" icon={() => <span style={{fontSize:18}}>🐄</span>} label="Gestión Ganadera" />
            <SidebarItem id="industry" icon={Factory} label="Agroindustria" />
            <SidebarItem id="sustainability" icon={Leaf} label="Sostenibilidad" />
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto bg-gray-50/50 p-4 sm:p-8 relative">
          <div className="hidden sm:flex absolute top-6 right-6 gap-2 z-10">
            <button
              onClick={() => setShowInstructions(true)}
              className="w-10 h-10 bg-white border border-gray-200 rounded-full flex items-center justify-center text-emerald-500 hover:text-emerald-700 hover:bg-emerald-50 transition-colors shadow-sm"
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
          <div className="max-w-4xl mx-auto pb-10">
            {activeTab === 'dashboard' && <DashboardContent />}
            {activeTab === 'math' && <MathContent />}
            {activeTab === 'agriculture' && <AgricultureContent />}
            {activeTab === 'livestock' && <LivestockContent />}
            {activeTab === 'ganado' && <GanadoContent />}
            {activeTab === 'industry' && <IndustryContent />}
            {activeTab === 'sustainability' && <SustainabilityContent />}
          </div>
        </div>
      </div>

      {/* Instructions Modal */}
      {showInstructions && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[60] flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-gradient-to-r from-emerald-600 to-teal-700 text-white p-6 flex justify-between items-center rounded-t-2xl">
              <h3 className="text-2xl font-black">📚 Guía de Uso - AgroTech 360</h3>
              <button
                onClick={() => setShowInstructions(false)}
                className="p-2 hover:bg-white/20 rounded-lg transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="p-6 space-y-6">
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-5 rounded-xl border border-blue-200">
                <h4 className="text-lg font-bold text-blue-900 mb-3 flex items-center gap-2">
                  <span className="bg-blue-600 text-white w-7 h-7 rounded-full flex items-center justify-center text-sm">1</span>
                  Modelación Matemática
                </h4>
                <ul className="space-y-2 text-sm text-blue-900 ml-9">
                  <li>• <strong>Gompertz:</strong> Proyecta el crecimiento de aves ingresando el peso asintótico y la tasa de crecimiento K.</li>
                  <li>• <strong>Raciones Mínimo Costo:</strong> Calcula dietas óptimas combinando ingredientes según los requerimientos de proteína y energía.</li>
                  <li>• <strong>Capacidad Hídrica:</strong> Estima cuántos kg de biomasa puede soportar tu cuerpo de agua según volumen y oxígeno.</li>
                </ul>
              </div>

              <div className="bg-gradient-to-br from-amber-50 to-amber-100 p-5 rounded-xl border border-amber-200">
                <h4 className="text-lg font-bold text-amber-900 mb-3 flex items-center gap-2">
                  <span className="bg-amber-600 text-white w-7 h-7 rounded-full flex items-center justify-center text-sm">2</span>
                  Agricultura de Precisión
                </h4>
                <div className="space-y-3 text-sm text-amber-900 ml-9">
                  <ul className="space-y-1">
                    <li>• <strong>Mapas de Dosis Variable (VRA):</strong> Importa datos de suelo y obtén recomendaciones de fertilización NPK precisas.</li>
                    <li>• <strong>Calculadora Agronómica:</strong> Ingresa densidad y espaciado para calcular plantas reales por hectárea y requerimiento de agua.</li>
                    <li>• <strong>Evapotranspiración:</strong> Calcula la ETc a partir de la ETo y el coeficiente de tu cultivo (Kc).</li>
                  </ul>
                </div>
              </div>

              <div className="bg-gradient-to-br from-rose-50 to-rose-100 p-5 rounded-xl border border-rose-200">
                <h4 className="text-lg font-bold text-rose-900 mb-3 flex items-center gap-2">
                  <span className="bg-rose-600 text-white w-7 h-7 rounded-full flex items-center justify-center text-sm">3</span>
                  Producción Pecuaria y Ganadera
                </h4>
                <div className="space-y-3 text-sm text-rose-900 ml-9">
                  <ul className="space-y-1">
                    <li>• Revisa tu <strong>checklist de bioseguridad</strong> diaria.</li>
                    <li>• Calcula el balance de nitrógeno en sistemas acuapónicos integrados (peces y aves).</li>
                    <li>• Usa la pestaña de <strong>Gestión Ganadera</strong> para registrar y controlar tus animales por sector (bovino, ovino, equino, etc.), e imprímelo en Excel.</li>
                  </ul>
                </div>
              </div>

              <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 p-5 rounded-xl border border-indigo-200">
                <h4 className="text-lg font-bold text-indigo-900 mb-3 flex items-center gap-2">
                  <span className="bg-indigo-600 text-white w-7 h-7 rounded-full flex items-center justify-center text-sm">4</span>
                  Agroindustria y Sostenibilidad
                </h4>
                <div className="space-y-3 text-sm text-indigo-900 ml-9">
                  <ul className="space-y-1">
                    <li>• <strong>Tratamiento Térmico:</strong> Calcula tiempos D y reducción log para asegurar procesos seguros.</li>
                    <li>• <strong>Trazabilidad:</strong> Crea lotes y mueve tus productos por toda la cadena productiva.</li>
                    <li>• <strong>Sostenibilidad (ESG):</strong> Mide tu huella de carbono y genera un reporte en texto con indicadores.</li>
                  </ul>
                </div>
              </div>

              <button
                onClick={() => setShowInstructions(false)}
                className="w-full bg-emerald-600 text-white font-bold py-3 rounded-xl hover:bg-emerald-700 transition-colors"
              >
                Entendido, ¡A trabajar!
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AgroTech360Tool;
