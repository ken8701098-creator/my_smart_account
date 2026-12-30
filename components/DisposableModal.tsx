import React from 'react';
import { X, Wallet } from 'lucide-react';
import { getDisposable } from '../utils/recurring';
import Amount from './Amount';

interface Props {
  onClose: () => void;
  month: number;
  summary: ReturnType<typeof getDisposable>;
}

const DisposableModal: React.FC<Props> = ({ onClose, month, summary }) => {
  const rows = [
    { label: '已入帳收入', value: summary.actualIncome, color: 'text-emerald-700' },
    { label: '尚未入帳的固定收入', value: summary.pendingIncome, color: 'text-emerald-700' },
    { label: '當月固定支出', value: -summary.fixedExpense, color: 'text-red-600' }
  ];

  return (
    <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center backdrop-blur-sm p-4">
      <div className="bg-surface w-full max-w-md max-h-full overflow-y-auto rounded-3xl p-5 shadow-2xl border-4 border-gray-800">
        <div className="flex justify-between items-center gap-2 mb-4">
          <h3 className="text-2xl font-black text-gray-800 flex items-center gap-2">
            <Wallet size={26} className="text-deep flex-shrink-0" strokeWidth={2.5} />
            {month}月可運用
          </h3>
          <button onClick={onClose} aria-label="關閉" className="p-2 bg-gray-100 border-2 border-gray-800 rounded-full text-gray-800 active:translate-y-0.5">
            <X size={20} strokeWidth={3} />
          </button>
        </div>

        {rows.map(row => (
          <div key={row.label} className="flex flex-wrap items-baseline justify-between gap-x-3 py-2.5 border-b-2 border-dashed border-gray-200">
            <span className="text-base font-bold text-gray-700">{row.label}</span>
            <Amount value={row.value} className={`ml-auto text-xl ${row.color}`} />
          </div>
        ))}
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 pt-4">
          <span className="text-lg font-black text-gray-800">可運用金額</span>
          <Amount value={summary.disposable} className={`ml-auto text-3xl ${summary.disposable < 0 ? 'text-red-600' : 'text-gray-900'}`} />
        </div>
        <p className="text-sm text-gray-600 font-bold mt-3">固定收入與支出來自「週期」裡設定的規則，不含平常的日常花費。</p>
      </div>
    </div>
  );
};

export default DisposableModal;
