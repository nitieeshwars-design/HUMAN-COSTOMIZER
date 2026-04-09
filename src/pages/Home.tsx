import { useState, useEffect } from 'react';
import { signInWithPopup, signInWithRedirect, getRedirectResult } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { useNavigate } from 'react-router-dom';
import { Shirt, Sparkles, ShieldCheck, Zap, AlertCircle, Loader2 } from 'lucide-react';
import { motion } from 'motion/react';

export default function Home() {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if we are returning from a redirect sign-in
    getRedirectResult(auth)
      .then((result) => {
        if (result) {
          navigate('/dashboard');
        }
      })
      .catch((error) => {
        console.error("Redirect login failed", error);
        setError("Failed to sign in via redirect. Please try again.");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [navigate]);

  const handleLogin = async () => {
    setError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      navigate('/dashboard');
    } catch (error: any) {
      console.error("Login failed", error);
      if (error.code === 'auth/popup-blocked') {
        // If popup is blocked, fallback to redirect
        try {
          await signInWithRedirect(auth, googleProvider);
        } catch (redirectError) {
          console.error("Redirect fallback failed", redirectError);
          setError("Sign-in failed. Please open the app in a new tab to sign in.");
        }
      } else if (error.code === 'auth/cancelled-popup-request' || error.code === 'auth/popup-closed-by-user') {
        setError("Sign-in popup was closed before completing. Please try again.");
      } else {
        setError("Failed to sign in. Please try again.");
      }
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white dark:bg-neutral-950 flex items-center justify-center">
        <Loader2 className="animate-spin text-indigo-600 dark:text-indigo-400" size={48} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white dark:bg-neutral-950 text-neutral-900 dark:text-white font-sans transition-colors duration-300">
      {/* Hero Section */}
      <header className="max-w-7xl mx-auto px-6 py-12 flex flex-col md:flex-row items-center justify-between gap-12">
        <div className="flex-1 space-y-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <h1 className="text-6xl md:text-7xl font-bold tracking-tight leading-tight">
              Your Wardrobe, <br />
              <span className="text-indigo-600 dark:text-indigo-400">Reimagined.</span>
            </h1>
            <p className="mt-6 text-xl text-neutral-600 dark:text-neutral-400 max-w-lg leading-relaxed">
              SmartOutfit uses AI to analyze your clothes and generate perfect combinations for any occasion.
            </p>
          </motion.div>

          <div className="flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <button
                onClick={handleLogin}
                className="px-8 py-4 bg-indigo-600 dark:bg-indigo-500 text-white rounded-full font-semibold text-lg hover:bg-indigo-700 dark:hover:bg-indigo-600 transition-all shadow-lg shadow-indigo-200 dark:shadow-none flex items-center justify-center gap-2"
              >
                Get Started with Google
              </button>
            </div>
            {error && (
              <div className="p-4 bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 rounded-2xl flex items-center gap-3 border border-red-100 dark:border-red-500/20 max-w-md">
                <AlertCircle size={20} className="shrink-0" />
                <p className="text-sm font-medium">{error}</p>
              </div>
            )}
          </div>
        </div>

        <div className="flex-1 relative">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="rounded-3xl overflow-hidden shadow-2xl border-8 border-neutral-50 dark:border-neutral-900"
          >
            <img
              src="https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?auto=format&fit=crop&q=80&w=1000"
              alt="Fashion Wardrobe"
              className="w-full h-auto object-cover"
              referrerPolicy="no-referrer"
            />
          </motion.div>
          <div className="absolute -bottom-6 -left-6 bg-white dark:bg-neutral-900 p-6 rounded-2xl shadow-xl border border-neutral-100 dark:border-neutral-800 flex items-center gap-4">
            <div className="w-12 h-12 bg-indigo-100 dark:bg-indigo-500/20 rounded-full flex items-center justify-center text-indigo-600 dark:text-indigo-400">
              <Sparkles size={24} />
            </div>
            <div>
              <p className="text-sm font-bold text-neutral-900 dark:text-white">AI Powered</p>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">Instant Recommendations</p>
            </div>
          </div>
        </div>
      </header>

      {/* Features */}
      <section className="bg-neutral-50 dark:bg-neutral-900/50 py-24 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-3 gap-12">
          <div className="space-y-4">
            <div className="w-12 h-12 bg-white dark:bg-neutral-800 rounded-2xl shadow-sm flex items-center justify-center text-indigo-600 dark:text-indigo-400 border border-neutral-100 dark:border-neutral-700">
              <Zap size={24} />
            </div>
            <h3 className="text-xl font-bold text-neutral-900 dark:text-white">Instant Analysis</h3>
            <p className="text-neutral-600 dark:text-neutral-400">Upload a photo and our AI automatically categorizes your items by style, color, and type.</p>
          </div>
          <div className="space-y-4">
            <div className="w-12 h-12 bg-white dark:bg-neutral-800 rounded-2xl shadow-sm flex items-center justify-center text-indigo-600 dark:text-indigo-400 border border-neutral-100 dark:border-neutral-700">
              <Shirt size={24} />
            </div>
            <h3 className="text-xl font-bold text-neutral-900 dark:text-white">Smart Generator</h3>
            <p className="text-neutral-600 dark:text-neutral-400">Create outfits based on color theory and style matching rules, or let Gemini suggest creative looks.</p>
          </div>
          <div className="space-y-4">
            <div className="w-12 h-12 bg-white dark:bg-neutral-800 rounded-2xl shadow-sm flex items-center justify-center text-indigo-600 dark:text-indigo-400 border border-neutral-100 dark:border-neutral-700">
              <ShieldCheck size={24} />
            </div>
            <h3 className="text-xl font-bold text-neutral-900 dark:text-white">Secure Wardrobe</h3>
            <p className="text-neutral-600 dark:text-neutral-400">Your data is securely stored and synced across all your devices with Firebase.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
