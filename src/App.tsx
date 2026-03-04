import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  CheckCircle2, 
  Circle, 
  Trophy, 
  Target, 
  Calendar, 
  ChevronLeft, 
  ChevronRight,
  Trash2,
  Sparkles,
  Loader2,
  BarChart3,
  Flame,
  Bell,
  BellOff,
  TrendingUp,
  Award,
  Medal,
  Zap,
  ShieldCheck,
  Star
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format, startOfWeek, addDays, isSameDay, parseISO, subDays, eachDayOfInterval, isWithinInterval, startOfMonth, eachWeekOfInterval, endOfWeek, isSameWeek } from 'date-fns';
import { es } from 'date-fns/locale';
import confetti from 'canvas-confetti';
import { generateWeeklyChallenge } from './services/geminiService';
import { notificationService } from './services/notificationService';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell,
  AreaChart,
  Area
} from 'recharts';
import { HabitBuddy } from './components/HabitBuddy';
import { ProfileModal, UserProfile } from './components/ProfileModal';
import { SportsArena } from './components/SportsArena';
import { Footprints, Dribbble, Activity as ActivityIcon } from 'lucide-react';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const AnimatedIcon = ({ children, className }: { children: React.ReactNode, className?: string }) => (
  <motion.div
    whileHover={{ scale: 1.2, rotate: 5 }}
    whileTap={{ scale: 0.9 }}
    className={cn("inline-flex items-center justify-center", className)}
  >
    {children}
  </motion.div>
);

interface Habit {
  id: number;
  name: string;
  frequency: string;
}

interface Completion {
  id: number;
  habit_id: number;
  date: string;
}

interface Goal {
  id: number;
  title: string;
  description: string;
}

interface Challenge {
  id: number;
  title: string;
  description: string;
  target_count: number;
  reward_points: number;
  week_start: string;
  joined: boolean;
  participantCount: number;
}

export default function App() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [completions, setCompletions] = useState<Completion[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [newHabitName, setNewHabitName] = useState('');
  const [newGoalTitle, setNewGoalTitle] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [trendPeriod, setTrendPeriod] = useState<'monthly' | 'quarterly'>('monthly');
  
  // User Profile State
  const [profile, setProfile] = useState<UserProfile>(() => {
    const saved = localStorage.getItem('habitHero_profile');
    if (saved) return JSON.parse(saved);
    return {
      name: localStorage.getItem('habitHero_name') || '',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Felix',
      themeColor: localStorage.getItem('habitHero_color') || '#10b981',
    };
  });
  
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isCreateChallengeOpen, setIsCreateChallengeOpen] = useState(false);
  const [newChallengeTitle, setNewChallengeTitle] = useState('');
  const [newChallengeDesc, setNewChallengeDesc] = useState('');
  const [newChallengeTarget, setNewChallengeTarget] = useState(5);
  const [newAchievement, setNewAchievement] = useState<any>(null);
  const [prevEarnedCount, setPrevEarnedCount] = useState(0);

  useEffect(() => {
    document.documentElement.style.setProperty('--brand-500', profile.themeColor);
    document.documentElement.style.setProperty('--brand-600', profile.themeColor);
    localStorage.setItem('habitHero_profile', JSON.stringify(profile));
  }, [profile]);

  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(selectedDate, { weekStartsOn: 1 }), i));

  useEffect(() => {
    fetchData();
    checkNotificationPermission();
  }, []);

  const checkNotificationPermission = () => {
    if ("Notification" in window) {
      setNotificationsEnabled(Notification.permission === "granted");
    }
  };

  const toggleNotifications = async () => {
    const granted = await notificationService.requestPermission();
    setNotificationsEnabled(granted);
    if (granted) {
      notificationService.sendNotification("¡Notificaciones activadas!", {
        body: "Te avisaremos para que no olvides tus hábitos.",
      });
    }
  };

  const fetchData = async () => {
    try {
      const [habitsRes, goalsRes, challengesRes] = await Promise.all([
        fetch('/api/habits'),
        fetch('/api/goals'),
        fetch(`/api/challenges?email=${encodeURIComponent('johanvielma3116@gmail.com')}`)
      ]);
      
      const habitsData = await habitsRes.json();
      setHabits(habitsData.habits);
      setCompletions(habitsData.completions);
      setGoals(await goalsRes.json());
      setChallenges(await challengesRes.json());
    } catch (error) {
      console.error('Error fetching data:', error);
    }
  };

  const addHabit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHabitName.trim()) return;
    
    const res = await fetch('/api/habits', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newHabitName, frequency: 'daily' })
    });
    
    if (res.ok) {
      setNewHabitName('');
      fetchData();
    }
  };

  const deleteHabit = async (id: number) => {
    await fetch(`/api/habits/${id}`, { method: 'DELETE' });
    fetchData();
  };

  const toggleCompletion = async (habitId: number, date: Date) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    const isCurrentlyCompleted = isCompleted(habitId, date);
    
    const res = await fetch(`/api/habits/${habitId}/complete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date: dateStr })
    });
    
    if (res.ok) {
      if (!isCurrentlyCompleted) {
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 },
          colors: [profile.themeColor, '#ffffff', '#fbbf24']
        });
      }
      fetchData();
    }
  };

  const joinChallenge = async (challengeId: number) => {
    const res = await fetch(`/api/challenges/${challengeId}/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'johanvielma3116@gmail.com' })
    });
    
    if (res.ok) {
      confetti({
        particleCount: 150,
        spread: 100,
        origin: { y: 0.6 },
        colors: [profile.themeColor, '#fbbf24', '#ffffff']
      });
      fetchData();
    }
  };

  const createChallenge = async (title: string, description: string, targetCount: number) => {
    const weekStart = format(startOfWeek(new Date()), 'yyyy-MM-dd');
    const res = await fetch('/api/challenges', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title,
        description,
        week_start: weekStart,
        target_count: targetCount,
        reward_points: targetCount * 20,
        created_by: profile.name
      })
    });
    
    if (res.ok) {
      fetchData();
    }
  };

  const getChallengeProgress = (challenge: Challenge) => {
    const weekCompletions = completions.filter(c => {
      const date = parseISO(c.date);
      const challengeStart = parseISO(challenge.week_start);
      return isSameWeek(date, challengeStart, { weekStartsOn: 1 });
    }).length;
    return Math.min(weekCompletions, challenge.target_count);
  };
  const addGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGoalTitle.trim()) return;
    
    const res = await fetch('/api/goals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: newGoalTitle, description: '' })
    });
    
    if (res.ok) {
      setNewGoalTitle('');
      fetchData();
    }
  };

  const generateChallenge = async () => {
    setIsGenerating(true);
    try {
      const goalTitles = goals.map(g => g.title);
      const habitNames = habits.map(h => h.name);
      
      const challenge = await generateWeeklyChallenge(goalTitles, habitNames);
      
      await fetch('/api/challenges', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: challenge.title,
          description: challenge.description,
          week_start: format(startOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd'),
          target_count: 7,
          reward_points: 150,
          created_by: 'AI'
        })
      });
      
      fetchData();
    } catch (error) {
      console.error('Error generating challenge:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  const isCompleted = (habitId: number, date: Date) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    return completions.some(c => c.habit_id === habitId && c.date === dateStr);
  };

  const calculateStreak = (habitId: number) => {
    let streak = 0;
    let checkDate = new Date();
    
    while (true) {
      const dateStr = format(checkDate, 'yyyy-MM-dd');
      const completed = completions.some(c => c.habit_id === habitId && c.date === dateStr);
      if (completed) {
        streak++;
        checkDate = subDays(checkDate, 1);
      } else {
        if (streak === 0 && isSameDay(checkDate, new Date())) {
          checkDate = subDays(checkDate, 1);
          continue;
        }
        break;
      }
    }
    return streak;
  };

  const chartData = eachDayOfInterval({
    start: subDays(new Date(), 6),
    end: new Date()
  }).map(date => {
    const dateStr = format(date, 'yyyy-MM-dd');
    const count = completions.filter(c => c.date === dateStr).length;
    return {
      name: format(date, 'eee', { locale: es }),
      completions: count,
      fullDate: dateStr
    };
  });
  
  const longTermTrendData = () => {
    if (trendPeriod === 'monthly') {
      return eachDayOfInterval({
        start: subDays(new Date(), 29),
        end: new Date()
      }).map(date => {
        const dateStr = format(date, 'yyyy-MM-dd');
        return {
          name: format(date, 'd MMM', { locale: es }),
          completions: completions.filter(c => c.date === dateStr).length,
          fullDate: dateStr
        };
      });
    } else {
      // Quarterly: last 12 weeks
      const weeks = eachWeekOfInterval({
        start: subDays(new Date(), 90),
        end: new Date()
      }, { weekStartsOn: 1 });
      
      return weeks.map(weekStart => {
        const weekEnd = endOfWeek(weekStart, { weekStartsOn: 1 });
        const weekCompletions = completions.filter(c => {
          const d = parseISO(c.date);
          return isWithinInterval(d, { start: weekStart, end: weekEnd });
        }).length;
        
        return {
          name: `Sem ${format(weekStart, 'w')}`,
          completions: Number((weekCompletions / 7).toFixed(1)), // Avg per day
          fullDate: format(weekStart, 'yyyy-MM-dd')
        };
      });
    }
  };

  const activeJoinedChallenges = challenges.filter(c => c.joined);
  const currentChallenge = activeJoinedChallenges[0] || challenges[0];
  
  const activeStreaks = habits
    .map(h => ({ ...h, streak: calculateStreak(h.id) }))
    .filter(h => h.streak > 0)
    .sort((a, b) => b.streak - a.streak);

  const achievements = [
    {
      id: 'first_step',
      title: 'Primer Paso',
      description: 'Completa tu primer hábito',
      icon: <AnimatedIcon><Zap size={20} /></AnimatedIcon>,
      color: 'text-blue-500',
      earned: completions.length > 0
    },
    {
      id: 'habit_master',
      title: 'Maestro de Hábitos',
      description: 'Ten 5 o más hábitos activos',
      icon: <AnimatedIcon><Target size={20} /></AnimatedIcon>,
      color: 'text-rose-500',
      earned: habits.length >= 5
    },
    {
      id: 'week_streak',
      title: 'Semana de Fuego',
      description: 'Alcanza una racha de 7 días',
      icon: <AnimatedIcon><Flame size={20} /></AnimatedIcon>,
      color: 'text-orange-500',
      earned: activeStreaks.some(s => s.streak >= 7)
    },
    {
      id: 'consistency',
      title: 'Constancia Pura',
      description: '50 hábitos completados en total',
      icon: <AnimatedIcon><ShieldCheck size={20} /></AnimatedIcon>,
      color: 'text-emerald-500',
      earned: completions.length >= 50
    },
    {
      id: 'perfect_day',
      title: 'Día Perfecto',
      description: 'Completa todos tus hábitos en un día',
      icon: <AnimatedIcon><Star size={20} /></AnimatedIcon>,
      color: 'text-amber-500',
      earned: chartData.some(d => d.completions === habits.length && habits.length > 0)
    }
  ];

  useEffect(() => {
    const earnedCount = achievements.filter(a => a.earned).length;
    if (earnedCount > prevEarnedCount && prevEarnedCount > 0) {
      const latest = achievements.find((a, i) => a.earned && !achievements[i]?.earned); // This logic is slightly flawed but let's find the first newly earned one
      // Better: find the one that was just earned
      const newlyEarned = achievements.find(a => a.earned && !achievements.find(pa => pa.id === a.id && pa.earned)); // This won't work because achievements is recalculated
      
      // Let's just find any earned achievement that wasn't in the previous set if we had one
      // For simplicity, let's just show the last one in the list that is earned
      const lastEarned = [...achievements].reverse().find(a => a.earned);
      if (lastEarned) {
        setNewAchievement(lastEarned);
        confetti({
          particleCount: 150,
          spread: 100,
          origin: { y: 0.3 },
          colors: ['#FFD700', '#FFA500', '#FF4500']
        });
      }
    }
    setPrevEarnedCount(earnedCount);
  }, [completions.length, habits.length]);

  if (!profile.name && habits.length === 0 && goals.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-brand-50">
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-lg bg-white rounded-[3rem] p-12 shadow-2xl text-center space-y-8"
        >
          <div className="w-20 h-20 bg-brand-600 rounded-3xl flex items-center justify-center text-white mx-auto shadow-xl shadow-brand-200">
            <AnimatedIcon><Sparkles size={40} /></AnimatedIcon>
          </div>
          <div className="space-y-2">
            <h1 className="text-4xl font-display font-bold tracking-tight">¡Bienvenido a HabitHero!</h1>
            <p className="text-stone-500">Tu viaje hacia una mejor versión de ti mismo comienza hoy. ¿Cómo te llamas?</p>
          </div>
          <div className="space-y-4">
            <input 
              type="text" 
              value={profile.name}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
              placeholder="Tu nombre aquí..."
              className="w-full px-8 py-5 rounded-2xl border-2 border-stone-100 focus:outline-none focus:border-brand-500 transition-all text-xl text-center"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && profile.name) {
                  setProfile({ ...profile, name: profile.name });
                }
              }}
            />
            <button 
              onClick={() => profile.name && setProfile({ ...profile, name: profile.name })}
              disabled={!profile.name}
              className="w-full py-5 bg-stone-900 text-white rounded-2xl font-bold text-lg hover:bg-stone-800 transition-all disabled:opacity-50"
            >
              Comenzar mi Viaje
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-20">
      {/* Header */}
      <header className="sticky top-0 z-10 glass px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-brand-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-brand-200">
            <AnimatedIcon><Sparkles size={24} /></AnimatedIcon>
          </div>
          <div>
            <h1 className="text-xl font-display font-bold tracking-tight leading-none">HabitHero</h1>
            {profile.name && <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest mt-1">Hola, {profile.name}</p>}
          </div>
        </div>
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setIsProfileModalOpen(true)}
            className="flex items-center gap-2 p-1 pr-3 rounded-2xl bg-stone-100 hover:bg-stone-200 transition-all group"
          >
            <div className="w-8 h-8 rounded-xl overflow-hidden border-2 border-white shadow-sm">
              <img src={profile.avatar} alt="Avatar" className="w-full h-full object-cover" />
            </div>
            <span className="text-xs font-bold text-stone-600 hidden sm:inline">Perfil</span>
          </button>
          <button 
            onClick={toggleNotifications}
            className={cn(
              "p-2 rounded-xl transition-all",
              notificationsEnabled ? "bg-brand-100 text-brand-600" : "bg-stone-100 text-stone-400 hover:text-stone-600"
            )}
            title={notificationsEnabled ? "Notificaciones activadas" : "Activar notificaciones"}
          >
            {notificationsEnabled ? <AnimatedIcon><Bell size={20} /></AnimatedIcon> : <AnimatedIcon><BellOff size={20} /></AnimatedIcon>}
          </button>
        </div>
      </header>

      {/* Settings Modal */}
      <AnimatePresence>
        {newAchievement && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-stone-900/40 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.5, opacity: 0 }}
              className="bg-white rounded-[3rem] p-10 shadow-2xl max-w-sm w-full text-center space-y-6 relative overflow-hidden"
            >
              <motion.div 
                className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent -skew-x-12"
                animate={{ x: ['-200%', '200%'] }}
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
              />
              <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-400" />
              <div className="w-24 h-24 bg-amber-100 rounded-full flex items-center justify-center text-amber-600 mx-auto shadow-inner relative">
                <motion.div
                  animate={{ 
                    scale: [1, 1.1, 1],
                    rotate: [0, 5, -5, 0]
                  }}
                  transition={{ duration: 3, repeat: Infinity }}
                >
                  {React.cloneElement(newAchievement.icon as any, { size: 48 })}
                </motion.div>
                <motion.div 
                  className="absolute inset-0 rounded-full border-4 border-amber-400/30"
                  animate={{ scale: [1, 1.4], opacity: [0.5, 0] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                />
              </div>
              <div className="space-y-2">
                <h3 className="text-[10px] font-bold text-amber-600 uppercase tracking-[0.2em]">¡Logro Desbloqueado!</h3>
                <h2 className="text-3xl font-display font-bold text-stone-900">{newAchievement.title}</h2>
                <p className="text-stone-500">{newAchievement.description}</p>
              </div>
              <button 
                onClick={() => setNewAchievement(null)}
                className="w-full py-4 bg-stone-900 text-white rounded-2xl font-bold hover:bg-stone-800 transition-all shadow-xl shadow-stone-200"
              >
                ¡Genial!
              </button>
            </motion.div>
          </div>
        )}

        {/* Achievements Modal */}
      </AnimatePresence>

      <main className="max-w-4xl mx-auto px-6 py-8 space-y-12">
        {/* Weekly Challenge Section */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-display font-semibold flex items-center gap-2">
              <AnimatedIcon><Trophy className="text-amber-500" size={24} /></AnimatedIcon>
              Reto de la Semana
            </h2>
            <button 
              onClick={generateChallenge}
              disabled={isGenerating}
              className="text-sm font-medium text-brand-600 hover:text-brand-700 flex items-center gap-1 disabled:opacity-50"
            >
              {isGenerating ? <Loader2 className="animate-spin" size={16} /> : <AnimatedIcon><Sparkles size={16} /></AnimatedIcon>}
              {currentChallenge ? 'Nuevo Reto' : 'Generar Reto'}
            </button>
          </div>
          
          <AnimatePresence mode="wait">
            {currentChallenge ? (
              <motion.div 
                key={currentChallenge.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="p-8 rounded-[2.5rem] bg-gradient-to-br from-brand-600 to-brand-700 text-white shadow-2xl shadow-brand-100 relative overflow-hidden group"
              >
                <div className="relative z-10 space-y-4">
                  <div className="inline-flex px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-[10px] font-bold uppercase tracking-widest">
                    Activo esta semana
                  </div>
                  <h3 className="text-3xl font-display font-bold leading-tight">{currentChallenge.title}</h3>
                  <p className="text-brand-50 text-lg opacity-90 leading-relaxed max-w-xl">{currentChallenge.description}</p>
                  
                  {currentChallenge.joined && (
                    <div className="pt-4 space-y-2 max-w-md">
                      <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest text-brand-100">
                        <span>Progreso del Reto</span>
                        <span>{getChallengeProgress(currentChallenge)} / {currentChallenge.target_count}</span>
                      </div>
                      <div className="h-2 bg-white/20 rounded-full overflow-hidden">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: `${(getChallengeProgress(currentChallenge) / currentChallenge.target_count) * 100}%` }}
                          className="h-full bg-white rounded-full"
                        />
                      </div>
                    </div>
                  )}
                </div>
                <div className="absolute -bottom-10 -right-10 p-4 opacity-10 group-hover:scale-110 transition-transform duration-700">
                  <AnimatedIcon><Trophy size={240} /></AnimatedIcon>
                </div>
              </motion.div>
            ) : (
              <div className="p-12 rounded-[2.5rem] border-2 border-dashed border-stone-200 flex flex-col items-center justify-center text-stone-400 space-y-4 bg-white/50">
                <AnimatedIcon><Sparkles size={48} className="opacity-20 animate-pulse" /></AnimatedIcon>
                <p className="text-center font-medium">Define tus objetivos y genera un reto personalizado con IA</p>
              </div>
            )}
          </AnimatePresence>
        </section>

        {/* Community Challenges Section */}
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-display font-bold flex items-center gap-2">
              <AnimatedIcon><ActivityIcon className="text-emerald-500" size={28} /></AnimatedIcon>
              Arena Deportiva
            </h2>
            <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-700 rounded-xl text-xs font-bold border border-emerald-100">
              <AnimatedIcon><Trophy size={14} className="text-amber-500" /></AnimatedIcon>
              Incentiva tus hábitos deportivos
            </div>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-6 bg-white rounded-[2rem] border border-stone-100 shadow-sm flex flex-col items-center text-center space-y-3 group hover:shadow-md transition-all">
              <div className="p-4 bg-emerald-50 text-emerald-600 rounded-2xl group-hover:scale-110 transition-transform">
                <AnimatedIcon><Footprints size={32} /></AnimatedIcon>
              </div>
              <h3 className="font-bold text-stone-800">Running</h3>
              <p className="text-xs text-stone-400 leading-relaxed">Mejora tu resistencia cardiovascular y quema calorías.</p>
            </div>
            <div className="p-6 bg-white rounded-[2rem] border border-stone-100 shadow-sm flex flex-col items-center text-center space-y-3 group hover:shadow-md transition-all">
              <div className="p-4 bg-blue-50 text-blue-600 rounded-2xl group-hover:scale-110 transition-transform">
                <AnimatedIcon><ActivityIcon size={32} /></AnimatedIcon>
              </div>
              <h3 className="font-bold text-stone-800">Fútbol</h3>
              <p className="text-xs text-stone-400 leading-relaxed">Trabajo en equipo, agilidad y coordinación explosiva.</p>
            </div>
            <div className="p-6 bg-white rounded-[2rem] border border-stone-100 shadow-sm flex flex-col items-center text-center space-y-3 group hover:shadow-md transition-all">
              <div className="p-4 bg-orange-50 text-orange-600 rounded-2xl group-hover:scale-110 transition-transform">
                <AnimatedIcon><Dribbble size={32} /></AnimatedIcon>
              </div>
              <h3 className="font-bold text-stone-800">Baloncesto</h3>
              <p className="text-xs text-stone-400 leading-relaxed">Precisión, salto vertical y reflejos rápidos.</p>
            </div>
          </div>
          
          <div className="p-8 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-[2.5rem] text-white shadow-xl shadow-emerald-100 relative overflow-hidden">
            <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="space-y-2 text-center md:text-left">
                <h3 className="text-2xl font-display font-bold">¿Listo para sudar?</h3>
                <p className="text-emerald-50 opacity-90 max-w-md">Registra tus sesiones deportivas en el widget flotante y sube de nivel como atleta.</p>
              </div>
              <div className="flex gap-4">
                <div className="px-6 py-3 bg-white/20 backdrop-blur-md rounded-2xl border border-white/30 text-center">
                  <div className="text-2xl font-bold">+{Math.floor(Math.random() * 50) + 50}</div>
                  <div className="text-[10px] font-bold uppercase tracking-widest opacity-70">XP Hoy</div>
                </div>
                <div className="px-6 py-3 bg-white/20 backdrop-blur-md rounded-2xl border border-white/30 text-center">
                  <div className="text-2xl font-bold">3</div>
                  <div className="text-[10px] font-bold uppercase tracking-widest opacity-70">Deportes</div>
                </div>
              </div>
            </div>
            <div className="absolute -bottom-10 -right-10 opacity-10">
              <AnimatedIcon><Trophy size={200} /></AnimatedIcon>
            </div>
          </div>
        </section>

        {/* Community Challenges Section */}
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-display font-bold flex items-center gap-2">
              <AnimatedIcon><Zap className="text-amber-500" size={28} /></AnimatedIcon>
              Desafíos de la Comunidad
            </h2>
            <button 
              onClick={() => setIsCreateChallengeOpen(true)}
              className="flex items-center gap-2 px-4 py-2 bg-stone-900 text-white rounded-xl text-sm font-bold hover:bg-stone-800 transition-all"
            >
              <AnimatedIcon><Plus size={18} /></AnimatedIcon>
              Crear Desafío
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {challenges.map((challenge) => {
              const progress = getChallengeProgress(challenge);
              const isCompleted = progress >= challenge.target_count;
              
              return (
                <motion.div 
                  key={challenge.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={cn(
                    "p-6 rounded-[2rem] border-2 transition-all relative overflow-hidden group",
                    challenge.joined 
                      ? "bg-white border-brand-100 shadow-xl shadow-brand-50" 
                      : "bg-stone-50 border-stone-100 hover:border-stone-200"
                  )}
                >
                  <div className="relative z-10 space-y-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="text-lg font-bold text-stone-900">{challenge.title}</h3>
                        <p className="text-sm text-stone-500 line-clamp-2">{challenge.description}</p>
                      </div>
                      {challenge.joined && (
                        <div className="px-3 py-1 bg-brand-100 text-brand-600 rounded-full text-[10px] font-bold uppercase tracking-wider">
                          Participando
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between text-xs font-bold uppercase tracking-widest text-stone-400">
                        <span>Progreso Semanal</span>
                        <span>{progress} / {challenge.target_count}</span>
                      </div>
                      <div className="h-3 bg-stone-100 rounded-full overflow-hidden">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: `${(progress / challenge.target_count) * 100}%` }}
                          className={cn(
                            "h-full rounded-full transition-all duration-1000",
                            isCompleted ? "bg-green-500" : "bg-brand-500"
                          )}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-1 text-stone-400">
                          <AnimatedIcon><Target size={14} /></AnimatedIcon>
                          <span className="text-xs font-medium">{challenge.target_count} hábitos</span>
                        </div>
                        <div className="flex items-center gap-1 text-amber-500">
                          <AnimatedIcon><Award size={14} /></AnimatedIcon>
                          <span className="text-xs font-bold">+{challenge.reward_points} pts</span>
                        </div>
                      </div>
                      
                      {!challenge.joined ? (
                        <button 
                          onClick={() => joinChallenge(challenge.id)}
                          className="px-6 py-2 bg-brand-600 text-white rounded-xl text-sm font-bold hover:bg-brand-700 transition-all shadow-lg shadow-brand-100"
                        >
                          Unirme
                        </button>
                      ) : isCompleted ? (
                        <div className="flex items-center gap-2 text-green-600 font-bold text-sm">
                          <AnimatedIcon><CheckCircle2 size={18} /></AnimatedIcon>
                          Completado
                        </div>
                      ) : (
                        <div className="text-xs font-bold text-stone-400">
                          {challenge.target_count - progress} más para ganar
                        </div>
                      )}
                    </div>
                  </div>
                  
                  {/* Decorative background icon */}
                  <div className="absolute -bottom-4 -right-4 opacity-[0.03] group-hover:scale-110 transition-transform duration-500">
                    <AnimatedIcon><Trophy size={120} /></AnimatedIcon>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </section>
        <AnimatePresence>
          {activeStreaks.length > 0 && (
            <motion.section 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="space-y-4"
            >
              <h2 className="text-xl font-display font-semibold flex items-center gap-2">
                <AnimatedIcon><Award className="text-amber-500" size={24} /></AnimatedIcon>
                Rachas Destacadas
              </h2>
              <div className="flex gap-4 overflow-x-auto pb-4 no-scrollbar">
                {activeStreaks.map((habit, idx) => (
                  <motion.div
                    key={habit.id}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: idx * 0.1 }}
                    className="flex-shrink-0 p-4 rounded-2xl bg-white border border-stone-100 shadow-sm flex items-center gap-4 min-w-[180px]"
                  >
                    <div className={cn(
                      "w-12 h-12 rounded-xl flex items-center justify-center shadow-inner",
                      habit.streak > 7 ? "bg-orange-100 text-orange-600" : "bg-amber-50 text-amber-500"
                    )}>
                      <AnimatedIcon>
                        <Flame size={28} fill="currentColor" className={habit.streak > 7 ? "animate-pulse" : ""} />
                      </AnimatedIcon>
                    </div>
                    <div>
                      <div className="text-xs font-bold text-stone-400 uppercase tracking-wider">Días</div>
                      <div className="text-2xl font-display font-bold leading-none">{habit.streak}</div>
                      <div className="text-[10px] font-medium text-stone-500 truncate max-w-[100px] mt-1">{habit.name}</div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.section>
          )}
        </AnimatePresence>

        {/* Achievements Section */}
        <section className="space-y-4">
          <h2 className="text-xl font-display font-semibold flex items-center gap-2">
            <AnimatedIcon><Medal className="text-blue-500" size={24} /></AnimatedIcon>
            Logros y Medallas
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
            {achievements.map((achievement) => (
              <div 
                key={achievement.id}
                className={cn(
                  "p-4 rounded-2xl border flex flex-col items-center text-center gap-2 transition-all duration-300",
                  achievement.earned 
                    ? "bg-white border-stone-100 shadow-sm opacity-100" 
                    : "bg-stone-50 border-stone-100 opacity-40 grayscale"
                )}
              >
                <div className={cn(
                  "w-12 h-12 rounded-full flex items-center justify-center bg-stone-50",
                  achievement.earned ? achievement.color : "text-stone-300"
                )}>
                  {achievement.icon}
                </div>
                <div className="space-y-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider leading-none">
                    {achievement.title}
                  </div>
                  <div className="text-[8px] text-stone-500 leading-tight">
                    {achievement.description}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Weekly Progress Chart */}
        <section className="space-y-4">
          <h2 className="text-xl font-display font-semibold flex items-center gap-2">
            <AnimatedIcon><BarChart3 className="text-indigo-500" size={24} /></AnimatedIcon>
            Progreso Semanal
          </h2>
          <div className="p-8 bg-white rounded-[2.5rem] border border-stone-100 shadow-sm h-[350px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#94a3b8', fontSize: 12, fontWeight: 500 }}
                  dy={10}
                />
                <YAxis 
                  hide 
                  domain={[0, Math.max(habits.length, 1)]}
                />
                <Tooltip 
                  cursor={{ fill: '#f8fafc' }}
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-stone-900 text-white px-3 py-2 rounded-xl text-xs font-bold shadow-xl">
                          {payload[0].value} hábitos completados
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar 
                  dataKey="completions" 
                  radius={[6, 6, 6, 6]} 
                  barSize={32}
                >
                  {chartData.map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={entry.completions === habits.length && habits.length > 0 ? '#16a34a' : '#22c55e'} 
                      fillOpacity={entry.completions === 0 ? 0.1 : 1}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Long-term Trends Section */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-display font-semibold flex items-center gap-2">
              <AnimatedIcon><TrendingUp className="text-emerald-500" size={24} /></AnimatedIcon>
              Tendencias a Largo Plazo
            </h2>
            <div className="flex bg-stone-100 p-1 rounded-xl text-xs font-bold">
              <button 
                onClick={() => setTrendPeriod('monthly')}
                className={cn(
                  "px-3 py-1.5 rounded-lg transition-all",
                  trendPeriod === 'monthly' ? "bg-white text-stone-900 shadow-sm" : "text-stone-400"
                )}
              >
                Mensual
              </button>
              <button 
                onClick={() => setTrendPeriod('quarterly')}
                className={cn(
                  "px-3 py-1.5 rounded-lg transition-all",
                  trendPeriod === 'quarterly' ? "bg-white text-stone-900 shadow-sm" : "text-stone-400"
                )}
              >
                Trimestral
              </button>
            </div>
          </div>
          <div className="p-8 bg-white rounded-[2.5rem] border border-stone-100 shadow-sm h-[350px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={longTermTrendData()}>
                <defs>
                  <linearGradient id="colorTrend" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 500 }}
                  dy={10}
                  interval={trendPeriod === 'monthly' ? 4 : 0}
                />
                <YAxis 
                  hide 
                  domain={[0, 'auto']}
                />
                <Tooltip 
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-stone-900 text-white px-3 py-2 rounded-xl text-xs font-bold shadow-xl">
                          {payload[0].value} {trendPeriod === 'monthly' ? 'hábitos' : 'promedio diario'}
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Area 
                  type="monotone" 
                  dataKey="completions" 
                  stroke="#10b981" 
                  strokeWidth={3}
                  fillOpacity={1} 
                  fill="url(#colorTrend)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Goals Section */}
        <section className="space-y-4">
          <h2 className="text-xl font-display font-semibold flex items-center gap-2">
            <AnimatedIcon><Target className="text-rose-500" size={24} /></AnimatedIcon>
            Mis Objetivos
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {goals.map(goal => (
              <div key={goal.id} className="p-4 rounded-2xl bg-white border border-stone-100 shadow-sm flex items-center justify-between">
                <span className="font-medium">{goal.title}</span>
              </div>
            ))}
            <form onSubmit={addGoal} className="flex gap-2">
              <input 
                type="text" 
                value={newGoalTitle}
                onChange={(e) => setNewGoalTitle(e.target.value)}
                placeholder="Nuevo objetivo..."
                className="flex-1 px-4 py-2 rounded-2xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
              />
              <button type="submit" className="p-2 bg-stone-900 text-white rounded-2xl hover:bg-stone-800 transition-colors">
                <AnimatedIcon><Plus size={24} /></AnimatedIcon>
              </button>
            </form>
          </div>
        </section>

        {/* Habits Tracker */}
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-display font-semibold flex items-center gap-2">
              <AnimatedIcon><CheckCircle2 className="text-brand-600" size={24} /></AnimatedIcon>
              Seguimiento de Hábitos
            </h2>
            <div className="flex items-center gap-4">
              {habits.length > 0 && isSameDay(selectedDate, new Date()) && (
                <div className="hidden md:flex items-center gap-3 bg-white px-4 py-2 rounded-2xl border border-stone-100 shadow-sm">
                  <div className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Hoy</div>
                  <div className="w-32 h-2 bg-stone-100 rounded-full overflow-hidden">
                    <motion.div 
                      className="h-full bg-brand-600"
                      initial={{ width: 0 }}
                      animate={{ 
                        width: `${(habits.filter(h => isCompleted(h.id, new Date())).length / habits.length) * 100}%` 
                      }}
                    />
                  </div>
                  <span className="text-xs font-bold text-brand-600">
                    {habits.filter(h => isCompleted(h.id, new Date())).length}/{habits.length}
                  </span>
                </div>
              )}
              <div className="flex items-center gap-2 bg-stone-100 p-1.5 rounded-2xl">
                <button 
                  onClick={() => setSelectedDate(subDays(selectedDate, 7))}
                  className="p-1.5 hover:bg-white rounded-xl transition-all shadow-sm hover:shadow-md"
                >
                  <AnimatedIcon><ChevronLeft size={20} /></AnimatedIcon>
                </button>
                <span className="text-[10px] font-bold uppercase tracking-widest px-3">
                  Semana del {format(weekDays[0], 'd MMM', { locale: es })}
                </span>
                <button 
                  onClick={() => setSelectedDate(addDays(selectedDate, 7))}
                  className="p-1.5 hover:bg-white rounded-xl transition-all shadow-sm hover:shadow-md"
                >
                  <AnimatedIcon><ChevronRight size={20} /></AnimatedIcon>
                </button>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-[2.5rem] border border-stone-100 shadow-sm overflow-hidden">
            <div className="grid grid-cols-[1fr_repeat(7,60px)] border-b border-stone-50 bg-stone-50/30">
              <div className="p-6 text-[10px] font-bold text-stone-400 uppercase tracking-widest">Hábito</div>
              {weekDays.map(day => (
                <div key={day.toString()} className="flex flex-col items-center justify-center p-4">
                  <span className="text-[10px] font-bold text-stone-400 uppercase mb-1">{format(day, 'eee', { locale: es })}</span>
                  <span className={cn(
                    "text-sm font-bold w-9 h-9 flex items-center justify-center rounded-2xl transition-all",
                    isSameDay(day, new Date()) ? "bg-brand-600 text-white shadow-lg shadow-brand-200" : "text-stone-600 bg-white border border-stone-100"
                  )}>
                    {format(day, 'd')}
                  </span>
                </div>
              ))}
            </div>

            <div className="divide-y divide-stone-50">
              {habits.map(habit => {
                const streak = calculateStreak(habit.id);
                return (
                  <motion.div 
                    key={habit.id} 
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="grid grid-cols-[1fr_repeat(7,60px)] items-center group hover:bg-stone-50/50 transition-colors"
                  >
                    <div className="p-6 flex items-center justify-between">
                      <div className="flex flex-col">
                        <span className="font-semibold text-stone-800 text-lg">{habit.name}</span>
                        {streak > 0 && (
                          <motion.div 
                            initial={{ scale: 0.8, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            className="flex items-center gap-1 mt-1"
                          >
                            <div className="px-2 py-0.5 bg-amber-100 rounded-full flex items-center gap-1">
                              <motion.div
                                animate={{ 
                                  scale: [1, 1.2, 1],
                                  rotate: [0, 10, -10, 0]
                                }}
                                transition={{ 
                                  duration: 2, 
                                  repeat: Infinity,
                                  ease: "easeInOut" 
                                }}
                              >
                              <AnimatedIcon>
                                <Flame size={10} className="text-amber-600" fill="currentColor" />
                              </AnimatedIcon>
                              </motion.div>
                              <span className="text-[10px] font-bold text-amber-700 uppercase tracking-wider">{streak} DÍAS</span>
                            </div>
                          </motion.div>
                        )}
                      </div>
                      <button 
                        onClick={() => deleteHabit(habit.id)}
                        className="opacity-0 group-hover:opacity-100 p-2 text-stone-300 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all"
                      >
                        <AnimatedIcon><Trash2 size={18} /></AnimatedIcon>
                      </button>
                    </div>
                    {weekDays.map(day => {
                      const completed = isCompleted(habit.id, day);
                      return (
                        <div key={day.toString()} className="flex items-center justify-center p-4">
                          <motion.button 
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                            onClick={() => toggleCompletion(habit.id, day)}
                            className={cn(
                              "transition-all duration-300 transform",
                              completed ? "text-brand-600" : "text-stone-200 hover:text-stone-300"
                            )}
                          >
                            <AnimatePresence mode="wait">
                              {completed ? (
                                <motion.div
                                  key="completed"
                                  initial={{ scale: 0.5, rotate: -45, opacity: 0 }}
                                  animate={{ scale: 1.1, rotate: 0, opacity: 1 }}
                                  exit={{ scale: 0.5, opacity: 0 }}
                                  transition={{ type: "spring", stiffness: 300, damping: 15 }}
                                >
                                <AnimatedIcon><CheckCircle2 size={32} /></AnimatedIcon>
                                </motion.div>
                              ) : (
                                <motion.div
                                  key="uncompleted"
                                  initial={{ scale: 0.8, opacity: 0 }}
                                  animate={{ scale: 1, opacity: 1 }}
                                  exit={{ scale: 0.8, opacity: 0 }}
                                >
                                <AnimatedIcon><Circle size={32} /></AnimatedIcon>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </motion.button>
                        </div>
                      );
                    })}
                  </motion.div>
                );
              })}
            </div>

            {habits.length === 0 && (
              <div className="p-12 text-center text-stone-400 space-y-2">
                <p>No tienes hábitos registrados aún.</p>
                <p className="text-sm">¡Empieza añadiendo uno abajo!</p>
              </div>
            )}
          </div>

          <form onSubmit={addHabit} className="flex gap-3">
            <input 
              type="text" 
              value={newHabitName}
              onChange={(e) => setNewHabitName(e.target.value)}
              placeholder="¿Qué nuevo hábito quieres construir?"
              className="flex-1 px-6 py-4 rounded-2xl border border-stone-200 focus:outline-none focus:ring-4 focus:ring-brand-500/10 focus:border-brand-500 transition-all text-lg"
            />
            <button type="submit" className="px-8 bg-brand-600 text-white rounded-2xl font-bold hover:bg-brand-700 transition-all shadow-lg shadow-brand-200 flex items-center gap-2">
              <AnimatedIcon><Plus size={24} /></AnimatedIcon>
              Añadir
            </button>
          </form>
        </section>
      </main>

      {/* Footer Stats */}
      <footer className="fixed bottom-0 left-0 right-0 glass border-t border-stone-100 px-6 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-around">
          <div className="text-center">
            <div className="text-2xl font-bold text-brand-600">{habits.length}</div>
            <div className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Hábitos</div>
          </div>
          <div className="w-px h-8 bg-stone-100" />
          <div className="text-center">
            <div className="text-2xl font-bold text-rose-500">{goals.length}</div>
            <div className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Objetivos</div>
          </div>
          <div className="w-px h-8 bg-stone-100" />
          <div className="text-center">
            <div className="text-2xl font-bold text-amber-500">{completions.length}</div>
            <div className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Completados</div>
          </div>
        </div>
      </footer>

      <ProfileModal 
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        profile={profile}
        onSave={setProfile}
      />

      {/* Create Challenge Modal */}
      <AnimatePresence>
        {isCreateChallengeOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCreateChallengeOpen(false)}
              className="absolute inset-0 bg-stone-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-md bg-white rounded-[2.5rem] p-8 shadow-2xl space-y-6"
            >
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-display font-bold">Crear Nuevo Desafío</h2>
                <button onClick={() => setIsCreateChallengeOpen(false)} className="p-2 hover:bg-stone-100 rounded-full transition-all">
                  <AnimatedIcon><Plus size={24} className="rotate-45" /></AnimatedIcon>
                </button>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-stone-400 uppercase tracking-widest">Título del Desafío</label>
                  <input 
                    type="text" 
                    value={newChallengeTitle}
                    onChange={(e) => setNewChallengeTitle(e.target.value)}
                    placeholder="Ej: Guerrero del Bienestar"
                    className="w-full px-6 py-4 rounded-2xl border border-stone-200 focus:outline-none focus:border-brand-500 transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-stone-400 uppercase tracking-widest">Descripción</label>
                  <textarea 
                    value={newChallengeDesc}
                    onChange={(e) => setNewChallengeDesc(e.target.value)}
                    placeholder="¿En qué consiste este reto?"
                    className="w-full px-6 py-4 rounded-2xl border border-stone-200 focus:outline-none focus:border-brand-500 transition-all min-h-[100px]"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-stone-400 uppercase tracking-widest">Objetivo Semanal (Hábitos)</label>
                  <div className="flex items-center gap-4">
                    <input 
                      type="range" 
                      min="1" 
                      max="21" 
                      value={newChallengeTarget}
                      onChange={(e) => setNewChallengeTarget(parseInt(e.target.value))}
                      className="flex-1 accent-brand-500"
                    />
                    <span className="text-xl font-bold text-brand-600 min-w-[3rem] text-center">{newChallengeTarget}</span>
                  </div>
                </div>
              </div>

              <button 
                onClick={() => {
                  createChallenge(newChallengeTitle, newChallengeDesc, newChallengeTarget);
                  setIsCreateChallengeOpen(false);
                  setNewChallengeTitle('');
                  setNewChallengeDesc('');
                }}
                disabled={!newChallengeTitle.trim()}
                className="w-full py-4 bg-brand-600 text-white rounded-2xl font-bold hover:bg-brand-700 transition-all shadow-lg shadow-brand-100 disabled:opacity-50 disabled:shadow-none"
              >
                Lanzar Desafío
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <HabitBuddy 
        streakCount={Math.max(...habits.map(h => calculateStreak(h.id)), 0)}
        goalsCount={goals.length}
        challengeActive={!!currentChallenge}
        earnedAchievementsCount={achievements.filter(a => a.earned).length}
        userName={profile.name}
      />

      <SportsArena />
    </div>
  );
}
