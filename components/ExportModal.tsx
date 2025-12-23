
import React, { useState } from 'react';
import { X, FileDown, Check, Calendar, ArrowRight, ChevronDown } from 'lucide-react';
import { Transaction, TransactionType, RecurringTransaction, RecurringFrequency } from '../types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  transactions: Transaction[];
  recurringRules: RecurringTransaction[];
  initialDate: Date;
  onSuccess: (message: string) => void;
}

const ExportModal: React.FC<Props> = ({ isOpen, onClose, transactions, recurringRules, initialDate, onSuccess }) => {
  const [exportType, setExportType] = useState<'ALL' | 'MONTH'>('MONTH');
  const [selectedYear, setSelectedYear] = useState(initialDate.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(initialDate.getMonth() + 1);

  if (!isOpen) return null;

  const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i);
  const months = Array.from({ length: 12 }, (_, i) => i + 1);

  const handleExport = () => {
    let filteredTransactions = [...transactions];
    let fileName = `智能記帳_資料備份_${new Date().toISOString().split('T')[0]}`;

    if (exportType === 'MONTH') {
      const monthStr = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}`;
      filteredTransactions = transactions.filter(t => t.date.startsWith(monthStr));
      fileName = `智能記帳_${selectedYear}年${selectedMonth}月_備份`;
    }

    // CSV Generation Logic - Unified Header
    // 欄位：數據類型, 日期或頻率, 特定月(每年用), 特定日, 收支, 分類, 金額, 備註
    let csvContent = "\uFEFF"; // UTF-8 BOM
    csvContent += "數據類型,日期或頻率,特定月,特定日,收支,分類,金額,備註\n";

    // 1. Export Transactions
    filteredTransactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    filteredTransactions.forEach(t => {
      const date = new Date(t.date).toLocaleDateString('zh-TW');
      const typeStr = t.type === TransactionType.INCOME ? "收入" : "支出";
      const note = t.note ? `"${t.note.replace(/"/g, '""')}"` : "";
      // 交易行：特定月/日留空
      csvContent += `交易,${date},,,${typeStr},${t.category},${t.amount},${note}\n`;
    });

    // 2. Export Rules (Only for 'ALL' export or if user wants rules regardless)
    // 我們預設「全部期間」匯出時包含規則，或是「指定月份」也包含（以便遷移）
    recurringRules.forEach(r => {
      const freqStr = r.frequency === RecurringFrequency.YEARLY ? "每年" : "每月";
      const typeStr = r.type === TransactionType.INCOME ? "收入" : "支出";
      const month = r.monthOfYear || "";
      const note = r.note ? `"${r.note.replace(/"/g, '""')}"` : "";
      csvContent += `規則,${freqStr},${month},${r.dayOfMonth},${typeStr},${r.category},${r.amount},${note}\n`;
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `${fileName}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    onSuccess(`匯出成功！包含 ${filteredTransactions.length} 筆交易與 ${recurringRules.length} 條規則。`);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-[80] flex items-center justify-center backdrop-blur-sm animate-in fade-in duration-200 p-6">
      <div className="bg-surface w-full max-w-sm rounded-3xl p-6 shadow-2xl border-4 border-gray-800 scale-100 animate-in zoom-in-95 duration-200 relative overflow-hidden">
        
        <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-bl-full -z-0"></div>

        <div className="relative z-10 flex justify-between items-center mb-6">
          <h3 className="text-2xl font-black text-gray-800 flex items-center gap-2 transform -rotate-1">
             <FileDown className="text-primary" size={32} strokeWidth={3} />
             資料匯出
          </h3>
          <button onClick={onClose} className="p-2 bg-gray-100 border-2 border-gray-800 rounded-full hover:bg-gray-200 transition-colors text-gray-500 active:translate-y-0.5">
            <X size={24} strokeWidth={3} />
          </button>
        </div>

        <div className="space-y-6 relative z-10">
          <div className="flex gap-3 bg-gray-200/50 p-1.5 rounded-2xl border-2 border-gray-800">
             <button 
               onClick={() => setExportType('MONTH')}
               className={`flex-1 py-3 rounded-xl font-black text-lg transition-all ${exportType === 'MONTH' ? 'bg-white text-primary border-2 border-gray-800 shadow-sketch' : 'text-gray-500'}`}
             >
               指定月份
             </button>
             <button 
               onClick={() => setExportType('ALL')}
               className={`flex-1 py-3 rounded-xl font-black text-lg transition-all ${exportType === 'ALL' ? 'bg-white text-primary border-2 border-gray-800 shadow-sketch' : 'text-gray-500'}`}
             >
               全部資料
             </button>
          </div>

          {exportType === 'MONTH' && (
            <div className="bg-white p-5 rounded-2xl border-2 border-gray-800 shadow-sketch animate-in slide-in-from-top-2">
                <label className="block text-lg font-black text-gray-700 mb-4 ml-1 flex items-center gap-2">
                    <Calendar size={20} className="text-primary" />
                    選擇月份範圍
                </label>
                <div className="flex gap-3 items-center">
                    <div className="relative flex-1">
                      <select 
                        value={selectedYear}
                        onChange={(e) => setSelectedYear(Number(e.target.value))}
                        className="w-full pl-4 pr-10 py-3 rounded-xl border-2 border-gray-800 bg-primary/5 font-black text-xl text-gray-900 outline-none focus:bg-primary/10 transition-colors appearance-none"
                      >
                        {years.map(y => <option key={y} value={y}>{y}年</option>)}
                      </select>
                      <ChevronDown size={20} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-800 pointer-events-none" strokeWidth={3} />
                    </div>
                    <ArrowRight size={20} className="text-primary flex-shrink-0" strokeWidth={3} />
                    <div className="relative flex-1">
                      <select 
                        value={selectedMonth}
                        onChange={(e) => setSelectedMonth(Number(e.target.value))}
                        className="w-full pl-4 pr-10 py-3 rounded-xl border-2 border-gray-800 bg-primary/5 font-black text-xl text-gray-900 outline-none focus:bg-primary/10 transition-colors appearance-none"
                      >
                        {months.map(m => <option key={m} value={m}>{m}月</option>)}
                      </select>
                      <ChevronDown size={20} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-800 pointer-events-none" strokeWidth={3} />
                    </div>
                </div>
            </div>
          )}

          <div className="bg-amber-50 p-4 rounded-2xl border-2 border-dashed border-amber-200">
            <p className="text-sm text-amber-800 font-bold leading-relaxed">
              📌 注意：匯出檔案包含您的「自動記帳規則」，方便在新手機直接繼續使用。
            </p>
          </div>

          <button
            onClick={handleExport}
            className="w-full py-5 bg-primary border-2 border-gray-800 text-white rounded-xl font-black text-2xl flex items-center justify-center gap-3 hover:shadow-sketch-bold hover:-translate-y-1 active:scale-98 active:translate-y-0 active:shadow-none transition-all"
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
