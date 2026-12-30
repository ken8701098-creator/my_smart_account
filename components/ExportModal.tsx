import React, { useState } from 'react';
import { X, FileDown, Check, Calendar, ChevronDown } from 'lucide-react';
import { FavoriteItem, Transaction, RecurringTransaction } from '../types';
import { toDateKey, toMonthKey } from '../utils/date';
import { buildCSV } from '../utils/csv';

interface Props {
  onClose: () => void;
  transactions: Transaction[];
  recurringRules: RecurringTransaction[];
  items: FavoriteItem[];
  onBackup: () => void;
  initialDate: Date;
  onSuccess: (message: string) => void;
}

const ExportModal: React.FC<Props> = ({ onClose, transactions, recurringRules, items, onBackup, initialDate, onSuccess }) => {
  const [exportType, setExportType] = useState<'ALL' | 'MONTH'>('ALL');
  const [selectedYear, setSelectedYear] = useState(initialDate.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(initialDate.getMonth() + 1);

  const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i);
  const months = Array.from({ length: 12 }, (_, i) => i + 1);

  const handleExport = () => {
    let filteredTransactions = [...transactions];
    let fileName = `智能記帳_資料備份_${toDateKey(new Date())}`;

    if (exportType === 'MONTH') {
      const monthKey = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}`;
      filteredTransactions = transactions.filter(t => toMonthKey(t.date) === monthKey);
      fileName = `智能記帳_${selectedYear}年${selectedMonth}月_備份`;
    }
    filteredTransactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    // 規則與常用項目一律包含在內，方便換手機時還原
    const csvContent = buildCSV(filteredTransactions, recurringRules, items);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `${fileName}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    
    if (exportType === 'ALL') onBackup();
    onSuccess(`匯出成功！包含 ${filteredTransactions.length} 筆交易與 ${recurringRules.length} 條規則。`);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-[80] flex items-center justify-center backdrop-blur-sm p-4">
      <div className="bg-surface w-full max-w-sm max-h-full rounded-3xl p-5 shadow-2xl border-4 border-gray-800 relative overflow-x-hidden overflow-y-auto">
        
        <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-bl-full -z-0"></div>

        <div className="relative z-10 flex justify-between items-center mb-6">
          <h3 className="text-2xl font-black text-gray-800 flex items-center gap-2 transform -rotate-1">
             <FileDown className="text-deep" size={32} strokeWidth={3} />
             資料匯出
          </h3>
          <button onClick={onClose} aria-label="關閉" className="p-2 bg-gray-100 border-2 border-gray-800 rounded-full hover:bg-gray-200 transition-colors text-gray-500 active:translate-y-0.5">
            <X size={24} strokeWidth={3} />
          </button>
        </div>

        <div className="space-y-6 relative z-10">
          <div className="flex gap-3 bg-gray-200/50 p-1.5 rounded-2xl border-2 border-gray-800">
             <button 
               onClick={() => setExportType('MONTH')}
               className={`flex-1 py-3 rounded-xl font-black text-lg transition-all ${exportType === 'MONTH' ? 'bg-white text-deep border-2 border-gray-800 shadow-sketch' : 'text-gray-500'}`}
             >
               指定月份
             </button>
             <button 
               onClick={() => setExportType('ALL')}
               className={`flex-1 py-3 rounded-xl font-black text-lg transition-all ${exportType === 'ALL' ? 'bg-white text-deep border-2 border-gray-800 shadow-sketch' : 'text-gray-500'}`}
             >
               全部資料
             </button>
          </div>

          {exportType === 'MONTH' && (
            <div className="bg-white p-4 rounded-2xl border-2 border-gray-800 shadow-sketch">
                <label className="block text-lg font-black text-gray-700 mb-4 ml-1 flex items-center gap-2">
                    <Calendar size={20} className="text-deep" />
                    選擇月份範圍
                </label>
                <div className="flex flex-wrap gap-2 items-center">
                    <div className="relative flex-auto">
                      <select 
                        value={selectedYear}
                        onChange={(e) => setSelectedYear(Number(e.target.value))}
                        className="w-full pl-3 pr-8 py-3 rounded-xl border-2 border-gray-800 bg-primary/5 font-black text-lg text-gray-900 outline-none focus:bg-primary/10 transition-colors appearance-none"
                      >
                        {years.map(y => <option key={y} value={y}>{y}年</option>)}
                      </select>
                      <ChevronDown size={20} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-800 pointer-events-none" strokeWidth={3} />
                    </div>
                    <div className="relative flex-auto">
                      <select 
                        value={selectedMonth}
                        onChange={(e) => setSelectedMonth(Number(e.target.value))}
                        className="w-full pl-3 pr-8 py-3 rounded-xl border-2 border-gray-800 bg-primary/5 font-black text-lg text-gray-900 outline-none focus:bg-primary/10 transition-colors appearance-none"
                      >
                        {months.map(m => <option key={m} value={m}>{m}月</option>)}
                      </select>
                      <ChevronDown size={20} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-800 pointer-events-none" strokeWidth={3} />
                    </div>
                </div>
            </div>
          )}

          <div className="bg-amber-50 p-4 rounded-2xl border-2 border-dashed border-amber-200">
            <p className="text-sm text-amber-800 font-bold leading-relaxed">
              📌 注意：匯出檔案包含「自動記帳規則」和「常用項目」，方便在新手機直接繼續使用。
            </p>
          </div>

          <button
            onClick={handleExport}
            className="w-full py-5 bg-deep border-2 border-gray-800 text-white rounded-xl font-black text-xl flex items-center justify-center gap-2 hover:shadow-sketch-bold hover:-translate-y-1 active:scale-98 active:translate-y-0 active:shadow-none transition-all"
          >
            <Check size={28} strokeWidth={4} />
            開始匯出備份
          </button>
        </div>
      </div>
    </div>
  );
};

export default ExportModal;
