import React from 'react';
import { Transaction, TransactionType, Category } from '../types';
import { Utensils, Bus, ShoppingBag, Film, Home, Zap, DollarSign, TrendingUp, CircleHelp, Trash2, Shield, Landmark } from 'lucide-react';

interface Props {
  transaction: Transaction;
  onDelete: (id: string) => void;
}

const getIcon = (category: Category) => {
  switch (category) {
    case Category.FOOD: return <Utensils size={24} strokeWidth={2.5} />;
    case Category.TRANSPORT: return <Bus size={24} strokeWidth={2.5} />;
    case Category.SHOPPING: return <ShoppingBag size={24} strokeWidth={2.5} />;
    case Category.ENTERTAINMENT: return <Film size={24} strokeWidth={2.5} />;
    case Category.HOUSING: return <Home size={24} strokeWidth={2.5} />;
    case Category.UTILITIES: return <Zap size={24} strokeWidth={2.5} />;
    case Category.INSURANCE: return <Shield size={24} strokeWidth={2.5} />;
    case Category.TAX: return <Landmark size={24} strokeWidth={2.5} />;
    case Category.SALARY: return <DollarSign size={24} strokeWidth={2.5} />;
    case Category.INVESTMENT: return <TrendingUp size={24} strokeWidth={2.5} />;
    default: return <CircleHelp size={24} strokeWidth={2.5} />;
  }
};

const TransactionCard: React.FC<Props> = ({ transaction, onDelete }) => {
  const isExpense = transaction.type === TransactionType.EXPENSE;
  
  // Format date to MM/DD
  const dateObj = new Date(transaction.date);
  const dateStr = `${(dateObj.getMonth() + 1).toString().padStart(2, '0')}/${dateObj.getDate().toString().padStart(2, '0')}`;

  return (
    <div className="group relative bg-surface p-3 sm:p-4 rounded-xl border-2 border-gray-800 shadow-sketch hover:shadow-sketch-lg hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between mb-3 select-none cursor-default">
      
      {/* Left: Icon & Details */}
      <div className="flex items-center gap-3 sm:gap-4 flex-1 overflow-hidden">
        {/* Icon Container - Marker Style */}
        <div className={`w-14 h-14 flex-shrink-0 rounded-xl border-2 border-gray-800 flex items-center justify-center ${
          isExpense 
            ? 'bg-red-100 text-red-600' 
            : 'bg-emerald-100 text-emerald-600'
        }`}>
          {getIcon(transaction.category)}
        </div>
        
        {/* Text Info */}
        <div className="flex flex-col min-w-0">
          <h3 className="font-bold text-gray-800 text-lg truncate mb-0.5 leading-tight">
            {transaction.category}
          </h3>
          <div className="flex items-center gap-2 text-sm text-gray-600">
            {/* Date Badge */}
            <span className="flex-shrink-0 bg-gray-100 border border-gray-300 px-1.5 py-0.5 rounded-md text-sm font-bold">
              {dateStr}
            </span>
            {/* Note */}
            {transaction.note && (
              <span className="truncate pl-2 border-l-2 border-gray-400 text-gray-900 font-bold">
                {transaction.note}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Right: Amount & Action */}
      <div className="flex flex-col items-end justify-center gap-1 ml-2">
        <span className={`font-black text-xl tracking-wide whitespace-nowrap ${
          isExpense 
            ? 'text-red-600' 
            : 'text-emerald-600'
        }`}>
          {isExpense ? '-' : '+'}${transaction.amount.toLocaleString()}
        </span>
        
        {/* Delete Button */}
        <button 
          onClick={(e) => {
            e.stopPropagation();
            onDelete(transaction.id);
          }}
          className="flex items-center gap-1 px-2 py-1 -mr-1 text-base font-bold text-gray-500 hover:text-red-600 transition-colors"
          title="刪除"
        >
          <Trash2 size={18} strokeWidth={2.5} />
          <span>刪除</span>
        </button>
      </div>
    </div>
  );
};

export default TransactionCard;