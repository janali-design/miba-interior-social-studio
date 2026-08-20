import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Increase payload limit for base64 image data
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ extended: true, limit: "50mb" }));

  // API Route: Health check
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // API Route: Analyze Image Architecture & Style Profile
  app.post("/api/analyze-image", async (req, res) => {
    try {
      const { imageBase64, mimeType = "image/jpeg" } = req.body;
      if (!imageBase64) {
        return res.status(400).json({ error: "No image provided" });
      }

      const ai = getGeminiClient();
      if (!ai) {
        // Fallback intelligent response if API key is not yet set
        return res.json({
          analysis: {
            title: "Budiž světlo",
            subtitle: "KDYŽ NECHÁME PŘÍRODU VSTOUPIT DO INTERIÉRU, STANE SE NĚCO, CO ŽÁDNÁ LAMPA ANI DEKORACE NENAPODOBÍ.",
            aesthetic: "Warm Editorial Minimalist",
            colorPalette: ["#E5C268", "#1A1A1A", "#F6F5F2", "#9C9482", "#2D3748"],
            recommendedTextPlacement: "top",
            headlineColor: "#E5C268",
            subtitleColor: "#FFFFFF",
            recommendedFont: "Playfair Display",
            architectureStory: "A serene convergence of natural light, organic contours, and honest materiality.",
            suggestedHashtags: ["#InteriorArchitecture", "#ArchitecturalDetail", "#LivingDesign", "#MinimalistInterior", "#MIBAinterior"],
          }
        });
      }

      const cleanBase64 = imageBase64.replace(/^data:image\/[a-z]+;base64,/, "");

      const prompt = `Analyze this interior architecture / living design photograph with the eye of a high-end European architectural publication (similar to Dezeen, Architectural Digest, and Czech design magazines).
Extract the visual style profile and generate:
1. An evocative, thought-provoking main headline/slogan (in Czech or English, matching the soulful aesthetic of 'Budiž světlo' or '108 Agency').
2. A philosophical or descriptive subtitle (in all-caps or concise phrase).
3. The aesthetic style classification (e.g., Warm Minimalist, Japandi Brutalism, Biophilic Architecture, Luxury Marble Detail).
4. A palette of 5 hex color codes extracted from the image.
5. Best text placement ('top', 'bottom', 'center') based on empty negative space in the photo.
6. Recommended headline color (e.g. warm gold '#E5C268' or editorial white '#FDFDFD') and subtitle color ('#FFFFFF' or '#D1D5DB').
7. Recommended font archetype ('Playfair Display', 'Cormorant Garamond', 'Cinzel', or 'Bodoni Moda').
8. A short 2-sentence architectural story.
9. 5 relevant Instagram/Pinterest hashtags.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.7-flash",
        contents: {
          parts: [
            {
              inlineData: {
                data: cleanBase64,
                mimeType: mimeType,
              },
            },
            {
              text: prompt,
            },
          ],
        },
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING, description: "Evocative, thought-provoking headline (e.g. Budiž světlo)" },
              subtitle: { type: Type.STRING, description: "Descriptive all-caps architectural subtitle" },
              aesthetic: { type: Type.STRING, description: "Style genre name" },
              colorPalette: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Array of 5 hex color strings",
              },
              recommendedTextPlacement: { type: Type.STRING, description: "'top', 'bottom', or 'center'" },
              headlineColor: { type: Type.STRING, description: "Hex color e.g. #E5C268 or #FFFFFF" },
              subtitleColor: { type: Type.STRING, description: "Hex color e.g. #FFFFFF" },
              recommendedFont: { type: Type.STRING, description: "Font name e.g. Playfair Display, Cormorant Garamond, Cinzel, Bodoni Moda" },
              architectureStory: { type: Type.STRING, description: "2 sentences architectural narrative" },
              suggestedHashtags: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "5 hashtags",
              },
            },
            required: ["title", "subtitle", "aesthetic", "colorPalette", "recommendedTextPlacement", "headlineColor", "subtitleColor", "recommendedFont", "architectureStory", "suggestedHashtags"],
          },
        },
      });

      const text = response.text || "{}";
      const parsed = JSON.parse(text);
      res.json({ analysis: parsed });
    } catch (err: any) {
      console.error("Error analyzing image:", err);
      res.status(500).json({ error: err.message || "Failed to analyze image" });
    }
  });

  // API Route: Generate Slogans & Architectural Editorial Copy
  app.post("/api/generate-slogans", async (req, res) => {
    try {
      const {
        topic = "Natural Light and Organic Living",
        style = "Editorial Luxury",
        language = "Czech",
        brandName = "MIBA INTERIOR",
        customContext = "",
      } = req.body;

      const ai = getGeminiClient();
      if (!ai) {
        return res.json({
          slogans: [
            {
              title: "Budiž světlo",
              subtitle: "KDYŽ NECHÁME PŘÍRODU VSTOUPIT DO INTERIÉRU, STANE SE NĚCO, CO ŽÁDNÁ LAMPA ANI DEKORACE NENAPODOBÍ.",
              category: "Poetic & Light",
              caption: "Světlo není jen fyzikální jev, ale stavební materiál, který dává prostoru život a duši. Architektura začíná tam, kde světlo nachází svůj směr.",
              hashtags: ["#BudižSvětlo", "#MIBAinterior", "#ArchitekturaInterieru", "#DesignBydleni", "#PrirodniSvetlo"],
            },
            {
              title: "Ticho prostoru",
              subtitle: "MINIMALISMUS NENÍ NEDOSTATEK NĚČEHO, ALE DOKONALÉ MNOŽSTVÍ VŠEHO.",
              category: "Quiet Luxury",
              caption: "Harmonické linie a promyšlené detaily vytvářejí prostor, kde se mysl ztiší a domov se stane skutečným útočištěm.",
              hashtags: ["#TichoProstoru", "#KlidnyDomov", "#MinimalistickyDesign", "#MIBAdesign", "#InterieroveStudio"],
            },
            {
              title: "Příběh v kameni",
              subtitle: "SUROVÁ MATERIE V DIALOGU S PŘESNOSTÍ MODERNÍHO DESIGNU.",
              category: "Materiality",
              caption: "Každá kresba kamene nese miliony let historie. Když ji podsvítíme, stává se z materiálu umělecké dílo.",
              hashtags: ["#MaterialyVInterieru", "#PrirodniKamen", "#ArchitektonickeDetaily", "#MIBAinterior"],
            },
            {
              title: "Dotek prostoru",
              subtitle: "KAŽDÝ DETAIL MÁ SVŮJ DŮVOD A SVÉ MÍSTO.",
              category: "Proportion & Form",
              caption: "Kvalitní interiér nepoznáte podle množství předmětů, ale podle pocitu lehkosti, který ve vás zanechá.",
              hashtags: ["#DesignInterieru", "#AutorskaTvorba", "#BytovyDesign", "#MIBAinterior"],
            },
          ]
        });
      }

      const prompt = `You are a master creative director and copywriter for luxury interior architecture studios (specifically MIBA INTERIOR, Este Architekti, and top European design houses).
Topic: ${topic}
Style category: ${style}
Target Language: ${language} (if Czech, write pristine, idiomatic Czech with correct accents; if English, write refined editorial English)
Brand name: ${brandName}
Additional context: ${customContext}

Generate 6 brilliant, deeply impressive, thought-provoking slogans and captions.
Each item must have:
1. 'title': A short, punchy, poetic or editorial headline (1-4 words, like 'Budiž světlo', 'Ticho prostoru', '108 Agency', 'Forma & Světlo', 'Čistá linie', 'Příběh v kameni').
2. 'subtitle': A thought-provoking, philosophical or descriptive uppercase statement (10-18 words, driving users to reflect on interior space, light, natural harmony, texture, architecture).
3. 'category': Short tag (e.g., 'Poetic & Light', 'Materiality', 'Quiet Luxury', 'Architectural Identity', 'Spatial Harmony').
4. 'caption': A polished 2-3 sentence Instagram caption ready to post.
5. 'hashtags': Array of 5-6 tailored hashtags.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.7-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              slogans: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    subtitle: { type: Type.STRING },
                    category: { type: Type.STRING },
                    caption: { type: Type.STRING },
                    hashtags: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                  },
                  required: ["title", "subtitle", "category", "caption", "hashtags"],
                },
              },
            },
            required: ["slogans"],
          },
        },
      });

      const text = response.text || "{}";
      const parsed = JSON.parse(text);
      res.json(parsed);
    } catch (err: any) {
      console.error("Error generating slogans:", err);
      res.status(500).json({ error: err.message || "Failed to generate slogans" });
    }
  });

  // API Route: AI Transform / Style Adaptation Recommendations
  app.post("/api/transform-style", async (req, res) => {
    try {
      const { imageBase64, targetAesthetic = "Warm Minimalist Editorial" } = req.body;
      const ai = getGeminiClient();

      if (!ai || !imageBase64) {
        return res.json({
          filterSettings: {
            brightness: 1.05,
            contrast: 1.12,
            warmth: 1.08,
            saturation: 0.92,
            highlights: -0.1,
            shadows: 0.15,
            vignette: 0.25,
            grain: 0.12,
            goldTint: 0.15,
          },
          aestheticNotes: "Preserved structural edges with enhanced natural illumination, subdued shadows, and warm architectural tone grading.",
        });
      }

      const cleanBase64 = imageBase64.replace(/^data:image\/[a-z]+;base64,/, "");
      const prompt = `Analyze this interior space image and provide exact architectural color grading adjustments to match a high-end luxury editorial style: "${targetAesthetic}".
Maintain full structural integrity (walls, furniture geometry, lighting vectors) while tuning photographic tones.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.7-flash",
        contents: {
          parts: [
            { inlineData: { data: cleanBase64, mimeType: "image/jpeg" } },
            { text: prompt },
          ],
        },
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              filterSettings: {
                type: Type.OBJECT,
                properties: {
                  brightness: { type: Type.NUMBER, description: "0.8 to 1.3" },
                  contrast: { type: Type.NUMBER, description: "0.8 to 1.3" },
                  warmth: { type: Type.NUMBER, description: "0.8 to 1.3" },
                  saturation: { type: Type.NUMBER, description: "0.7 to 1.2" },
                  highlights: { type: Type.NUMBER, description: "-0.3 to 0.3" },
                  shadows: { type: Type.NUMBER, description: "-0.3 to 0.3" },
                  vignette: { type: Type.NUMBER, description: "0 to 0.6" },
                  grain: { type: Type.NUMBER, description: "0 to 0.4" },
                  goldTint: { type: Type.NUMBER, description: "0 to 0.4" },
                },
                required: ["brightness", "contrast", "warmth", "saturation", "vignette", "grain", "goldTint"],
              },
              aestheticNotes: { type: Type.STRING },
            },
            required: ["filterSettings", "aestheticNotes"],
          },
        },
      });

      const parsed = JSON.parse(response.text || "{}");
      res.json(parsed);
    } catch (err: any) {
      console.error("Error transforming style:", err);
      res.status(500).json({ error: err.message || "Failed to transform style" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
