import React, { useRef, useState } from 'react';
import { X, FileUp, AlertCircle, Loader2 } from 'lucide-react';
import { parseCSV, ParsedCSV } from '../utils/csv';

interface Props {
  onClose: () => void;
  onImport: (data: ParsedCSV) => string; // 回傳匯入結果說明
  onSuccess: (message: string) => void;
}

const ImportModal: React.FC<Props> = ({ onClose, onImport, onSuccess }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // 讓同一個檔案可以再選一次
    if (!file) return;

    setIsParsing(true);
    setError(null);
    try {
      const data = parseCSV(await file.text());
      if (data.transactions.length === 0 && data.rules.length === 0) {
        setError('檔案中沒有可以匯入的紀錄，請確認選的是智能記帳匯出的 CSV。');
        return;
      }
      onSuccess(onImport(data));
      onClose();
    } catch (err) {
      console.error('Import failed', err);
      setError('讀取檔案失敗，請重新選擇一次。');
    } finally {
      setIsParsing(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-[90] flex items-center justify-center backdrop-blur-sm p-4">
      <div className="bg-surface w-full max-w-sm max-h-full rounded-3xl p-5 shadow-2xl border-4 border-gray-800 relative overflow-x-hidden overflow-y-auto">
        
        <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-50 rounded-bl-full -z-0"></div>

        <div className="relative z-10 flex justify-between items-center mb-6">
          <h3 className="text-2xl font-black text-gray-800 flex items-center gap-2 transform -rotate-1">
             <FileUp className="text-emerald-500" size={32} strokeWidth={3} />
             資料匯入
          </h3>
          <button onClick={onClose} aria-label="關閉" className="p-2 bg-gray-100 border-2 border-gray-800 rounded-full hover:bg-gray-200 transition-colors text-gray-500 active:translate-y-0.5">
            <X size={24} strokeWidth={3} />
          </button>
        </div>

        <div className="space-y-6 relative z-10">
          <div 
            onClick={() => !isParsing && fileInputRef.current?.click()}
            className={`border-4 border-dashed rounded-3xl p-5 flex flex-col items-center justify-center text-center transition-all cursor-pointer ${
              error ? 'border-red-200 bg-red-50' : 'border-gray-200 bg-gray-50 hover:bg-emerald-50 hover:border-emerald-200'
            }`}
          >
            {isParsing ? (
              <Loader2 size={48} className="text-emerald-500 animate-spin mb-3" />
            ) : (
              <FileUp size={48} className={`${error ? 'text-red-300' : 'text-gray-300'} mb-3`} />
            )}
            
            <p className="text-lg font-black text-gray-700">
              {isParsing ? "正在解析備份..." : "點擊選取備份 CSV"}
            </p>
            <p className="text-sm text-gray-500 mt-1 font-bold">自動還原交易與規則</p>
            
            <input type="file" ref={fileInputRef} onChange={handleFileChange} accept=".csv" className="hidden" />
          </div>

          {error && (
            <div className="flex items-start gap-2 p-3 bg-red-100 text-red-600 rounded-xl border border-red-200">
              <AlertCircle size={20} className="flex-shrink-0 mt-0.5" />
              <p className="text-sm font-bold">{error}</p>
            </div>
          )}

          <div className="bg-amber-50 p-4 rounded-2xl border-2 border-dashed border-amber-200">
            <p className="text-sm text-amber-800 font-bold leading-relaxed">
              💡 貼心提醒：匯入時會自動識別並還原您的「自動記帳規則」，更換手機超輕鬆！
            </p>
          </div>

          <button onClick={onClose} className="w-full py-4 bg-gray-800 text-white rounded-xl font-black text-xl hover:bg-gray-900 transition-all active:scale-95">
            取消
          </button>
        </div>
      </div>
    </div>
  );
};

export default ImportModal;
