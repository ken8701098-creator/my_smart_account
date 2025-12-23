import React, { useState, useEffect, useMemo } from 'react';
import { X, Check, Calculator, Lightbulb } from 'lucide-react';
import { MonthlyBudget, RecurringTransaction, TransactionType, RecurringFrequency, Transaction } from '../types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  currentBudget: MonthlyBudget;
  onSave: (budget: number) => void;
  recurringRules: RecurringTransaction[];
  transactions: Transaction[];
}

const BudgetModal: React.FC<Props> = ({ isOpen, onClose, currentBudget, onSave, recurringRules, transactions }) => {
  const [amount, setAmount] = useState('');
  
  // Calculate current month for display
  const currentMonth = new Date().getMonth() + 1;

  // Update local state when prop changes or modal opens
  useEffect(() => {
    if (isOpen) {
      setAmount(currentBudget > 0 ? currentBudget.toString() : '');
    }
  }, [isOpen, currentBudget]);

  // Calculate Disposable Income Recommendation
  const budgetRecommendation = useMemo(() => {
    const today = new Date();
    const currentMonthIndex = today.getMonth() + 1; // 1-12
    const currentMonthKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;

    // 1. Calculate Projected Income/Expense from Rules
    let projectedFixedIncome = 0;
    let fixedExpense = 0;

    recurringRules.forEach(rule => {
      // Logic: Include if Monthly OR (Yearly AND occurs this month)
      const isMonthly = !rule.frequency || rule.frequency === RecurringFrequency.MONTHLY;
      const isYearlyHit = rule.frequency === RecurringFrequency.YEARLY && rule.monthOfYear === currentMonthIndex;

      if (isMonthly || isYearlyHit) {
        if (rule.type === TransactionType.INCOME) {
            projectedFixedIncome += rule.amount;
        } else {
            fixedExpense += rule.amount;
        }
      }
    });

    // 2. Calculate Actual Income from Transactions (Realized this month)
    const actualRealizedIncome = transactions
        .filter(t => t.type === TransactionType.INCOME && t.date.startsWith(currentMonthKey))
        .reduce((sum, t) => sum + t.amount, 0);

    // 3. Final Income Reference: Use the SUM of (Projected Rules) AND (Actual Transactions)
    const incomeToUse = projectedFixedIncome + actualRealizedIncome;

    const disposable = incomeToUse - fixedExpense;

    return {
      incomeToUse,
      fixedExpense,
      disposable,
      hasActual: actualRealizedIncome > 0
    };
  }, [recurringRules, transactions, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(Number(amount));
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center backdrop-blur-sm animate-in fade-in duration-200 p-4">
      {/* Modal Container */}
      <div className="bg-surface w-full max-w-md rounded-3xl p-6 shadow-2xl border-4 border-gray-800 scale-100 animate-in zoom-in-95 duration-200 transition-colors relative overflow-hidden">
        
        {/* Background decorative elements */}
        <div className="absolute top-0 right-0 w-24 h-24 bg-primary/10 rounded-bl-full -z-0"></div>

        {/* Header */}
        <div className="relative z-10 flex justify-between items-center mb-6">
           <div className="relative">
             <h3 className="text-2xl font-black text-gray-800 flex items-center gap-2 transform -rotate-2">
               <Calculator size={28} className="text-primary" strokeWidth={2.5} />
               月預算設定
             </h3>
             <div className="absolute -bottom-1 left-0 w-full h-1 bg-primary/40 rounded-full"></div>
          </div>
          <button onClick={onClose} className="p-2 bg-gray-100 border-2 border-gray-800 rounded-full hover:bg-gray-200 transition-colors text-gray-800 active:translate-y-0.5">
            <X size={20} strokeWidth={3} />
          </button>
        </div>

        {/* Disposable Income Reference Card */}
        <div className="relative z-10 mb-6 bg-gray-50 border-2 border-dashed border-gray-300 rounded-2xl p-5">
            <div className="flex items-center gap-2 mb-3">
                <Lightbulb size={20} className="text-amber-500" fill="currentColor" />
                <h4 className="font-black text-gray-800 text-base">預算參考公式</h4>
            </div>
            
            <div className="space-y-2 text-base font-bold pl-1">
                <div className="flex justify-between items-center text-emerald-700">
                    <span className="flex items-center gap-1">
                        當月收入
                        {budgetRecommendation.hasActual && <span className="text-xs bg-emerald-100 px-1.5 py-0.5 rounded text-emerald-800 border border-emerald-200">包含實際入帳</span>}
                    </span>
                    <span>${budgetRecommendation.incomeToUse.toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center text-red-600">
                    <span>- 當月固定支出</span>
                    <span>${budgetRecommendation.fixedExpense.toLocaleString()}</span>
                </div>
                <div className="h-[2px] w-full bg-gray-300 my-1"></div>
                <div className="flex justify-between items-center text-xl text-gray-900 mt-1">
                    <span>= 當月可運用金額</span>
                    <span className="font-black">${budgetRecommendation.disposable.toLocaleString()}</span>
                </div>
            </div>
             <p className="text-xs text-gray-500 mt-3 text-right font-bold">
                *當月收入採用「固定規則」與「實際入帳」總和計算
            </p>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="relative z-10 space-y-6">
          
          <div className="bg-white p-6 rounded-2xl border-2 border-gray-800 shadow-sketch">
            <label className="block text-lg font-bold text-gray-800 mb-3 ml-1">
              {currentMonth}月可花費預算設定
            </label>
            <div className="relative">
              <span className="absolute left-4 top-4 text-gray-400 font-bold text-2xl">$</span>
              <input 
                type="number" 
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
                autoFocus
                className="w-full pl-10 p-4 rounded-xl border-2 border-gray-300 bg-gray-50 text-gray-900 font-black text-4xl focus:bg-white focus:border-gray-800 focus:shadow-sketch outline-none transition-all placeholder:text-gray-200"
              />
            </div>
            <p className="text-base font-bold text-gray-500 mt-3 ml-1">
              ※ 設定為 0 代表不啟用預算控制
            </p>
          </div>

          <button 
            type="submit" 
            className="w-full py-4 bg-primary border-2 border-gray-800 text-white rounded-xl font-black text-xl flex items-center justify-center gap-2 hover:shadow-sketch-bold hover:-translate-y-1 active:scale-98 active:translate-y-0 active:shadow-none transition-all"
          >
            <Check size={24} strokeWidth={4} />
            儲存設定
          </button>
        </form>

      </div>
    </div>
  );
};

export default BudgetModal;