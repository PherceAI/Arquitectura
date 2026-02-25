
import React, { useState, useEffect, useRef } from 'react';
import Toolbar from './components/Toolbar';
import ControlPanel from './components/ControlPanel';
import Canvas, { CanvasRef } from './components/Canvas';
import ApiKeyModal from './components/ApiKeyModal';
import { ToolType, ProjectSettings, ImageSize, RenderMode, Atmosphere, HistoryItem, RenderEngine } from './types';
import { generateArchitecture, editWithMagicBrush, analyzeImage, generateWalkthroughVideo } from './services/geminiService';
import { hasApiKey } from './services/apiKeyManager';
import { MessageSquare, PlayCircle, Download, History, ChevronUp, ChevronDown, Trash2, Key, Settings, Brush, ImagePlus, X, Sparkles } from 'lucide-react';

const App: React.FC = () => {
  // Main State
  const [image, setImage] = useState<string | null>(null);
  const [previousImage, setPreviousImage] = useState<string | null>(null);
  const [currentTool, setCurrentTool] = useState<ToolType>(ToolType.SELECT);
  const [isProcessing, setIsProcessing] = useState(false);
  const [resultMessage, setResultMessage] = useState<string | null>(null);
  const [generatedVideo, setGeneratedVideo] = useState<string | null>(null);
  const [needsApiKey, setNeedsApiKey] = useState(false);
  const [showApiKeyModal, setShowApiKeyModal] = useState(false);

  // Magic Brush State
  const [referenceImage, setReferenceImage] = useState<string | null>(null);
  const [maskImage, setMaskImage] = useState<string | null>(null);
  const [brushSize, setBrushSize] = useState(24);
  const [magicPrompt, setMagicPrompt] = useState('');
  const canvasRef = useRef<CanvasRef>(null);

  // History State
  const [sessionHistory, setSessionHistory] = useState<HistoryItem[]>([]);
  const [showHistory, setShowHistory] = useState(true);

  const [settings, setSettings] = useState<ProjectSettings>({
    style: 'Modern Minimalist',
    renderMode: RenderMode.RESTYLE,
    renderEngine: RenderEngine.PHOTOREAL,
    atmosphere: Atmosphere.NONE,
    materials: [],
    lighting: 75,
    creativity: 30,
    size: ImageSize.SIZE_2K,
    prompt: '',
    inspirationImages: [],
    isPhotorealistic: true
  });

  // Check for API Key on mount
  useEffect(() => {
    const checkKey = () => {
      const hasKey = hasApiKey();
      setNeedsApiKey(!hasKey);
    };
    checkKey();
  }, []);

  const handleApiKeySet = () => {
    setNeedsApiKey(false);
  };

  const handleOpenApiKeyModal = () => {
    setShowApiKeyModal(true);
  };

  const addToHistory = (img: string, prompt: string, mode: RenderMode) => {
    const newItem: HistoryItem = {
      id: Date.now().toString(),
      thumbnail: img,
      fullImage: img,
      timestamp: Date.now(),
      prompt: prompt || "Render Generado",
      mode: mode
    };
    setSessionHistory(prev => [newItem, ...prev]);
  };

  const loadFromHistory = (item: HistoryItem) => {
    setPreviousImage(image);
    setImage(item.fullImage);
  };

  const handleRender = async () => {
    if (!image) {
      alert("Por favor sube una imagen primero.");
      return;
    }

    setIsProcessing(true);
    setResultMessage(null);
    setGeneratedVideo(null);

    const imageBeforeRender = image;

    try {
      if (currentTool === ToolType.MAGIC_BRUSH) {
        if (!maskImage) {
          alert("Por favor pinta un área en la imagen primero.");
          setIsProcessing(false);
          return;
        }

        // Prioritize specific magic prompt, then settings prompt, then smart default
        const editPrompt = magicPrompt || settings.prompt || (referenceImage ? "Replace area using reference" : "Architectural modification");

        const result = await editWithMagicBrush(image, editPrompt, settings.size, referenceImage || undefined, maskImage);
        setPreviousImage(imageBeforeRender);
        setImage(result);
        addToHistory(result, "Magic Brush Edit", RenderMode.RESTYLE);
        setResultMessage("¡Edición completada!");
        setMaskImage(null);
        canvasRef.current?.clearMask(); // Force visual clear
      } else if (currentTool === ToolType.ANALYZE) {
        const analysis = await analyzeImage(image, settings.prompt);
        setResultMessage(analysis);
      } else if (currentTool === ToolType.VIDEO) {
        setResultMessage("Generando video walkthrough (Veo 3.1)... Esto tardará unos segundos.");
        const videoUrl = await generateWalkthroughVideo(image);
        setGeneratedVideo(videoUrl);
        setResultMessage("¡Video generado!");
      } else {
        const result = await generateArchitecture(
          image, settings.prompt, settings.style, settings.renderMode,
          settings.renderEngine, settings.atmosphere, settings.materials,
          settings.lighting, settings.size, settings.inspirationImages, settings.isPhotorealistic
        );
        setPreviousImage(imageBeforeRender);
        setImage(result);
        addToHistory(result, `${settings.renderMode} - ${settings.style}`, settings.renderMode);
        setResultMessage("Renderizado finalizado.");
      }
    } catch (error: any) {
      console.error(error);
      if (error.message === 'NO_API_KEY') {
        setShowApiKeyModal(true);
        setResultMessage('Por favor configura tu clave API de Gemini para continuar.');
      } else {
        setResultMessage(`Error: ${error.message || "Asegúrate de tener una clave de API válida con facturación habilitada."}`);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  useEffect(() => {
    if (currentTool !== ToolType.MAGIC_BRUSH) {
      setReferenceImage(null);
      setMaskImage(null);
    }
    setResultMessage(null);
  }, [currentTool]);

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden font-sans text-slate-900">
      {/* API KEY WARNING OVERLAY */}
      {needsApiKey && (
        <div className="fixed inset-0 z-[100] bg-slate-950/90 backdrop-blur-xl flex items-center justify-center p-4">
          <div className="bg-white rounded-[32px] p-10 max-w-md w-full shadow-premium text-center animate-slide-up border border-slate-100">
            <div className="w-20 h-20 bg-primary-500 rounded-3xl flex items-center justify-center mx-auto mb-8 shadow-sm">
              <Key size={36} className="text-white" />
            </div>
            <h2 className="text-2xl font-black mb-4 text-slate-900 tracking-tight font-display">Acceso Requerido</h2>
            <p className="text-slate-500 mb-10 text-sm font-medium leading-relaxed">
              Para habilitar las funciones de <strong className="text-slate-800">Dakota Arch Pro</strong>, es necesario configurar su clave de API de Google AI Studio.
            </p>
            <button
              onClick={handleOpenApiKeyModal}
              className="w-full bg-primary-600 text-white py-4 rounded-2xl text-[13px] font-black uppercase tracking-widest hover:bg-primary-700 transition-all active:scale-[0.98] shadow-lg shadow-primary-200/50 flex items-center justify-center gap-2"
            >
              <Key size={18} />
              Configurar Credenciales
            </button>
            <p className="mt-6 text-[10px] text-slate-400 font-black uppercase tracking-[0.2em]">
              Obtén tu clave en <a href="https://aistudio.google.com/apikey" target="_blank" className="text-primary-600 hover:text-primary-700 underline underline-offset-4">AI Studio</a>
            </p>
          </div>
        </div>
      )}

      {/* API KEY MODAL */}
      <ApiKeyModal
        isOpen={showApiKeyModal}
        onClose={() => setShowApiKeyModal(false)}
        onKeySet={handleApiKeySet}
      />

      {/* TOOLBAR COLUMN */}
      <div className="w-[88px] flex flex-col justify-between items-center py-6 z-30">
        <Toolbar currentTool={currentTool} setTool={setCurrentTool} />

        {/* Settings Button */}
        <button
          onClick={handleOpenApiKeyModal}
          className="w-14 h-14 rounded-[20px] bg-white border border-slate-100 text-slate-400 hover:text-primary-600 hover:border-primary-100 transition-all shadow-premium group flex items-center justify-center active:scale-95"
          title="Configurar API Key"
        >
          <Settings size={22} className="group-hover:rotate-45 transition-transform" />
        </button>
      </div>

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 p-4 pl-0 flex flex-col gap-4 relative min-w-0">

        {/* CANVAS CONTAINER */}
        <div className="flex-1 bg-white rounded-[32px] shadow-premium border border-slate-100 p-1.5 relative flex flex-col overflow-hidden">
          <div className="flex-1 relative rounded-[28px] overflow-hidden bg-slate-50/50">
            <Canvas
              ref={canvasRef}
              image={image}
              previousImage={previousImage}
              setImage={setImage}
              tool={currentTool}
              onMaskUpdate={setMaskImage}
              brushSize={brushSize}
            />
          </div>

          {/* VIDEO OVERLAY */}
          {generatedVideo && (
            <div className="absolute inset-0 z-40 bg-zinc-950/98 flex items-center justify-center p-8 backdrop-blur-xl">
              <div className="w-full max-w-4xl animate-fade-in">
                <div className="flex justify-between items-center text-white mb-6">
                  <h3 className="text-2xl font-extrabold tracking-tight flex items-center gap-3 font-display">
                    <div className="p-2 bg-emerald-500 rounded-lg"><PlayCircle size={20} /></div>
                    Recorrido Cinematico
                  </h3>
                  <button onClick={() => setGeneratedVideo(null)} className="p-2 bg-zinc-800 rounded-xl text-zinc-400 hover:text-white transition-colors"><X size={20} /></button>
                </div>
                <div className="rounded-[24px] overflow-hidden shadow-2xl border border-zinc-800 bg-black aspect-video flex items-center justify-center">
                  <video src={generatedVideo} controls autoPlay className="w-full h-full object-contain" />
                </div>
                <div className="flex justify-center mt-8">
                  <a href={generatedVideo} download="dakota-render.mp4" className="inline-flex items-center gap-2 bg-white text-zinc-950 px-8 py-4 rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-zinc-100 transition-all active:scale-[0.98] shadow-xl">
                    <Download size={18} /> Descargar Master MP4
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* ANALYSIS OVERLAY */}
          {currentTool === ToolType.ANALYZE && resultMessage && !isProcessing && (
            <div className="absolute bottom-6 left-6 right-6 bg-white/95 backdrop-blur-xl shadow-premium border border-slate-100 p-8 rounded-3xl animate-slide-up max-h-[60%] overflow-y-auto z-40">
              <div className="flex items-start gap-6">
                <div className="bg-primary-500 p-3.5 rounded-2xl text-white shadow-md">
                  <MessageSquare size={24} />
                </div>
                <div className="flex-1">
                  <div className="flex justify-between items-center mb-6">
                    <h4 className="font-black text-slate-900 text-xl tracking-tight font-display">Análisis Técnico Pro</h4>
                    <button onClick={() => setResultMessage(null)} className="text-slate-300 hover:text-slate-600 p-1 hover:bg-slate-100 rounded-lg transition-colors"><Trash2 size={18} /></button>
                  </div>
                  <div className="prose prose-slate prose-sm max-w-none text-slate-600 font-medium leading-relaxed whitespace-pre-wrap text-[14px]">
                    {resultMessage}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* EDITOR TOOLBAR (MAGIC BRUSH) */}
        {currentTool === ToolType.MAGIC_BRUSH && image && (
          <div className="bg-white rounded-[24px] shadow-premium border border-zinc-100 p-4 flex items-center gap-8 animate-slide-up max-w-[90vw]">

            {/* 1. Brush Size Control */}
            <div className="flex flex-col gap-1 min-w-[120px]">
              <div className="flex justify-between text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2">
                <span className="flex items-center gap-2"><Brush size={12} className="text-primary-500" /> Pincel</span>
                <span className="text-slate-900">{brushSize}px</span>
              </div>
              <input
                type="range"
                min="2"
                max="100"
                value={brushSize}
                onChange={(e) => setBrushSize(parseInt(e.target.value))}
                className="w-full h-1 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-primary-500"
              />
            </div>

            <div className="w-px h-10 bg-zinc-100"></div>

            {/* 2. Magic Prompt Input & Reference Image */}
            <div className="flex-1 flex gap-5 min-w-0">
              <div className="flex-1 flex flex-col gap-1 min-w-0">
                <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 mb-2">
                  <Sparkles size={12} className="text-primary-500" />
                  Rediseño mediante IA
                </label>
                <div className="flex gap-3">
                  {/* Reference Image Trigger / Preview */}
                  <div className="relative shrink-0">
                    {referenceImage ? (
                      <div className="relative w-11 h-11 rounded-xl overflow-hidden border border-zinc-200 group shadow-sm">
                        <img src={referenceImage} alt="Ref" className="w-full h-full object-cover" />
                        <button
                          onClick={() => setReferenceImage(null)}
                          className="absolute inset-0 bg-zinc-950/40 text-white opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    ) : (
                      <label className="w-11 h-11 flex items-center justify-center bg-zinc-50 border border-zinc-100 rounded-xl cursor-pointer hover:bg-zinc-100 hover:border-zinc-200 transition-all text-zinc-400" title="Imagen de Referencia">
                        <ImagePlus size={20} />
                        <input
                          type="file"
                          className="hidden"
                          accept="image/*"
                          onChange={(e) => {
                            if (e.target.files?.[0]) {
                              const reader = new FileReader();
                              reader.onload = (ev) => setReferenceImage(ev.target?.result as string);
                              reader.readAsDataURL(e.target.files[0]);
                            }
                          }}
                        />
                      </label>
                    )}
                  </div>

                  <input
                    type="text"
                    value={magicPrompt}
                    onChange={(e) => setMagicPrompt(e.target.value)}
                    placeholder="Instrucción de diseño (ej: Cambiar por piso de terrazo moderno)..."
                    className="flex-1 bg-zinc-50 border-transparent rounded-xl px-5 py-3 text-sm font-medium text-zinc-800 placeholder-zinc-400 focus:bg-white focus:ring-1 focus:ring-zinc-200 transition-all min-w-[280px]"
                  />
                </div>
              </div>
            </div>

            <div className="w-px h-10 bg-zinc-100"></div>

            {/* 3. Actions */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => canvasRef.current?.clearMask()}
                className="flex items-center gap-2 p-3 text-zinc-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                title="Limpiar Selección"
              >
                <Trash2 size={20} />
              </button>
            </div>
          </div>
        )}

        {/* HISTORY GALLERY */}
        {sessionHistory.length > 0 && currentTool !== ToolType.MAGIC_BRUSH && (
          <div className={`bg-white rounded-[24px] shadow-premium border border-zinc-100 transition-all duration-500 ease-in-out ${showHistory ? 'h-36' : 'h-11'} flex flex-col overflow-hidden shrink-0`}>
            <button
              onClick={() => setShowHistory(!showHistory)}
              className="w-full h-11 flex items-center justify-between px-6 bg-zinc-50/50 border-b border-zinc-50 text-[10px] font-extrabold text-zinc-400 uppercase tracking-widest hover:bg-zinc-50 transition-colors"
            >
              <span className="flex items-center gap-2"><History size={14} className="text-emerald-500" /> Archivo de Sesión ({sessionHistory.length})</span>
              {showHistory ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
            </button>

            <div className="flex-1 overflow-x-auto p-4 flex gap-4 custom-scrollbar">
              {sessionHistory.map((item) => (
                <div
                  key={item.id}
                  onClick={() => loadFromHistory(item)}
                  className="relative min-w-[120px] w-32 h-full rounded-2xl overflow-hidden cursor-pointer group border border-transparent hover:border-zinc-900 transition-all shadow-sm hover:shadow-xl"
                >
                  <img src={item.thumbnail} alt="History" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                  <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-3">
                    <span className="text-[9px] text-white font-black uppercase tracking-widest">{item.mode}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* RIGHT CONTROL PANEL */}
      <ControlPanel
        settings={settings}
        setSettings={setSettings}
        onRender={handleRender}
        isProcessing={isProcessing}
        currentTool={currentTool}
        referenceImage={referenceImage}
        setReferenceImage={setReferenceImage}
      />

    </div>
  );
};

export default App;
