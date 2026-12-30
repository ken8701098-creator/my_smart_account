import React from 'react';
import { X, Check } from 'lucide-react';
import { ThemeColor, ThemeOption } from '../types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  currentTheme: ThemeColor;
  onSelectTheme: (theme: ThemeColor) => void;
}

export const THEMES: ThemeOption[] = [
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
    <div className="fixed inset-0 bg-black/50 z-[70] flex items-center justify-center backdrop-blur-sm p-6">
      <div className="bg-surface w-full max-w-sm max-h-full overflow-y-auto rounded-2xl p-5 shadow-2xl transition-colors border border-gray-100">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            <span className="w-2 h-6 rounded-full bg-primary"></span>
            風格切換
          </h3>
          <button onClick={onClose} aria-label="關閉" className="p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors text-gray-500">
            <X size={20} />
          </button>
        </div>
        
        <p className="text-gray-500 text-sm mb-6">
          選擇一種日式傳統色調作為應用程式的主題。
        </p>

        <div className="grid grid-cols-2 gap-3">
          {THEMES.map((theme) => (
            <button
              key={theme.id}
              onClick={() => onSelectTheme(theme.id)}
              className={`relative flex items-center gap-2 p-2.5 rounded-xl border-2 transition-all ${
                currentTheme === theme.id 
                  ? 'border-primary bg-primary/5 shadow-md' 
                  : 'border-transparent bg-gray-50 hover:bg-gray-100'
              }`}
            >
              <div 
                className="w-10 h-10 flex-shrink-0 rounded-full shadow-sm flex items-center justify-center text-white"
                style={{ backgroundColor: theme.color }}
              >
                {currentTheme === theme.id && <Check size={16} strokeWidth={3} />}
              </div>
              <div className="text-left">
                <p className="font-bold text-gray-800 text-lg leading-none mb-1">{theme.name}</p>
                <p className="text-xs text-gray-500 font-medium">{theme.description}</p>
              </div>
            </button>
          ))}
        </div>

        <button
          onClick={onClose}
          className="w-full mt-8 py-3 bg-deep text-white rounded-xl font-bold shadow-lg shadow-primary/30 hover:shadow-primary/40 active:scale-98 transition-all"
        >
          完成
        </button>
      </div>
    </div>
  );
};

export default ThemeModal;
