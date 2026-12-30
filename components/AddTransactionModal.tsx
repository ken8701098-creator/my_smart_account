import React, { useState } from 'react';
import { Category, Transaction, TransactionType } from '../types';
import { X, Check, Calendar } from 'lucide-react';
import { toDateKey } from '../utils/date';

interface Props {
  transaction?: Transaction | null; // 有值時為編輯既有交易
  onSave: (amount: number, type: TransactionType, category: Category, note: string, date: string) => void;
  onClose: () => void;
}

const AddTransactionModal: React.FC<Props> = ({ transaction, onSave, onClose }) => {
  const [amount, setAmount] = useState(transaction ? String(transaction.amount) : '');
  const [type, setType] = useState<TransactionType>(transaction?.type ?? TransactionType.EXPENSE);
  const [category, setCategory] = useState<Category>(transaction?.category ?? Category.FOOD);
  const [note, setNote] = useState(transaction?.note ?? '');
  const [date, setDate] = useState(toDateKey(transaction?.date ?? new Date()));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || Number(amount) <= 0) return;
    onSave(Number(amount), type, category, note, date);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-end sm:items-center justify-center backdrop-blur-sm">
      <div className="bg-surface w-full sm:w-96 max-h-full overflow-y-auto rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl border-t-4 sm:border-4 border-gray-800 duration-300">
        
        {/* Header with decorative tape look */}
        <div className="flex justify-between items-center mb-6">
          <div className="relative">
             <h2 className="text-2xl font-black text-gray-800 transform -rotate-2">
                ✏️ {transaction ? '編輯交易' : '新增交易'}
             </h2>
             <div className="absolute -bottom-1 left-0 w-full h-1 bg-primary/40 rounded-full"></div>
          </div>
          <button onClick={onClose} aria-label="關閉" className="p-2 bg-gray-100 border-2 border-gray-800 rounded-full hover:bg-gray-200 transition-colors active:translate-y-0.5">
            <X size={20} className="text-gray-800" strokeWidth={3} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Type Toggle - Sketch Style */}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setType(TransactionType.EXPENSE)}
              className={`flex-1 py-3 rounded-xl text-lg font-black border-2 transition-all ${
                type === TransactionType.EXPENSE 
                  ? 'bg-red-50 text-red-600 border-gray-800 shadow-sketch transform -translate-y-1' 
                  : 'bg-white text-gray-500 border-dashed border-gray-300 hover:border-gray-400'
              }`}
            >
              支出
            </button>
            <button
              type="button"
              onClick={() => setType(TransactionType.INCOME)}
              className={`flex-1 py-3 rounded-xl text-lg font-black border-2 transition-all ${
                type === TransactionType.INCOME 
                  ? 'bg-emerald-50 text-emerald-600 border-gray-800 shadow-sketch transform -translate-y-1' 
                  : 'bg-white text-gray-500 border-dashed border-gray-300 hover:border-gray-400'
              }`}
            >
              收入
            </button>
          </div>

          {/* Amount */}
          <div>
            <label className="block text-lg font-bold text-gray-800 mb-1.5 ml-1">金額</label>
            <div className="relative">
              <span className="absolute left-4 top-3.5 text-gray-500 text-xl font-bold">$</span>
              <input
                type="number"
                step="any"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full pl-9 pr-4 py-3 bg-gray-50 border-2 border-gray-300 rounded-xl text-3xl font-black text-gray-900 focus:bg-white focus:border-gray-800 focus:shadow-sketch transition-all outline-none placeholder:text-gray-500"
                placeholder="0"
                required
                autoFocus={!transaction}
              />
            </div>
          </div>

          {/* Category */}
          <div>
            <label className="block text-lg font-bold text-gray-800 mb-1.5 ml-1">分類</label>
            <div className="relative">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as Category)}
                className="w-full p-3 bg-gray-50 border-2 border-gray-300 rounded-xl text-xl font-bold text-gray-800 outline-none focus:bg-white focus:border-gray-800 focus:shadow-sketch transition-all appearance-none"
              >
                {Object.values(Category).map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <div className="absolute right-4 top-4 pointer-events-none text-gray-500">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
              </div>
            </div>
          </div>

          {/* Date */}
          <div>
            <label className="block text-lg font-bold text-gray-800 mb-1.5 ml-1">日期</label>
            <div className="relative">
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full p-3 bg-gray-50 border-2 border-gray-300 rounded-xl text-lg font-bold text-gray-800 outline-none focus:bg-white focus:border-gray-800 focus:shadow-sketch transition-all appearance-none"
              />
              <div className="absolute right-4 top-3.5 pointer-events-none text-gray-500">
                <Calendar size={22} strokeWidth={2.5} />
              </div>
            </div>
          </div>

          {/* Note */}
          <div>
            <label className="block text-lg font-bold text-gray-800 mb-1.5 ml-1">備註</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="寫點什麼..."
              className="w-full p-3 bg-gray-50 border-2 border-gray-300 rounded-xl text-gray-800 font-bold outline-none focus:bg-white focus:border-gray-800 focus:shadow-sketch transition-all placeholder:text-gray-500"
            />
          </div>

          <button
            type="submit"
            className="w-full py-4 bg-deep border-2 border-gray-800 text-white rounded-xl font-black text-xl flex items-center justify-center gap-2 hover:shadow-sketch-bold hover:-translate-y-1 active:scale-98 active:translate-y-0 active:shadow-none transition-all mt-6"
          >
            <Check size={24} strokeWidth={4} />
            {transaction ? '儲存修改' : '記下來！'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AddTransactionModal;
