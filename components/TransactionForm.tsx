import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, ChevronDown, ChevronUp, Delete, Plus, X } from 'lucide-react';
import { Category, FavoriteItem, Transaction, TransactionDraft, TransactionType } from '../types';
import { calculate, hasOperator, pressKey } from '../utils/calculator';
import { CATEGORY_ICONS, categoriesFor } from '../utils/categories';
import { toDateKey, toMonthKey } from '../utils/date';
import { formatMoney } from '../utils/format';
import { hasItem, rankItems, SPLIT_NOTE } from '../utils/items';
import Amount from './Amount';

interface Props {
  transaction?: Transaction | null; // 有值時為編輯既有交易
  transactions: Transaction[];
  items: FavoriteItem[];
  onSave: (drafts: TransactionDraft[], newItem: FavoriteItem | null) => void;
  onManageItems: (category: Category) => void;
  onClose: () => void;
}

const KEYS = ['7', '8', '9', 'back', '4', '5', '6', '+', '1', '2', '3', '−', '×', '0', '.', 'save'];
const InsuranceIcon = CATEGORY_ICONS[Category.INSURANCE];

const TransactionForm: React.FC<Props> = ({ transaction, transactions, items, onSave, onManageItems, onClose }) => {
  const [type, setType] = useState<TransactionType>(transaction?.type ?? TransactionType.EXPENSE);
  const [category, setCategory] = useState<Category>(transaction?.category ?? Category.FOOD);
  const [expr, setExpr] = useState(transaction ? String(transaction.amount) : '');
  const [isPristine, setIsPristine] = useState(!!transaction); // 編輯時第一個數字直接取代原金額
  const [note, setNote] = useState(transaction?.note ?? '');
  const [date, setDate] = useState(toDateKey(transaction?.date ?? new Date()));
  const [itemMode, setItemMode] = useState<'closed' | 'list' | 'typing'>('closed');
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState('');
  // 卡費拆出保險
  const [insuranceExpr, setInsuranceExpr] = useState('');
  const [activeField, setActiveField] = useState<'amount' | 'insurance'>('amount');
  const [insuranceMode, setInsuranceMode] = useState<'record' | 'deduct' | null>(null);
  const dateRef = useRef<HTMLInputElement>(null);
  const noteRef = useRef<HTMLInputElement>(null);

  const isExpense = type === TransactionType.EXPENSE;
  const isCardBill = isExpense && category === Category.CREDIT_CARD && !transaction;
  const amount = calculate(expr);
  const insurance = isCardBill ? calculate(insuranceExpr) : 0;
  const month = Number(date.slice(5, 7));

  const categories = useMemo(() => {
    const list = categoriesFor(type);
    return transaction && type === transaction.type && !list.includes(transaction.category) ? [...list, transaction.category] : list;
  }, [type, transaction]);

  const suggestions = useMemo(() => {
    const ranked = rankItems(items, category, transactions);
    const keyword = note.trim().toLowerCase();
    return itemMode === 'typing' && keyword ? ranked.filter(name => name.toLowerCase().includes(keyword)) : ranked;
  }, [items, category, transactions, note, itemMode]);

  // 週期規則可能已自動記過同月份的保險費，避免重複
  const recordedInsurance = useMemo(() => transactions
    .filter(t => t.type === TransactionType.EXPENSE && t.category === Category.INSURANCE && toMonthKey(t.date) === date.slice(0, 7))
    .reduce((total, t) => total + t.amount, 0), [transactions, date]);
  const needsChoice = insurance > 0 && recordedInsurance > 0;
  const recordsInsurance = insurance > 0 && (!needsChoice || insuranceMode === 'record');

  const canRemember = !!note.trim() && !isCardBill && !hasItem(items, category, note.trim());

  const handleKey = (key: string) => {
    setError('');
    if (activeField === 'insurance' && isCardBill) {
      setInsuranceExpr(prev => pressKey(prev, key));
      return;
    }
    const replace = isPristine && /[0-9.]/.test(key);
    setIsPristine(false);
    setExpr(prev => pressKey(replace ? '' : prev, key));
  };

  // 用電腦開啟時也能直接打數字
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.ctrlKey || e.metaKey || itemMode !== 'closed') return;
      const key = ({ Backspace: 'back', '-': '−', '*': '×' } as Record<string, string>)[e.key] || e.key;
      if (key !== 'save' && (KEYS.includes(key))) { e.preventDefault(); handleKey(key); }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const changeType = (next: TransactionType) => {
    setType(next);
    setError('');
    if (!categoriesFor(next).includes(category)) setCategory(categoriesFor(next)[0]);
  };

  const changeCategory = (next: Category) => {
    setCategory(next);
    setActiveField('amount');
    setError('');
  };

  const openDatePicker = () => {
    try { dateRef.current?.showPicker(); } catch { dateRef.current?.focus(); }
  };

  const dateLabel = (() => {
    const today = new Date();
    if (date === toDateKey(today)) return '今天';
    if (date === toDateKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1))) return '昨天';
    const [y, m, d] = date.split('-').map(Number);
    return y === today.getFullYear() ? `${m}/${d}` : `${y}/${m}/${d}`;
  })();

  const handleSave = () => {
    if (amount <= 0) return setError(isCardBill ? '請先輸入帳單總額' : '請先輸入金額');
    if (insurance < 0) return setError('保險費不能小於 0');
    if (insurance > amount) return setError('保險費不能超過帳單總額');
    if (needsChoice && !insuranceMode) return setError('請選擇保險費要怎麼處理');

    // 沒改日期就保留原本的時間，維持同一天內的排序
    const dateISO = transaction && date === toDateKey(transaction.date) ? transaction.date : new Date(`${date}T12:00:00`).toISOString();
    const name = note.trim();
    const drafts: TransactionDraft[] = [];
    const rest = Math.round((amount - insurance) * 100) / 100;
    if (rest > 0) drafts.push({ amount: rest, type, category, note: name || (isCardBill ? `${month}月卡費` : ''), date: dateISO });
    if (recordsInsurance) drafts.push({ amount: insurance, type, category: Category.INSURANCE, note: SPLIT_NOTE, date: dateISO });
    if (drafts.length === 0) return setError('扣掉保險費後沒有金額需要記錄');
    onSave(drafts, remember && canRemember ? { category, name } : null);
    onClose();
  };

  const pickItem = (name: string) => {
    setNote(name);
    setItemMode('closed');
  };

  const CategoryIcon = CATEGORY_ICONS[category];
  const isTyping = itemMode === 'typing';

  const itemList = (
    <div className={`flex flex-col border-2 border-gray-800 rounded-2xl overflow-hidden bg-white ${isTyping ? 'flex-1 min-h-0' : 'h-[13.5rem]'}`}>
      <p className="px-4 pt-2 pb-1 text-sm font-bold text-gray-600">{category}的常用項目</p>
      <div className="flex-1 min-h-0 overflow-y-auto">
        {suggestions.length === 0 && (
          <p className="px-4 py-3 text-base font-bold text-gray-600">{isTyping && note.trim() ? '沒有符合的項目，按「完成」就會使用你輸入的文字。' : '這個類別還沒有常用項目。'}</p>
        )}
        {suggestions.map(name => (
          <button key={name} type="button" onClick={() => pickItem(name)} className="block w-full px-4 py-2.5 text-left text-lg font-bold text-gray-800 break-all border-t-2 border-dashed border-gray-200 active:bg-gray-100">{name}</button>
        ))}
      </div>
      <button type="button" onClick={() => { setItemMode('closed'); onManageItems(category); }} className="flex items-center gap-2 px-4 py-2.5 border-t-2 border-gray-800 bg-deep/10 text-deep text-base font-black">
        <Plus size={20} strokeWidth={3} />新增或管理項目
      </button>
    </div>
  );

  return (
    <div role="dialog" aria-label={transaction ? '編輯交易' : '新增交易'} className="fixed inset-0 z-50 page-dots">
      <div className="h-full max-w-lg mx-auto flex flex-col">
        <div className="flex items-center gap-3 px-3 pb-2 pt-safe">
          <button type="button" onClick={onClose} aria-label="關閉" className="p-1.5 text-gray-800"><X size={26} strokeWidth={2.5} /></button>
          <div className="flex flex-1 bg-white border-2 border-gray-800 rounded-xl overflow-hidden text-lg font-black">
            {[TransactionType.EXPENSE, TransactionType.INCOME].map(t => (
              <button key={t} type="button" aria-pressed={type === t} onClick={() => changeType(t)} className={`flex-1 py-1.5 ${type !== t ? 'text-gray-600' : t === TransactionType.EXPENSE ? 'bg-[#FFE3DE] text-red-700' : 'bg-[#DDF6E6] text-emerald-800'}`}>
                {t === TransactionType.EXPENSE ? '支出' : '收入'}
              </button>
            ))}
          </div>
        </div>

        {!isTyping && (
          <div className="flex-1 min-h-0 overflow-y-auto px-3 pb-2">
            <div
              onClick={() => setActiveField('amount')}
              className={`flex flex-wrap items-baseline justify-between gap-x-3 px-2 rounded-xl ${isCardBill && activeField === 'amount' ? 'ring-2 ring-deep bg-white' : ''}`}
            >
              <span className="min-w-0 break-all text-lg font-bold text-gray-600">{hasOperator(expr) ? expr : isCardBill ? '帳單總額' : transaction ? '編輯交易' : ''}</span>
              <Amount value={amount} className={`ml-auto text-[2.75rem] leading-tight ${isExpense ? 'text-red-700' : 'text-emerald-800'}`} />
            </div>

            {isCardBill ? (
              <>
                <div className="flex items-center gap-3 px-1 py-2.5">
                  <span className="w-12 h-12 flex-shrink-0 flex items-center justify-center rounded-2xl border-2 border-gray-800 bg-primary text-gray-900 shadow-[2px_2px_0_#2d3748]"><CategoryIcon size={24} strokeWidth={2.4} /></span>
                  <b className="text-xl font-black text-gray-800">{category}</b>
                  <button type="button" onClick={() => changeCategory(Category.FOOD)} className="ml-auto p-2 text-base font-black text-deep">換分類</button>
                </div>
                <div className="bg-white border-2 border-gray-800 rounded-2xl p-3 text-gray-800">
                  <button type="button" onClick={() => setActiveField('insurance')} className="w-full flex flex-wrap items-center justify-between gap-2 text-left">
                    <span className="flex items-center gap-2 text-lg font-bold whitespace-nowrap"><InsuranceIcon size={20} strokeWidth={2.4} />其中保險費</span>
                    <span className={`ml-auto px-2.5 py-0.5 rounded-lg border-2 text-xl font-black tabular-nums break-all ${activeField === 'insurance' ? 'border-deep bg-deep/10' : 'border-gray-400'}`}>
                      {hasOperator(insuranceExpr) ? `${insuranceExpr} = ` : ''}{formatMoney(insurance)}
                    </span>
                  </button>
                  {needsChoice && (
                    <div className="mt-2.5 pt-2.5 border-t-2 border-dashed border-gray-300">
                      <p className="text-base font-bold">{month}月已記過保險費 {formatMoney(recordedInsurance)}</p>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {([['deduct', '只從帳單扣掉'], ['record', '另外再記一筆']] as const).map(([mode, label]) => (
                          <button key={mode} type="button" aria-pressed={insuranceMode === mode} onClick={() => { setInsuranceMode(mode); setError(''); }} className={`flex-1 px-2 py-2 rounded-xl border-2 text-base font-black whitespace-nowrap ${insuranceMode === mode ? 'border-gray-800 bg-deep text-white' : 'border-gray-400 bg-white'}`}>{label}</button>
                        ))}
                      </div>
                    </div>
                  )}
                  {insurance > 0 && insurance <= amount && (!needsChoice || insuranceMode) && (
                    <div className="mt-2.5 pt-2 border-t-2 border-dashed border-gray-300">
                      <p className="text-sm font-bold text-gray-600">{recordsInsurance && amount > insurance ? '儲存後會記成兩筆' : '儲存後會記成一筆'}</p>
                      {recordsInsurance && <div className="flex flex-wrap justify-between gap-x-2 text-lg font-bold">保險費<Amount value={-insurance} className="ml-auto text-red-700" /></div>}
                      {amount > insurance && <div className="flex flex-wrap justify-between gap-x-2 text-lg font-bold">信用卡<Amount value={-(amount - insurance)} className="ml-auto text-red-700" /></div>}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(3.4rem,1fr))] gap-x-1 gap-y-2 pt-1.5">
                {categories.map(c => {
                  const Icon = CATEGORY_ICONS[c];
                  const selected = c === category;
                  return (
                    <button key={c} type="button" aria-pressed={selected} onClick={() => changeCategory(c)} className={`flex flex-col items-center text-[0.9rem] whitespace-nowrap ${selected ? 'font-black text-deep' : 'font-bold text-gray-800'}`}>
                      <span className={`w-12 h-12 mb-0.5 flex items-center justify-center rounded-2xl border-2 border-gray-800 text-gray-900 ${selected ? 'bg-primary shadow-[2px_2px_0_#2d3748]' : 'bg-white'}`}><Icon size={24} strokeWidth={2.4} /></span>
                      {c}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <div className={`bg-white border-t-2 border-gray-800 px-3 pt-2.5 ${isTyping ? 'flex-1 min-h-0 flex flex-col' : ''}`}>
          {error && <p role="alert" className="mb-2 text-base font-black text-red-700">{error}</p>}
          <div className="flex gap-2 mb-2">
            {!isTyping && (
              <button type="button" onClick={openDatePicker} aria-label={`日期：${dateLabel}`} className="relative flex items-center gap-1.5 px-2.5 border-2 border-gray-500 rounded-xl text-base font-bold text-gray-800 whitespace-nowrap">
                <Calendar size={19} strokeWidth={2.4} />{dateLabel}
                <input ref={dateRef} type="date" tabIndex={-1} aria-hidden="true" value={date} onChange={e => e.target.value && setDate(e.target.value)} className="absolute inset-0 w-full h-full opacity-0" />
              </button>
            )}
            <form onSubmit={e => { e.preventDefault(); setItemMode('closed'); noteRef.current?.blur(); }} className="flex flex-1 min-w-0 border-2 border-gray-800 rounded-xl overflow-hidden bg-white">
              <input
                ref={noteRef}
                type="text"
                value={note}
                onFocus={() => setItemMode('typing')}
                onChange={e => setNote(e.target.value)}
                placeholder={isCardBill ? `${month}月卡費` : '輸入項目'}
                aria-label="項目"
                enterKeyHint="done"
                autoComplete="off"
                className="flex-1 min-w-0 px-3 py-2 text-lg font-bold text-gray-800 bg-transparent outline-none placeholder:text-gray-500"
              />
              {isTyping ? (
                <button type="submit" className="px-3 bg-deep text-white text-base font-black whitespace-nowrap">完成</button>
              ) : (
                <button type="button" aria-label="選擇常用項目" aria-expanded={itemMode === 'list'} onClick={() => setItemMode(m => (m === 'list' ? 'closed' : 'list'))} className={`w-12 flex-shrink-0 flex items-center justify-center border-l-2 border-gray-800 ${itemMode === 'list' ? 'bg-deep text-white' : 'bg-deep/10 text-deep'}`}>
                  {itemMode === 'list' ? <ChevronUp size={24} strokeWidth={3} /> : <ChevronDown size={24} strokeWidth={3} />}
                </button>
              )}
            </form>
          </div>

          {itemMode === 'closed' && canRemember && (
            <label className="flex items-center gap-2 mb-2 text-base font-bold text-gray-800">
              <input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} className="w-5 h-5 flex-shrink-0 accent-deep" />
              <span className="min-w-0 truncate">把「{note.trim()}」加入常用</span>
            </label>
          )}

          {itemMode === 'closed' ? (
            <div className="grid grid-cols-4 gap-1.5">
              {KEYS.map(key => (
                <button
                  key={key}
                  type="button"
                  onClick={() => (key === 'save' ? handleSave() : handleKey(key))}
                  aria-label={key === 'back' ? '刪除一位' : undefined}
                  className={`h-12 flex items-center justify-center rounded-xl border-2 border-gray-800 font-black active:translate-y-0.5 ${
                    key === 'save' ? 'bg-deep text-white text-xl' : `text-2xl text-gray-800 ${/[0-9.]/.test(key) ? 'bg-white' : 'bg-slate-200'}`}`}
                >
                  {key === 'back' ? <Delete size={26} strokeWidth={2.4} /> : key === 'save' ? '儲存' : key}
                </button>
              ))}
            </div>
          ) : itemList}
          <div className="h-3 flex-shrink-0 pb-safe box-content" />
        </div>
      </div>
    </div>
  );
};

export default TransactionForm;
