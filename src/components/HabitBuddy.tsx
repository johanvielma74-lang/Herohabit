import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, MessageCircle, X, Flame, Target, Trophy } from 'lucide-react';

interface HabitBuddyProps {
  streakCount: number;
  goalsCount: number;
  challengeActive: boolean;
  earnedAchievementsCount: number;
  userName?: string;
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

export const HabitBuddy: React.FC<HabitBuddyProps> = ({ streakCount, goalsCount, challengeActive, earnedAchievementsCount, userName = "Héroe" }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [message, setMessage] = useState("");
  const [isGreeting, setIsGreeting] = useState(false);

  const messages = {
    welcome: [
      `¡Hola, ${userName}! ¿Listo para conquistar el día?`,
      "¡Qué alegría verte de nuevo! Vamos a por esos hábitos.",
      "¡Hoy es un gran día para ser increíble!"
    ],
    streak: [
      `¡Esa racha de ${streakCount} días es legendaria! No te detengas.`,
      `¡${streakCount} días seguidos! Estás on fire. 🔥`,
      "Mantén esa llama encendida, ¡lo estás haciendo genial!"
    ],
    goals: [
      `Tienes ${goalsCount} objetivos esperándote. ¡Un paso a la vez!`,
      "Recuerda por qué empezaste. Tus metas están cada vez más cerca.",
      "Enfócate en tus objetivos, ¡tú puedes con todo!"
    ],
    challenge: [
      "¿Ya viste el reto de esta semana? ¡Es tu oportunidad de brillar!",
      "El reto semanal te ayudará a crecer. ¡Atrévete!",
      "¡No olvides tu reto! Pequeños pasos llevan a grandes cambios."
    ],
    achievements: [
      `¡Increíble! Ya has desbloqueado ${earnedAchievementsCount} logros.`,
      "¡Eres un coleccionista de medallas! Sigue así.",
      `¿Viste tus logros? ${earnedAchievementsCount} y sumando. ¡Qué crack!`
    ],
    idle: [
      "¿Sabías que los grandes cambios empiezan con pequeños hábitos?",
      "Tómate un momento para respirar y seguir adelante.",
      "Cada check es una victoria. ¡Celébralo!",
      "¿Has probado la Arena Deportiva hoy? ¡Mueve ese cuerpo!",
      "Un poco de running hoy te hará sentir increíble mañana.",
      "¡El baloncesto y el fútbol son geniales para el corazón!"
    ]
  };

  useEffect(() => {
    // Show buddy after a short delay
    const timer = setTimeout(() => {
      setIsVisible(true);
      pickRandomMessage();
    }, 2000);

    return () => clearTimeout(timer);
  }, []);

  const pickRandomMessage = () => {
    let category: keyof typeof messages = 'idle';
    
    if (earnedAchievementsCount > 0 && Math.random() > 0.7) category = 'achievements';
    else if (streakCount > 3 && Math.random() > 0.5) category = 'streak';
    else if (challengeActive && Math.random() > 0.5) category = 'challenge';
    else if (goalsCount > 0 && Math.random() > 0.7) category = 'goals';
    else if (Math.random() > 0.8) category = 'welcome';

    const options = messages[category];
    setMessage(options[Math.floor(Math.random() * options.length)]);
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, scale: 0.5, y: 50, x: 50 }}
          animate={{ opacity: 1, scale: 1, y: 0, x: 0 }}
          exit={{ opacity: 0, scale: 0.5, y: 50, x: 50 }}
          className="fixed bottom-24 right-6 z-50 flex flex-col items-end gap-2"
        >
          {/* Speech Bubble */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.5 }}
            className="bg-stone-900 text-white p-4 rounded-2xl rounded-br-none shadow-xl max-w-[200px] relative mb-2"
          >
            <button 
              onClick={() => setIsVisible(false)}
              className="absolute -top-2 -right-2 bg-stone-800 text-stone-400 p-1 rounded-full hover:text-white transition-colors"
            >
              <AnimatedIcon><X size={12} /></AnimatedIcon>
            </button>
            <p className="text-xs font-medium leading-relaxed">
              {message}
            </p>
          </motion.div>

          {/* Character */}
          <motion.div
            whileHover={{ scale: 1.1, rotate: 5 }}
            whileTap={{ scale: 0.9 }}
            onClick={pickRandomMessage}
            className="w-16 h-16 bg-brand-600 rounded-2xl flex items-center justify-center text-white shadow-2xl shadow-brand-200 cursor-pointer relative group"
          >
            <div className="absolute -top-1 -right-1 w-4 h-4 bg-amber-500 rounded-full border-2 border-white animate-pulse" />
            <AnimatedIcon><Sparkles size={32} className="group-hover:animate-spin" /></AnimatedIcon>
            
            {/* Eyes */}
            <div className="absolute inset-0 flex items-center justify-center gap-2 mt-[-10px]">
              <div className="w-1.5 h-1.5 bg-white rounded-full animate-bounce" />
              <div className="w-1.5 h-1.5 bg-white rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
