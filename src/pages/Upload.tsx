import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { GoogleGenAI, Type } from "@google/genai";
import { db, auth } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { Camera, Upload as UploadIcon, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Category, Style } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export default function Upload() {
  const [image, setImage] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<{ category: Category; color: string; style: Style } | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const compressImage = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          const max = 800;
          if (width > height) {
            if (width > max) {
              height = Math.round((height *= max / width));
              width = max;
            }
          } else {
            if (height > max) {
              width = Math.round((width *= max / height));
              height = max;
            }
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.7));
        };
        img.onerror = reject;
        img.src = event.target?.result as string;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const compressed = await compressImage(file);
        setImage(compressed);
        analyzeImage(compressed);
      } catch (err) {
        console.error("Compression failed", err);
        setError("Failed to process image.");
      }
    }
  };

  const analyzeImage = async (base64Data: string) => {
    setAnalyzing(true);
    setError(null);
    try {
      const model = "gemini-3-flash-preview";
      const prompt = "Analyze this clothing image and return category (top, bottom, shoes, outerwear, accessory), color, and style (casual, formal, sport, business, party) in JSON format only.";
      
      const imagePart = {
        inlineData: {
          data: base64Data.split(',')[1],
          mimeType: "image/jpeg",
        },
      };

      const response = await ai.models.generateContent({
        model,
        contents: { parts: [imagePart, { text: prompt }] },
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              category: { type: Type.STRING },
              color: { type: Type.STRING },
              style: { type: Type.STRING },
            },
            required: ["category", "color", "style"],
          },
        },
      });

      const result = JSON.parse(response.text || "{}");
      
      const validCategories = ['top', 'bottom', 'shoes', 'outerwear', 'accessory'];
      const validStyles = ['casual', 'formal', 'sport', 'business', 'party'];
      
      let cat = result.category?.toLowerCase() || 'top';
      if (!validCategories.includes(cat)) cat = 'top';
      
      let sty = result.style?.toLowerCase() || 'casual';
      if (!validStyles.includes(sty)) sty = 'casual';

      setAnalysis({
        category: cat as Category,
        color: (result.color || 'Unknown').toLowerCase(),
        style: sty as Style
      });
    } catch (err) {
      console.error("Analysis failed", err);
      setError("Failed to analyze image. Please try again.");
    } finally {
      setAnalyzing(false);
    }
  };

  const saveItem = async () => {
    if (!image || !analysis || !auth.currentUser) return;
    setSaving(true);
    try {
      // In a real app, upload to Cloudinary here. 
      // For this demo, we'll store the base64 or a placeholder if Cloudinary isn't configured.
      let finalImageUrl = image;
      
      const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
      const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

      if (cloudName && uploadPreset) {
        try {
          const formData = new FormData();
          formData.append('file', image);
          formData.append('upload_preset', uploadPreset);
          
          const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
            method: 'POST',
            body: formData,
          });
          
          if (res.ok) {
            const data = await res.json();
            finalImageUrl = data.secure_url;
          } else {
            console.warn("Cloudinary upload failed, falling back to base64");
          }
        } catch (e) {
          console.warn("Cloudinary fetch failed, falling back to base64", e);
        }
      }

      await addDoc(collection(db, 'clothing'), {
        userId: auth.currentUser.uid,
        imageUrl: finalImageUrl,
        category: analysis.category,
        color: analysis.color,
        style: analysis.style,
        createdAt: new Date().toISOString(),
      });

      navigate('/wardrobe');
    } catch (err) {
      console.error("Save failed", err);
      setError("Failed to save item. Please check your connection.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-10">
      <div className="space-y-2 text-center">
        <h2 className="text-4xl font-serif font-medium tracking-tight text-neutral-900 dark:text-white">Add to Wardrobe</h2>
        <p className="text-lg text-neutral-500 dark:text-neutral-400 font-light">Upload a photo of your clothing to add it to your digital wardrobe.</p>
      </div>

      {!image ? (
        <div 
          onClick={() => fileInputRef.current?.click()}
          className="aspect-square md:aspect-[16/9] border border-dashed border-neutral-200 dark:border-neutral-800 rounded-[2.5rem] flex flex-col items-center justify-center gap-6 hover:border-indigo-400 dark:hover:border-indigo-500 hover:bg-indigo-50/50 dark:hover:bg-indigo-500/5 bg-white dark:bg-neutral-900/50 transition-all duration-300 cursor-pointer group shadow-sm"
        >
          <div className="w-20 h-20 bg-neutral-50 dark:bg-neutral-900 rounded-full flex items-center justify-center text-neutral-400 dark:text-neutral-500 group-hover:bg-indigo-50 dark:group-hover:bg-indigo-500/10 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-all duration-500 group-hover:scale-110">
            <UploadIcon size={36} strokeWidth={1.5} />
          </div>
          <div className="text-center space-y-2">
            <p className="font-serif text-xl font-medium text-neutral-900 dark:text-white">Click to upload or drag and drop</p>
            <p className="text-sm text-neutral-500 dark:text-neutral-400 font-light">PNG, JPG up to 10MB</p>
          </div>
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            className="hidden" 
            accept="image/*"
          />
        </div>
      ) : (
        <div className="space-y-8">
          <div className="relative rounded-[2.5rem] overflow-hidden shadow-[0_20px_50px_rgb(0,0,0,0.1)] dark:shadow-[0_20px_50px_rgb(0,0,0,0.3)] border border-neutral-100 dark:border-neutral-800/50 bg-white dark:bg-neutral-900">
            <img src={image} alt="Preview" className="w-full h-auto max-h-[60vh] object-contain bg-neutral-50 dark:bg-neutral-950" />
            <button 
              onClick={() => { setImage(null); setAnalysis(null); }}
              className="absolute top-6 right-6 bg-white/80 dark:bg-black/50 backdrop-blur-md text-neutral-900 dark:text-white p-3 rounded-full hover:bg-white dark:hover:bg-black transition-all shadow-lg hover:scale-110 active:scale-95"
            >
              <AlertCircle size={20} />
            </button>
          </div>

          <AnimatePresence>
            {analyzing && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-6 bg-indigo-50/50 dark:bg-indigo-500/10 rounded-[2rem] flex items-center justify-center gap-4 text-indigo-700 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-500/20"
              >
                <Loader2 className="animate-spin" />
                <p className="font-medium tracking-wide">Gemini is analyzing your item...</p>
              </motion.div>
            )}

            {analysis && !analyzing && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-8 md:p-12 bg-white dark:bg-neutral-900/50 rounded-[2.5rem] border border-neutral-100 dark:border-neutral-800/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)] space-y-8"
              >
                <div className="flex items-center gap-3 text-green-600 dark:text-green-400 justify-center">
                  <CheckCircle2 size={24} strokeWidth={1.5} />
                  <span className="font-serif text-xl font-medium">Analysis Complete</span>
                </div>
                
                <div className="grid grid-cols-3 gap-6 py-6 border-y border-neutral-100 dark:border-neutral-800/50">
                  <div className="space-y-2 text-center">
                    <p className="text-[10px] font-bold text-neutral-400 dark:text-neutral-500 uppercase tracking-widest">Category</p>
                    <p className="text-xl font-serif font-medium capitalize text-neutral-900 dark:text-white">{analysis.category}</p>
                  </div>
                  <div className="space-y-2 text-center border-x border-neutral-100 dark:border-neutral-800/50">
                    <p className="text-[10px] font-bold text-neutral-400 dark:text-neutral-500 uppercase tracking-widest">Color</p>
                    <p className="text-xl font-serif font-medium capitalize text-neutral-900 dark:text-white">{analysis.color}</p>
                  </div>
                  <div className="space-y-2 text-center">
                    <p className="text-[10px] font-bold text-neutral-400 dark:text-neutral-500 uppercase tracking-widest">Style</p>
                    <p className="text-xl font-serif font-medium capitalize text-neutral-900 dark:text-white">{analysis.style}</p>
                  </div>
                </div>

                <button
                  onClick={saveItem}
                  disabled={saving}
                  className="w-full py-5 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 rounded-full font-medium hover:bg-neutral-800 dark:hover:bg-neutral-100 transition-all disabled:opacity-50 flex items-center justify-center gap-3 shadow-[0_8px_30px_rgb(0,0,0,0.12)] dark:shadow-[0_8px_30px_rgb(255,255,255,0.1)] group"
                >
                  {saving ? <Loader2 className="animate-spin" /> : "Add to Wardrobe"}
                </button>
              </motion.div>
            )}

            {error && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="p-5 bg-red-50/50 dark:bg-red-500/10 text-red-600 dark:text-red-400 rounded-[1.5rem] flex items-center gap-3 border border-red-100 dark:border-red-500/20"
              >
                <AlertCircle size={20} strokeWidth={1.5} />
                <p className="text-sm font-medium">{error}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
