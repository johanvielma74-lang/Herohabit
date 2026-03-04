import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, User, Camera, Check, Palette } from 'lucide-react';

export interface UserProfile {
  name: string;
  avatar: string;
  themeColor: string;
  bio?: string;
}

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: UserProfile;
  onSave: (profile: UserProfile) => void;
}

const AVATARS = [
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Felix',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Aneka',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Buddy',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Caleb',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Daisy',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Eden',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Faith',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Grace',
];

const COLORS = [
  { name: 'Esmeralda', value: '#10b981' },
  { name: 'Índigo', value: '#6366f1' },
  { name: 'Violeta', value: '#8b5cf6' },
  { name: 'Rosa', value: '#ec4899' },
  { name: 'Naranja', value: '#f59e0b' },
  { name: 'Cielo', value: '#0ea5e9' },
  { name: 'Pizarra', value: '#475569' },
];

export const ProfileModal: React.FC<ProfileModalProps> = ({ isOpen, onClose, profile, onSave }) => {
  const [editedProfile, setEditedProfile] = useState<UserProfile>(profile);

  const handleSave = () => {
    onSave(editedProfile);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-stone-900/60 backdrop-blur-sm"
          />
          
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="relative w-full max-w-lg bg-white rounded-[2.5rem] shadow-2xl overflow-hidden"
          >
            <div className="p-8">
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-2xl font-display font-bold text-stone-800 flex items-center gap-3">
                  <User className="text-brand-600" />
                  Tu Perfil de Héroe
                </h2>
                <button 
                  onClick={onClose}
                  className="p-2 hover:bg-stone-100 rounded-full transition-colors"
                >
                  <X size={24} className="text-stone-400" />
                </button>
              </div>

              <div className="space-y-8">
                {/* Avatar Selection */}
                <div className="space-y-4">
                  <label className="text-xs font-bold text-stone-400 uppercase tracking-widest flex items-center gap-2">
                    <Camera size={14} />
                    Elige tu Avatar
                  </label>
                  <div className="grid grid-cols-4 gap-4">
                    {AVATARS.map((avatar) => (
                      <button
                        key={avatar}
                        onClick={() => setEditedProfile({ ...editedProfile, avatar })}
                        className={`relative rounded-2xl overflow-hidden border-4 transition-all ${
                          editedProfile.avatar === avatar 
                            ? 'border-brand-600 scale-105 shadow-lg' 
                            : 'border-transparent hover:border-stone-100'
                        }`}
                      >
                        <img src={avatar} alt="Avatar" className="w-full h-full object-cover" />
                        {editedProfile.avatar === avatar && (
                          <div className="absolute inset-0 bg-brand-600/20 flex items-center justify-center">
                            <Check className="text-white" size={24} />
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Name Input */}
                <div className="space-y-4">
                  <label className="text-xs font-bold text-stone-400 uppercase tracking-widest">
                    Nombre de Héroe
                  </label>
                  <input
                    type="text"
                    value={editedProfile.name}
                    onChange={(e) => setEditedProfile({ ...editedProfile, name: e.target.value })}
                    className="w-full px-6 py-4 rounded-2xl border border-stone-200 focus:outline-none focus:ring-4 focus:ring-brand-500/10 focus:border-brand-500 transition-all text-lg font-medium"
                    placeholder="¿Cómo te llamas?"
                  />
                </div>

                {/* Theme Color */}
                <div className="space-y-4">
                  <label className="text-xs font-bold text-stone-400 uppercase tracking-widest flex items-center gap-2">
                    <Palette size={14} />
                    Color de Identidad
                  </label>
                  <div className="flex flex-wrap gap-3">
                    {COLORS.map((color) => (
                      <button
                        key={color.value}
                        onClick={() => setEditedProfile({ ...editedProfile, themeColor: color.value })}
                        className={`w-10 h-10 rounded-full transition-all flex items-center justify-center ${
                          editedProfile.themeColor === color.value 
                            ? 'ring-4 ring-offset-2 ring-brand-500 scale-110' 
                            : 'hover:scale-105'
                        }`}
                        style={{ backgroundColor: color.value }}
                        title={color.name}
                      >
                        {editedProfile.themeColor === color.value && (
                          <Check size={16} className="text-white" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-10 flex gap-4">
                <button
                  onClick={onClose}
                  className="flex-1 px-6 py-4 rounded-2xl font-bold text-stone-500 hover:bg-stone-50 transition-all"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleSave}
                  className="flex-1 px-6 py-4 bg-brand-600 text-white rounded-2xl font-bold hover:bg-brand-700 transition-all shadow-lg shadow-brand-200"
                >
                  Guardar Cambios
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
