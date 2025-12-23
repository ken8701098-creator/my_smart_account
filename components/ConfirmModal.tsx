import React from 'react';
import { X, AlertTriangle } from 'lucide-react';

interface Props {
  isOpen: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}

const ConfirmModal: React.FC<Props> = ({ isOpen, title, message, onConfirm, onCancel }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center backdrop-blur-sm animate-in fade-in duration-200 p-6">
      <div className="bg-white w-full max-w-sm rounded-3xl p-8 shadow-2xl border-4 border-gray-800 scale-100 animate-in zoom-in-95 duration-200 relative overflow-hidden">
        
        {/* Background decorative elements */}
        <div className="absolute top-0 right-0 w-20 h-20 bg-red-100 rounded-bl-full -z-0"></div>

        {/* Header - Title increased to 2xl */}
        <div className="relative z-10 flex justify-between items-center mb-6">
          <h3 className="text-2xl font-black text-gray-800 flex items-center gap-2">
             <AlertTriangle className="text-red-500" size={28} strokeWidth={3} />
             {title}
          </h3>
          <button onClick={onCancel} className="p-2 bg-gray-100 border-2 border-transparent hover:border-gray-300 rounded-full transition-colors text-gray-500">
            <X size={24} strokeWidth={3} />
          </button>
        </div>
        
        {/* Message Body - Content matches NoticeModal size (xl) and Title > Content */}
        <div className="py-6 relative z-10 border-y-2 border-dashed border-gray-100 my-2">
            <p className="text-red-600 font-black text-xl leading-relaxed text-center drop-shadow-sm">
            {message}
            </p>
        </div>

        {/* Actions - Buttons synced in size and weight */}
        <div className="flex gap-3 mt-6 relative z-10">
          <button
            onClick={onCancel}
            className="flex-1 py-3.5 bg-white border-2 border-gray-300 text-gray-600 rounded-2xl font-black text-lg hover:bg-gray-50 hover:border-gray-400 transition-all active:scale-95"
          >
            取消
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 py-3.5 bg-red-500 border-2 border-gray-900 text-white rounded-2xl font-black text-lg hover:bg-red-600 hover:shadow-sketch active:translate-y-0.5 active:shadow-none transition-all flex items-center justify-center gap-2"
          >
            確認刪除
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmModal;