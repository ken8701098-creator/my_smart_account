import React from 'react';
import { Transaction, TransactionType, Category } from '../types';
import { Utensils, Bus, ShoppingBag, Film, Home, Zap, DollarSign, TrendingUp, CircleHelp, Trash2, Shield, Landmark, Pencil, LucideIcon } from 'lucide-react';
import { toDateKey } from '../utils/date';
import Amount from './Amount';

interface Props {
  transaction: Transaction;
  onEdit: (transaction: Transaction) => void;
  onDelete: (id: string) => void;
}

const ICONS: Partial<Record<Category, LucideIcon>> = {
  [Category.FOOD]: Utensils,
  [Category.TRANSPORT]: Bus,
  [Category.SHOPPING]: ShoppingBag,
  [Category.ENTERTAINMENT]: Film,
  [Category.HOUSING]: Home,
  [Category.UTILITIES]: Zap,
  [Category.INSURANCE]: Shield,
  [Category.TAX]: Landmark,
  [Category.SALARY]: DollarSign,
  [Category.INVESTMENT]: TrendingUp
};

const TransactionCard: React.FC<Props> = ({ transaction, onEdit, onDelete }) => {
  const isExpense = transaction.type === TransactionType.EXPENSE;
  const Icon = ICONS[transaction.category] || CircleHelp;

  return (
    <div className="bg-surface p-3 rounded-xl border-2 border-gray-800 shadow-sketch flex items-start gap-3">
      <div className={`w-11 h-11 flex-shrink-0 rounded-xl border-2 border-gray-800 flex items-center justify-center ${
        isExpense ? 'bg-red-100 text-red-600' : 'bg-emerald-100 text-emerald-700'
      }`}>
        <Icon size={22} strokeWidth={2.5} />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-baseline justify-between gap-x-2">
          <h3 className="font-bold text-gray-800 text-lg whitespace-nowrap">{transaction.category}</h3>
          <Amount
            value={isExpense ? -transaction.amount : transaction.amount}
            showPlus
            className={`ml-auto text-xl ${isExpense ? 'text-red-600' : 'text-emerald-700'}`}
          />
        </div>
        {transaction.note && <p className="text-base font-bold text-gray-700 line-clamp-2 break-words">{transaction.note}</p>}
        <div className="flex flex-wrap items-center gap-x-3 text-sm font-bold text-gray-600">
          <span className="mr-auto">{toDateKey(transaction.date).slice(5).replace('-', '/')}</span>
          <button
            onClick={() => onEdit(transaction)}
            className="flex flex-shrink-0 items-center gap-1 py-2 text-deep"
          >
            <Pencil size={17} strokeWidth={2.5} />
            編輯
          </button>
          <button
            onClick={() => onDelete(transaction.id)}
            className="flex flex-shrink-0 items-center gap-1 py-2 text-gray-600 hover:text-red-600 transition-colors"
          >
            <Trash2 size={18} strokeWidth={2.5} />
            刪除
          </button>
        </div>
      </div>
    </div>
  );
};

export default TransactionCard;
