import React from 'react';
import { X, Info } from 'lucide-react';

interface Props {
  isOpen: boolean;
  message: string;
  onClose: () => void;
}

const NoticeModal: React.FC<Props> = ({ isOpen, message, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 z-[100] flex items-center justify-center backdrop-blur-sm animate-in fade-in duration-200 p-6">
      <div className="bg-white w-full max-w-sm rounded-3xl p-8 shadow-2xl border-4 border-gray-800 scale-100 animate-in zoom-in-95 duration-200 relative overflow-hidden">
        
        {/* Decorative background element */}
        <div className="absolute top-0 right-0 w-20 h-20 bg-blue-50 rounded-bl-full -z-0"></div>

        {/* Header */}
        <div className="relative z-10 flex justify-between items-center mb-6">
          <h3 className="text-2xl font-black text-gray-800 flex items-center gap-2">
             <Info className="text-blue-500" size={28} strokeWidth={3} />
             系統提醒
          </h3>
          <button onClick={onClose} className="p-2 bg-gray-100 border-2 border-transparent hover:border-gray-300 rounded-full transition-colors text-gray-500">
            <X size={24} strokeWidth={3} />
          </button>
        </div>
        
        {/* Message Body - Increased to text-xl as requested */}
        <div className="py-6 relative z-10 border-y-2 border-dashed border-gray-100 my-2">
            <p className="text-gray-900 font-black text-xl leading-relaxed text-center">
                {message}
            </p>
        </div>

        {/* Action */}
        <div className="mt-6 relative z-10">
          <button
            onClick={onClose}
            className="w-full py-4 bg-gray-800 text-white rounded-2xl font-black text-xl hover:bg-gray-900 hover:shadow-sketch active:translate-y-0.5 active:shadow-none transition-all"
          >
            我明白了
          </button>
        </div>
      </div>
    </div>
  );
};

export default NoticeModal;