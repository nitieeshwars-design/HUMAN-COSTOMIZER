import { useEffect, useState } from 'react';
import { db, auth } from '../firebase';
import { collection, query, where, onSnapshot, orderBy } from 'firebase/firestore';
import { ClothingItem, Category, Style } from '../types';
import { Filter, Search, Shirt, Loader2, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

export default function Wardrobe() {
  const [items, setItems] = useState<ClothingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterCategory, setFilterCategory] = useState<Category | 'all'>('all');
  const [filterStyle, setFilterStyle] = useState<Style | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!auth.currentUser) return;

    const q = query(
      collection(db, 'clothing'),
      where('userId', '==', auth.currentUser.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const clothingItems = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as ClothingItem[];
      setItems(clothingItems);
      setLoading(false);
    }, (error) => {
      console.error("Wardrobe fetch failed", error);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const filteredItems = items.filter(item => {
    const matchesCategory = filterCategory === 'all' || item.category === filterCategory;
    const matchesStyle = filterStyle === 'all' || item.style === filterStyle;
    const matchesSearch = item.color.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         item.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesStyle && matchesSearch;
  });

  const categories: Category[] = ['top', 'bottom', 'shoes', 'outerwear', 'accessory'];
  const styles: Style[] = ['casual', 'formal', 'sport', 'business', 'party'];

  return (
    <div className="space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-2">
          <h2 className="text-4xl font-serif font-medium tracking-tight text-neutral-900 dark:text-white">Your Wardrobe</h2>
          <p className="text-lg text-neutral-500 dark:text-neutral-400 font-light">Manage and browse your collection of {items.length} items.</p>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative w-full md:w-72">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400" size={18} />
            <input
              type="text"
              placeholder="Search by color or type..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-12 pr-4 py-3.5 bg-white dark:bg-neutral-900/50 border border-neutral-200 dark:border-neutral-800 rounded-full text-sm focus:ring-2 focus:ring-indigo-500/50 outline-none transition-all w-full text-neutral-900 dark:text-white placeholder:text-neutral-400 shadow-sm"
            />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4 bg-white dark:bg-neutral-900/50 p-4 rounded-[2rem] border border-neutral-100 dark:border-neutral-800/50 shadow-sm">
        <div className="flex items-center gap-2 text-sm font-medium text-neutral-500 dark:text-neutral-400 pl-2">
          <Filter size={16} />
          <span className="uppercase tracking-wider text-xs">Filters</span>
        </div>
        
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setFilterCategory('all')}
            className={cn(
              "px-5 py-2 rounded-full text-xs font-medium transition-all border",
              filterCategory === 'all' 
                ? "bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 border-neutral-900 dark:border-white shadow-md" 
                : "bg-transparent text-neutral-600 dark:text-neutral-400 border-neutral-200 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-800/50"
            )}
          >
            All Categories
          </button>
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setFilterCategory(cat)}
              className={cn(
                "px-5 py-2 rounded-full text-xs font-medium transition-all border capitalize",
                filterCategory === cat 
                  ? "bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-500/20" 
                  : "bg-transparent text-neutral-600 dark:text-neutral-400 border-neutral-200 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-800/50"
              )}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="h-8 w-px bg-neutral-200 dark:bg-neutral-800 mx-2 hidden md:block" />

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setFilterStyle('all')}
            className={cn(
              "px-5 py-2 rounded-full text-xs font-medium transition-all border",
              filterStyle === 'all' 
                ? "bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 border-neutral-900 dark:border-white shadow-md" 
                : "bg-transparent text-neutral-600 dark:text-neutral-400 border-neutral-200 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-800/50"
            )}
          >
            All Styles
          </button>
          {styles.map(s => (
            <button
              key={s}
              onClick={() => setFilterStyle(s)}
              className={cn(
                "px-5 py-2 rounded-full text-xs font-medium transition-all border capitalize",
                filterStyle === s 
                  ? "bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-500/20" 
                  : "bg-transparent text-neutral-600 dark:text-neutral-400 border-neutral-200 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-800/50"
              )}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="h-96 flex flex-col items-center justify-center gap-4 text-neutral-400">
          <Loader2 className="animate-spin" size={32} />
          <p className="font-medium tracking-wide">Loading your wardrobe...</p>
        </div>
      ) : filteredItems.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
          <AnimatePresence mode="popLayout">
            {filteredItems.map((item, i) => (
              <motion.div
                layout
                key={item.id}
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ delay: i * 0.05, ease: [0.16, 1, 0.3, 1] }}
                className="group bg-white dark:bg-neutral-900/50 rounded-[2rem] overflow-hidden border border-neutral-100 dark:border-neutral-800/50 shadow-sm hover:shadow-xl transition-all duration-500"
              >
                <div className="aspect-[3/4] relative overflow-hidden bg-neutral-50 dark:bg-neutral-900">
                  <img 
                    src={item.imageUrl} 
                    alt={item.category} 
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute top-3 right-3 px-3 py-1.5 bg-white/90 dark:bg-black/70 backdrop-blur-md rounded-full text-[10px] font-bold uppercase tracking-widest shadow-sm text-neutral-900 dark:text-white border border-white/20">
                    {item.style}
                  </div>
                </div>
                <div className="p-5 space-y-1">
                  <p className="text-[10px] font-bold text-neutral-400 dark:text-neutral-500 uppercase tracking-widest">{item.category}</p>
                  <p className="text-base font-serif font-medium text-neutral-900 dark:text-white capitalize">{item.color}</p>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      ) : (
        <div className="h-96 flex flex-col items-center justify-center gap-4 text-neutral-400 dark:text-neutral-500 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-[3rem] bg-neutral-50/50 dark:bg-neutral-900/20">
          <Shirt size={48} className="opacity-20" />
          <div className="text-center">
            <p className="font-serif text-xl font-medium text-neutral-900 dark:text-white">No items found</p>
            <p className="text-sm font-light mt-1">Try adjusting your filters or add new items.</p>
          </div>
        </div>
      )}
    </div>
  );
}
