import { useEffect, useState } from 'react';
import { db, auth } from '../firebase';
import { collection, query, where, onSnapshot, limit, orderBy } from 'firebase/firestore';
import { ClothingItem, Outfit } from '../types';
import { Shirt, Sparkles, Plus, ArrowRight, LayoutGrid, History, ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI } from "@google/genai";

export default function Dashboard() {
  const [trends, setTrends] = useState<{ title: string; description: string; url: string; image: string }[]>([]);
  const [loadingTrends, setLoadingTrends] = useState(false);
  const [trendIndex, setTrendIndex] = useState(0);
  const [items, setItems] = useState<ClothingItem[]>([]);
  const [outfits, setOutfits] = useState<Outfit[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTrends();
  }, []);

  const fetchTrends = async () => {
    setLoadingTrends(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: "What are the latest fashion trends for Spring 2026? Provide 3 key trends with a short description and a source URL.",
        config: {
          tools: [{ googleSearch: {} }],
        },
      });

      const text = response.text || "";
      const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
      
      // Simple parsing of the response text to extract trends
      // In a real app, we'd use a more robust parser or structured output
      const trendLines = text.split('\n').filter(l => l.trim().length > 0).slice(0, 3);
      const trendData = trendLines.map((line, i) => {
        const title = line.split(':')[0] || `Trend ${i+1}`;
        return {
          title,
          description: line.split(':')[1] || line,
          url: chunks[i]?.web?.uri || "https://www.vogue.com",
          image: `https://picsum.photos/seed/${encodeURIComponent(title)}/800/600`
        };
      });
      
      setTrends(trendData);
    } catch (err) {
      console.error("Trends fetch failed", err);
    } finally {
      setLoadingTrends(false);
    }
  };

  useEffect(() => {
    if (!auth.currentUser) return;

    const qItems = query(
      collection(db, 'clothing'),
      where('userId', '==', auth.currentUser.uid),
      orderBy('createdAt', 'desc'),
      limit(4)
    );

    const qOutfits = query(
      collection(db, 'outfits'),
      where('userId', '==', auth.currentUser.uid),
      orderBy('createdAt', 'desc'),
      limit(3)
    );

    const unsubItems = onSnapshot(qItems, (snap) => {
      setItems(snap.docs.map(d => ({ id: d.id, ...d.data() })) as ClothingItem[]);
    });

    const unsubOutfits = onSnapshot(qOutfits, (snap) => {
      setOutfits(snap.docs.map(d => ({ id: d.id, ...d.data() })) as Outfit[]);
      setLoading(false);
    });

    return () => {
      unsubItems();
      unsubOutfits();
    };
  }, []);

  const stats = [
    { label: 'Total Items', value: items.length, icon: Shirt, color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-50 dark:bg-blue-500/10' },
    { label: 'Saved Outfits', value: outfits.length, icon: Sparkles, color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-50 dark:bg-amber-500/10' },
  ];

  return (
    <div className="space-y-12">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <h2 className="text-4xl font-serif font-medium tracking-tight text-neutral-900 dark:text-white">
            Welcome back, <span className="italic">{auth.currentUser?.displayName?.split(' ')[0]}</span>
          </h2>
          <p className="text-lg text-neutral-500 dark:text-neutral-400 font-light">Here's what's happening in your digital wardrobe today.</p>
        </div>
        <Link 
          to="/upload"
          className="px-8 py-4 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 rounded-full font-medium hover:bg-neutral-800 dark:hover:bg-neutral-100 transition-all flex items-center gap-3 shadow-[0_8px_30px_rgb(0,0,0,0.12)] dark:shadow-[0_8px_30px_rgb(255,255,255,0.1)] group"
        >
          <Plus size={20} className="group-hover:rotate-90 transition-transform duration-300" />
          Add New Item
        </Link>
      </header>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, i) => (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1, ease: [0.16, 1, 0.3, 1] }}
            key={stat.label}
            className="p-8 bg-white dark:bg-neutral-900/50 rounded-[2rem] border border-neutral-100 dark:border-neutral-800/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)] flex flex-col gap-6 group hover:border-neutral-200 dark:hover:border-neutral-700 transition-colors"
          >
            <div className={`w-14 h-14 ${stat.bg} ${stat.color} rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform duration-500`}>
              <stat.icon size={24} strokeWidth={1.5} />
            </div>
            <div>
              <p className="text-4xl font-serif font-medium text-neutral-900 dark:text-white mb-1">{stat.value}</p>
              <p className="text-sm font-medium text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">{stat.label}</p>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-12">
        {/* Recent Items */}
        <div className="lg:col-span-2 space-y-8">
          <div className="flex items-center justify-between">
            <h3 className="text-2xl font-serif font-medium flex items-center gap-3 text-neutral-900 dark:text-white">
              <LayoutGrid size={24} className="text-indigo-600 dark:text-indigo-400" strokeWidth={1.5} />
              Recently Added
            </h3>
            <Link to="/wardrobe" className="text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 flex items-center gap-1 group">
              View All <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
          
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
            {items.length > 0 ? items.map((item, i) => (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1, ease: [0.16, 1, 0.3, 1] }}
                key={item.id} 
                className="aspect-[3/4] rounded-2xl overflow-hidden border border-neutral-100 dark:border-neutral-800/50 bg-neutral-50 dark:bg-neutral-900 group relative shadow-sm hover:shadow-xl transition-all duration-500"
              >
                <img 
                  src={item.imageUrl} 
                  alt={item.category} 
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex flex-col justify-end p-4">
                  <p className="text-white text-[10px] font-bold uppercase tracking-widest mb-1">{item.category}</p>
                  <p className="text-white/80 text-xs capitalize font-serif italic">{item.color}</p>
                </div>
              </motion.div>
            )) : (
              <div className="col-span-full h-64 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-[2rem] flex flex-col items-center justify-center text-neutral-400 dark:text-neutral-500 bg-neutral-50/50 dark:bg-neutral-900/20">
                <p className="text-sm font-medium">No items yet</p>
              </div>
            )}
          </div>

          {/* Fashion Trends Section (3D Carousel) */}
          <div className="pt-12 space-y-8">
            <h3 className="text-2xl font-serif font-medium flex items-center gap-3 text-neutral-900 dark:text-white">
              <Sparkles size={24} className="text-indigo-600 dark:text-indigo-400" strokeWidth={1.5} />
              Fashion Trends <span className="text-neutral-400 dark:text-neutral-600 font-sans text-sm font-normal uppercase tracking-widest ml-2">Spring 2026</span>
            </h3>
            
            <div className="relative h-[28rem] w-full flex items-center justify-center overflow-hidden" style={{ perspective: 1200 }}>
              {loadingTrends ? (
                <div className="w-64 md:w-80 h-96 bg-neutral-100 dark:bg-neutral-900 animate-pulse rounded-[2rem]" />
              ) : trends.length > 0 ? (
                <>
                  <AnimatePresence mode="popLayout">
                    {trends.map((trend, i) => {
                      const offset = i - trendIndex;
                      const absOffset = Math.abs(offset);
                      const zIndex = 10 - absOffset;
                      const scale = 1 - absOffset * 0.15;
                      const x = offset * 55; // percentage
                      const rotateY = offset * -20; // degrees
                      const opacity = absOffset > 2 ? 0 : 1 - absOffset * 0.3;

                      if (absOffset > 2) return null;

                      return (
                        <motion.div
                          key={i}
                          className="absolute w-64 md:w-80 h-96 rounded-[2rem] overflow-hidden cursor-pointer shadow-[0_20px_50px_rgb(0,0,0,0.2)] dark:shadow-[0_20px_50px_rgb(0,0,0,0.5)] border border-white/20 dark:border-white/5"
                          initial={false}
                          animate={{
                            x: `${x}%`,
                            scale,
                            zIndex,
                            rotateY,
                            opacity
                          }}
                          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                          onClick={() => setTrendIndex(i)}
                          style={{ transformStyle: "preserve-3d" }}
                        >
                          <img src={trend.image} alt={trend.title} className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent flex flex-col justify-end p-8 text-white">
                            <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest mb-2">Trend 0{i+1}</p>
                            <h4 className="font-serif text-2xl leading-tight mb-3">{trend.title}</h4>
                            <p className="text-sm text-neutral-300 line-clamp-2 mb-6 font-light">{trend.description}</p>
                            <a 
                              href={trend.url} 
                              target="_blank" 
                              rel="noopener noreferrer" 
                              className="text-xs font-medium bg-white/10 hover:bg-white/20 backdrop-blur-md py-3 px-6 rounded-full text-center transition-colors border border-white/10"
                              onClick={(e) => e.stopPropagation()}
                            >
                              Read Editorial
                            </a>
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                  
                  <button 
                    onClick={() => setTrendIndex(Math.max(0, trendIndex - 1))} 
                    disabled={trendIndex === 0}
                    className="absolute left-0 md:left-4 z-20 p-4 rounded-full bg-white/80 dark:bg-black/50 backdrop-blur-md text-neutral-900 dark:text-white hover:bg-white dark:hover:bg-black disabled:opacity-0 transition-all shadow-lg border border-neutral-200/50 dark:border-white/10"
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <button 
                    onClick={() => setTrendIndex(Math.min(trends.length - 1, trendIndex + 1))} 
                    disabled={trendIndex === trends.length - 1}
                    className="absolute right-0 md:right-4 z-20 p-4 rounded-full bg-white/80 dark:bg-black/50 backdrop-blur-md text-neutral-900 dark:text-white hover:bg-white dark:hover:bg-black disabled:opacity-0 transition-all shadow-lg border border-neutral-200/50 dark:border-white/10"
                  >
                    <ChevronRight size={20} />
                  </button>
                </>
              ) : (
                <div className="w-full h-full flex items-center justify-center text-neutral-400">
                  <p>No trends available</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Recent Outfits */}
        <div className="space-y-8">
          <div className="flex items-center justify-between">
            <h3 className="text-2xl font-serif font-medium flex items-center gap-3 text-neutral-900 dark:text-white">
              <History size={24} className="text-indigo-600 dark:text-indigo-400" strokeWidth={1.5} />
              Saved Outfits
            </h3>
          </div>

          <div className="space-y-4">
            {outfits.length > 0 ? outfits.map((outfit, i) => (
              <motion.div 
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.1, ease: [0.16, 1, 0.3, 1] }}
                key={outfit.id} 
                className="p-5 bg-white dark:bg-neutral-900/50 rounded-[1.5rem] border border-neutral-100 dark:border-neutral-800/50 shadow-sm hover:shadow-md hover:border-indigo-200 dark:hover:border-indigo-800/50 transition-all cursor-pointer group"
              >
                <div className="flex items-center gap-5">
                  <div className="w-14 h-14 bg-neutral-50 dark:bg-neutral-900 rounded-2xl flex items-center justify-center text-neutral-400 dark:text-neutral-500 group-hover:bg-indigo-50 dark:group-hover:bg-indigo-500/10 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                    <Sparkles size={20} strokeWidth={1.5} />
                  </div>
                  <div>
                    <p className="font-serif font-medium text-lg text-neutral-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">{outfit.name || 'Unnamed Outfit'}</p>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 font-medium uppercase tracking-wider mt-1">{outfit.itemIds.length} items</p>
                  </div>
                </div>
              </motion.div>
            )) : (
              <div className="h-48 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-[2rem] flex flex-col items-center justify-center text-neutral-400 dark:text-neutral-500 bg-neutral-50/50 dark:bg-neutral-900/20">
                <p className="text-sm font-medium">No outfits saved</p>
              </div>
            )}
            <Link 
              to="/generator"
              className="w-full py-5 border border-indigo-200 dark:border-indigo-900/50 border-dashed rounded-[1.5rem] text-indigo-600 dark:text-indigo-400 font-medium text-sm hover:bg-indigo-50/50 dark:hover:bg-indigo-500/10 transition-all flex items-center justify-center gap-2 mt-4"
            >
              <Sparkles size={18} strokeWidth={1.5} />
              Generate New Outfit
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
