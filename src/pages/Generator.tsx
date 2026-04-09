import { useEffect, useState } from 'react';
import { db, auth } from '../firebase';
import { collection, query, where, getDocs, addDoc } from 'firebase/firestore';
import { ClothingItem, Category, Style, Outfit } from '../types';
import { Sparkles, Loader2, CheckCircle2, Save, RefreshCw, AlertCircle, Info, Shirt } from 'lucide-react';
import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export default function Generator() {
  const [items, setItems] = useState<ClothingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [generatingImage, setGeneratingImage] = useState<string | null>(null);
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null);
  const [imageSize, setImageSize] = useState<"1K" | "2K" | "4K">("1K");
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [outfitSuggestions, setOutfitSuggestions] = useState<{
    combinations: { name: string; itemIds: string[]; reasoning: string }[];
    newIdea: { description: string; itemsNeeded: string[] };
  } | null>(null);

  const generateOutfitImage = async (outfitName: string, reasoning: string) => {
    setGeneratingImage(outfitName);
    setGeneratedImageUrl(null);
    try {
      const prompt = `A high-quality fashion photography of a person wearing an outfit called "${outfitName}". ${reasoning}. Professional lighting, minimalist background.`;
      
      const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-image-preview',
        contents: { parts: [{ text: prompt }] },
        config: {
          imageConfig: {
            aspectRatio: "3:4",
            imageSize: imageSize
          }
        },
      });

      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          setGeneratedImageUrl(`data:image/png;base64,${part.inlineData.data}`);
          break;
        }
      }
    } catch (err) {
      console.error("Image generation failed", err);
      setError("Failed to generate outfit preview image.");
    } finally {
      setGeneratingImage(null);
    }
  };

  useEffect(() => {
    fetchWardrobe();
  }, []);

  const fetchWardrobe = async () => {
    if (!auth.currentUser) return;
    setLoading(true);
    try {
      const q = query(collection(db, 'clothing'), where('userId', '==', auth.currentUser.uid));
      const snap = await getDocs(q);
      setItems(snap.docs.map(d => ({ id: d.id, ...d.data() })) as ClothingItem[]);
    } catch (err) {
      console.error("Fetch failed", err);
      setError("Failed to load wardrobe. Please refresh.");
    } finally {
      setLoading(false);
    }
  };

  const generateOutfits = async () => {
    if (items.length < 2) {
      setError("You need at least 2 items in your wardrobe to generate outfits.");
      return;
    }

    setGenerating(true);
    setError(null);
    try {
      const wardrobeData = items.map(i => ({
        id: i.id,
        category: i.category,
        color: i.color,
        style: i.style
      }));

      const prompt = `Based on the user's wardrobe, suggest 3 best outfit combinations and one new outfit idea. 
      Wardrobe items: ${JSON.stringify(wardrobeData)}
      
      Return JSON format:
      {
        "combinations": [
          { "name": "string", "itemIds": ["string"], "reasoning": "string" }
        ],
        "newIdea": { "description": "string", "itemsNeeded": ["string"] }
      }`;

      const response = await ai.models.generateContent({
        model: "gemini-3.1-pro-preview",
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              combinations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    itemIds: { type: Type.ARRAY, items: { type: Type.STRING } },
                    reasoning: { type: Type.STRING },
                  },
                  required: ["name", "itemIds", "reasoning"],
                },
              },
              newIdea: {
                type: Type.OBJECT,
                properties: {
                  description: { type: Type.STRING },
                  itemsNeeded: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: ["description", "itemsNeeded"],
              },
            },
            required: ["combinations", "newIdea"],
          },
        },
      });

      const result = JSON.parse(response.text || "{}");
      setOutfitSuggestions(result);
    } catch (err) {
      console.error("Generation failed", err);
      setError("AI generation failed. Please try again.");
    } finally {
      setGenerating(false);
    }
  };

  const saveOutfit = async (outfit: { name: string; itemIds: string[] }) => {
    if (!auth.currentUser) return;
    setSaving(outfit.name);
    try {
      await addDoc(collection(db, 'outfits'), {
        userId: auth.currentUser.uid,
        name: outfit.name,
        itemIds: outfit.itemIds,
        createdAt: new Date().toISOString(),
      });
      // Success feedback
    } catch (err) {
      console.error("Save failed", err);
      setError("Failed to save outfit.");
    } finally {
      setSaving(null);
    }
  };

  const getItemById = (id: string) => items.find(i => i.id === id);

  return (
    <div className="space-y-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <h2 className="text-4xl font-serif font-medium tracking-tight text-neutral-900 dark:text-white">Outfit Generator</h2>
          <p className="text-lg text-neutral-500 dark:text-neutral-400 font-light">Let Gemini suggest the perfect combinations from your wardrobe.</p>
        </div>

        <button
          onClick={generateOutfits}
          disabled={generating || items.length < 2}
          className="px-8 py-4 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 rounded-full font-medium hover:bg-neutral-800 dark:hover:bg-neutral-100 transition-all disabled:opacity-50 flex items-center gap-3 shadow-[0_8px_30px_rgb(0,0,0,0.12)] dark:shadow-[0_8px_30px_rgb(255,255,255,0.1)] group"
        >
          {generating ? <Loader2 className="animate-spin" size={20} /> : <Sparkles size={20} className="group-hover:scale-110 transition-transform duration-300" />}
          {generating ? "Generating..." : "Generate Outfits"}
        </button>
      </div>

      {error && (
        <div className="p-5 bg-red-50/50 dark:bg-red-500/10 text-red-600 dark:text-red-400 rounded-[1.5rem] flex items-center gap-3 border border-red-100 dark:border-red-500/20">
          <AlertCircle size={20} strokeWidth={1.5} />
          <p className="text-sm font-medium">{error}</p>
        </div>
      )}

      <AnimatePresence mode="wait">
        {generating ? (
          <motion.div
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="h-96 flex flex-col items-center justify-center gap-6 text-neutral-400 dark:text-neutral-500"
          >
            <div className="relative">
              <div className="w-24 h-24 border-2 border-indigo-100 dark:border-indigo-900/50 border-t-indigo-600 dark:border-t-indigo-400 rounded-full animate-spin" />
              <Sparkles className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-indigo-600 dark:text-indigo-400" size={32} strokeWidth={1.5} />
            </div>
            <div className="text-center space-y-2">
              <p className="text-2xl font-serif font-medium text-neutral-900 dark:text-white">Gemini is Thinking...</p>
              <p className="text-sm font-light max-w-xs">Analyzing color theory, style matching, and your unique wardrobe items.</p>
            </div>
          </motion.div>
        ) : outfitSuggestions ? (
          <motion.div
            key="results"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-16"
          >
            {/* Suggested Combinations */}
            <div className="grid md:grid-cols-3 gap-8">
              {outfitSuggestions.combinations.map((outfit, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1, ease: [0.16, 1, 0.3, 1] }}
                  className="bg-white dark:bg-neutral-900/50 rounded-[2.5rem] border border-neutral-100 dark:border-neutral-800/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)] overflow-hidden flex flex-col group hover:shadow-[0_20px_50px_rgb(0,0,0,0.08)] dark:hover:shadow-[0_20px_50px_rgb(0,0,0,0.2)] transition-all duration-500"
                >
                  <div className="p-8 border-b border-neutral-50 dark:border-neutral-800/50 flex items-center justify-between">
                    <h4 className="font-serif text-xl font-medium text-neutral-900 dark:text-white">{outfit.name}</h4>
                    <button 
                      onClick={() => saveOutfit(outfit)}
                      disabled={saving === outfit.name}
                      className={cn(
                        "p-3 rounded-full transition-all hover:scale-110 active:scale-95",
                        saving === outfit.name ? "text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10" : "text-neutral-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50/50 dark:hover:bg-indigo-500/10"
                      )}
                    >
                      {saving === outfit.name ? <CheckCircle2 size={20} strokeWidth={1.5} /> : <Save size={20} strokeWidth={1.5} />}
                    </button>
                  </div>
                  
                  <div className="flex-1 p-8 space-y-8">
                    <div className="grid grid-cols-2 gap-4">
                      {outfit.itemIds.map((id, index) => {
                        const item = getItemById(id);
                        return item ? (
                          <div key={`${id}-${index}`} className="aspect-[3/4] rounded-2xl overflow-hidden bg-neutral-50 dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800/50 relative group/item">
                            <img 
                              src={item.imageUrl} 
                              alt={item.category} 
                              className="w-full h-full object-cover group-hover/item:scale-110 transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
                              referrerPolicy="no-referrer"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/0 to-transparent opacity-0 group-hover/item:opacity-100 transition-opacity duration-500 flex items-end justify-center pb-4">
                              <p className="text-white text-[10px] font-bold uppercase tracking-widest">{item.category}</p>
                            </div>
                          </div>
                        ) : null;
                      })}
                    </div>
                    
                    <div className="p-6 bg-neutral-50/50 dark:bg-neutral-900/30 rounded-[1.5rem] space-y-3">
                      <p className="text-[10px] font-bold text-neutral-400 dark:text-neutral-500 uppercase tracking-widest flex items-center gap-2">
                        <Info size={12} /> Why this works
                      </p>
                      <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed font-light italic">"{outfit.reasoning}"</p>
                    </div>

                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <p className="text-[10px] font-bold text-neutral-400 dark:text-neutral-500 uppercase tracking-widest">AI Visualization</p>
                        <select 
                          value={imageSize} 
                          onChange={(e) => setImageSize(e.target.value as any)}
                          className="text-xs font-medium bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-white border-none rounded-full px-3 py-1.5 outline-none cursor-pointer"
                        >
                          <option value="1K">1K</option>
                          <option value="2K">2K</option>
                          <option value="4K">4K</option>
                        </select>
                      </div>
                      
                      {generatedImageUrl && generatingImage === null && (
                        <motion.div 
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          className="rounded-[1.5rem] overflow-hidden border border-neutral-100 dark:border-neutral-800/50 shadow-sm"
                        >
                          <img src={generatedImageUrl} alt="AI Preview" className="w-full h-auto" />
                        </motion.div>
                      )}

                      <button
                        onClick={() => generateOutfitImage(outfit.name, outfit.reasoning)}
                        disabled={generatingImage !== null}
                        className="w-full py-4 bg-indigo-50/50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 rounded-full text-sm font-medium hover:bg-indigo-100/50 dark:hover:bg-indigo-500/20 transition-all flex items-center justify-center gap-2"
                      >
                        {generatingImage === outfit.name ? <Loader2 className="animate-spin" size={16} /> : <Sparkles size={16} strokeWidth={1.5} />}
                        {generatingImage === outfit.name ? "Visualizing..." : "Visualize with AI"}
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* New Idea / Recommendation */}
            <div className="p-12 md:p-16 bg-indigo-600 rounded-[3rem] text-white overflow-hidden relative shadow-[0_20px_50px_rgb(79,70,229,0.3)]">
              <div className="absolute top-0 right-0 p-12 opacity-10 pointer-events-none">
                <Sparkles size={300} strokeWidth={1} />
              </div>
              <div className="relative z-10 max-w-3xl space-y-8">
                <div className="inline-flex items-center gap-2 px-5 py-2 bg-white/20 backdrop-blur-md rounded-full text-xs font-bold uppercase tracking-widest border border-white/20">
                  <Sparkles size={14} />
                  New Outfit Idea
                </div>
                <h3 className="text-4xl md:text-5xl font-serif font-medium leading-tight">{outfitSuggestions.newIdea.description}</h3>
                <div className="space-y-5 pt-4">
                  <p className="text-indigo-100 font-medium tracking-wide">To complete this look, consider adding:</p>
                  <div className="flex flex-wrap gap-3">
                    {outfitSuggestions.newIdea.itemsNeeded.map((item, i) => (
                      <span key={i} className="px-6 py-3 bg-white/10 hover:bg-white/20 backdrop-blur-md rounded-full text-sm font-medium border border-white/10 transition-colors cursor-default">
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        ) : (
          <div className="h-96 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-[3rem] flex flex-col items-center justify-center gap-6 text-neutral-400 dark:text-neutral-500 bg-neutral-50/50 dark:bg-neutral-900/20">
            <div className="w-24 h-24 bg-white dark:bg-neutral-900 rounded-full flex items-center justify-center shadow-sm">
              <Shirt size={40} className="opacity-20" strokeWidth={1.5} />
            </div>
            <div className="text-center space-y-2">
              <p className="text-2xl font-serif font-medium text-neutral-900 dark:text-white">Ready to style?</p>
              <p className="text-sm font-light max-w-xs">Click the button above to generate personalized outfit combinations from your wardrobe.</p>
            </div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
