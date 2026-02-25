import React, { useRef, useState, useEffect, useCallback, useImperativeHandle } from 'react';
import { UploadCloud, X, SplitSquareHorizontal, Download, Image, ArrowRight } from 'lucide-react';
import { ToolType } from '../types';

export interface CanvasRef {
  clearMask: () => void;
}

interface CanvasProps {
  image: string | null;
  previousImage?: string | null;
  setImage: (img: string | null) => void;
  tool: ToolType;
  onMaskUpdate: (mask: string | null) => void;
  brushSize: number;
}

const Canvas = React.forwardRef<CanvasRef, CanvasProps>(({ image, previousImage, setImage, tool, onMaskUpdate, brushSize }, ref) => {
  const [isDragging, setIsDragging] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const visualContainerRef = useRef<HTMLDivElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [imgDims, setImgDims] = useState<{ width: number; height: number; loaded: boolean }>({ width: 0, height: 0, loaded: false });
  const [isComparing, setIsComparing] = useState(false);

  useImperativeHandle(ref, () => ({
    clearMask: () => {
      const ctx = canvasRef.current?.getContext('2d');
      if (ctx && canvasRef.current) {
        ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
        onMaskUpdate(null);
      }
    }
  }));

  const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); setIsDragging(true); };
  const handleDragLeave = (e: React.DragEvent) => { e.preventDefault(); setIsDragging(false); };

  const processFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (e) => setImage(e.target?.result as string);
    reader.readAsDataURL(file);
  }, [setImage]);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files?.[0]) processFile(e.dataTransfer.files[0]);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) processFile(e.target.files[0]);
  };

  const handleDownload = () => {
    if (!image) return;
    const link = document.createElement('a');
    link.href = image;
    link.download = `Dakota-Render-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  useEffect(() => {
    if (!image) {
      setImgDims({ width: 0, height: 0, loaded: false });
      return;
    }
    const img = new window.Image();
    img.src = image;
    img.onload = () => {
      setImgDims({ width: img.naturalWidth, height: img.naturalHeight, loaded: true });
      onMaskUpdate(null);
      setIsComparing(false);
    };
  }, [image, onMaskUpdate]);

  const getCoordinates = (e: React.MouseEvent | React.TouchEvent) => {
    if (!canvasRef.current || !imgDims.loaded) return { x: 0, y: 0 };
    const rect = canvasRef.current.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : (e as React.MouseEvent).clientY;
    const visualX = clientX - rect.left;
    const visualY = clientY - rect.top;
    const scaleX = imgDims.width / rect.width;
    const scaleY = imgDims.height / rect.height;
    return { x: visualX * scaleX, y: visualY * scaleY };
  };

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    if (tool !== ToolType.MAGIC_BRUSH || !image || isComparing) return;
    setIsDrawing(true);
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx && canvasRef.current) {
      if (canvasRef.current.width !== imgDims.width) {
        canvasRef.current.width = imgDims.width;
        canvasRef.current.height = imgDims.height;
      }
      const { x, y } = getCoordinates(e);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.strokeStyle = 'rgba(37, 99, 235, 0.5)';
      const rect = canvasRef.current.getBoundingClientRect();
      const scale = imgDims.width / rect.width;
      ctx.lineWidth = brushSize * scale;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
    }
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing || tool !== ToolType.MAGIC_BRUSH) return;
    if ('touches' in e) e.preventDefault();
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) {
      const { x, y } = getCoordinates(e);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
  };

  const stopDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    const ctx = canvasRef.current?.getContext('2d');
    ctx?.closePath();
    if (canvasRef.current) onMaskUpdate(canvasRef.current.toDataURL('image/png'));
  };


  // Empty State - Upload Area
  if (!image) {
    return (
      <div
        className={`w-full h-full rounded-[28px] border-2 border-dashed flex flex-col items-center justify-center transition-all duration-500 ${isDragging ? 'border-primary-500 bg-primary-50/50 scale-[0.995]' : 'border-slate-100 bg-white hover:border-primary-200 hover:bg-slate-50/30 font-sans'}`}
        onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}
      >
        <div className="max-w-md text-center p-12">
          <div className={`w-24 h-24 rounded-[32px] flex items-center justify-center mx-auto mb-8 transition-all duration-500 shadow-sm ${isDragging ? 'bg-primary-500 text-white scale-110' : 'bg-slate-50 text-slate-300'}`}>
            {isDragging ? <Image size={40} /> : <UploadCloud size={40} />}
          </div>
          <h3 className="text-2xl font-extrabold text-zinc-900 mb-3 tracking-tight font-display">{isDragging ? 'Suelte para Rediseñar' : 'Estudio de Diseño'}</h3>
          <p className="text-zinc-500 mb-10 text-sm font-medium leading-[1.6] opacity-80">
            Arrastre su fotografía arquitectónica o boceto aquí.<br />
            <span className="text-zinc-400 font-bold uppercase tracking-widest text-[10px]">JPG · PNG · WEBP</span>
          </p>
          <label className="inline-flex items-center gap-3 bg-primary-600 hover:bg-primary-700 text-white text-[13px] font-bold uppercase tracking-widest py-4 px-8 rounded-2xl cursor-pointer transition-all duration-300 hover:shadow-2xl active:scale-[0.98] shadow-lg shadow-primary-200/50">
            <UploadCloud size={18} />
            Importar Activo
            <input type="file" className="hidden" accept="image/*" onChange={handleFileInput} />
          </label>
        </div>
      </div>
    );
  }

  // Loaded State
  return (
    <div className="relative w-full h-full bg-zinc-50 rounded-[28px] overflow-hidden flex items-center justify-center select-none p-8" ref={containerRef}>

      <div
        ref={visualContainerRef}
        className="relative shadow-premium transition-all duration-300"
        style={{
          maxWidth: '100%',
          maxHeight: '100%',
          aspectRatio: imgDims.loaded ? `${imgDims.width} / ${imgDims.height}` : 'auto',
          width: imgDims.loaded ? (imgDims.width > imgDims.height ? '100%' : 'auto') : 'auto',
          height: imgDims.loaded ? (imgDims.height > imgDims.width ? '100%' : 'auto') : 'auto',
        }}
      >

        {/* Layer 1: Base Image */}
        <img
          src={image}
          alt="Base"
          className="w-full h-full object-cover rounded-2xl block border border-zinc-100/50"
          draggable={false}
        />

        {/* Layer 2: Comparison Overlay */}
        <div
          className={`absolute inset-0 w-full h-full transition-opacity duration-300 ${isComparing ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        >
          {previousImage && (
            <img
              src={previousImage}
              alt="Original"
              className="w-full h-full object-cover rounded-2xl block"
              draggable={false}
            />
          )}
          <div className="absolute top-5 left-5 bg-zinc-950/90 text-white text-[10px] font-black tracking-widest px-4 py-2 rounded-xl backdrop-blur-xl shadow-2xl pointer-events-none border border-white/10 uppercase font-display">
            Estado Original
          </div>
        </div>

        {/* Layer 3: Magic Brush Canvas */}
        {!isComparing && (
          <canvas
            ref={canvasRef}
            width={imgDims.width}
            height={imgDims.height}
            className={`absolute inset-0 w-full h-full cursor-crosshair touch-none rounded-2xl mix-blend-multiply ${tool === ToolType.MAGIC_BRUSH ? 'pointer-events-auto' : 'pointer-events-none opacity-0'}`}
            onMouseDown={startDrawing} onMouseMove={draw} onMouseUp={stopDrawing} onMouseLeave={stopDrawing}
            onTouchStart={startDrawing} onTouchMove={draw} onTouchEnd={stopDrawing}
          />
        )}
      </div>

      {/* Interface Controls */}
      <div className="absolute top-6 right-6 flex gap-3 z-50">
        <button onClick={handleDownload} className="bg-white text-zinc-900 p-3 rounded-2xl shadow-premium hover:bg-zinc-50 border border-zinc-100 transition-all hover:scale-110 active:scale-95" title="Descargar">
          <Download size={20} />
        </button>
        <button onClick={() => { setImage(null); onMaskUpdate(null); setIsComparing(false); }} className="bg-white text-zinc-400 p-3 rounded-2xl shadow-premium hover:bg-white border border-zinc-100 hover:text-red-500 transition-all hover:scale-110 active:scale-95" title="Cerrar Lienzo">
          <X size={20} />
        </button>
      </div>

      {/* Comparison Button */}
      {previousImage && (
        <button
          onMouseDown={() => setIsComparing(true)}
          onMouseUp={() => setIsComparing(false)}
          onMouseLeave={() => setIsComparing(false)}
          onTouchStart={() => setIsComparing(true)}
          onTouchEnd={() => setIsComparing(false)}
          className="absolute bottom-8 bg-slate-900 text-white px-8 py-4 rounded-2xl shadow-premium hover:bg-slate-800 active:scale-[0.98] flex items-center gap-3 z-50 font-black text-[11px] uppercase tracking-widest transition-all select-none border border-slate-700/50 font-display"
        >
          <SplitSquareHorizontal size={18} className="text-primary-500" />
          <span>Comparar con Original</span>
        </button>
      )}
    </div>
  );
});

Canvas.displayName = 'Canvas';

export default Canvas;