import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { Home, PieChart, Plus, ArrowUpDown, Palette, CalendarClock, ChevronLeft, ChevronRight, Calendar, CircleDollarSign, FileDown, FileUp } from 'lucide-react';
import { Transaction, TransactionType, ViewState, Category, ThemeColor, RecurringTransaction } from './types';
import {
  loadTransactions, saveTransactions,
  loadThemeColor, saveThemeColor,
  loadRecurringTransactions, saveRecurringTransactions,
  hasDamagedData
} from './services/storageService';
import { addMonths, toMonthKey } from './utils/date';
import { applyDueRules, dueDay, getDisposable, isYearlyRule, markProcessedRules, newId } from './utils/recurring';
import { newRules, newTransactions, ParsedCSV } from './utils/csv';
import Amount from './components/Amount';
import TransactionCard from './components/TransactionCard';
import AddTransactionModal from './components/AddTransactionModal';
import ConfirmModal from './components/ConfirmModal';
import ThemeModal from './components/ThemeModal';
import RecurringRulesModal from './components/RecurringRulesModal';
import DisposableModal from './components/DisposableModal';
import NoticeModal from './components/NoticeModal';
import ExportModal from './components/ExportModal';
import ImportModal from './components/ImportModal';

const loadStatsView = () => import('./components/StatsView');
const StatsView = lazy(loadStatsView);

type ModalName = 'ADD' | 'THEME' | 'RECURRING' | 'DISPOSABLE' | 'EXPORT' | 'IMPORT';
type SortKey = 'DATE' | 'AMOUNT' | 'CATEGORY';

const TOOLS: { modal: ModalName; label: string; Icon: typeof FileUp }[] = [
  { modal: 'IMPORT', label: '匯入', Icon: FileUp },
  { modal: 'EXPORT', label: '匯出', Icon: FileDown },
  { modal: 'RECURRING', label: '週期', Icon: CalendarClock },
  { modal: 'THEME', label: '風格', Icon: Palette }
];

const TABS: { view: ViewState; label: string; Icon: typeof Home }[] = [
  { view: 'HOME', label: '首頁', Icon: Home },
  { view: 'STATS', label: '圖表', Icon: PieChart }
];

const sumOf = (transactions: Transaction[], type: TransactionType) =>
  transactions.reduce((total, t) => (t.type === type ? total + t.amount : total), 0);

const App: React.FC = () => {
  // 開啟時就讀好資料並補上到期的週期交易，避免先以空白資料覆寫儲存內容
  const [initial] = useState(() => applyDueRules(loadTransactions(), loadRecurringTransactions()));
  const [transactions, setTransactions] = useState<Transaction[]>(initial.transactions);
  const [recurringRules, setRecurringRules] = useState<RecurringTransaction[]>(initial.rules);
  const [themeColor, setThemeColor] = useState<ThemeColor>(loadThemeColor);
  const [view, setView] = useState<ViewState>('HOME');
  const [modal, setModal] = useState<ModalName | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(() =>
    hasDamagedData() ? '部分紀錄讀取失敗，原始內容已另外保留在這支手機。請先不要清除瀏覽器資料，並用最近的備份匯入還原。' : null);
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<SortKey>('DATE');
  const [sortOrder, setSortOrder] = useState<'ASC' | 'DESC'>('DESC');
  const closeModal = () => setModal(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', themeColor);
    const primary = getComputedStyle(document.documentElement).getPropertyValue('--color-primary').trim();
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', `rgb(${primary.split(' ').join(', ')})`);
    saveThemeColor(themeColor);
  }, [themeColor]);

  useEffect(() => {
    const saved = [saveTransactions(transactions), saveRecurringTransactions(recurringRules)];
    if (saved.includes(false)) setNoticeMessage('資料沒有儲存成功，可能是手機空間不足。請先匯出備份，再關閉 App。');
  }, [transactions, recurringRules]);

  // 首頁顯示後再於背景載入圖表，加快開啟速度
  useEffect(() => {
    const timer = setTimeout(() => { loadStatsView().catch(() => {}); }, 1500);
    return () => clearTimeout(timer);
  }, []);

  const handleAddTransaction = (amount: number, type: TransactionType, category: Category, note: string, date: string) => {
    setTransactions(prev => [{ id: newId(), amount, type, category, note, date: new Date(`${date}T12:00:00`).toISOString() }, ...prev]);
  };

  const handleImport = (data: ParsedCSV): string => {
    const addedTx = newTransactions(transactions, data.transactions);
    const addedRules = newRules(recurringRules, data.rules);
    const allTx = [...addedTx, ...transactions];
    setTransactions(allTx);
    setRecurringRules([...markProcessedRules(addedRules, allTx), ...recurringRules]);

    const skipped = data.transactions.length + data.rules.length - addedTx.length - addedRules.length;
    return [
      `已匯入 ${addedTx.length} 筆交易與 ${addedRules.length} 條規則。`,
      skipped > 0 && `${skipped} 筆已經存在，沒有重複加入。`,
      data.invalid > 0 && `${data.invalid} 筆格式不正確，沒有匯入。`
    ].filter(Boolean).join('\n');
  };

  const handleAddRecurringRule = (rule: Omit<RecurringTransaction, 'id' | 'lastProcessedDate'>) => {
    const today = new Date();
    const month = today.getMonth() + 1;
    const dayPassed = today.getDate() > dueDay(rule.dayOfMonth, today);
    const isPast = isYearlyRule(rule)
      ? (rule.monthOfYear || 0) < month || (rule.monthOfYear === month && dayPassed)
      : dayPassed;
    if (isPast) setNoticeMessage('新增的週期性交易日期已超過，會在下個週期才執行');
    setRecurringRules(prev => [...prev, { ...rule, id: newId(), lastProcessedDate: isPast ? today.toISOString() : null }]);
  };

  const monthKey = toMonthKey(currentDate);
  const month = currentDate.getMonth() + 1;
  const isCurrentMonth = monthKey === toMonthKey(new Date());

  const monthlyTransactions = useMemo(() => transactions.filter(t => toMonthKey(t.date) === monthKey), [transactions, monthKey]);
  const sortedTransactions = useMemo(() => {
    const compare: Record<SortKey, (a: Transaction, b: Transaction) => number> = {
      DATE: (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
      AMOUNT: (a, b) => a.amount - b.amount,
      CATEGORY: (a, b) => a.category.localeCompare(b.category)
    };
    const direction = sortOrder === 'ASC' ? 1 : -1;
    return [...monthlyTransactions].sort((a, b) => direction * compare[sortBy](a, b));
  }, [monthlyTransactions, sortBy, sortOrder]);

  const totalBalance = useMemo(() => sumOf(transactions, TransactionType.INCOME) - sumOf(transactions, TransactionType.EXPENSE), [transactions]);
  const disposable = useMemo(() => getDisposable(transactions, recurringRules), [transactions, recurringRules]);

  return (
    <div className="min-h-screen">
      <header className="bg-surface border-b-2 border-gray-800 px-4 pb-3 pt-safe">
        <div className="max-w-lg mx-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5">
          <h1 className="flex items-center gap-2 text-2xl font-black text-gray-800 whitespace-nowrap">
            <CircleDollarSign size={28} className="text-deep" strokeWidth={2.5} />
            智能記帳
          </h1>
          <div className="flex flex-1 gap-2 min-w-[min(100%,15rem)] max-w-xs">
            {TOOLS.map(({ modal: name, label, Icon }) => (
              <button key={name} onClick={() => setModal(name)} className="flex-1 text-center text-sm font-bold text-gray-800 active:translate-y-0.5 transition-transform">
                <span className="flex items-center justify-center h-10 mb-0.5 rounded-xl border-2 border-gray-800 bg-white"><Icon size={22} strokeWidth={2.5} /></span>
                {label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="max-w-lg mx-auto p-4 pb-44">
        {view === 'HOME' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between bg-surface p-1.5 rounded-2xl border-2 border-gray-800">
              <button aria-label="上個月" onClick={() => setCurrentDate(d => addMonths(d, -1))} className="p-2 rounded-xl active:scale-95 transition-all"><ChevronLeft size={24} strokeWidth={2.5} /></button>
              <span className="flex items-center gap-2 text-xl font-black text-gray-800 whitespace-nowrap">
                <Calendar size={20} className="text-deep" strokeWidth={2.5} />{currentDate.getFullYear()}年 {month}月
              </span>
              <button aria-label="下個月" onClick={() => setCurrentDate(d => addMonths(d, 1))} className="p-2 rounded-xl active:scale-95 transition-all"><ChevronRight size={24} strokeWidth={2.5} /></button>
            </div>

            <section className="hero p-4 rounded-3xl border-[3px] border-gray-800 shadow-sketch-bold text-gray-800">
              <p className="text-base font-bold">總資產</p>
              <h2 className="mb-2.5 leading-tight"><Amount value={totalBalance} className="text-5xl" /></h2>
              {[TransactionType.INCOME, TransactionType.EXPENSE].map(type => {
                const isIncome = type === TransactionType.INCOME;
                const total = sumOf(monthlyTransactions, type);
                return (
                  <div key={type} className="flex flex-wrap items-baseline justify-between gap-x-3 mt-2 px-3 py-2 rounded-xl bg-white/70">
                    <span className="text-base font-bold whitespace-nowrap">{month}月{isIncome ? '收入' : '支出'}</span>
                    <Amount value={isIncome ? total : -total} showPlus={isIncome} className="ml-auto text-2xl" />
                  </div>
                );
              })}
            </section>

            {isCurrentMonth && (
              <button onClick={() => setModal('DISPOSABLE')} className="w-full flex items-center gap-2 bg-surface px-4 py-3 rounded-2xl border-2 border-gray-800 text-gray-800 text-left active:translate-y-0.5 transition-transform">
                <span className="flex flex-1 min-w-0 flex-wrap items-baseline justify-between gap-x-3">
                  <span className="text-base font-bold whitespace-nowrap">{month}月可運用金額</span>
                  <Amount value={disposable.disposable} className={`ml-auto text-xl ${disposable.disposable < 0 ? 'text-red-600' : ''}`} />
                </span>
                <ChevronRight size={20} strokeWidth={2.5} className="flex-shrink-0" />
              </button>
            )}

            <section>
              <div className="flex flex-wrap justify-between items-center gap-2 mb-3 border-b-2 border-dashed border-gray-400 pb-2">
                <h3 className="text-xl font-black text-gray-800 whitespace-nowrap">{month}月紀錄</h3>
                <div className="flex items-center gap-2">
                  <select aria-label="排序方式" value={sortBy} onChange={e => setSortBy(e.target.value as SortKey)} className="text-base font-bold py-2 px-4 bg-white border-2 border-gray-800 rounded-xl outline-none appearance-none">
                    <option value="DATE">日期</option><option value="AMOUNT">金額</option><option value="CATEGORY">分類</option>
                  </select>
                  <button aria-label="切換排序方向" onClick={() => setSortOrder(prev => (prev === 'ASC' ? 'DESC' : 'ASC'))} className="p-2 bg-white border-2 border-gray-800 rounded-xl text-gray-800"><ArrowUpDown size={22} strokeWidth={2.5} /></button>
                </div>
              </div>
              {sortedTransactions.length === 0 ? (
                <p className="text-center py-12 font-bold text-lg text-gray-600 bg-white rounded-3xl border-2 border-dashed border-gray-400">這個月還沒有紀錄</p>
              ) : (
                <div className="space-y-3">{sortedTransactions.map(t => <TransactionCard key={t.id} transaction={t} onDelete={setDeleteId} />)}</div>
              )}
            </section>
          </div>
        )}
        {view === 'STATS' && (
          <Suspense fallback={<p className="text-center py-16 font-bold text-lg text-gray-600">圖表載入中…</p>}>
            <StatsView transactions={transactions} />
          </Suspense>
        )}
      </main>

      <button aria-label="新增交易" onClick={() => setModal('ADD')} className="fixed bottom-24 right-6 w-14 h-14 bg-primary border-2 border-gray-900 text-white rounded-full shadow-sketch-bold flex items-center justify-center hover:scale-110 active:scale-95 transition-all z-40"><Plus size={28} strokeWidth={4} /></button>

      <nav className="fixed bottom-0 left-0 right-0 bg-surface border-t-2 border-gray-800 pb-safe z-30">
        <div className="max-w-lg mx-auto flex justify-around items-center p-1.5">
          {TABS.map(({ view: name, label, Icon }) => (
            <button key={name} onClick={() => { setView(name); window.scrollTo(0, 0); }} aria-current={view === name ? 'page' : undefined} className={`flex flex-1 flex-col items-center p-1.5 ${view === name ? 'text-deep' : 'text-gray-500'}`}>
              <Icon size={26} strokeWidth={2.5} /><span className="text-sm mt-0.5 font-bold">{label}</span>
            </button>
          ))}
        </div>
      </nav>

      {modal === 'ADD' && <AddTransactionModal onSave={handleAddTransaction} onClose={closeModal} />}
      {modal === 'DISPOSABLE' && <DisposableModal month={new Date().getMonth() + 1} summary={disposable} onClose={closeModal} />}
      {modal === 'EXPORT' && <ExportModal onClose={closeModal} transactions={transactions} recurringRules={recurringRules} initialDate={currentDate} onSuccess={setNoticeMessage} />}
      {modal === 'IMPORT' && <ImportModal onClose={closeModal} onImport={handleImport} onSuccess={setNoticeMessage} />}
      <ThemeModal isOpen={modal === 'THEME'} onClose={closeModal} currentTheme={themeColor} onSelectTheme={setThemeColor} />
      <RecurringRulesModal isOpen={modal === 'RECURRING'} onClose={closeModal} rules={recurringRules} onAddRule={handleAddRecurringRule} onDeleteRule={id => setRecurringRules(prev => prev.filter(r => r.id !== id))} />
      <ConfirmModal isOpen={!!deleteId} title="刪除交易" message="這筆紀錄會被永遠擦掉喔，確定嗎？" onConfirm={() => { setTransactions(prev => prev.filter(t => t.id !== deleteId)); setDeleteId(null); }} onCancel={() => setDeleteId(null)} />
      <NoticeModal isOpen={!!noticeMessage} message={noticeMessage || ''} onClose={() => setNoticeMessage(null)} />
    </div>
  );
};

export default App;
