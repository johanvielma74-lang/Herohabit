import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Footprints, 
  Dribbble, 
  Trophy, 
  Plus, 
  X, 
  Timer, 
  Zap, 
  TrendingUp,
  ChevronRight,
  Activity,
  Map as MapIcon,
  Navigation,
  StopCircle,
  Play
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { MapContainer, TileLayer, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';

interface SportsSession {
  id: string;
  type: 'running' | 'soccer' | 'basketball' | 'other';
  duration: number; // minutes
  date: string;
  intensity: 'low' | 'medium' | 'high';
  distance?: number; // km
  steps?: number;
  route?: [number, number][];
}

const AnimatedIcon = ({ children, className }: { children: React.ReactNode, className?: string }) => (
  <motion.div
    whileHover={{ scale: 1.2, rotate: 5 }}
    whileTap={{ scale: 0.9 }}
    className={className}
  >
    {children}
  </motion.div>
);

export const SportsArena: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [sessions, setSessions] = useState<SportsSession[]>([]);
  const [isLogging, setIsLogging] = useState(false);
  const [selectedSport, setSelectedSport] = useState<'running' | 'soccer' | 'basketball' | 'other'>('running');
  const [selectedIntensity, setSelectedIntensity] = useState<'low' | 'medium' | 'high'>('medium');
  const [duration, setDuration] = useState(30);
  const [distance, setDistance] = useState(5);
  const [steps, setSteps] = useState(5000);
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  // Route recording state
  const [isRecordingRoute, setIsRecordingRoute] = useState(false);
  const [currentRoute, setCurrentRoute] = useState<[number, number][]>([]);
  const [viewingSession, setViewingSession] = useState<SportsSession | null>(null);
  const watchId = useRef<number | null>(null);

  // Auto-center map component
  const RecenterMap = ({ coords }: { coords: [number, number][] }) => {
    const map = useMap();
    useEffect(() => {
      if (coords.length > 0) {
        const bounds = L.latLngBounds(coords);
        map.fitBounds(bounds, { padding: [20, 20] });
      }
    }, [coords, map]);
    return null;
  };

  const startRecording = () => {
    if (!navigator.geolocation) {
      alert("La geolocalización no es soportada por tu navegador.");
      return;
    }

    setIsRecordingRoute(true);
    setCurrentRoute([]);
    
    watchId.current = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setCurrentRoute(prev => [...prev, [latitude, longitude]]);
      },
      (error) => {
        console.error("Error de geolocalización:", error);
      },
      { enableHighAccuracy: true }
    );
  };

  const stopRecording = () => {
    if (watchId.current !== null) {
      navigator.geolocation.clearWatch(watchId.current);
      watchId.current = null;
    }
    setIsRecordingRoute(false);
  };

  // Load sessions from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('sports_sessions');
    if (saved) {
      setSessions(JSON.parse(saved));
    }
  }, []);

  // Save sessions to localStorage
  useEffect(() => {
    localStorage.setItem('sports_sessions', JSON.stringify(sessions));
  }, [sessions]);

  const logSession = () => {
    const newErrors: Record<string, string> = {};

    if (duration <= 0) {
      newErrors.duration = "La duración debe ser mayor a 0.";
    } else if (!Number.isInteger(duration)) {
      newErrors.duration = "La duración debe ser un número entero.";
    }

    if (selectedSport === 'running') {
      if (distance <= 0) {
        newErrors.distance = "La distancia debe ser mayor a 0.";
      }
      if (steps <= 0) {
        newErrors.steps = "Los pasos deben ser mayores a 0.";
      } else if (!Number.isInteger(steps)) {
        newErrors.steps = "Los pasos deben ser un número entero.";
      }
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});
    const newSession: SportsSession = {
      id: Math.random().toString(36).substr(2, 9),
      type: selectedSport,
      duration,
      date: new Date().toISOString(),
      intensity: selectedIntensity,
      distance: selectedSport === 'running' ? distance : undefined,
      steps: selectedSport === 'running' ? steps : undefined,
      route: selectedSport === 'running' && currentRoute.length > 0 ? currentRoute : undefined
    };

    setSessions([newSession, ...sessions]);
    setIsLogging(false);
    setCurrentRoute([]);
    stopRecording();
    
    // Celebration
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { x: 0.1, y: 0.8 },
      colors: ['#10b981', '#3b82f6', '#f59e0b']
    });
  };

  const calculateXP = (duration: number, intensity?: 'low' | 'medium' | 'high') => {
    const safeIntensity = intensity || 'medium';
    const multiplier = safeIntensity === 'high' ? 1.5 : safeIntensity === 'medium' ? 1 : 0.5;
    return Math.floor(duration * multiplier);
  };

  const totalMinutes = sessions.reduce((acc, s) => acc + s.duration, 0);
  const totalXP = sessions.reduce((acc, s) => acc + calculateXP(s.duration, s.intensity), 0);
  const level = Math.floor(totalXP / 100) + 1;
  const progressToNextLevel = totalXP % 100;

  const sportIcons = {
    running: <AnimatedIcon><Footprints size={20} /></AnimatedIcon>,
    soccer: <AnimatedIcon><Activity size={20} /></AnimatedIcon>,
    basketball: <AnimatedIcon><Dribbble size={20} /></AnimatedIcon>,
    other: <AnimatedIcon><Zap size={20} /></AnimatedIcon>
  };

  const sportNames = {
    running: 'Running',
    soccer: 'Fútbol',
    basketball: 'Baloncesto',
    other: 'Otro Deporte'
  };

  return (
    <div className="fixed bottom-24 left-6 z-50">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20, x: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0, x: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20, x: -20 }}
            className="absolute bottom-20 left-0 w-80 bg-white rounded-[2.5rem] shadow-2xl border border-stone-100 overflow-hidden"
          >
            {/* Header */}
            <div className="bg-stone-900 p-6 text-white">
              <div className="flex justify-between items-center mb-4">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-emerald-500 rounded-xl">
                    <AnimatedIcon><Trophy size={20} /></AnimatedIcon>
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-lg">Arena Deportiva</h3>
                    <p className="text-[10px] uppercase tracking-widest text-stone-400 font-bold">Nivel {level} Atleta</p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsOpen(false)}
                  className="p-2 hover:bg-white/10 rounded-full transition-colors"
                >
                  <AnimatedIcon><X size={20} /></AnimatedIcon>
                </button>
              </div>

              {/* Level Progress */}
              <div className="space-y-3">
                <div className="flex justify-between items-end">
                  <div className="space-y-1">
                    <p className="text-[10px] uppercase tracking-widest text-stone-400 font-bold">Progreso de Nivel</p>
                    <div className="flex items-center gap-2">
                      <span className="text-2xl font-display font-black text-emerald-400">{progressToNextLevel}</span>
                      <span className="text-xs text-stone-500 font-bold">/ 100 XP</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] uppercase tracking-widest text-stone-400 font-bold">Total</p>
                    <p className="text-xs font-bold text-stone-200">{totalXP} XP</p>
                  </div>
                </div>
                <div className="h-3 bg-white/5 rounded-full p-0.5 border border-white/10">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${progressToNextLevel}%` }}
                    className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 rounded-full shadow-[0_0_15px_rgba(16,185,129,0.4)] relative"
                  >
                    <div className="absolute inset-0 bg-[linear-gradient(45deg,rgba(255,255,255,0.2)_25%,transparent_25%,transparent_50%,rgba(255,255,255,0.2)_50%,rgba(255,255,255,0.2)_75%,transparent_75%,transparent)] bg-[length:10px_10px] animate-[shimmer_2s_linear_infinite]" />
                  </motion.div>
                </div>
              </div>
            </div>

            {/* Content */}
            <div className="p-6 max-h-[400px] overflow-y-auto custom-scrollbar">
              {!isLogging ? (
                <div className="space-y-6">
                  <button 
                    onClick={() => setIsLogging(true)}
                    className="w-full py-4 bg-emerald-50 text-emerald-600 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-emerald-100 transition-all border-2 border-dashed border-emerald-200"
                  >
                    <AnimatedIcon><Plus size={20} /></AnimatedIcon>
                    Registrar Actividad
                  </button>

                  <div className="space-y-4">
                    <h4 className="text-xs font-bold text-stone-400 uppercase tracking-widest">Actividad Reciente</h4>
                    {sessions.length === 0 ? (
                      <div className="text-center py-8 space-y-2">
                        <AnimatedIcon><Activity className="mx-auto text-stone-200" size={40} /></AnimatedIcon>
                        <p className="text-sm text-stone-400 font-medium">Aún no has sudado hoy...</p>
                      </div>
                    ) : (
                      sessions.slice(0, 5).map((session) => (
                        <div key={session.id} className="flex items-center justify-between p-4 bg-stone-50 rounded-2xl border border-stone-100">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-white rounded-xl shadow-sm text-emerald-500">
                              {sportIcons[session.type]}
                            </div>
                            <div className="cursor-pointer" onClick={() => session.route && setViewingSession(session)}>
                              <p className="text-sm font-bold text-stone-800 flex items-center gap-1">
                                {sportNames[session.type]}
                                {session.route && <MapIcon size={12} className="text-blue-500" />}
                              </p>
                              <p className="text-[10px] text-stone-400 font-medium">
                                {new Date(session.date).toLocaleDateString()}
                                {session.type === 'running' && session.distance && ` • ${session.distance} km`}
                                {session.type === 'running' && session.steps && ` • ${session.steps.toLocaleString()} pasos`}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-bold text-emerald-600">{session.duration} min</p>
                            <div className="flex items-center gap-1 justify-end">
                              <AnimatedIcon><Zap size={10} className="text-amber-500" /></AnimatedIcon>
                              <span className="text-[10px] font-bold text-stone-400">+{calculateXP(session.duration, session.intensity)} XP</span>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="flex items-center gap-2 mb-2">
                    <button 
                      onClick={() => setIsLogging(false)}
                      className="p-1 hover:bg-stone-100 rounded-lg transition-all"
                    >
                      <AnimatedIcon><Plus size={20} className="rotate-45" /></AnimatedIcon>
                    </button>
                    <h4 className="font-bold text-stone-800">Nueva Sesión</h4>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    {(['running', 'soccer', 'basketball', 'other'] as const).map((sport) => (
                      <button
                        key={sport}
                        onClick={() => setSelectedSport(sport)}
                        className={`p-4 rounded-2xl border-2 transition-all flex flex-col items-center gap-2 ${
                          selectedSport === sport 
                            ? 'border-emerald-500 bg-emerald-50 text-emerald-600' 
                            : 'border-stone-100 bg-white text-stone-400 hover:border-stone-200'
                        }`}
                      >
                        {sportIcons[sport]}
                        <span className="text-xs font-bold">{sportNames[sport]}</span>
                      </button>
                    ))}
                  </div>

                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <label className="text-xs font-bold text-stone-400 uppercase tracking-widest">Intensidad</label>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                        selectedIntensity === 'high' ? 'bg-rose-100 text-rose-600' :
                        selectedIntensity === 'medium' ? 'bg-amber-100 text-amber-600' :
                        'bg-blue-100 text-blue-600'
                      }`}>
                        {selectedIntensity === 'high' ? 'Alta' : selectedIntensity === 'medium' ? 'Media' : 'Baja'}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      {(['low', 'medium', 'high'] as const).map((intensity) => (
                        <button
                          key={intensity}
                          onClick={() => setSelectedIntensity(intensity)}
                          className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all border-2 ${
                            selectedIntensity === intensity
                              ? intensity === 'high' ? 'border-rose-500 bg-rose-50 text-rose-600' :
                                intensity === 'medium' ? 'border-amber-500 bg-amber-50 text-amber-600' :
                                'border-blue-500 bg-blue-50 text-blue-600'
                              : 'border-stone-100 bg-white text-stone-400 hover:border-stone-200'
                          }`}
                        >
                          {intensity === 'high' ? 'Alta' : intensity === 'medium' ? 'Media' : 'Baja'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <label className="text-xs font-bold text-stone-400 uppercase tracking-widest">Duración (min)</label>
                      <span className="text-lg font-bold text-emerald-600">{duration}</span>
                    </div>
                    <div className="flex gap-4 items-center">
                      <input 
                        type="range" 
                        min="5" 
                        max="180" 
                        step="5"
                        value={duration}
                        onChange={(e) => {
                          const val = parseInt(e.target.value);
                          setDuration(val);
                          if (val > 0) setErrors(prev => ({ ...prev, duration: '' }));
                        }}
                        className="flex-1 accent-emerald-500"
                      />
                      <input 
                        type="number"
                        min="1"
                        value={duration}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value);
                          setDuration(val);
                          if (val > 0 && Number.isInteger(val)) {
                            setErrors(prev => ({ ...prev, duration: '' }));
                          } else if (val <= 0) {
                            setErrors(prev => ({ ...prev, duration: 'Debe ser mayor a 0' }));
                          } else if (!Number.isInteger(val)) {
                            setErrors(prev => ({ ...prev, duration: 'Debe ser entero' }));
                          }
                        }}
                        className={`w-20 p-2 bg-stone-50 border rounded-xl text-center font-bold text-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500 ${errors.duration ? 'border-rose-500' : 'border-stone-100'}`}
                      />
                    </div>
                    {errors.duration && <p className="text-[10px] text-rose-500 font-bold mt-1">{errors.duration}</p>}
                  </div>

                  {selectedSport === 'running' && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="space-y-4 pt-2 border-t border-stone-100"
                    >
                      <div className="bg-stone-50 p-4 rounded-2xl border border-stone-100">
                        <div className="flex justify-between items-center mb-3">
                          <div className="flex items-center gap-2">
                            <Navigation size={16} className="text-blue-500" />
                            <span className="text-xs font-bold text-stone-600 uppercase tracking-widest">Grabar Ruta</span>
                          </div>
                          {isRecordingRoute ? (
                            <span className="flex items-center gap-1 text-[10px] font-bold text-rose-500 animate-pulse">
                              <div className="w-1.5 h-1.5 bg-rose-500 rounded-full" />
                              GRABANDO
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Inactivo</span>
                          )}
                        </div>

                        {isRecordingRoute && currentRoute.length > 0 && (
                          <div className="h-32 w-full rounded-xl overflow-hidden mb-3 border border-stone-200">
                            <MapContainer 
                              center={currentRoute[currentRoute.length - 1]} 
                              zoom={15} 
                              style={{ height: '100%', width: '100%' }}
                              zoomControl={false}
                            >
                              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                              <Polyline positions={currentRoute} color="#3b82f6" weight={4} />
                              <RecenterMap coords={currentRoute} />
                            </MapContainer>
                          </div>
                        )}

                        <button
                          onClick={isRecordingRoute ? stopRecording : startRecording}
                          className={`w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all ${
                            isRecordingRoute 
                              ? 'bg-rose-50 text-rose-600 hover:bg-rose-100 border-2 border-rose-200' 
                              : 'bg-blue-50 text-blue-600 hover:bg-blue-100 border-2 border-blue-200'
                          }`}
                        >
                          {isRecordingRoute ? (
                            <>
                              <StopCircle size={18} />
                              Detener Grabación
                            </>
                          ) : (
                            <>
                              <Play size={18} />
                              Iniciar Grabación GPS
                            </>
                          )}
                        </button>
                        
                        {currentRoute.length > 0 && !isRecordingRoute && (
                          <p className="text-[10px] text-center mt-2 text-stone-400 font-medium">
                            Ruta grabada: {currentRoute.length} puntos capturados
                          </p>
                        )}
                      </div>

                      <div className="space-y-3">
                        <div className="flex justify-between items-center">
                          <label className="text-xs font-bold text-stone-400 uppercase tracking-widest">Distancia (km)</label>
                          <span className="text-lg font-bold text-blue-600">{distance} km</span>
                        </div>
                        <div className="flex gap-4 items-center">
                          <input 
                            type="range" 
                            min="0.5" 
                            max="42" 
                            step="0.5"
                            value={distance}
                            onChange={(e) => {
                              const val = parseFloat(e.target.value);
                              setDistance(val);
                              if (val > 0) setErrors(prev => ({ ...prev, distance: '' }));
                            }}
                            className="flex-1 accent-blue-500"
                          />
                          <input 
                            type="number"
                            min="0.1"
                            step="0.1"
                            value={distance}
                            onChange={(e) => {
                              const val = parseFloat(e.target.value);
                              setDistance(val);
                              if (val > 0) {
                                setErrors(prev => ({ ...prev, distance: '' }));
                              } else {
                                setErrors(prev => ({ ...prev, distance: 'Debe ser mayor a 0' }));
                              }
                            }}
                            className={`w-20 p-2 bg-stone-50 border rounded-xl text-center font-bold text-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors.distance ? 'border-rose-500' : 'border-stone-100'}`}
                          />
                        </div>
                        {errors.distance && <p className="text-[10px] text-rose-500 font-bold mt-1">{errors.distance}</p>}
                      </div>

                      <div className="space-y-3">
                        <div className="flex justify-between items-center">
                          <label className="text-xs font-bold text-stone-400 uppercase tracking-widest">Pasos</label>
                          <span className="text-lg font-bold text-amber-600">{steps.toLocaleString()}</span>
                        </div>
                        <div className="flex gap-4 items-center">
                          <input 
                            type="range" 
                            min="500" 
                            max="50000" 
                            step="500"
                            value={steps}
                            onChange={(e) => {
                              const val = parseInt(e.target.value);
                              setSteps(val);
                              if (val > 0) setErrors(prev => ({ ...prev, steps: '' }));
                            }}
                            className="flex-1 accent-amber-500"
                          />
                          <input 
                            type="number"
                            min="1"
                            value={steps}
                            onChange={(e) => {
                              const val = parseFloat(e.target.value);
                              setSteps(val);
                              if (val > 0 && Number.isInteger(val)) {
                                setErrors(prev => ({ ...prev, steps: '' }));
                              } else if (val <= 0) {
                                setErrors(prev => ({ ...prev, steps: 'Debe ser mayor a 0' }));
                              } else if (!Number.isInteger(val)) {
                                setErrors(prev => ({ ...prev, steps: 'Debe ser entero' }));
                              }
                            }}
                            className={`w-24 p-2 bg-stone-50 border rounded-xl text-center font-bold text-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-500 ${errors.steps ? 'border-rose-500' : 'border-stone-100'}`}
                          />
                        </div>
                        {errors.steps && <p className="text-[10px] text-rose-500 font-bold mt-1">{errors.steps}</p>}
                      </div>
                    </motion.div>
                  )}

                  <button 
                    onClick={logSession}
                    className="w-full py-4 bg-emerald-600 text-white rounded-2xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100"
                  >
                    Guardar Sesión
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Route Viewer Modal */}
      <AnimatePresence>
        {viewingSession && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center p-6 bg-stone-900/80 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-white w-full max-w-md rounded-[2.5rem] overflow-hidden shadow-2xl"
            >
              <div className="p-6 bg-stone-900 text-white flex justify-between items-center">
                <div>
                  <h3 className="font-display font-bold text-xl">Ruta de Running</h3>
                  <p className="text-xs text-stone-400 font-medium">{new Date(viewingSession.date).toLocaleDateString()}</p>
                </div>
                <button 
                  onClick={() => setViewingSession(null)}
                  className="p-2 hover:bg-white/10 rounded-full transition-colors"
                >
                  <X size={24} />
                </button>
              </div>
              
              <div className="h-80 w-full relative">
                {viewingSession.route && (
                  <MapContainer 
                    center={viewingSession.route[0]} 
                    zoom={15} 
                    style={{ height: '100%', width: '100%' }}
                  >
                    <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                    <Polyline positions={viewingSession.route} color="#3b82f6" weight={5} />
                    <RecenterMap coords={viewingSession.route} />
                  </MapContainer>
                )}
              </div>

              <div className="p-6 grid grid-cols-3 gap-4">
                <div className="text-center">
                  <p className="text-[10px] uppercase tracking-widest text-stone-400 font-bold mb-1">Distancia</p>
                  <p className="text-lg font-bold text-stone-800">{viewingSession.distance} km</p>
                </div>
                <div className="text-center">
                  <p className="text-[10px] uppercase tracking-widest text-stone-400 font-bold mb-1">Tiempo</p>
                  <p className="text-lg font-bold text-stone-800">{viewingSession.duration} min</p>
                </div>
                <div className="text-center">
                  <p className="text-[10px] uppercase tracking-widest text-stone-400 font-bold mb-1">Pasos</p>
                  <p className="text-lg font-bold text-stone-800">{viewingSession.steps?.toLocaleString()}</p>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Trigger */}
      <motion.button
        whileHover={{ scale: 1.1, rotate: -5 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsOpen(!isOpen)}
        className={`w-16 h-16 rounded-2xl flex items-center justify-center text-white shadow-2xl cursor-pointer relative group transition-all duration-500 ${
          isOpen ? 'bg-stone-900' : 'bg-emerald-500 shadow-emerald-200'
        }`}
      >
        <div className="absolute -top-1 -left-1 w-4 h-4 bg-amber-500 rounded-full border-2 border-white animate-pulse" />
        {isOpen ? (
          <AnimatedIcon><X size={32} /></AnimatedIcon>
        ) : (
          <AnimatedIcon><Activity size={32} className="group-hover:animate-bounce" /></AnimatedIcon>
        )}
        
        {/* Decorative elements */}
        <div className="absolute inset-0 flex items-center justify-center gap-1 opacity-20 pointer-events-none">
          <div className="w-1 h-1 bg-white rounded-full" />
          <div className="w-1 h-1 bg-white rounded-full" />
        </div>
      </motion.button>
    </div>
  );
};
