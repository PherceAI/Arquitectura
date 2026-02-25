
// Use GoogleGenAI from @google/genai as per guidelines
import { GoogleGenAI } from "@google/genai";
import { ImageSize, RenderMode, Atmosphere, RenderEngine, Material } from '../types';
import { getApiKey, hasApiKey } from './apiKeyManager';

// Helper to get the API key - prioritizes localStorage, falls back to env
const getActiveApiKey = (): string => {
  const storedKey = getApiKey();
  if (storedKey) return storedKey;

  // Fallback to process.env for backward compatibility
  if (typeof process !== 'undefined' && process.env?.API_KEY) {
    return process.env.API_KEY;
  }

  throw new Error('NO_API_KEY');
};

// Helper to clean Base64 strings
const cleanBase64 = (data: string): string => {
  if (!data) return '';
  return data.replace(/^data:image\/[a-z]+;base64,/, '');
};

// Helper to get closest supported aspect ratio
const getImageAspectRatio = (base64: string): Promise<string> => {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') {
      resolve("16:9");
      return;
    }
    const img = new Image();
    img.onload = () => {
      const ratio = img.width / img.height;
      const supported = [
        { str: "1:1", val: 1.0 },
        { str: "3:4", val: 0.75 },
        { str: "4:3", val: 1.33333 },
        { str: "9:16", val: 0.5625 },
        { str: "16:9", val: 1.77778 },
        { str: "3:2", val: 1.5 },
        { str: "2:3", val: 0.66666 },
        { str: "5:4", val: 1.25 },
        { str: "4:5", val: 0.8 },
        { str: "21:9", val: 2.33333 },
      ];
      const closest = supported.reduce((prev, curr) => {
        return (Math.abs(curr.val - ratio) < Math.abs(prev.val - ratio) ? curr : prev);
      });
      resolve(closest.str);
    };
    img.onerror = () => resolve("16:9");
    img.src = base64;
  });
};

// ... (video aspect ratio function remains roughly same, skipping for brevity in this replace block if not touched, but since instruction targets multiple areas, I will focus on the AspectRatio function first, then the Prompt in a second chunk or large chunk if continuous.
// Since the instruction asks for Prompt update too, I will do it in one go if contigous, but they are not. I will use MultiReplace or just replace the AspectRatio function first as it is critical).

// actually let's do aspect ratio first.

const getVideoAspectRatio = (base64: string): Promise<string> => {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') {
      resolve("16:9");
      return;
    }
    const img = new Image();
    img.onload = () => {
      resolve(img.width >= img.height ? "16:9" : "9:16");
    };
    img.onerror = () => resolve("16:9");
    img.src = base64;
  });
}

// Global key check following strictly the guidelines for high-end models
const checkAndRequestKey = async () => {
  if (typeof window !== 'undefined' && window.aistudio) {
    const hasKey = await window.aistudio.hasSelectedApiKey();
    if (!hasKey) {
      await window.aistudio.openSelectKey();
      // Proceed immediately as per guidelines
    }
  }
};

const handleApiError = async (error: any) => {
  const errorMessage = error?.message || "";
  // If 403 or "Requested entity was not found", force key selection again as per guidelines
  if (errorMessage.includes("403") || errorMessage.includes("Permission denied") || errorMessage.includes("Requested entity was not found")) {
    if (typeof window !== 'undefined' && window.aistudio) {
      await window.aistudio.openSelectKey();
    }
  }
  throw error;
};

export const analyzeImage = async (base64Image: string, prompt: string): Promise<string> => {
  try {
    const apiKey = getActiveApiKey();
    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: {
        parts: [
          { inlineData: { mimeType: 'image/png', data: cleanBase64(base64Image) } },
          { text: prompt || "Actúa como un Arquitecto Senior. Analiza técnicamente esta imagen. Identifica: 1. Estilo Arquitectónico 2. Paleta de Materiales 3. Sistema Estructural. Sugiere 3 mejoras." }
        ]
      }
    });
    return response.text || "Análisis no disponible.";
  } catch (error) {
    return handleApiError(error);
  }
};

export const generateArchitecture = async (
  base64Image: string | null,
  prompt: string,
  style: string,
  mode: RenderMode,
  renderEngine: RenderEngine,
  atmosphere: Atmosphere,
  materials: Material[],
  lighting: number,
  size: ImageSize,
  inspirationImages: string[] = [],
  isPhotorealistic: boolean = false
): Promise<string> => {
  try {
    const apiKey = getActiveApiKey();
    const ai = new GoogleGenAI({ apiKey });

    let aspectRatio = "16:9";
    if (base64Image) {
      aspectRatio = await getImageAspectRatio(base64Image);
    }

    // ============================================================
    // ULTRA-DETAILED PROMPTS FOR PHOTOREALISTIC ARCHITECTURE
    // Key principles:
    // 1. Result must look 100% REAL (professional photograph, NOT a render)
    // 2. Respect the original image 100% (preserve geometry, proportions, perspective)
    // 3. Only modify what is explicitly requested
    // ============================================================

    // Base photorealism instructions - ALWAYS applied
    const photoRealismCore = `
CRITICAL PHOTOREALISM REQUIREMENTS:
- The output MUST look like a REAL PHOTOGRAPH taken by a professional architectural photographer
- NOT a 3D render, NOT CGI, NOT artificial - it must be indistinguishable from a real photo
- Apply realistic camera characteristics: natural lens distortion, depth of field, subtle chromatic aberration
- Include real-world imperfections: micro dust particles in air, subtle surface wear, natural aging
- Lighting must be physically accurate with realistic light falloff, bounce lighting, and ambient occlusion
- Colors must be naturalistic, not oversaturated or artificially enhanced
- Textures must show realistic detail: wood grain, concrete pores, fabric weave, metal scratches
- Shot on Sony A7R IV or Hasselblad medium format, 24-70mm f/2.8 lens, RAW format processed in Lightroom
`;

    const preserveOriginalCore = `
ABSOLUTE PRESERVATION REQUIREMENTS:
- PRESERVE 100% of the original image's geometry, structure, and spatial layout
- DO NOT modify, move, add, or remove ANY architectural elements unless explicitly requested
- Maintain EXACT proportions, angles, perspectives, and spatial relationships
- Keep the SAME camera angle, focal length, and field of view as the original
- Preserve ALL doors, windows, walls, columns, beams, stairs exactly where they are
- Maintain the EXACT room dimensions and ceiling heights
- DO NOT add furniture, decor, or objects that don't exist in the original
- DO NOT change the time of day or exterior views through windows unless requested
`;

    // Build mode-specific instructions
    let structureInstruction = "";

    switch (mode) {
      case RenderMode.SKETCH_TO_REAL:
        structureInstruction = `
SKETCH TO PHOTOREALISTIC TRANSFORMATION:
You are converting an architectural sketch/drawing into a 100% photorealistic image.

INTERPRETATION RULES:
- Every line in the sketch represents a real architectural element - interpret them faithfully
- Maintain the EXACT proportions, angles, and perspective shown in the sketch
- DO NOT add elements that are not drawn - only render what is visible in the sketch
- If something is ambiguous in the sketch, interpret it as the most common architectural solution
- Preserve the architect's design intent - do not "improve" or modify the design

MATERIAL SELECTION:
${materials.length > 0
            ? `- USE ONLY these materials specified by the user: ${materials.join(", ")}`
            : `- Use NEUTRAL, STANDARD materials (white/cream walls, wood floors, simple finishes)
- DO NOT add extravagant or decorative materials unless the user specifies them`}

REALISM APPLICATION:
- Add natural lighting that matches the orientation suggested by shadows in the sketch
- Include subtle environmental context (sky, surroundings) only if space exists for them
- Add realistic depth and dimension while staying true to the 2D sketch proportions

${photoRealismCore}
${preserveOriginalCore}
`;
        break;

      case RenderMode.PLAN_TO_3D:
        structureInstruction = `
2D FLOOR PLAN TO 3D PHOTOREALISTIC PERSPECTIVE:
You are converting an architectural floor plan into a 100% photorealistic 3D interior view.

EXTRUSION RULES:
- Interpret wall thicknesses and heights from standard architectural conventions
- Standard ceiling height: 2.7m-3m unless dimensions indicate otherwise
- Respect ALL wall positions, door locations, and window placements exactly as drawn
- Maintain the EXACT room proportions and spatial relationships from the plan
- DO NOT modify the floor plan layout in any way

MATERIAL SELECTION:
${materials.length > 0
            ? `- USE ONLY these materials specified by the user: ${materials.join(", ")}`
            : `- Use NEUTRAL, STANDARD materials appropriate for each room type
- Kitchen: neutral countertops, standard cabinets
- Bathroom: simple tiles, standard fixtures
- Living areas: neutral walls, wood or tile floors
- DO NOT add extravagant or decorative materials unless the user specifies them`}

3D INTERPRETATION:
- Generate a realistic eye-level perspective (approximately 1.6m height)
- Choose a viewing angle that best showcases the space while respecting the plan
- Add realistic lighting entering through windows as positioned in the plan
- DO NOT add furniture or decorations unless they are indicated in the plan

${photoRealismCore}
${preserveOriginalCore}
`;
        break;

      case RenderMode.RESTYLE:
        structureInstruction = `
Role: Expert Architectural Photographer & Post-Production Artist.
Task: CONVERT THIS RENDER INTO A REAL PHOTOGRAPH.

CORE INSTRUCTION:
You are looking at a 3D model/sketch. Your goal is to generate the "Real Life Photograph" of this exact place.
The structure is fixed, but the REALITY is up to you.

1. THE GEOMETRY (KEEP IT):
   - The walls, windows, and main furniture are already in the correct place. Do not move them.
   - The perspective is final. Do not rotate or crop.

2. THE REALISM (UNLEASH IT):
   - Lighting: Replace the flat render lighting with dynamic, real-world light (Soft sunlight, complex shadows, ambient occlusion).
   - Materials: Everything must look tangible. Wood has grain and varnish. Concrete has pores and stains. Glass has real reflections.
   - Imperfections: Real photos are not perfect. Add subtle dust, surface irregularities, and natural light bloom. Use a cinematic color grade.

3. STYLE GUIDE:
   - Style: ${style}
   - Atmosphere: ${atmosphere}
   - User Note: ${prompt}

OUTPUT TARGET:
It should look like a high-end photo taken with a Sony Alpha a7R IV. 
Rich contrast, depth, and tangible textures. NOT a "clean render", but a "lived-in photo".
`;
        break;

      default: // This default case was previously the RESTYLE case. Now it's a generic default.
        structureInstruction = `
PHOTOREALISTIC ENHANCEMENT - GEOMETRY LOCK ONLY:
You are enhancing an architectural image to look like a WORLD-CLASS PHOTOGRAPH.

YOUR CORE MISSION:
1. GEOMETRY: LOCK IT. Do not move walls, windows, or doors.
2. APPEARANCE: UPGRADE IT. Make surfaces, light, and atmosphere look 100% REAL.

WHAT YOU MUST PRESERVE (STRUCTURE):
- KEEP exact camera angle and framing (CRITICAL).
- KEEP position of all architectural elements (walls, columns, openings).
- KEEP the layout exactly as it is.

WHAT YOU MUST IMPROVE (REALISM):
- LIGHTING: Transform flat lighting into rich, dynamic, realistic illumination.
- MATERIALS: Replace "render-like" textures with high-definition REAL materials (e.g., real wood grain, real concrete imperfections).
- DEPTH: Add atmospheric depth, ambient occlusion, and realistic shadows.
- DETAILS: Add micro-details like subtle weathering, light reflections, and surface bumps that make it look real.

THE GOAL: The output must look like a HIGH-END ARCHITECTURAL PHOTOGRAPH of the exact same building.
If the original looks 3D/fake, ELIMINATE that fakeness. Make it tangible and real.

If the original has green floor tiles -> You render HIGH-QUALITY REALISTIC green floor tiles.
If the original has wood doors -> You render HIGH-QUALITY REALISTIC wood doors.

If the original has green floor tiles → output has IDENTICAL green floor tiles (just more realistic)
If the original has wood doors → output has IDENTICAL wood doors (just more realistic)
If the original has stone walls → output has IDENTICAL stone walls (just more realistic)

${photoRealismCore}
${preserveOriginalCore}

═══════════════════════════════════════════════════════════════
CRITICAL FRAMING AND GEOMETRY LOCK (HIGHEST PRIORITY):
═══════════════════════════════════════════════════════════════

*** ABSOLUTELY NO CHANGES TO CAMERA OR FRAMING ALLOWED ***

You MUST treat the framing as SACRED and IMMUTABLE. Any camera manipulation is FORBIDDEN:

1. ZERO ZOOM: Do NOT zoom in or zoom out. The scale must be IDENTICAL.
2. ZERO PAN: Do NOT shift the view left, right, up, or down. Not even 1 pixel.
3. ZERO ROTATION: Do NOT rotate or tilt the camera angle.
4. ZERO CROP: Do NOT crop or extend any edge of the image.
5. ZERO PERSPECTIVE CHANGE: The vanishing points must remain IDENTICAL.

PIXEL-LEVEL ALIGNMENT REQUIREMENT:
- Every architectural element (corners, edges, lines) must align EXACTLY with its position in the original.
- If the original image shows a door at coordinates (X,Y), the output MUST show that door at the SAME coordinates (X,Y).
- The TOP-LEFT pixel of the output corresponds to the TOP-LEFT of the input.
- The BOTTOM-RIGHT pixel of the output corresponds to the BOTTOM-RIGHT of the input.
- The edges of the frame show the EXACT same physical boundaries.

WHY THIS MATTERS: This image will be used in a before/after slider comparison.
If you shift the framing even slightly, the slider will show misaligned structures
and the result will be UNACCEPTABLE. The user will see "jumping" elements.

VERIFICATION: Before outputting, mentally overlay the input and output.
ALL lines, edges, corners, and boundaries must match PERFECTLY.
`;
        break;
    }

    // Build material instructions - ONLY if user selected materials
    const materialPrompt = materials.length > 0
      ? `
═══════════════════════════════════════════════════════════════
USER HAS REQUESTED MATERIAL CHANGES:
═══════════════════════════════════════════════════════════════
APPLY these specific materials: ${materials.join(", ")}
- Replace existing surface materials with the specified ones
- Apply them realistically with proper scale, texture detail, and physical properties
- Show realistic reflections, roughness, and surface characteristics
- Maintain the same geometry and structure, only change the surface materials
`
      : `
═══════════════════════════════════════════════════════════════
NO MATERIAL CHANGES REQUESTED:
═══════════════════════════════════════════════════════════════
The user has NOT selected any new materials to apply.
Therefore, you MUST keep ALL existing materials EXACTLY as they are:
- Same floor material (tiles, wood, concrete, etc.) with same color and pattern
- Same wall finishes (paint color, texture, stone, etc.)
- Same door materials and colors
- Same window frames and glass
- Same ceiling material and color
DO NOT substitute, change, or "improve" any materials on your own.
`;

    // Build engine/style instructions - with more specific visual signatures
    let engineDescription = "";
    switch (renderEngine) {
      case RenderEngine.PHOTOREAL: engineDescription = "High-end DSL architectural photography, natural lighting, sharp details, ISO 100"; break;
      case RenderEngine.VRAY: engineDescription = "V-Ray 6 render, perfect global illumination, clean pristine surfaces, sharp raytracing, high contrast"; break;
      case RenderEngine.UNREAL: engineDescription = "Unreal Engine 5 Lumen render, real-time lighting capabilities, slight bloom, cinematic post-processing, game-engine aesthetic"; break;
      case RenderEngine.WATERCOLOR: engineDescription = "Architectural watercolor presentation, soft visible brush strokes, bleeding colors on paper texture, artistic abstraction"; break;
      case RenderEngine.PENCIL: engineDescription = "Technical graphite pencil sketch, shading and hatching, white paper background, precise architectural drafting style"; break;
      default: engineDescription = "Professional architectural visualization";
    }
    const enginePrompt = `VISUAL ENGINE SIGNATURE: ${engineDescription}. Apply this specific visual aesthetic to the final output.`;

    // Build atmosphere instructions
    const atmospherePrompt = atmosphere !== Atmosphere.NONE
      ? `LIGHTING ATMOSPHERE: ${atmosphere}. Lighting intensity at ${lighting}%. Apply this lighting naturally - but DO NOT change any materials or colors, only the lighting quality.`
      : `LIGHTING: Natural, balanced illumination at ${lighting}% intensity. Keep all original colors and materials exactly as they are.`;

    // Build style instructions - Allow style adaptation if user selected a specific style
    let stylePrompt = "";
    if (mode === RenderMode.RESTYLE && materials.length === 0) {
      // If user kept "Modern Minimalist" (default) or generic, keep strict preservation
      if (style.includes("Minimalist") || style === "Modern") {
        stylePrompt = `STYLE GUIDANCE: Maintain the current architectural style. Focus on realism and material fidelity only.`;
      } else {
        // If user specifically asked for a DIFFERENT style (e.g. Industrial, Brutalist), allow adaptation
        stylePrompt = `ARCHITECTURAL STYLE ADAPTATION: The user wants to shift the style to ${style}.
        - You MAY subtly update wall textures, flooring, and decor to match ${style}
        - You MUST PRESERVE the structural geometry (walls, windows, doors positions)
        - Focus on "dressing" the existing structure in the ${style} aesthetic`;
      }
    } else {
      stylePrompt = `ARCHITECTURAL STYLE: ${style}. Apply design sensibilities through the specified material changes only.`;
    }

    // Camera specifications for maximum realism
    const cameraSpecs = `
PROFESSIONAL PHOTOGRAPHY SPECIFICATIONS:
- Camera: High-end full-frame DSLR or medium format
- Lens: Professional architectural lens with minimal distortion
- Settings: Optimal aperture for sharp focus throughout, balanced exposure
- Post-processing: Subtle professional color grading, no artificial HDR effects
- Final output: Magazine-quality architectural photography
`;

    // Build user custom prompt with strict instructions
    let userRequestBlock = "";
    if (prompt && prompt.trim().length > 0) {
      userRequestBlock = `
============================================================
USER SPECIFIC MODIFICATION REQUEST:
============================================================
The user has requested the following SPECIFIC changes:
"${prompt}"

CRITICAL INSTRUCTIONS FOR USER REQUEST:
1. EXECUTE ONLY what the user has explicitly requested above - nothing more, nothing less
2. Every change you make must be PHOTOREALISTIC - as if it really exists and was photographed
3. PRESERVE EVERYTHING ELSE exactly as it appears in the original image:
   - Same camera angle, perspective, and field of view
   - Same lighting direction and quality (unless lighting change was requested)
   - Same colors and tones for unchanged elements
   - Same textures and materials for surfaces not mentioned
   - Same furniture, objects, and decorations that weren't mentioned
   - Same architectural elements (walls, windows, doors) unless specifically requested to change

HOW TO APPLY THE REQUESTED CHANGES:
- Integrate changes seamlessly as if they were always part of the original scene
- Match the lighting, shadows, and reflections of the new elements to the existing scene
- Ensure new materials have proper scale, texture detail, and wear consistent with surroundings
- New elements must cast appropriate shadows and receive ambient light naturally
- Color temperature of new elements must match the existing scene's lighting
- If adding objects, they must have realistic proportions and proper perspective
- If changing materials, show realistic transitions at edges and corners

WHAT NOT TO DO:
- DO NOT change anything that was not specifically requested
- DO NOT "improve" or "enhance" elements that weren't mentioned
- DO NOT add decorative elements, furniture, or objects unless requested
- DO NOT modify the room layout, dimensions, or structure unless requested
- DO NOT change the time of day or weather unless requested
- DO NOT reposition existing elements unless explicitly asked
`;
    }

    // Combine everything
    let fullPrompt = `${structureInstruction}

${enginePrompt}
${stylePrompt}
${materialPrompt}
${atmospherePrompt}
${cameraSpecs}
${userRequestBlock}

FINAL REMINDER: The output must be INDISTINGUISHABLE from a real photograph. Every detail must support the illusion that this is a real place that exists and was professionally photographed. Any modifications requested by the user must blend seamlessly and appear as natural parts of a real architectural space.

═══════════════════════════════════════════════════════════════
CRITICAL DIMENSION AND BOUNDARY PRESERVATION:
═══════════════════════════════════════════════════════════════
- The output image MUST have the EXACT SAME effective boundaries as the input.
- If the input image has margins, empty space, or does not fill the entire canvas, the output MUST also have those same margins/empty spaces.
- DO NOT EXPAND the image content to fill empty space.
- DO NOT CROP any part of the original image content.
- DO NOT ADD content beyond the original image boundaries.
- The pixel-for-pixel correspondence between input and output edges is MANDATORY.
- Think of it as: if you overlay the input on the output, every corner, edge, and boundary must align PERFECTLY.`;

    const parts: any[] = [];
    if (inspirationImages.length > 0) {
      inspirationImages.forEach((img) => parts.push({ inlineData: { mimeType: 'image/png', data: cleanBase64(img) } }));
    }
    if (base64Image) {
      parts.push({ inlineData: { mimeType: 'image/png', data: cleanBase64(base64Image) } });
    }
    parts.push({ text: fullPrompt });

    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: { parts },
      config: {
        imageConfig: {
          imageSize: size,
          aspectRatio: aspectRatio as any
        }
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
    }
    throw new Error("No image data in response.");
  } catch (error) {
    return handleApiError(error);
  }
};

export const editWithMagicBrush = async (
  base64Image: string,
  maskPrompt: string,
  size: ImageSize,
  referenceImage?: string,
  maskImage?: string
): Promise<string> => {
  try {
    const apiKey = getActiveApiKey();
    const ai = new GoogleGenAI({ apiKey });
    const aspectRatio = await getImageAspectRatio(base64Image);

    const parts: any[] = [{ inlineData: { mimeType: 'image/png', data: cleanBase64(base64Image) } }];

    // ============================================================
    // ULTRA-DETAILED MAGIC BRUSH / INPAINTING PROMPT
    // ============================================================

    let promptText = `
============================================================
ARCHITECTURAL INPAINTING - PRECISION EDITING
============================================================

You are performing a SURGICAL EDIT on an architectural photograph.
Your task is to modify ONLY the specified area while keeping EVERYTHING ELSE pixel-perfect identical.

`;

    // Add mask instructions
    if (maskImage) {
      parts.push({ inlineData: { mimeType: 'image/png', data: cleanBase64(maskImage) } });
      promptText += `
MASK IDENTIFICATION:
- The SECOND image provided is the MASK
- The mask shows RED/COLORED strokes indicating the EXACT area to modify
- You must ONLY modify pixels within or directly adjacent to the masked area
- Everything OUTSIDE the mask must remain COMPLETELY UNCHANGED - pixel for pixel identical
- Do not expand the edit beyond the mask boundaries
- The mask edges should blend seamlessly with the surrounding unmasked areas

`;
    }

    // Add reference image instructions
    if (referenceImage) {
      parts.push({ inlineData: { mimeType: 'image/png', data: cleanBase64(referenceImage) } });
      promptText += `
REFERENCE VISUAL GUIDE:
- The THIRD image is a REFERENCE MATERIAL/OBJECT.
- DO NOT "copy and paste" this image.
- DO NOT use the perspective or lighting from the reference image.
- YOUR GOAL: Generate NEW content in the masked area that *looks like* this reference material/object, but is physically located inside the main scene.
- TRANSFER THE TEXTURE/STYLE ONLY: Take the color, surface detail, and material properties from the reference.
- APPLY LOCALLY: Wrap this texture/material onto the 3D geometry of the masked area in the main image.
- LIGHTING MATCHING: You MUST totally ignore the lighting in the reference image. Instead, light the new object using the *exact* lighting environment of the main scene (shadow direction, ambient color, brightness).
- PERSPECTIVE MATCHING: The new object/material must follow the vanishing points and depth of the main architectural scene.
`;
    }

    // Add the user's specific request
    promptText += `
USER'S MODIFICATION REQUEST:
"${maskPrompt}"

============================================================
CRITICAL EXECUTION RULES:
============================================================

1. QUANTITY & PLACEMENT (CRITICAL):
   - GENERATE ONE SINGLE OBJECT unless explicitly asked for multiple.
   - Place it EXACTLY inside the masked area.
   - DO NOT create clones, duplicates, or patterns of the object elsewhere.
   - If the mask is a box on the floor, put the object ON THE FLOOR in that box.

2. SURGICAL PRECISION:
   - Modify ONLY what falls within the masked area.
   - Every pixel outside the mask must be IDENTICAL to the original.
   - This is not a suggestion - the unmasked areas must be preserved perfectly.

3. PHOTOREALISTIC INTEGRATION:
   - The modification must look like it was ALWAYS part of the original photograph.
   - NOT a 3D render, NOT CGI, NOT a digital composite - it must be a real photograph.
   - Match the exact lighting conditions: direction, color temperature, intensity, shadows.
   - Match the camera characteristics: depth of field, noise/grain level, lens properties.

4. SEAMLESS BLENDING:
   - The edges of the modification must blend PERFECTLY with surrounding areas.
   - No visible seams, halos, color shifts, or texture discontinuities at boundaries.

5. PHYSICS & LIGHT TRANSPORT (CRITICAL FOR INTEGRATION):
   - GRAVITY: Objects must sit firmly on the ground/surface. NO FLOATING OBJECTS.
   - CONTACT SHADOWS: You MUST generate dark, sharp contact shadows where objects touch surfaces (Ambient Occlusion).
   - CAST SHADOWS: New elements must cast shadows in the EXACT direction of the scene's main light source.
   - REFLECTIONS: If placed on a reflective floor/surface, the object MUST have a correct reflection.

6. WHAT YOU MUST NOT DO:
   - DO NOT modify any area outside the mask.
   - DO NOT add multiple versions of the object.
   - DO NOT let the object float in mid-air.
   - DO NOT change the lighting of the overall scene.

============================================================
QUALITY STANDARD:
============================================================
The final image must be indistinguishable from a real photograph.
A professional architectural photographer should not be able to tell
that any editing was performed.
`;

    parts.push({ text: promptText });

    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: { parts },
      config: {
        imageConfig: {
          imageSize: size,
          aspectRatio: aspectRatio as any
        }
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
    }
    throw new Error("Magic Brush failed.");
  } catch (error) {
    return handleApiError(error);
  }
};

export const generateWalkthroughVideo = async (base64Image: string): Promise<string> => {
  try {
    const apiKey = getActiveApiKey();
    const ai = new GoogleGenAI({ apiKey });
    const aspectRatio = await getVideoAspectRatio(base64Image);

    let operation = await ai.models.generateVideos({
      model: 'veo-3.1-fast-generate-preview',
      prompt: "Cinematic architectural drone walkthrough, smooth movement, realistic lighting.",
      image: {
        imageBytes: cleanBase64(base64Image),
        mimeType: 'image/png'
      },
      config: {
        numberOfVideos: 1,
        resolution: '1080p',
        aspectRatio: aspectRatio as any
      }
    });

    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 10000));
      operation = await ai.operations.getVideosOperation({ operation: operation });
    }

    const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!videoUri) throw new Error("Video generation failed");

    // The response.body contains the MP4 bytes. You must append an API key when fetching from the download link.
    const response = await fetch(`${videoUri}&key=${apiKey}`);
    const blob = await response.blob();
    return URL.createObjectURL(blob);
  } catch (error) {
    return handleApiError(error);
  }
};
