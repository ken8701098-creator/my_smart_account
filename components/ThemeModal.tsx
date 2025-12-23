import React from 'react';
import { X, Check } from 'lucide-react';
import { ThemeColor, ThemeOption } from '../types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  currentTheme: ThemeColor;
  onSelectTheme: (theme: ThemeColor) => void;
}

const THEMES: ThemeOption[] = [
  { id: 'sakura', name: '櫻', color: '#F06292', description: 'Sakura' },
  { id: 'matcha', name: '抹茶', color: '#6B8E23', description: 'Matcha' },
  { id: 'sora', name: '空', color: '#5D9CEC', description: 'Sora' },
  { id: 'akane', name: '茜', color: '#E96D4D', description: 'Akane' },
  { id: 'fuji', name: '藤', color: '#9B72AA', description: 'Fuji' },
  { id: 'kuro', name: '玄', color: '#4A5568', description: 'Kuro' },
];

const ThemeModal: React.FC<Props> = ({ isOpen, onClose, currentTheme, onSelectTheme }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-[70] flex items-center justify-center backdrop-blur-sm animate-in fade-in duration-200 p-6">
      <div className="bg-surface w-full max-w-sm rounded-2xl p-6 shadow-2xl scale-100 animate-in zoom-in-95 duration-200 transition-colors border border-gray-100 dark:border-gray-700">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
            <span className="w-2 h-6 rounded-full bg-primary"></span>
            風格切換
          </h3>
          <button onClick={onClose} className="p-2 bg-gray-100 dark:bg-gray-700 rounded-full hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors text-gray-500 dark:text-gray-400">
            <X size={20} />
          </button>
        </div>
        
        <p className="text-gray-500 dark:text-gray-400 text-sm mb-6">
          選擇一種日式傳統色調作為應用程式的主題。
        </p>

        <div className="grid grid-cols-2 gap-4">
          {THEMES.map((theme) => (
            <button
              key={theme.id}
              onClick={() => onSelectTheme(theme.id)}
              className={`relative flex items-center gap-3 p-3 rounded-xl border-2 transition-all duration-200 ${
                currentTheme === theme.id 
                  ? 'border-primary bg-primary/5 shadow-md' 
                  : 'border-transparent bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700'
              }`}
            >
              <div 
                className="w-10 h-10 rounded-full shadow-sm flex items-center justify-center text-white"
                style={{ backgroundColor: theme.color }}
              >
                {currentTheme === theme.id && <Check size={16} strokeWidth={3} />}
              </div>
              <div className="text-left">
                <p className="font-bold text-gray-800 dark:text-gray-200 text-lg leading-none mb-1">{theme.name}</p>
                <p className="text-xs text-gray-400 uppercase tracking-wider font-medium">{theme.description}</p>
              </div>
            </button>
          ))}
        </div>

        <button
          onClick={onClose}
          className="w-full mt-8 py-3 bg-primary text-white rounded-xl font-bold shadow-lg shadow-primary/30 hover:shadow-primary/40 active:scale-98 transition-all"
        >
          完成
        </button>
      </div>
    </div>
  );
};

export default ThemeModal;