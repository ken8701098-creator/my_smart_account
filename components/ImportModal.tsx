
import React, { useRef, useState } from 'react';
import { X, FileUp, Check, AlertCircle, Loader2 } from 'lucide-react';
import { Transaction, TransactionType, Category, RecurringTransaction, RecurringFrequency } from '../types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onImport: (data: { transactions: Transaction[], rules: RecurringTransaction[] }) => void;
  onSuccess: (message: string) => void;
}

const ImportModal: React.FC<Props> = ({ isOpen, onClose, onImport, onSuccess }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsParsing(true);
    setError(null);

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const result = parseCSV(text);
        
        if (result.transactions.length === 0 && result.rules.length === 0) {
          setError("檔案中沒有有效的交易紀錄或格式不正確。");
          setIsParsing(false);
          return;
        }

        onImport(result);
        onSuccess(`成功匯入 ${result.transactions.length} 筆交易與 ${result.rules.length} 條規則！`);
        onClose();
      } catch (err) {
        setError("解析失敗，請確認檔案格式是否正確。");
      } finally {
        setIsParsing(false);
      }
    };
    reader.readAsText(file);
  };

  const parseCSV = (text: string): { transactions: Transaction[], rules: RecurringTransaction[] } => {
    const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/);
    if (lines.length < 2) return { transactions: [], rules: [] };

    const transactions: Transaction[] = [];
    const rules: RecurringTransaction[] = [];
    
    // 辨識欄位索引 (以備標題順序不同)
    const header = lines[0].split(',').map(h => h.trim());
    const idx = {
      type: header.indexOf('數據類型'),
      dateFreq: header.indexOf('日期或頻率'),
      month: header.indexOf('特定月'),
      day: header.indexOf('特定日'),
      incomeType: header.indexOf('收支'),
      category: header.indexOf('分類'),
      amount: header.indexOf('金額'),
      note: header.indexOf('備註')
    };

    // 容錯檢查舊格式 (如果沒有 '數據類型' 欄位，視為純交易匯入)
    const isLegacy = idx.type === -1;

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      const parts = line.match(/(".*?"|[^,]+)(?=\s*,|\s*$)/g);
      if (!parts) continue;

      const getPart = (index: number) => index !== -1 ? parts[index]?.replace(/^"|"$/g, '').trim() : "";
      
      const dataType = isLegacy ? "交易" : getPart(idx.type);
      const rawDateFreq = getPart(isLegacy ? 0 : idx.dateFreq);
      const rawType = getPart(isLegacy ? 1 : idx.incomeType);
      const rawCategory = getPart(isLegacy ? 2 : idx.category);
      const rawAmount = getPart(isLegacy ? 3 : idx.amount);
      const rawNote = getPart(isLegacy ? 4 : idx.note);

      const type = rawType === '收入' ? TransactionType.INCOME : TransactionType.EXPENSE;
      const category = Object.values(Category).find(c => c === rawCategory) || Category.OTHER;
      const amount = Math.abs(Number(rawAmount)) || 0;

      if (dataType === "交易") {
        // 處理日期
        const dateParts = rawDateFreq.split(/[/|-]/);
        let dateISO: string;
        if (dateParts.length === 3) {
            const d = new Date(Number(dateParts[0]), Number(dateParts[1]) - 1, Number(dateParts[2]), 12, 0, 0);
            dateISO = d.toISOString();
        } else {
            dateISO = new Date().toISOString();
        }

        transactions.push({
          id: `imp-t-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
          amount, type, category, note: rawNote || "", date: dateISO
        });
      } else if (dataType === "規則") {
        const freq = rawDateFreq === "每年" ? RecurringFrequency.YEARLY : RecurringFrequency.MONTHLY;
        const month = Number(getPart(idx.month)) || undefined;
        const day = Number(getPart(idx.day)) || 1;

        rules.push({
          id: `imp-r-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
          amount, type, category, note: rawNote || "",
          frequency: freq, monthOfYear: month, dayOfMonth: day,
          lastProcessedDate: null // 新手機重新開始計算
        });
      }
    }

    return { transactions, rules };
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-[90] flex items-center justify-center backdrop-blur-sm animate-in fade-in duration-200 p-6">
      <div className="bg-surface w-full max-w-sm rounded-3xl p-6 shadow-2xl border-4 border-gray-800 scale-100 animate-in zoom-in-95 duration-200 relative overflow-hidden">
        
        <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-50 rounded-bl-full -z-0"></div>

        <div className="relative z-10 flex justify-between items-center mb-6">
          <h3 className="text-2xl font-black text-gray-800 flex items-center gap-2 transform -rotate-1">
             <FileUp className="text-emerald-500" size={32} strokeWidth={3} />
             資料匯入
          </h3>
          <button onClick={onClose} className="p-2 bg-gray-100 border-2 border-gray-800 rounded-full hover:bg-gray-200 transition-colors text-gray-500 active:translate-y-0.5">
            <X size={24} strokeWidth={3} />
          </button>
        </div>

        <div className="space-y-6 relative z-10">
          <div 
            onClick={() => !isParsing && fileInputRef.current?.click()}
            className={`border-4 border-dashed rounded-3xl p-8 flex flex-col items-center justify-center text-center transition-all cursor-pointer ${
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
            <p className="text-xs text-amber-700 font-bold leading-relaxed">
              💡 貼心提醒：匯入時會自動識別並還原您的「自動扣款規則」，更換手機超輕鬆！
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
