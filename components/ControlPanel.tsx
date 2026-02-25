import React, { useState } from 'react';
import { ProjectSettings, ImageSize, RenderMode, Atmosphere, ToolType, RenderEngine, Material } from '../types';
import { Wand2, Loader2, ImagePlus, X, ChevronDown, ChevronRight, Sparkles, Layers, Palette, Settings2, Sun, Image } from 'lucide-react';

interface ControlPanelProps {
  settings: ProjectSettings;
  setSettings: React.Dispatch<React.SetStateAction<ProjectSettings>>;
  onRender: () => void;
  isProcessing: boolean;
  currentTool: ToolType;
  referenceImage: string | null;
  setReferenceImage: (img: string | null) => void;
}

const ControlPanel: React.FC<ControlPanelProps> = ({
  settings,
  setSettings,
  onRender,
  isProcessing,
  currentTool,
  referenceImage,
  setReferenceImage
}) => {

  const [openSection, setOpenSection] = useState<string>('mode');

  const toggleSection = (key: string) => {
    setOpenSection(openSection === key ? '' : key);
  };

  const styles = [
    "Modern Minimalist", "Industrial Loft", "Scandi-Japandi", "Mid-Century Modern",
    "Classic Contemporary", "Brutalist Concrete", "Biophilic Nature", "Luxury Penthouse",
    "Parametric Design", "Mediterranean Vernacular"
  ];

  const updateSetting = <K extends keyof ProjectSettings>(key: K, value: ProjectSettings[K]) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const toggleMaterial = (mat: Material) => {
    setSettings(prev => {
      const exists = prev.materials.includes(mat);
      if (exists) {
        return { ...prev, materials: prev.materials.filter(m => m !== mat) };
      }
      if (prev.materials.length >= 3) return prev;
      return { ...prev, materials: [...prev.materials, mat] };
    });
  };

  const handleReferenceUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (ev.target?.result) {
          setReferenceImage(ev.target.result as string);
        }
      };
      reader.readAsDataURL(e.target.files[0]);
    }
  };

  // Collapsible Section Component
  const Section = ({ id, icon: Icon, title, children, badge }: { id: string, icon: any, title: string, children: React.ReactNode, badge?: string }) => {
    const isOpen = openSection === id;
    return (
      <div className="border-b border-gray-100 last:border-0">
        <button
          onClick={() => toggleSection(id)}
          className="w-full flex items-center justify-between py-3.5 px-1 hover:bg-slate-50 rounded-lg transition-colors -mx-1"
        >
          <div className="flex items-center gap-3">
            <Icon size={18} className="text-primary-600" />
            <span className="text-sm font-bold text-slate-800 font-display uppercase tracking-wide">{title}</span>
            {badge && (
              <span className="text-[10px] bg-primary-100/50 text-primary-700 px-2 py-0.5 rounded-full font-bold">
                {badge}
              </span>
            )}
          </div>
          {isOpen ? <ChevronDown size={16} className="text-slate-400" /> : <ChevronRight size={16} className="text-slate-400" />}
        </button>
        {isOpen && (
          <div className="pb-4">
            {children}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="w-[380px] bg-white border-l border-zinc-100 flex flex-col h-full shadow-premium z-20">
      {/* Header */}
      <div className="p-8 border-b border-slate-50 bg-white/50 backdrop-blur-sm">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-[900] text-slate-900 tracking-tight flex items-center gap-2 font-display">
              Pherce <span className="text-primary-600">Arq</span>
            </h2>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-[0.2em] mt-2 opacity-80">Sistemas de Visualización IA</p>
          </div>
          <div className="bg-primary-50 text-primary-700 px-4 py-1.5 rounded-full text-[11px] font-black tracking-widest border border-primary-100/50 shadow-sm">
            PRO
          </div>
        </div>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-6">
        {/* Mode Selection */}
        <Section id="mode" icon={Layers} title="Método de Trabajo">
          <div className="space-y-2 mt-2">
            {[
              { id: RenderMode.RESTYLE, label: 'Restyle', desc: 'Mantiene estructura y geometría' },
              { id: RenderMode.SKETCH_TO_REAL, label: 'Boceto → Real', desc: 'Interpretación fotorealista' },
              { id: RenderMode.PLAN_TO_3D, label: 'Plano → 3D', desc: 'Extrusión 2D a perspectiva' },
            ].map((m) => (
              <button
                key={m.id}
                onClick={() => updateSetting('renderMode', m.id)}
                className={`w-full p-4 rounded-2xl text-left transition-all duration-300 flex items-center justify-between border ${settings.renderMode === m.id
                  ? 'bg-primary-600 border-primary-600 shadow-lg shadow-primary-200/50'
                  : 'bg-slate-50 border-transparent hover:bg-slate-100'
                  }`}
              >
                <div>
                  <div className={`text-[13px] font-bold font-display ${settings.renderMode === m.id ? 'text-white' : 'text-slate-800'}`}>
                    {m.label}
                  </div>
                  <div className={`text-[11px] font-medium ${settings.renderMode === m.id ? 'text-blue-100/80' : 'text-slate-500'}`}>{m.desc}</div>
                </div>
                {settings.renderMode === m.id && (
                  <div className="w-6 h-6 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
                    <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={4} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                )}
              </button>
            ))}
          </div>
        </Section>

        {/* Style & Prompt */}
        <Section id="style" icon={Sparkles} title="Estilo & Concepto">
          <div className="space-y-4 mt-2">
            <div>
              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-[0.1em] block mb-2.5 font-display">Estética Arquitectónica</label>
              <select
                value={settings.style}
                onChange={(e) => updateSetting('style', e.target.value)}
                className="input select h-12 bg-slate-50 border-transparent hover:bg-slate-100 focus:bg-white text-slate-700 text-[13px] font-bold px-5"
              >
                {styles.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-[0.1em] block mb-2.5 font-display">Instrucciones Específicas</label>
              <textarea
                value={settings.prompt}
                onChange={(e) => updateSetting('prompt', e.target.value)}
                placeholder="Ej: Añadir ventanales de piso a techo, cambiar piso por mármol..."
                className="input resize-none h-32 bg-slate-50 border-transparent hover:bg-slate-100 focus:bg-white text-[13px] font-medium leading-relaxed px-5 py-4 placeholder:text-slate-400"
              />
            </div>
          </div>
        </Section>

        {/* Magic Brush Reference - Only show when Magic Brush is active */}
        {currentTool === ToolType.MAGIC_BRUSH && (
          <Section id="reference" icon={Image} title="Referencia Visual">
            <div className="space-y-3 mt-2">
              <p className="text-xs font-medium text-zinc-500 leading-relaxed">
                El IA usará esta imagen como guía de materiales para el área pintada.
              </p>
              {!referenceImage ? (
                <label className="flex flex-col items-center justify-center h-28 border-2 border-dashed border-slate-200 rounded-2xl cursor-pointer hover:bg-slate-50 hover:border-primary-300 transition-all bg-white">
                  <ImagePlus size={24} className="text-slate-300 mb-2" />
                  <span className="text-xs font-bold text-slate-400">Subir muestra</span>
                  <input type="file" className="hidden" accept="image/*" onChange={handleReferenceUpload} />
                </label>
              ) : (
                <div className="relative h-28 rounded-2xl overflow-hidden group shadow-sm border border-zinc-100">
                  <img src={referenceImage} alt="Ref" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-zinc-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <button
                      onClick={() => setReferenceImage(null)}
                      className="bg-white text-zinc-900 p-2.5 rounded-xl hover:bg-zinc-100 transition-colors shadow-lg"
                    >
                      <X size={16} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </Section>
        )}

        {/* Materials */}
        <Section id="materials" icon={Palette} title="Materiales Sugeridos" badge={settings.materials.length > 0 ? `${settings.materials.length}/3` : undefined}>
          <div className="flex flex-wrap gap-2 mt-2">
            {Object.values(Material).map((mat) => (
              <button
                key={mat}
                onClick={() => toggleMaterial(mat)}
                className={`
                  px-3 py-1.5 rounded-full text-[11px] font-bold transition-all border
                  ${settings.materials.includes(mat)
                    ? 'bg-primary-600 border-primary-600 text-white shadow-lg shadow-primary-200/50'
                    : 'bg-white border-slate-100 text-slate-500 hover:border-slate-300'
                  }
                `}
              >
                {mat}
              </button>
            ))}
          </div>
        </Section>

        {/* Advanced Settings */}
        <Section id="advanced" icon={Settings2} title="Parámetros Avanzados">
          <div className="space-y-6 mt-3">
            {/* Render Engine */}
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-[0.1em] block mb-2.5 font-display">Motor de Visualización</label>
                <select
                  value={settings.renderEngine}
                  onChange={(e) => updateSetting('renderEngine', e.target.value as RenderEngine)}
                  className="input select h-12 bg-slate-50 border-transparent text-[12px] font-bold px-4"
                >
                  {Object.values(RenderEngine).map(re => <option key={re} value={re}>{re}</option>)}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-[0.1em] block mb-2.5 font-display">Atmósfera</label>
                <select
                  value={settings.atmosphere}
                  onChange={(e) => updateSetting('atmosphere', e.target.value as Atmosphere)}
                  className="input select h-12 bg-slate-50 border-transparent text-[12px] font-bold px-4"
                >
                  {Object.values(Atmosphere).map(atm => <option key={atm} value={atm}>{atm}</option>)}
                </select>
              </div>

              <div>
                <div className="flex justify-between items-center mb-2.5">
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-[0.1em] font-display">Iluminación</label>
                  <span className="text-[11px] font-bold text-primary-600 font-display bg-primary-50 px-2 py-0.5 rounded-md">{settings.lighting}%</span>
                </div>
                <div className="h-12 flex items-center gap-3 px-4 bg-slate-50 rounded-2xl border border-transparent hover:border-slate-200 transition-all group">
                  <Sun size={16} className="text-slate-400 group-hover:text-primary-500 transition-colors" />
                  <input
                    type="range"
                    min="0" max="100"
                    value={settings.lighting}
                    onChange={(e) => updateSetting('lighting', parseInt(e.target.value))}
                    className="flex-1 h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-primary-600"
                  />
                </div>
              </div>
            </div>

            {/* Resolution */}
            <div>
              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-[0.1em] block mb-4 font-display">Resolución de Salida</label>
              <div className="space-y-2">
                {[
                  { id: ImageSize.SIZE_1K, label: 'Standard • HD', desc: 'Rápido - 1024px' },
                  { id: ImageSize.SIZE_2K, label: 'High • 2K', desc: 'Sugerido - 2048px' },
                  { id: ImageSize.SIZE_4K, label: 'Ultra • 4K', desc: 'Máximo detalle' }
                ].map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => updateSetting('size', opt.id)}
                    className={`w-full p-4 rounded-2xl flex items-center justify-between transition-all border ${settings.size === opt.id
                      ? 'bg-primary-600 border-primary-600 text-white shadow-lg shadow-primary-200/50'
                      : 'bg-white border-slate-100 text-zinc-600 hover:border-zinc-200 hover:bg-zinc-50'
                      }`}
                  >
                    <div className="text-left">
                      <div className={`text-[12px] font-bold font-display ${settings.size === opt.id ? 'text-white' : 'text-slate-800'}`}>{opt.label}</div>
                      <div className={`text-[10px] font-medium ${settings.size === opt.id ? 'text-blue-100/80' : 'text-zinc-500'}`}>{opt.desc}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </Section>
      </div>

      {/* Action Button */}
      <div className="p-6 border-t border-zinc-50 bg-white">
        <button
          onClick={onRender}
          disabled={isProcessing}
          className={`
            relative overflow-hidden w-full py-4 rounded-2xl text-[13px] font-black uppercase tracking-widest transition-all
            ${isProcessing
              ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
              : 'bg-primary-500 text-white shadow-premium hover:bg-primary-600 active:scale-[0.98]'
            } flex items-center justify-center gap-2
          `}
        >
          {isProcessing ? (
            <>
              <Loader2 className="animate-spin" size={18} />
              Procesando...
            </>
          ) : (
            <span className="font-display">
              <Wand2 size={18} className="inline mr-2" />
              {currentTool === ToolType.ANALYZE ? 'Analizar' : currentTool === ToolType.VIDEO ? 'Generar Video' : 'Generar Render'}
            </span>
          )}
        </button>

        {/* Keyboard Shortcut Hint */}
        <p className="text-center text-[10px] font-bold text-zinc-400 uppercase tracking-tighter mt-3 flex items-center justify-center gap-1.5 opacity-60">
          <span className="p-1 px-1.5 bg-zinc-100 rounded border border-zinc-200 font-mono">⌘</span> + <span className="p-1 px-1.5 bg-zinc-100 rounded border border-zinc-200 font-mono">ENTER</span> PARA GENERAR
        </p>
      </div>
    </div>
  );
};

export default ControlPanel;
