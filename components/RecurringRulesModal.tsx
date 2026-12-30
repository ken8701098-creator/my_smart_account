import React, { useState, useMemo } from 'react';
import { RecurringTransaction, Category, TransactionType, RecurringFrequency } from '../types';
import { X, Plus, Pencil, Trash2, CalendarClock, Check, Calendar, History, ChevronDown } from 'lucide-react';
import ConfirmModal from './ConfirmModal';
import Amount from './Amount';
import { RuleInput } from '../utils/recurring';

interface Props {
  onClose: () => void;
  rules: RecurringTransaction[];
  onAddRule: (rule: RuleInput) => void;
  onEditRule: (id: string, rule: RuleInput) => void;
  onDeleteRule: (id: string) => void;
}

interface ForecastDetail {
    label: string;
    items: { rule: RecurringTransaction; isYearlyHit: boolean }[];
    total: number;
}

const RecurringRulesModal: React.FC<Props> = ({ onClose, rules, onAddRule, onEditRule, onDeleteRule }) => {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<ForecastDetail | null>(null);
  const [ruleToDeleteId, setRuleToDeleteId] = useState<string | null>(null);
  
  // Form State
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<TransactionType>(TransactionType.EXPENSE);
  const [category, setCategory] = useState<Category>(Category.HOUSING);
  const [note, setNote] = useState('');
  const [frequency, setFrequency] = useState<RecurringFrequency>(RecurringFrequency.MONTHLY);
  const [dayOfMonth, setDayOfMonth] = useState('1');
  const [monthOfYear, setMonthOfYear] = useState('1');

  const today = useMemo(() => new Date(), []);
  const currentMonth = today.getMonth() + 1;

  const summary = useMemo(() => {
    const getForecast = (offset: number) => {
        const targetDate = new Date(today.getFullYear(), today.getMonth() + offset, 1);
        const targetMonthIndex = targetDate.getMonth() + 1;
        const items: { rule: RecurringTransaction; isYearlyHit: boolean }[] = [];

        rules.filter(r => r.type === TransactionType.EXPENSE).forEach(r => {
            const isMonthly = !r.frequency || r.frequency === RecurringFrequency.MONTHLY;
            const isYearlyHit = r.frequency === RecurringFrequency.YEARLY && r.monthOfYear === targetMonthIndex;
            if (isMonthly || isYearlyHit) {
                items.push({ rule: r, isYearlyHit });
            }
        });

        items.sort((a, b) => b.rule.amount - a.rule.amount);
        const total = items.reduce((sum, item) => sum + item.rule.amount, 0);
        return { label: `${targetMonthIndex}月`, total, items, hasYearly: items.some(i => i.isYearlyHit) };
    };

    return { nextMonth: getForecast(1), monthAfterNext: getForecast(2) };
  }, [rules, today]);

  const openForm = (rule?: RecurringTransaction) => {
    setEditingId(rule?.id ?? null);
    setAmount(rule ? String(rule.amount) : '');
    setType(rule?.type ?? TransactionType.EXPENSE);
    setCategory(rule?.category ?? Category.HOUSING);
    setNote(rule?.note ?? '');
    setFrequency(rule?.frequency ?? RecurringFrequency.MONTHLY);
    setDayOfMonth(String(rule?.dayOfMonth ?? 1));
    setMonthOfYear(String(rule?.monthOfYear ?? 1));
    setIsFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || Number(amount) <= 0) return;
    const input: RuleInput = {
      amount: Number(amount),
      type,
      category,
      note,
      frequency,
      dayOfMonth: Number(dayOfMonth),
      monthOfYear: frequency === RecurringFrequency.YEARLY ? Number(monthOfYear) : undefined
    };
    if (editingId) onEditRule(editingId, input);
    else onAddRule(input);
    setIsFormOpen(false);
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center backdrop-blur-sm p-4">
      <div className="bg-surface w-full max-w-md rounded-3xl shadow-2xl border-4 border-gray-800 h-[85vh] max-h-full flex flex-col relative overflow-hidden">
        
        {/* Decorative background circle */}
        <div className="absolute -top-10 -right-10 w-40 h-40 bg-primary/5 rounded-full -z-0"></div>

        {/* Header - Fixed title font (text-2xl) */}
        <div className="relative z-10 flex justify-between items-center p-4 bg-surface border-b-2 border-dashed border-gray-100">
           <h3 className="text-2xl font-black text-gray-800 flex items-center gap-2 transform -rotate-1">
             <CalendarClock size={28} className="text-deep" strokeWidth={3} />
             {isFormOpen ? (editingId ? '編輯規則' : '新增規則') : '週期性交易'}
           </h3>
          <button onClick={onClose} aria-label="關閉" className="p-2 bg-gray-100 border-2 border-gray-800 rounded-full hover:bg-gray-200 transition-colors active:translate-y-0.5">
            <X size={20} strokeWidth={3} />
          </button>
        </div>

        {/* Main Content Body */}
        <div className="flex-1 overflow-y-auto px-4 py-3">
        {/* Forecast Summary Cards - Normalized sizes */}
        {!isFormOpen && !selectedDetail && (
            <div className="pb-5">
                <div className="flex flex-wrap gap-3">
                    {[summary.nextMonth, summary.monthAfterNext].map((m, i) => (
                        <button 
                          key={i} 
                          onClick={() => setSelectedDetail(m as any)} 
                          className="flex-1 min-w-[8rem] bg-white border-2 border-gray-800 p-3 rounded-2xl shadow-sketch text-left hover:-translate-y-0.5 transition-all"
                        >
                            <p className="text-base font-bold text-gray-500 mb-1">{i === 0 ? '下個月' : '後個月'} ({m.label})</p>
                            <Amount value={m.total} className="text-xl text-gray-800" />
                            {m.hasYearly && (
                              <div className="flex items-center gap-1 mt-1">
                                <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></span>
                                <span className="text-sm text-red-500 font-bold">年度大筆項目</span>
                              </div>
                            )}
                        </button>
                    ))}
                </div>
            </div>
        )}
          {isFormOpen ? (
            <form onSubmit={handleSubmit} className="space-y-5 py-4">
              
              {/* Frequency Toggle - Matches Category Select Font (text-lg font-bold) */}
              <div className="flex gap-2 bg-gray-100 p-1.5 rounded-2xl border-2 border-gray-800">
                <button 
                  type="button" 
                  onClick={() => setFrequency(RecurringFrequency.MONTHLY)} 
                  className={`flex-1 py-2.5 rounded-xl border-2 font-bold text-lg transition-all ${frequency === RecurringFrequency.MONTHLY ? 'bg-white text-deep border-gray-800 shadow-sketch' : 'text-gray-500'}`}
                >
                  每月
                </button>
                <button 
                  type="button" 
                  onClick={() => setFrequency(RecurringFrequency.YEARLY)} 
                  className={`flex-1 py-2.5 rounded-xl border-2 font-bold text-lg transition-all ${frequency === RecurringFrequency.YEARLY ? 'bg-white text-deep border-gray-800 shadow-sketch' : 'text-gray-500'}`}
                >
                  每年
                </button>
              </div>

              {/* Date Selection Grid - Unified background and font */}
              <div className="grid grid-cols-2 gap-3">
                {frequency === RecurringFrequency.YEARLY && (
                    <div className="relative">
                      <select value={monthOfYear} onChange={(e) => setMonthOfYear(e.target.value)} className="w-full p-4 border-2 border-gray-800 rounded-xl font-bold text-lg bg-primary/5 appearance-none outline-none focus:bg-primary/10 transition-colors">
                        {Array.from({length:12},(_,i)=>i+1).map(m=><option key={m} value={m}>{m}月</option>)}
                      </select>
                      <ChevronDown size={18} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500" strokeWidth={3} />
                    </div>
                )}
                <div className="relative col-span-1" style={{ gridColumn: frequency === RecurringFrequency.MONTHLY ? 'span 2' : 'span 1' }}>
                  <select value={dayOfMonth} onChange={(e) => setDayOfMonth(e.target.value)} className="w-full p-4 border-2 border-gray-800 rounded-xl font-bold text-lg bg-primary/5 appearance-none outline-none focus:bg-primary/10 transition-colors">
                    {Array.from({length:31},(_,i)=>i+1).map(d=><option key={d} value={d}>{d}日</option>)}
                  </select>
                  <ChevronDown size={18} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500" strokeWidth={3} />
                </div>
              </div>

              {/* Amount Input - Balanced Size & Unified background */}
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-black text-xl">$</span>
                <input 
                  type="number" 
                  step="any"
                  required
                  inputMode="decimal"
                  placeholder="輸入金額" 
                  value={amount} 
                  onChange={(e) => setAmount(e.target.value)} 
                  className="w-full pl-10 pr-4 py-4 border-2 border-gray-800 rounded-xl font-black text-xl bg-primary/5 outline-none focus:bg-primary/10 focus:shadow-sketch transition-all placeholder:text-gray-500" 
                />
              </div>

              {/* Category Selection - Unified background */}
              <div className="relative">
                <select value={category} onChange={(e) => setCategory(e.target.value as Category)} className="w-full p-4 border-2 border-gray-800 rounded-xl font-bold text-lg bg-primary/5 appearance-none outline-none">
                  {Object.values(Category).map(c=><option key={c} value={c}>{c}</option>)}
                </select>
                <ChevronDown size={18} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500" strokeWidth={3} />
              </div>

              {/* Note Input - Unified background and Consistent font */}
              <input 
                type="text" 
                placeholder="備註說明 (可選)" 
                value={note} 
                onChange={(e) => setNote(e.target.value)} 
                className="w-full p-4 border-2 border-gray-800 rounded-xl font-bold text-lg bg-primary/5 outline-none focus:bg-primary/10 focus:border-primary transition-all placeholder:text-gray-500" 
              />

              {editingId && (
                <p className="text-base font-bold text-gray-600">修改後從下一次自動記帳開始生效，已經記下的交易不會變動。</p>
              )}

              {/* Form Actions - Unified Sizes (text-lg font-black) */}
              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => setIsFormOpen(false)} className="flex-1 py-4 border-2 border-gray-300 rounded-2xl font-black text-lg text-gray-500 hover:bg-gray-50 active:scale-95 transition-all">
                  取消
                </button>
                <button type="submit" className="flex-1 py-4 bg-deep text-white border-2 border-gray-800 rounded-2xl font-black text-lg shadow-sketch hover:-translate-y-0.5 active:translate-y-0 transition-all">
                  {editingId ? '儲存修改' : '儲存規則'}
                </button>
              </div>
            </form>
          ) : selectedDetail ? (
            <div className="space-y-4 py-4">
                <div className="flex justify-between items-center mb-2">
                    <h4 className="font-black text-gray-800 text-lg border-l-4 border-primary pl-3">{selectedDetail.label} 支出預覽</h4>
                    <button onClick={() => setSelectedDetail(null)} className="text-deep font-bold text-lg hover:underline">返回</button>
                </div>
                {selectedDetail.items.map((item, idx) => (
                    <div key={idx} className={`p-4 border-2 border-gray-800 rounded-2xl shadow-sketch ${item.isYearlyHit ? 'bg-red-50' : 'bg-white'}`}>
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center border border-gray-200">
                               <Calendar size={18} className="text-gray-500" />
                            </div>
                            <div>
                                <p className="font-black text-gray-800 text-lg leading-tight">{item.rule.category}</p>
                                <p className="text-base text-gray-500 font-bold mt-1">{item.rule.note || '自動定期交易'}</p>
                            </div>
                        </div>
                        <div className="text-right"><Amount value={-item.rule.amount} className="text-xl text-red-600" /></div>
                    </div>
                ))}
            </div>
          ) : (
            <div className="space-y-4 pb-10">
              <div className="flex flex-wrap justify-between items-center gap-2 border-b-2 border-dashed border-gray-200 pb-3 mb-1">
                {/* Standardized header size to text-lg to match button text */}
                <h4 className="font-black text-gray-700 text-lg whitespace-nowrap">自動規則</h4>
                <button 
                  onClick={() => openForm()} 
                  className="flex items-center gap-1.5 bg-deep text-white font-black px-4 py-1.5 rounded-full shadow-sketch border-2 border-gray-800 active:translate-y-0.5 active:shadow-none transition-all"
                >
                  <Plus size={18} strokeWidth={3} /> 
                  <span className="text-lg whitespace-nowrap">新增規則</span>
                </button>
              </div>
              
              {rules.length === 0 ? (
                <div className="text-center py-16 bg-primary/5 rounded-3xl border-2 border-dashed border-primary/20">
                  <CalendarClock size={48} className="mx-auto text-deep/30 mb-3" />
                  <p className="font-bold text-gray-600 text-xl">尚未設定任何規則</p>
                </div>
              ) : (
                rules.map(rule => {
                  const isYearly = rule.frequency === RecurringFrequency.YEARLY;
                  const hasPassed = isYearly && rule.monthOfYear && rule.monthOfYear < currentMonth;
                  
                  return (
                    <div key={rule.id} className="p-4 bg-white border-2 border-gray-800 rounded-3xl shadow-sketch relative overflow-hidden">
                      <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${rule.type === TransactionType.INCOME ? 'bg-emerald-400' : 'bg-red-400'}`}></div>
                      
                      <div className="pl-3">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                           <span className={`text-base px-1.5 py-0.5 rounded-lg font-black border ${rule.type === TransactionType.INCOME ? 'bg-emerald-50 text-emerald-600 border-emerald-500/30' : 'bg-red-50 text-red-500 border-red-500/30'}`}>
                             {rule.type === TransactionType.INCOME ? '收' : '支'}
                           </span>
                           <h5 className="font-black text-gray-800 text-lg tracking-tight">{rule.category}</h5>
                           
                           {hasPassed && (
                             <span className="flex items-center gap-1 text-sm font-black text-gray-500 bg-gray-50 px-1.5 py-0.5 rounded border border-gray-200">
                               <History size={12} strokeWidth={3} /> 今年已過
                             </span>
                           )}
                        </div>
                        
                        <div className="flex items-start gap-2 text-base font-bold text-gray-600">
                           <span className="whitespace-nowrap">{isYearly ? `${rule.monthOfYear}月${rule.dayOfMonth}日` : `每月 ${rule.dayOfMonth} 日`}</span>
                           {rule.note && <span className="min-w-0 break-all border-l-2 border-gray-300 pl-2">{rule.note}</span>}
                        </div>
                      </div>

                      <div className="pl-3 flex flex-wrap items-center justify-between gap-x-2">
                        <Amount
                          value={rule.type === TransactionType.INCOME ? rule.amount : -rule.amount}
                          showPlus
                          className={`text-xl ${rule.type === TransactionType.INCOME ? 'text-emerald-700' : 'text-red-600'}`}
                        />
                        <div className="ml-auto flex items-center gap-x-3 text-base font-bold">
                          <button onClick={() => openForm(rule)} className="flex items-center gap-1 py-2 whitespace-nowrap text-deep">
                            <Pencil size={17} strokeWidth={2.5} />
                            編輯
                          </button>
                          <button onClick={() => setRuleToDeleteId(rule.id)} className="flex items-center gap-1 py-2 whitespace-nowrap text-gray-600 hover:text-red-600">
                            <Trash2 size={18} strokeWidth={2.5} />
                            刪除
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
      
      {/* Delete Confirmation */}
      <ConfirmModal 
        isOpen={!!ruleToDeleteId} 
        title="刪除規則" 
        message="確定要取消這條規則嗎？" 
        onConfirm={() => { onDeleteRule(ruleToDeleteId!); setRuleToDeleteId(null); }} 
        onCancel={() => setRuleToDeleteId(null)} 
      />
    </div>
  );
};

export default RecurringRulesModal;
