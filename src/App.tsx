import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Play, Info, Plus, X, Star, Search, Bell, User, ChevronRight, ChevronLeft, 
  LogOut, MessageSquare, LayoutGrid, Monitor, Bookmark, Smile, FastForward, 
  Sparkles, Film, Heart, Swords, Ghost, Trophy, Mic, Copy, ArrowRight, 
  Wallet, CloudDownload, Users, Gift, Brain 
} from 'lucide-react';
import { MOCK_MOVIES, Movie, Review, UserProfile } from './types';
import { cn } from './lib/utils';
import { GoogleGenAI } from '@google/genai';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithPopup, GoogleAuthProvider, onAuthStateChanged, signOut, User as FirebaseUser } from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc, updateDoc, arrayUnion, serverTimestamp, collection, addDoc, query, orderBy, onSnapshot, limit } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

// --- Firebase Initialization ---
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

// --- Error Handling ---
enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: any;
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// --- Components ---

const VideoPlayer = ({ movie, onClose }: { movie: Movie, onClose: () => void }) => {
  return (
    <motion.div 
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] bg-black flex flex-col"
    >
      <div className="absolute top-6 left-6 z-10 flex items-center gap-4">
        <button onClick={onClose} className="p-3 bg-white/10 hover:bg-white/20 rounded-full backdrop-blur-md transition-all cursor-pointer">
          <ChevronLeft size={24} />
        </button>
        <h2 className="text-xl font-bold font-display">{movie.title}</h2>
      </div>
      
      <div className="flex-1 flex items-center justify-center p-4">
        <div className="relative w-full max-w-6xl aspect-video bg-white/5 rounded-3xl overflow-hidden shadow-2xl border border-white/10">
          <iframe 
            src={`https://www.youtube.com/embed/${movie.trailerUrl || 'dQw4w9WgXcQ'}?autoplay=1`}
            title={movie.title}
            className="w-full h-full border-none"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      </div>
    </motion.div>
  );
};

const SearchModal = ({ isOpen, onClose, onMovieClick }: { isOpen: boolean, onClose: () => void, onMovieClick: (m: Movie) => void }) => {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Movie[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const handleAiSearch = async () => {
    if (!query.trim()) return;
    setIsSearching(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-1.5-flash",
        contents: `Foydalanuvchi quyidagicha qidirmoqda: "${query}". 
          Katalogdagi kinolar: ${MOCK_MOVIES.map(m => `(id: ${m.id}, title: ${m.title}, description: ${m.description}, genre: ${m.genre.join('/')})`).join(', ')}.
          Foydalanuvchi qidiruviga eng mos keladigan 3 ta kino ID sini tanla va JSON formatda qaytar (masalan: ["1", "4"]).`,
      });
      const text = response.text || "[]";
      const ids = JSON.parse(text.match(/\[.*\]/s)?.[0] || "[]");
      setResults(MOCK_MOVIES.filter(m => ids.includes(m.id)));
    } catch (err) {
      console.error(err);
      // Fallback to basic search if AI fails
      setResults(MOCK_MOVIES.filter(m => 
        m.title.toLowerCase().includes(query.toLowerCase()) || 
        m.genre.some(g => g.toLowerCase().includes(query.toLowerCase()))
      ));
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div 
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-xl flex flex-col p-6 md:p-24"
        >
          <div className="max-w-4xl mx-auto w-full">
            <div className="flex items-center justify-between mb-16">
              <h2 className="text-3xl font-black font-display text-white">AI AQLLI QIDIRUV</h2>
              <button onClick={onClose} className="p-3 bg-white/5 hover:bg-white/10 rounded-full transition-all cursor-pointer">
                <X size={24} />
              </button>
            </div>

            <div className="relative mb-12">
              <input 
                autoFocus
                value={query}
                onChange={e => setQuery(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleAiSearch()}
                placeholder="Nima ko'rishni xohlaysiz? (masalan: 'Vaqt haqida fantastika'...)"
                className="w-full bg-white/5 border-b-2 border-white/10 p-6 text-2xl md:text-4xl font-bold focus:outline-none focus:border-orange-500 transition-all placeholder:text-white/10"
              />
              <button 
                onClick={handleAiSearch}
                className="absolute right-4 top-1/2 -translate-y-1/2 p-4 bg-orange-600 rounded-2xl hover:bg-orange-500 transition-all shadow-xl cursor-pointer disabled:opacity-50"
                disabled={isSearching}
              >
                {isSearching ? <div className="w-6 h-6 border-2 border-white border-t-transparent animate-spin rounded-full" /> : <Search size={24} />}
              </button>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-8">
              {results.map(movie => (
                <MovieCard key={movie.id} movie={movie} onClick={() => { onMovieClick(movie); onClose(); }} />
              ))}
            </div>
            
            {!isSearching && results.length === 0 && query && (
              <p className="text-center text-white/20 text-lg font-bold">Natija topilmadi. Boshqa so'zlar bilan urinib ko'ring.</p>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

const LoadingScreen = () => (
  <motion.div 
    initial={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    transition={{ duration: 0.6 }}
    className="fixed inset-0 z-[9999] bg-[#050508] flex flex-col items-center justify-center"
  >
    <motion.div 
      initial={{ scale: 0.9 }}
      animate={{ scale: [1, 1.05, 1] }}
      transition={{ duration: 1.5, repeat: Infinity }}
      className="text-5xl md:text-7xl font-black tracking-tighter text-gradient"
    >
      AFSONA
    </motion.div>
    <p className="mt-4 text-xs md:text-sm font-medium tracking-[0.2em] text-white/30 uppercase">
      Har bir film — bir afsona ✨
    </p>
    <div className="mt-12 w-40 h-0.5 bg-white/5 rounded-full overflow-hidden">
      <motion.div 
        initial={{ width: "0%" }}
        animate={{ width: "100%" }}
        transition={{ duration: 2, ease: "easeInOut" }}
        className="h-full bg-gradient-to-r from-magic-gold to-magic-purple"
      />
    </div>
  </motion.div>
);

const Navbar = ({ activeTab, onTabChange, onSearchClick, userProfile }: { activeTab: string, onTabChange: (tab: string) => void, onSearchClick: () => void, userProfile: UserProfile | null }) => {
  const navItems = [
    { id: 'home', label: 'Bosh sahifa' },
    { id: 'catalog', label: 'Katalog' },
    { id: 'my', label: 'Mening ro\'yxatim' },
  ];

  return (
    <nav className="fixed top-0 left-0 right-0 z-[500] px-6 md:px-12 py-5 flex justify-between items-center bg-gradient-to-b from-[#050508] via-[#050508]/80 to-transparent backdrop-blur-md border-b border-white/5">
      <div className="flex items-center gap-12">
        <div 
          onClick={() => onTabChange('home')}
          className="text-2xl font-black text-gradient tracking-tighter cursor-pointer hover:scale-105 transition-transform"
        >
          AFSONA
        </div>
        
        <div className="hidden md:flex items-center gap-8">
          {navItems.map(item => (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={cn(
                "text-[13px] font-black uppercase tracking-widest transition-all hover:text-white cursor-pointer relative py-2",
                activeTab === item.id ? "text-white" : "text-white/40"
              )}
            >
              {item.label}
              {activeTab === item.id && (
                <motion.div layoutId="nav-underline" className="absolute bottom-0 left-0 right-0 h-0.5 bg-magic-purple-light" />
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-4">
        <button onClick={onSearchClick} className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center hover:bg-white/10 hover:border-magic-purple/50 transition-all cursor-pointer">
          <Search size={18} className="text-white/70" />
        </button>
        <button className="hidden md:flex w-10 h-10 rounded-xl bg-white/5 border border-white/10 items-center justify-center hover:bg-white/10 transition-all cursor-pointer">
          <Bell size={18} className="text-white/70" />
        </button>
        
        {userProfile ? (
          <button 
            onClick={() => onTabChange('profile')}
            className={cn(
              "flex items-center gap-3 pl-1 pr-4 py-1 rounded-full border transition-all cursor-pointer",
              activeTab === 'profile' ? "bg-magic-purple/20 border-magic-purple" : "bg-white/5 border-white/10"
            )}
          >
            <div className="w-8 h-8 rounded-full bg-magic-gold flex items-center justify-center text-[10px] font-black text-black">
              {userProfile.displayName?.[0] || 'U'}
            </div>
            <span className="hidden sm:block text-[11px] font-black uppercase tracking-wider text-white/80">{userProfile.displayName.split(' ')[0]}</span>
          </button>
        ) : (
          <button onClick={() => signInWithPopup(auth, googleProvider)} className="px-6 py-2.5 bg-white text-black rounded-full text-[11px] font-black uppercase tracking-widest hover:bg-magic-gold transition-all cursor-pointer">
            Kirish
          </button>
        )}
      </div>
    </nav>
  );
};

const BottomNav = ({ activeTab, onTabChange }: { activeTab: string, onTabChange: (tab: string) => void }) => {
  const tabs = [
    { id: 'home', label: 'Bosh sahifa', icon: LayoutGrid },
    { id: 'catalog', label: 'Katalog', icon: Search },
    { id: 'my', label: 'Mening', icon: Bookmark },
    { id: 'profile', label: 'Profil', icon: Smile },
  ];

  return (
    <div className="md:hidden fixed bottom-6 left-1/2 -translate-x-1/2 z-[200] w-[calc(100%-48px)] max-w-xs bg-[#1A1A25]/90 backdrop-blur-3xl border border-white/5 rounded-[28px] flex justify-around items-center h-16 px-2 shadow-2xl shadow-black/80">
      {tabs.map(tab => (
        <button 
          key={tab.id}
          onClick={() => onTabChange(tab.id)}
          className={cn(
            "flex flex-col items-center justify-center gap-1.5 px-4 py-2 rounded-2xl transition-all relative overflow-hidden h-14",
            activeTab === tab.id ? "text-white" : "text-white/20"
          )}
        >
          {activeTab === tab.id && (
            <motion.div 
              layoutId="nav-bg"
              className="absolute inset-0 bg-[#2D2D3F]"
              transition={{ type: "spring", bounce: 0.1, duration: 0.5 }}
            />
          )}
          <tab.icon size={22} className={cn("relative z-10", activeTab === tab.id && "text-magic-purple-light")} />
          <span className="text-[10px] font-bold tracking-tight relative z-10">{tab.label}</span>
        </button>
      ))}
    </div>
  );
};

const MovieModal = ({ movie, onClose, userProfile, onPlay }: { movie: Movie | null, onClose: () => void, userProfile: UserProfile | null, onPlay: (m: Movie) => void }) => {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isFavorited = userProfile?.watchlist?.includes(movie?.id || "");

  const toggleWatchlist = async () => {
    if (!userProfile || !movie) return;
    const userRef = doc(db, 'users', userProfile.uid);
    try {
      if (isFavorited) {
        await updateDoc(userRef, {
          watchlist: userProfile.watchlist.filter(id => id !== movie.id)
        });
      } else {
        await updateDoc(userRef, {
          watchlist: arrayUnion(movie.id)
        });
      }
    } catch (err) { console.error(err); }
  };

  useEffect(() => {
    if (!movie) return;
    const q = query(collection(db, `movies/${movie.id}/reviews`), orderBy('createdAt', 'desc'), limit(10));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const revs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Review));
      setReviews(revs);
    }, (error) => handleFirestoreError(error, OperationType.LIST, `movies/${movie.id}/reviews`));
    return () => unsubscribe();
  }, [movie]);

  if (!movie) return null;

  const handleSubmitReview = async () => {
    if (!userProfile || rating === 0 || !comment.trim()) return;
    setIsSubmitting(true);
    try {
      await addDoc(collection(db, `movies/${movie.id}/reviews`), {
        movieId: movie.id,
        userId: userProfile.uid,
        userName: userProfile.displayName,
        rating,
        comment,
        createdAt: serverTimestamp(),
      });
      setRating(0);
      setComment("");
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `movies/${movie.id}/reviews`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleWatch = async () => {
    if (userProfile) {
      try {
        await updateDoc(doc(db, 'users', userProfile.uid), {
          watchHistory: arrayUnion(movie.id),
          lastWatchedAt: serverTimestamp(),
        });
      } catch (error) {
        console.error("Watch error:", error);
      }
    }
    onPlay(movie);
  };

  return (
    <AnimatePresence>
      <motion.div 
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 z-[500] flex items-center justify-center p-3 md:p-12 overflow-y-auto bg-black/98"
        onClick={onClose}
      >
        <motion.div 
          initial={{ scale: 0.95, opacity: 0, y: 10 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.95, opacity: 0, y: 10 }}
          className="relative w-full max-w-4xl glass-card rounded-[2rem] overflow-hidden shadow-2xl border border-white/5 bg-[#0A0A0F]"
          onClick={e => e.stopPropagation()}
        >
          <button onClick={onClose} className="absolute top-4 right-4 z-[510] p-2 rounded-full bg-black/60 hover:bg-black text-white transition-all cursor-pointer border border-white/10 shadow-lg">
            <X size={20} />
          </button>

          <div className="flex flex-col md:flex-row h-full">
            {/* Left: Movie Info */}
            <div className="md:w-[45%] flex flex-col border-r border-white/5 h-full">
              <div className="relative aspect-[16/9] w-full overflow-hidden">
                <img src={movie.bannerUrl} alt={movie.title} className="w-full h-full object-cover scale-105 transition-transform duration-1000" referrerPolicy="no-referrer" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#030303] via-black/20 to-transparent" />
              </div>
              <div className="p-8 md:p-10">
                <div className="flex items-center gap-2 mb-4">
                  <div className="flex items-center gap-1.5 text-orange-500 font-bold text-sm ring-1 ring-orange-500/30 px-2 py-0.5 rounded-lg bg-orange-500/5">
                    <Star size={14} fill="currentColor" /> {movie.rating}
                  </div>
                  <span className="text-white/30 text-[10px] font-bold tracking-widest">{movie.year} • {movie.duration}</span>
                </div>
                <h2 className="text-2xl md:text-4xl font-black font-display mb-4 tracking-tighter uppercase">{movie.title}</h2>
                <p className="text-white/40 leading-relaxed text-[13px] mb-8 max-w-md">{movie.description}</p>
                <div className="flex items-center gap-3">
                  <button onClick={handleWatch} className="flex-1 flex items-center justify-center gap-3 px-6 py-4 bg-orange-600 hover:bg-orange-500 rounded-xl font-bold transition-all shadow-xl hover:scale-[1.02] active:scale-95 cursor-pointer text-sm">
                    <Play size={18} fill="currentColor" /> Hozir ko'rish
                  </button>
                  <button 
                    onClick={toggleWatchlist}
                    className={cn(
                      "p-4 border rounded-xl transition-all cursor-pointer transform hover:scale-105 active:scale-95",
                      isFavorited ? "bg-orange-500/10 border-orange-500 text-orange-500" : "bg-white/5 border-white/10 hover:bg-white/10 text-white"
                    )}
                  >
                    <Plus size={20} className={cn(isFavorited && "rotate-45 transition-transform")} />
                  </button>
                </div>
              </div>
            </div>

            {/* Right: Reviews */}
            <div className="md:w-[55%] flex flex-col h-full bg-white/5">
              <div className="p-10 overflow-y-auto max-h-[60vh] md:max-h-[80vh] flex-1 no-scrollbar">
                <div className="flex items-center gap-2 mb-10">
                  <MessageSquare size={20} className="text-orange-500" />
                  <h3 className="text-base font-black font-display uppercase tracking-widest text-white/50">Jamiyat Fikri ({reviews.length})</h3>
                </div>

                {userProfile ? (
                  <div className="mb-10 p-8 glass-card rounded-3xl border border-white/5 shadow-2xl">
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/30 mb-5">O'z fikringiz bilan bo'lishing</p>
                    <div className="flex gap-3 mb-6">
                      {[1, 2, 3, 4, 5].map(s => (
                        <button key={s} onClick={() => setRating(s)} className="transition-transform active:scale-125 cursor-pointer">
                          <Star size={28} fill={rating >= s ? "currentColor" : "none"} className={rating >= s ? "text-orange-500" : "text-white/10"} />
                        </button>
                      ))}
                    </div>
                    <textarea 
                      value={comment}
                      onChange={e => setComment(e.target.value)}
                      placeholder="Kinoga nisbatan o'z fikringiz..."
                      className="w-full bg-white/5 border border-white/10 rounded-2xl p-5 text-sm focus:outline-none focus:border-orange-500/50 min-h-[120px] mb-6 placeholder:text-white/20 transition-all font-medium"
                    />
                    <button 
                      onClick={handleSubmitReview}
                      disabled={isSubmitting || rating === 0 || !comment.trim()}
                      className="w-full py-4 bg-white text-black font-black uppercase tracking-widest rounded-2xl text-[11px] hover:bg-orange-500 hover:text-white transition-all disabled:opacity-30 cursor-pointer shadow-xl"
                    >
                      {isSubmitting ? "Yuborilmoqda..." : "Sharh qoldirish"}
                    </button>
                  </div>
                ) : (
                  <div className="mb-10 p-8 glass-card rounded-3xl border border-orange-500/10 text-center">
                    <p className="text-xs font-bold text-white/40 mb-4">Sharhlar yozish uchun tizimga kiring</p>
                    <button onClick={() => signInWithPopup(auth, googleProvider)} className="text-orange-500 font-black text-sm uppercase tracking-widest hover:underline cursor-pointer">HISOBGA KIRISH</button>
                  </div>
                )}

                <div className="space-y-6">
                  {reviews.length > 0 ? reviews.map(rev => (
                    <motion.div key={rev.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="p-6 bg-white/5 rounded-2xl border border-white/5">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-orange-600/20 text-orange-500 flex items-center justify-center text-[10px] font-black uppercase tracking-widest">{rev.userName.charAt(0)}</div>
                          <span className="text-[11px] font-black uppercase tracking-widest text-white/80">{rev.userName}</span>
                        </div>
                        <div className="flex items-center gap-1 text-orange-500">
                          <Star size={10} fill="currentColor" />
                          <span className="text-[10px] font-bold">{rev.rating}</span>
                        </div>
                      </div>
                      <p className="text-xs text-white/40 leading-relaxed font-medium italic">"{rev.comment}"</p>
                    </motion.div>
                  )) : (
                    <div className="text-center py-20 opacity-20"><p className="text-sm font-black uppercase tracking-widest">Hozircha bo'm-bo'sh</p></div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

const MovieCard = ({ movie, onClick }: { movie: Movie, onClick: () => void, key?: string | number }) => {
  return (
    <motion.div 
      whileHover={{ y: -4, scale: 1.02 }}
      whileTap={{ scale: 0.96 }}
      className="flex-none w-[110px] md:w-44 cursor-pointer" 
      onClick={onClick}
    >
      <div className="relative aspect-[2/3] rounded-2xl overflow-hidden shadow-xl border border-white/5 bg-[#1A1A25]">
        <img src={movie.posterUrl} alt={movie.title} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
        <div className="absolute top-2 right-2 px-2 py-0.5 bg-black/40 backdrop-blur-md rounded-lg text-[9px] font-black tracking-widest text-[#FCD34D]">
          ⭐ {movie.rating}
        </div>
      </div>
      <h4 className="mt-2 text-[11px] font-bold text-white/90 truncate leading-tight uppercase tracking-wide px-1">{movie.title}</h4>
      <div className="flex items-center gap-2 mt-0.5 px-1">
        <span className="text-[9px] font-medium text-white/30 lowercase">{movie.genre[0]}</span>
      </div>
    </motion.div>
  );
};

const ContinueCard = ({ movie, onClick }: { movie: Movie, onClick: () => void, key?: string | number }) => {
  return (
    <motion.div 
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className="flex-none w-[200px] h-28 rounded-2xl overflow-hidden relative cursor-pointer border border-white/5"
      onClick={onClick}
    >
      <img src={movie.bannerUrl} alt={movie.title} className="w-full h-full object-cover opacity-60" referrerPolicy="no-referrer" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#050508] via-transparent to-transparent" />
      <div className="absolute bottom-3 left-3 right-3">
        <h4 className="text-xs font-black text-white mb-0.5 uppercase italic tracking-tight">{movie.title}</h4>
        <p className="text-[8px] text-white/40 font-bold uppercase tracking-widest mb-2">1 soat 45 daq qoldi</p>
        <div className="w-full h-0.5 bg-white/10 rounded-full overflow-hidden">
          <div className="h-full bg-gradient-to-r from-magic-gold to-magic-purple w-[45%]" />
        </div>
      </div>
    </motion.div>
  );
};

const MovieRow = ({ title, movies, onMovieClick }: { title: string, movies: Movie[], onMovieClick: (m: Movie) => void }) => {
  if (movies.length === 0) return null;
  return (
    <div className="mb-20 last:mb-32 relative animate-in fade-in slide-in-from-bottom-8 duration-1000">
      <div className="flex items-center justify-between mb-8 px-6 md:px-12">
        <h3 className="text-lg md:text-xl font-black font-display tracking-tight text-white/90 uppercase tracking-[0.1em]">{title}</h3>
        <button className="flex items-center gap-2 text-[10px] font-black text-white/30 hover:text-orange-500 transition-all uppercase tracking-[0.3em] group cursor-pointer">
          Barchasi <ChevronRight size={14} className="group-hover:translate-x-1 transition-transform" />
        </button>
      </div>
      <div className="flex gap-6 overflow-x-auto px-6 md:px-12 pb-10 no-scrollbar scroll-smooth">
        {movies.map(movie => (
          <MovieCard key={movie.id} movie={movie} onClick={() => onMovieClick(movie)} />
        ))}
      </div>
    </div>
  );
};

const Footer = () => (
  <footer className="bg-[#050508] border-t border-white/5 pt-20 pb-12 px-6 md:px-12 mt-20">
    <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-12 mb-16">
      <div className="col-span-2">
        <div className="text-3xl font-black text-gradient tracking-tighter mb-6">AFSONA</div>
        <p className="text-white/30 text-sm leading-relaxed max-w-sm font-medium italic">
          Har bir film — bir afonadir. Biz bilan eng so'nggi va sevimli kinolarni professional sifatda tomosha qiling.
        </p>
      </div>
      <div>
        <h4 className="text-[11px] font-black uppercase tracking-[0.2em] text-white/50 mb-6">Navigatsiya</h4>
        <div className="flex flex-col gap-4 text-[13px] font-bold text-white/20">
          <a href="#" className="hover:text-white transition-colors">Bosh sahifa</a>
          <a href="#" className="hover:text-white transition-colors">Katalog</a>
          <a href="#" className="hover:text-white transition-colors">Tariflar</a>
          <a href="#" className="hover:text-white transition-colors">Yordam</a>
        </div>
      </div>
      <div>
        <h4 className="text-[11px] font-black uppercase tracking-[0.2em] text-white/50 mb-6">Ijtimoiy tarmoqlar</h4>
        <div className="flex flex-col gap-4 text-[13px] font-bold text-white/20">
          <a href="#" className="hover:text-white transition-colors">Telegram</a>
          <a href="#" className="hover:text-white transition-colors">Instagram</a>
          <a href="#" className="hover:text-white transition-colors">YouTube</a>
          <a href="#" className="hover:text-white transition-colors">Facebook</a>
        </div>
      </div>
    </div>
    <div className="max-w-7xl mx-auto pt-8 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-6">
      <p className="text-[10px] font-bold text-white/10 uppercase tracking-[0.3em]">© 2026 AFSONA Media Group. Barcha huquqlar himoyalangan.</p>
      <div className="flex items-center gap-6">
        <span className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center"><Heart size={14} className="text-white/20" /></span>
        <span className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center"><Monitor size={14} className="text-white/20" /></span>
        <span className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center"><Film size={14} className="text-white/20" /></span>
      </div>
    </div>
  </footer>
);

// --- Main App ---
export default function App() {
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('home');
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const [playingMovie, setPlayingMovie] = useState<Movie | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [personalizedMovies, setPersonalizedMovies] = useState<Movie[]>([]);
  const [selectedGenre, setSelectedGenre] = useState("Barchasi");
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 2200);
    return () => clearTimeout(timer);
  }, []);

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("Login Error:", error);
    }
  };

  const filteredMovies = selectedGenre === "Barchasi" 
    ? MOCK_MOVIES 
    : MOCK_MOVIES.filter(m => m.genre.includes(selectedGenre));

  // Auth & Profile Logic
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        const userRef = doc(db, 'users', user.uid);
        getDoc(userRef).then(userDoc => {
          if (userDoc.exists()) {
            setUserProfile(userDoc.data() as UserProfile);
          } else {
            const newProfile: UserProfile = {
              uid: user.uid,
              email: user.email || '',
              displayName: user.displayName || 'Afsona User',
              watchHistory: [],
              watchlist: [],
              favoriteGenres: [],
              lastWatchedAt: serverTimestamp(),
            };
            setDoc(userRef, newProfile);
            setUserProfile(newProfile);
          }
        });
      } else {
        setUserProfile(null);
        setPersonalizedMovies([]);
      }
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!userProfile?.uid) return;
    const unsubscribe = onSnapshot(doc(db, 'users', userProfile.uid), (doc) => {
      if (doc.exists()) setUserProfile(doc.data() as UserProfile);
    });
    return () => unsubscribe();
  }, [userProfile?.uid]);

  const renderScreen = () => {
    switch (activeTab) {
      case 'home':
        return (
          <div className="pt-24 pb-40">
            {/* Hero */}
            <section 
              className="relative w-full h-[400px] md:h-[600px] overflow-hidden mb-16 cursor-pointer group"
              onClick={() => setSelectedMovie(MOCK_MOVIES[3])}
            >
              <motion.div 
                className="absolute inset-0 bg-cover bg-center transition-transform duration-[10s] group-hover:scale-105"
                style={{ backgroundImage: `url(${MOCK_MOVIES[3].bannerUrl})` }}
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#050508] via-[#050508]/40 to-transparent" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#050508] via-transparent to-transparent" />
              
              <div className="absolute bottom-12 left-6 md:left-12 right-6 md:right-12">
                <div className="max-w-3xl">
                  <div className="flex gap-3 mb-6 items-center">
                    <span className="px-4 py-2 bg-magic-indigo text-white rounded-xl text-[11px] font-black uppercase tracking-widest shadow-2xl flex items-center gap-2">
                       <span className="text-orange-500 animate-pulse">🔥</span> TRENDDA #1
                    </span>
                    <span className="px-4 py-2 bg-white/5 backdrop-blur-md border border-white/10 text-white rounded-xl text-[11px] font-black uppercase tracking-widest">DUNYO PREMYERASI</span>
                  </div>
                  <h1 className="text-5xl md:text-8xl font-black mb-6 uppercase tracking-tighter text-white leading-[0.85]">Dune: Part Two</h1>
                  <p className="hidden md:block text-white/50 text-lg font-medium leading-relaxed mb-10 max-w-xl line-clamp-3">
                    Paul Atreides o'zining taqdirini qabul qilib, Arrakis sayyorasini va o'z oilasini yo'q qilganlarga qarshi kurashni davom ettiradi. Koinot taqdiri hal bo'ladigan yakuniy to'qnashuvga tayyor turing.
                  </p>
                  <div className="flex items-center gap-6">
                    <button onClick={(e) => { e.stopPropagation(); setSelectedMovie(MOCK_MOVIES[3]); }} className="px-10 py-5 bg-white text-black rounded-2xl font-black uppercase tracking-widest text-[13px] hover:bg-magic-gold transition-all flex items-center gap-3">
                      <Play size={20} fill="currentColor" /> Hozir ko'rish
                    </button>
                    <button className="hidden sm:flex p-5 bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl text-white hover:bg-white/10 transition-all">
                      <Plus size={24} />
                    </button>
                    <div className="hidden lg:flex items-center gap-4 text-xs font-bold text-white/40 tracking-[0.2em] uppercase">
                      <span>2024</span>
                      <div className="w-1.5 h-1.5 bg-white/10 rounded-full" />
                      <span>Sci-Fi / Drama</span>
                      <div className="w-1.5 h-1.5 bg-white/10 rounded-full" />
                      <span>2h 46min</span>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Main Categories Pills */}
            <div className="flex gap-2 overflow-x-auto no-scrollbar px-6 mb-12 max-w-7xl mx-auto">
              <button className="flex-none px-6 py-3 rounded-full bg-magic-indigo border border-magic-indigo text-[11px] font-black text-white shadow-2xl cursor-pointer flex items-center gap-2">
                <span className="text-orange-400">🔥</span> Trendda
              </button>
              <button className="flex-none px-6 py-3 rounded-full bg-[#12121A] border border-white/5 text-[11px] font-black text-white/30 hover:border-white/20 transition-all cursor-pointer flex items-center gap-2">
                <Play size={12} className="fill-current" /> Filmlar
              </button>
              <button className="flex-none px-6 py-3 rounded-full bg-[#12121A] border border-white/5 text-[11px] font-black text-white/30 hover:border-white/20 transition-all cursor-pointer flex items-center gap-2">
                <Monitor size={12} /> Seriallar
              </button>
            </div>

            <div className="max-w-7xl mx-auto space-y-24">
              {/* Continue Watching */}
              <div className="px-6">
                <div className="flex items-center gap-4 mb-8">
                  <div className="w-12 h-12 rounded-2xl bg-orange-500/20 flex items-center justify-center">
                    <FastForward size={24} className="text-orange-500" />
                  </div>
                  <h3 className="text-2xl font-black uppercase tracking-tight italic">Davom ettirish</h3>
                </div>
                <div className="flex gap-6 overflow-x-auto no-scrollbar pb-4">
                  {MOCK_MOVIES.slice(0, 3).map(m => (
                    <ContinueCard key={m.id} movie={m} onClick={() => setSelectedMovie(m)} />
                  ))}
                </div>
              </div>

              {/* Recommendations */}
              <div className="px-6">
                <div className="flex justify-between items-center mb-8">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-yellow-500/20 flex items-center justify-center">
                      <Sparkles size={24} className="text-yellow-500" />
                    </div>
                    <h3 className="text-2xl font-black uppercase tracking-tight italic">Siz uchun tavsiyalar</h3>
                  </div>
                  <button className="text-[11px] font-black text-white/30 uppercase tracking-[0.2em] hover:text-white transition-colors">Barchasi →</button>
                </div>
                <div className="flex gap-6 overflow-x-auto no-scrollbar">
                  {MOCK_MOVIES.map(m => (
                    <MovieCard key={m.id} movie={m} onClick={() => setSelectedMovie(m)} />
                  ))}
                </div>
              </div>

              {/* Janrlar Grid */}
              <div className="px-6">
                <div className="flex items-center gap-3 mb-8">
                  <div className="w-10 h-10 rounded-xl bg-magic-purple/20 flex items-center justify-center">
                    <LayoutGrid size={20} className="text-magic-purple" />
                  </div>
                  <h3 className="text-xl font-black uppercase tracking-tight italic">Janrlar</h3>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {[
                    { id: 'Filmlar', label: 'Filmlar', icon: Film, color: 'bg-[#1E1B4B] text-[#818CF8] border-[#312E81]' },
                    { id: 'Seriallar', label: 'Seriallar', icon: Monitor, color: 'bg-[#064E3B] text-[#34D399] border-[#065F46]' },
                    { id: 'Melodrama', label: 'Melodrama', icon: Heart, color: 'bg-[#4C1D95] text-[#A78BFA] border-[#5B21B6]' },
                    { id: 'Komediya', label: 'Komediya', icon: Smile, color: 'bg-[#451A03] text-[#FBBF24] border-[#78350F]' },
                    { id: 'Jangari', label: 'Jangari', icon: Swords, color: 'bg-[#064E3B] text-[#34D399] border-[#065F46]' },
                    { id: 'Qo\'rqinchli', label: 'Qo\'rqinchli', icon: Ghost, color: 'bg-[#1E1B4B] text-[#818CF8] border-[#312E81]' },
                  ].map(g => (
                    <button 
                      key={g.id}
                      className={cn("p-6 rounded-[28px] border flex flex-col items-center justify-center gap-3 transition-all hover:translate-y-[-4px] cursor-pointer active:scale-95 shadow-lg", g.color)}
                    >
                      <g.icon size={24} />
                      <span className="text-[11px] font-black uppercase tracking-[0.1em]">{g.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Yangi qo'shilgan */}
              <div className="px-6">
                 <div className="flex justify-between items-center mb-8">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-magic-cyan/20 flex items-center justify-center">
                      <Plus size={24} className="text-magic-cyan" />
                    </div>
                    <h3 className="text-2xl font-black uppercase tracking-tight italic">Yangi qo'shilgan</h3>
                  </div>
                  <button className="text-[11px] font-black text-white/30 uppercase tracking-[0.2em] hover:text-white transition-colors">Barchasi →</button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                   {MOCK_MOVIES.slice(0, 2).map(m => (
                     <div key={m.id} className="relative aspect-[3/4] rounded-[28px] overflow-hidden border border-white/5 bg-[#12121A] group cursor-pointer" onClick={() => setSelectedMovie(m)}>
                        <img src={m.posterUrl} alt={m.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" referrerPolicy="no-referrer" />
                        <div className="absolute top-4 right-4 px-2 py-1 bg-black/60 backdrop-blur-md rounded-lg text-[9px] font-black text-white">18+</div>
                        <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-6 flex flex-col justify-end">
                          <p className="text-xs font-black uppercase italic tracking-tight">{m.title}</p>
                        </div>
                     </div>
                   ))}
                </div>
              </div>
              
              {/* Eng yuqori reyting */}
               <div className="px-6">
                 <div className="flex items-center gap-3 mb-8">
                  <div className="w-10 h-10 rounded-xl bg-[#EAB308]/20 flex items-center justify-center">
                    <Trophy size={20} className="text-[#EAB308]" />
                  </div>
                  <h3 className="text-xl font-black uppercase tracking-tight italic">Eng yuqori reyting</h3>
                </div>
                <div className="flex gap-4 overflow-x-auto no-scrollbar">
                  {[...MOCK_MOVIES].sort((a,b) => b.rating - a.rating).map((m, idx) => (
                    <div key={m.id} className="flex-none w-[130px] relative group" onClick={() => setSelectedMovie(m)}>
                        <div className="relative aspect-[2/3] rounded-[24px] overflow-hidden border border-white/5 cursor-pointer shadow-xl">
                           <img src={m.posterUrl} alt={m.title} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                           {idx < 3 && (
                             <div className="absolute top-3 left-3 px-2 py-1 bg-[#F59E0B] text-black rounded-full text-[8px] font-black uppercase tracking-widest flex items-center gap-1 shadow-lg">
                               <Trophy size={10} /> TOP {idx + 1}
                             </div>
                           )}
                        </div>
                        <h4 className="mt-3 text-[11px] font-bold text-white/90 truncate uppercase px-1">{m.title}</h4>
                        <div className="flex items-center gap-2 mt-0.5 px-1">
                           <span className="text-[#FBBF24] text-[9px] font-black">★ {m.rating}</span>
                           <span className="w-1 h-1 bg-white/10 rounded-full" />
                           <span className="text-[9px] font-bold text-white/30 uppercase">{m.genre[0]}</span>
                        </div>
                    </div>
                  ))}
                </div>
              </div>
              
              {/* Dublyaj */}
               <div className="px-6">
                 <div className="flex justify-between items-center mb-8">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-magic-purple/20 flex items-center justify-center">
                      <Mic size={20} className="text-magic-purple" />
                    </div>
                    <h3 className="text-xl font-black uppercase tracking-tight italic">Dublyaj</h3>
                  </div>
                  <button className="text-[10px] font-black text-white/20 uppercase tracking-[0.2em] hover:text-white transition-colors">Barchasi →</button>
                </div>
                <div className="relative w-full aspect-video rounded-[32px] overflow-hidden border border-white/5 cursor-pointer group" onClick={() => setSelectedMovie(MOCK_MOVIES[4])}>
                   <img src={MOCK_MOVIES[4].bannerUrl} alt={MOCK_MOVIES[4].title} className="w-full h-full object-cover opacity-80" referrerPolicy="no-referrer" />
                   <div className="absolute inset-0 bg-gradient-to-t from-black via-[#050508]/20 to-transparent" />
                   <div className="absolute bottom-6 left-6">
                      <h4 className="text-xl font-black uppercase italic mb-1">Interstellar (O'zbek)</h4>
                      <p className="text-[9px] font-bold text-white/20 uppercase tracking-[0.3em]">Professional dublyaj</p>
                   </div>
                </div>
              </div>
            </div>
          </div>
        );
      case 'catalog':
        return (
          <div className="pt-28 px-6 pb-40 max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-8">
               <h2 className="text-2xl font-black tracking-tight uppercase italic">Katalog</h2>
               <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center cursor-pointer hover:bg-white/10 transition-all">
                  <Search size={18} className="text-white/40" />
               </div>
            </div>
            <div className="flex gap-2 overflow-x-auto no-scrollbar mb-10">
              {['Barchasi', 'Action', 'Sci-Fi', 'Drama', 'Komediya', 'Jangari', 'Anime'].map(genre => (
                <button 
                  key={genre}
                  onClick={() => setSelectedGenre(genre)}
                  className={cn(
                    "flex-none px-6 py-3 rounded-full border text-[11px] font-black uppercase tracking-widest transition-all cursor-pointer whitespace-nowrap",
                    selectedGenre === genre 
                      ? "bg-magic-purple border-magic-purple text-white shadow-lg shadow-magic-purple/20" 
                      : "bg-[#1A1A25] border-white/5 text-white/30 hover:border-white/20"
                  )}
                >
                  {genre}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-12">
              {filteredMovies.map(movie => (
                <MovieCard key={movie.id} movie={movie} onClick={() => setSelectedMovie(movie)} />
              ))}
            </div>
          </div>
        );
      case 'my':
        return (
          <div className="pt-28 px-6 pb-40 max-w-7xl mx-auto min-h-[70vh]">
              <div className="flex items-center gap-3 mb-8">
                <div className="w-10 h-10 rounded-xl bg-magic-rose/20 flex items-center justify-center">
                  <Bookmark size={20} className="text-magic-rose" />
                </div>
                <h2 className="text-2xl font-black tracking-tight uppercase italic text-white/90">Mening ro'yxatim</h2>
              </div>
              
              {!userProfile ? (
                 <div className="h-[50vh] flex flex-col items-center justify-center text-center">
                    <p className="text-white/30 text-sm font-bold uppercase tracking-widest mb-8">Ro'yxatingizni ko'rish uchun hisobga kiring</p>
                    <button onClick={handleLogin} className="px-10 py-4 bg-white text-black rounded-full text-[11px] font-black uppercase tracking-widest hover:bg-magic-gold transition-all cursor-pointer shadow-xl">Hisobga kirish</button>
                 </div>
              ) : (userProfile?.watchlist?.length ?? 0) === 0 ? (
                <div className="h-[50vh] flex flex-col items-center justify-center text-white/10">
                  <div className="w-24 h-24 rounded-full border-4 border-dashed border-white/5 flex items-center justify-center mb-6">
                    <Plus size={40} className="opacity-20" />
                  </div>
                  <p className="text-sm font-black uppercase tracking-[0.2em]">Hozircha bo'm-bo'sh</p>
                  <button 
                    onClick={() => setActiveTab('catalog')}
                    className="mt-8 px-10 py-4 bg-white/5 border border-white/10 rounded-full text-[11px] font-black uppercase tracking-widest text-white/40 hover:text-white transition-all cursor-pointer"
                  >
                    Katalogga o'tish
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-12">
                  {MOCK_MOVIES.filter(m => userProfile?.watchlist?.includes(m.id)).map(movie => (
                    <MovieCard key={movie.id} movie={movie} onClick={() => setSelectedMovie(movie)} />
                  ))}
                </div>
              )}
          </div>
        );
      case 'profile':
        if (!userProfile) {
          return (
            <div className="pt-40 pb-60 flex flex-col items-center justify-center text-center px-6">
               <div className="w-24 h-24 rounded-full bg-white/5 flex items-center justify-center mb-8 border border-white/10">
                  <User size={40} className="text-white/20" />
               </div>
               <h3 className="text-2xl font-black mb-4">Profilga kirish</h3>
               <p className="text-white/30 text-sm max-w-xs mb-10 font-medium">Barcha imkoniyatlardan foydalanish va ma'lumotlaringizni saqlash uchun tizimga kiring.</p>
               <button onClick={handleLogin} className="px-12 py-5 bg-gradient-to-r from-magic-gold to-magic-purple text-white rounded-2xl text-[12px] font-black uppercase tracking-widest shadow-2xl hover:scale-105 transition-all cursor-pointer">
                  Google orqali kirish
               </button>
            </div>
          );
        }
        return (
          <div className="pt-28 px-6 pb-48 max-w-4xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
              <div className="md:col-span-1">
                <div className="sticky top-32 text-center md:text-left">
                  <div className="relative inline-block mb-6">
                    <div className="w-32 h-32 rounded-full bg-[#F59E0B] flex items-center justify-center text-5xl font-black text-white shadow-2xl relative">
                      <div className="absolute inset-0 rounded-full border-[6px] border-white/5 opacity-50" />
                      {userProfile?.displayName?.[0] || 'S'}
                    </div>
                    <div className="absolute bottom-2 right-2 w-10 h-10 rounded-full bg-[#1A1A25] flex items-center justify-center border-4 border-[#050508] text-xl shadow-lg">
                       👑
                    </div>
                  </div>
                  <h3 className="text-2xl font-black mb-2">{userProfile?.displayName || 'Shohruxxon'}</h3>
                  <div className="flex items-center justify-center md:justify-start gap-2 text-white/30 text-xs font-bold uppercase tracking-widest mb-10">
                    ID: 674 <Copy size={14} className="cursor-pointer hover:text-white transition-colors" />
                  </div>

                  <div className="grid grid-cols-3 gap-3 mb-10">
                    {[
                      { label: "Ko'rilgan", val: "247" },
                      { label: "Tanlangan", val: "38" },
                      { label: "Yuklangan", val: "12" },
                    ].map(stat => (
                      <div key={stat.label} className="bg-[#1A1A25] p-4 rounded-[24px] border border-white/5 text-center flex flex-col justify-center gap-0.5 shadow-lg">
                        <div className="text-lg font-black text-white">{stat.val}</div>
                        <div className="text-[9px] font-black text-white/30 uppercase tracking-[0.1em]">{stat.label}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="md:col-span-2">
                {/* Premium Card */}
                <div className="mb-10 relative p-8 rounded-[40px] bg-gradient-to-br from-[#1E1B4B] via-[#2E1065] to-[#4C1D95] border border-white/10 overflow-hidden shadow-2xl group">
                   <div className="relative z-10">
                     <div className="flex justify-between items-start mb-8">
                        <div className="flex items-center gap-3">
                          <span className="text-2xl">👑</span>
                          <h4 className="text-2xl font-black uppercase tracking-tight">Premium</h4>
                        </div>
                        <span className="px-5 py-2 bg-[#10B981] text-white rounded-full text-[11px] font-black uppercase tracking-widest shadow-xl shadow-emerald-500/20">Faol</span>
                     </div>
                     <div className="flex justify-between items-end">
                        <div>
                          <span className="text-4xl font-black text-[#FBBF24]">49,900</span>
                          <span className="text-sm font-bold text-white/40 ml-2">so'm/oy</span>
                        </div>
                        <button className="px-8 py-4 bg-[#F59E0B] text-black rounded-2xl text-[13px] font-black uppercase tracking-tight flex items-center gap-2 hover:scale-[1.02] active:scale-95 transition-all cursor-pointer shadow-xl shadow-orange-500/20">
                          Boshqarish <ArrowRight size={18} />
                        </button>
                     </div>
                   </div>
                   <div className="absolute top-0 right-0 w-64 h-64 bg-magic-purple/10 blur-[100px] pointer-events-none" />
                </div>

                <div className="space-y-12">
                   <div>
                      <h5 className="text-[11px] font-black text-white/20 uppercase tracking-[0.4em] mb-8 pl-2">Asosiy sozlamalar</h5>
                      <div className="grid grid-cols-1 gap-4">
                        {[
                          { icon: User, label: "Profilni tahrirlash", detail: "Ism, rasm, parolni o'zgartirish", color: "bg-magic-indigo/20 text-magic-indigo-light" },
                          { icon: Monitor, label: "Mening qurilmalarim", detail: "3 ta qurilma ulangan", color: "bg-magic-cyan/20 text-magic-cyan-light" },
                          { icon: Wallet, label: "To'lov va obuna", detail: "Hisob: 140,000 so'm", color: "bg-[#451A03] text-[#FBBF24]" },
                          { icon: CloudDownload, label: "Yuklangan filmlar", detail: "12 ta film yuklangan", color: "bg-magic-gold/20 text-magic-gold-light" },
                        ].map(item => (
                          <button key={item.label} className="w-full h-20 bg-[#1A1A25] border border-white/5 rounded-[28px] px-8 flex items-center gap-5 hover:border-white/20 transition-all cursor-pointer group text-left shadow-lg">
                            <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center", item.color)}>
                              <item.icon size={22} />
                            </div>
                            <div className="flex-1">
                              <h4 className="text-[14px] font-black text-white/90">{item.label}</h4>
                              <p className="text-[11px] text-white/30 mt-0.5">{item.detail}</p>
                            </div>
                            <ChevronRight size={18} className="text-white/10 group-hover:text-white/40 group-hover:translate-x-1 transition-all" />
                          </button>
                        ))}
                      </div>
                   </div>
                   
                   <button 
                    onClick={() => signOut(auth)}
                    className="w-full h-20 rounded-[32px] border border-magic-rose/30 bg-magic-rose/5 text-magic-rose-light text-[13px] font-black uppercase tracking-[0.3em] hover:bg-magic-rose/10 transition-all cursor-pointer flex items-center justify-center gap-3 shadow-xl"
                  >
                    <LogOut size={20} /> Tizimdan chiqish
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-[#050508] text-white selection:bg-magic-purple selection:text-white overflow-x-hidden">
      <AnimatePresence>
        {loading && <LoadingScreen key="loading" />}
      </AnimatePresence>

      <Navbar 
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onSearchClick={() => setIsSearchOpen(true)} 
        userProfile={userProfile}
      />
      
      <main className="animate-in fade-in duration-700">
        {renderScreen()}
      </main>

      <Footer />

      <BottomNav activeTab={activeTab} onTabChange={setActiveTab} />

      {/* Overlays */}
      <MovieModal 
        movie={selectedMovie} 
        onClose={() => setSelectedMovie(null)} 
        userProfile={userProfile} 
        onPlay={(m) => { setSelectedMovie(null); setPlayingMovie(m); }} 
      />
      
      <AnimatePresence>
        {playingMovie && (
          <VideoPlayer movie={playingMovie} onClose={() => setPlayingMovie(null)} />
        )}
      </AnimatePresence>

      <SearchModal 
        isOpen={isSearchOpen} 
        onClose={() => setIsSearchOpen(false)} 
        onMovieClick={(m) => { setSelectedMovie(m); setIsSearchOpen(false); }} 
      />
    </div>
  );
}
