export enum ToolType {
  SELECT = 'SELECT',
  MAGIC_BRUSH = 'MAGIC_BRUSH',
  ANALYZE = 'ANALYZE',
  VIDEO = 'VIDEO'
}

export enum ImageSize {
  SIZE_1K = '1K',
  SIZE_2K = '2K',
  SIZE_4K = '4K'
}

export enum RenderMode {
  RESTYLE = 'RESTYLE',        // Rediseño de interiores/exteriores manteniendo geometría
  SKETCH_TO_REAL = 'SKETCH',  // Boceto a mano alzada a imagen real
  PLAN_TO_3D = 'PLAN_TO_3D'   // Plano 2D a Perspectiva 3D
}

export enum Atmosphere {
  NONE = 'Neutro',
  SUNNY = 'Soleado (Hard Shadows)',
  GOLDEN_HOUR = 'Hora Dorada (Warm)',
  BLUE_HOUR = 'Hora Azul (Twilight)',
  OVERCAST = 'Nublado (Soft Light)',
  RAINY = 'Lluvioso (Reflections)',
  FOGGY = 'Niebla (Atmospheric)',
  STUDIO = 'Iluminación de Estudio'
}

export enum RenderEngine {
  PHOTOREAL = 'Fotografía DSLR (Raw)',
  VRAY = 'V-Ray (ArchViz Clean)',
  UNREAL = 'Unreal Engine 5 (Real-time)',
  WATERCOLOR = 'Acuarela Arquitectónica',
  PENCIL = 'Boceto a Lápiz Técnico'
}

export enum Material {
  CONCRETE = 'Hormigón Visto',
  WOOD_OAK = 'Madera Roble',
  WOOD_WALNUT = 'Madera Nogal',
  MARBLE_WHITE = 'Mármol Carrara',
  MARBLE_BLACK = 'Mármol Negro',
  STEEL = 'Acero Cepillado',
  GLASS = 'Vidrio Templado',
  BRICK = 'Ladrillo Visto',
  PLASTER = 'Estuco Blanco',
  VEGETATION = 'Muro Verde'
}

export interface ProjectSettings {
  style: string;
  renderMode: RenderMode;
  renderEngine: RenderEngine;
  atmosphere: Atmosphere;
  materials: Material[];
  lighting: number; // 0-100
  creativity: number; // 0-100
  size: ImageSize;
  prompt: string;
  inspirationImages: string[]; // Array of base64 strings
  isPhotorealistic: boolean;
}

export interface HistoryItem {
  id: string;
  thumbnail: string; // Base64
  fullImage: string; // Base64
  timestamp: number;
  prompt: string;
  mode: RenderMode;
}

export interface GeneratedMedia {
  type: 'image' | 'video';
  url: string;
}

// Global type for AI Studio
declare global {
  interface AIStudio {
    hasSelectedApiKey: () => Promise<boolean>;
    openSelectKey: () => Promise<void>;
  }

  interface Window {
    aistudio?: AIStudio;
  }
}