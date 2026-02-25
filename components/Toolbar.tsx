import React from 'react';
import { MousePointer, Brush, ScanSearch, Clapperboard } from 'lucide-react';
import { ToolType } from '../types';

interface ToolbarProps {
  currentTool: ToolType;
  setTool: (t: ToolType) => void;
}

const Toolbar: React.FC<ToolbarProps> = ({ currentTool, setTool }) => {
  const tools = [
    { id: ToolType.SELECT, icon: MousePointer, label: 'Seleccionar', description: 'Mover y seleccionar' },
    { id: ToolType.MAGIC_BRUSH, icon: Brush, label: 'Magic Brush', description: 'Editar áreas específicas' },
    { id: ToolType.ANALYZE, icon: ScanSearch, label: 'Analizar', description: 'Análisis arquitectónico' },
    { id: ToolType.VIDEO, icon: Clapperboard, label: 'Video', description: 'Generar recorrido' },
  ];

  return (
    <div className="flex flex-col items-center gap-1">
      {/* Logo Mark */}
      <div className="w-12 h-12 mb-5 rounded-[20px] bg-primary-600 flex items-center justify-center shadow-lg shadow-primary-200/50 transition-all active:scale-95 group cursor-pointer border border-white/10 hover:shadow-primary-400/30">
        <span className="text-white font-semibold text-lg select-none group-hover:scale-110 transition-transform tracking-tight" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>D</span>
      </div>

      {/* Tools */}
      <div className="w-14 bg-white rounded-[20px] shadow-premium border border-slate-100 p-1 flex flex-col gap-2 items-center">
        {tools.map((tool) => {
          const isActive = currentTool === tool.id;
          return (
            <button
              key={tool.id}
              onClick={() => setTool(tool.id)}
              className={`
                relative w-12 h-12 flex items-center justify-center rounded-2xl transition-all duration-300 group
                ${isActive
                  ? 'bg-primary-600 text-white shadow-lg shadow-primary-200/50'
                  : 'text-slate-400 hover:bg-slate-50 hover:text-slate-600'
                }
              `}
              aria-label={tool.label}
            >
              <tool.icon
                size={20}
                strokeWidth={2}
                className={`transition-transform duration-300 group-hover:scale-110 ${isActive ? 'scale-110' : ''}`}
              />

              {/* Enhanced Tooltip */}
              <div className="
                absolute left-full ml-4 
                opacity-0 invisible group-hover:opacity-100 group-hover:visible
                translate-x-[-10px] group-hover:translate-x-0
                transition-all duration-300 z-50 pointer-events-none
              ">
                <div className="bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-xl overflow-hidden border border-white/10">
                  <div className="text-[13px] font-bold whitespace-nowrap font-display">{tool.label}</div>
                  <div className="text-[11px] text-slate-400 whitespace-nowrap font-medium">{tool.description}</div>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default Toolbar;