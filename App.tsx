import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { ArrowUpDown, Calendar, CalendarClock, ChevronLeft, ChevronRight, CircleDollarSign, Home, PieChart, Plus, Settings } from 'lucide-react';
import { Transaction, TransactionType, ViewState, Category, FavoriteItem, ThemeColor, RecurringTransaction, TransactionDraft } from './types';
import {
  loadTransactions, saveTransactions,
  loadThemeColor, saveThemeColor,
  loadRecurringTransactions, saveRecurringTransactions,
  loadItems, saveItems,
  loadLastBackup, saveLastBackup,
  hasDamagedData
} from './services/storageService';
import { addMonths, toDateKey, toMonthKey } from './utils/date';
import { applyDueRules, createRule, editRule, markProcessedRules, newId, RuleInput } from './utils/recurring';
import { newRules, newTransactions, ParsedCSV } from './utils/csv';
import { itemsFromHistory, mergeItems } from './utils/items';
import Amount from './components/Amount';
import TransactionCard from './components/TransactionCard';
import TransactionForm from './components/TransactionForm';
import ItemsModal from './components/ItemsModal';
import SettingsView from './components/SettingsView';
import ConfirmModal from './components/ConfirmModal';
import ThemeModal, { THEMES } from './components/ThemeModal';
import RecurringView from './components/RecurringView';
import NoticeModal from './components/NoticeModal';
import ExportModal from './components/ExportModal';
import ImportModal from './components/ImportModal';

const loadStatsView = () => import('./components/StatsView');
const StatsView = lazy(loadStatsView);

type ModalName = 'ADD' | 'THEME' | 'EXPORT' | 'IMPORT';
type SortKey = 'DATE' | 'AMOUNT' | 'CATEGORY';

const TABS: { view: ViewState; label: string; Icon: typeof Home }[] = [
  { view: 'HOME', label: '首頁', Icon: Home },
  { view: 'STATS', label: '圖表', Icon: PieChart },
  { view: 'RECURRING', label: '週期', Icon: CalendarClock },
  { view: 'SETTINGS', label: '設定', Icon: Settings }
];

const sumOf = (transactions: Transaction[], type: TransactionType) =>
  transactions.reduce((total, t) => (t.type === type ? total + t.amount : total), 0);

const App: React.FC = () => {
  // 開啟時就讀好資料並補上到期的週期交易，避免先以空白資料覆寫儲存內容
  const [initial] = useState(() => applyDueRules(loadTransactions(), loadRecurringTransactions()));
  const [transactions, setTransactions] = useState<Transaction[]>(initial.transactions);
  const [recurringRules, setRecurringRules] = useState<RecurringTransaction[]>(initial.rules);
  const [items, setItems] = useState<FavoriteItem[]>(() => loadItems() ?? itemsFromHistory(initial.transactions));
  const [itemsCategory, setItemsCategory] = useState<Category | null>(null); // 有值時開啟常用項目管理
  const [lastBackup, setLastBackup] = useState(loadLastBackup);
  const [themeColor, setThemeColor] = useState<ThemeColor>(loadThemeColor);
  const [view, setView] = useState<ViewState>('HOME');
  const [modal, setModal] = useState<ModalName | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(() =>
    hasDamagedData() ? '部分紀錄讀取失敗，原始內容已另外保留在這支手機。請先不要清除瀏覽器資料，並用最近的備份匯入還原。' : null);
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [editing, setEditing] = useState<Transaction | null>(null);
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
    const saved = [saveTransactions(transactions), saveRecurringTransactions(recurringRules), saveItems(items)];
    if (saved.includes(false)) setNoticeMessage('資料沒有儲存成功，可能是手機空間不足。請先匯出備份，再關閉 App。');
  }, [transactions, recurringRules, items]);

  // 首頁顯示後再於背景載入圖表，加快開啟速度
  useEffect(() => {
    const timer = setTimeout(() => { loadStatsView().catch(() => {}); }, 1500);
    return () => clearTimeout(timer);
  }, []);

  const handleSave = (drafts: TransactionDraft[], newItem: FavoriteItem | null) => {
    setTransactions(prev => (editing
      ? prev.map(t => (t.id === editing.id ? { ...t, ...drafts[0] } : t))
      : [...drafts.map(d => ({ id: newId(), ...d })), ...prev]));
    if (newItem) setItems(prev => mergeItems(prev, [newItem]));
  };

  const closeForm = () => {
    setEditing(null);
    closeModal();
  };

  const handleImport = (data: ParsedCSV): string => {
    const addedTx = newTransactions(transactions, data.transactions);
    const addedRules = newRules(recurringRules, data.rules);
    const allTx = [...addedTx, ...transactions];
    setTransactions(allTx);
    setRecurringRules([...markProcessedRules(addedRules, allTx), ...recurringRules]);

    // 舊備份沒有常用項目；手機上也還沒有時，用匯入的紀錄建立
    const incomingItems = data.items.length || items.length ? data.items : itemsFromHistory(allTx);
    const allItems = mergeItems(items, incomingItems);
    setItems(allItems);

    const skipped = data.transactions.length + data.rules.length - addedTx.length - addedRules.length;
    return [
      `已匯入 ${addedTx.length} 筆交易與 ${addedRules.length} 條規則。`,
      allItems.length > items.length && `加入 ${allItems.length - items.length} 個常用項目。`,
      skipped > 0 && `${skipped} 筆已經存在，沒有重複加入。`,
      data.invalid > 0 && `${data.invalid} 筆格式不正確，沒有匯入。`
    ].filter(Boolean).join('\n');
  };

  const noticeIfNextPeriod = (before: string | null, after: string | null) => {
    if (after && after !== before && toDateKey(after) === toDateKey(new Date())) {
      setNoticeMessage('這條規則本期的日期已經過了，會從下個週期開始執行。');
    }
  };

  const handleAddRule = (input: RuleInput) => {
    const rule = createRule(input);
    noticeIfNextPeriod(null, rule.lastProcessedDate);
    setRecurringRules(prev => [...prev, rule]);
  };

  const handleEditRule = (id: string, input: RuleInput) => {
    const current = recurringRules.find(r => r.id === id);
    if (!current) return;
    const rule = editRule(current, input, transactions);
    // 本期已入帳的規則會沿用該筆日期，不需要提醒
    if (!transactions.some(t => t.date === rule.lastProcessedDate)) noticeIfNextPeriod(current.lastProcessedDate, rule.lastProcessedDate);
    setRecurringRules(prev => prev.map(r => (r.id === id ? rule : r)));
  };

  const handleBackup = () => {
    const today = toDateKey(new Date());
    setLastBackup(today);
    saveLastBackup(today);
  };

  const monthKey = toMonthKey(currentDate);
  const month = currentDate.getMonth() + 1;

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

  return (
    <div className="min-h-screen">
      <header className="bg-surface border-b-2 border-gray-800 px-4 pb-3 pt-safe">
        <h1 className="max-w-lg mx-auto flex items-center gap-2 text-2xl font-black text-gray-800 whitespace-nowrap">
          {view === 'HOME' && <CircleDollarSign size={28} className="text-deep" strokeWidth={2.5} />}
          {view === 'HOME' ? '智能記帳' : view === 'RECURRING' ? '週期性交易' : TABS.find(t => t.view === view)?.label}
        </h1>
      </header>

      <main className="max-w-lg mx-auto p-4 pb-32">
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
                  <div key={type} className={`flex flex-wrap items-baseline justify-between gap-x-3 mt-2 px-3 py-2 rounded-xl ${isIncome ? 'bg-[#DDF6E6]' : 'bg-[#FFE3DE]'}`}>
                    <span className="text-base font-bold whitespace-nowrap">{month}月{isIncome ? '收入' : '支出'}</span>
                    <Amount value={isIncome ? total : -total} showPlus={isIncome} className={`ml-auto text-2xl ${isIncome ? 'text-emerald-800' : 'text-red-700'}`} />
                  </div>
                );
              })}
            </section>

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
                <div className="space-y-3">{sortedTransactions.map(t => <TransactionCard key={t.id} transaction={t} onEdit={setEditing} onDelete={setDeleteId} />)}</div>
              )}
            </section>
          </div>
        )}
        {view === 'STATS' && (
          <Suspense fallback={<p className="text-center py-16 font-bold text-lg text-gray-600">圖表載入中…</p>}>
            <StatsView transactions={transactions} />
          </Suspense>
        )}
        {view === 'RECURRING' && <RecurringView rules={recurringRules} onAddRule={handleAddRule} onEditRule={handleEditRule} onDeleteRule={id => setRecurringRules(prev => prev.filter(r => r.id !== id))} />}
        {view === 'SETTINGS' && (
          <SettingsView
            itemCount={items.length}
            lastBackup={lastBackup}
            themeName={THEMES.find(t => t.id === themeColor)?.name || ''}
            onOpen={name => (name === 'ITEMS' ? setItemsCategory(Category.FOOD) : setModal(name))}
          />
        )}
      </main>

      <nav className="fixed bottom-0 left-0 right-0 bg-surface border-t-2 border-gray-800 pb-safe z-30">
        <div className="relative max-w-lg mx-auto grid grid-cols-5 p-1.5">
          {TABS.map(({ view: name, label, Icon }, index) => (
            <button key={name} onClick={() => { setView(name); window.scrollTo(0, 0); }} aria-current={view === name ? 'page' : undefined} className={`flex flex-col items-center py-1.5 whitespace-nowrap ${index === 2 ? 'col-start-4' : ''} ${view === name ? 'text-deep' : 'text-gray-600'}`}>
              <Icon size={25} strokeWidth={2.5} /><span className="text-sm mt-0.5 font-bold">{label}</span>
            </button>
          ))}
          <button aria-label="新增交易" onClick={() => setModal('ADD')} className="absolute left-1/2 -translate-x-1/2 -top-6 w-14 h-14 bg-primary border-2 border-gray-900 text-white rounded-full shadow-sketch-bold flex items-center justify-center hover:scale-110 active:scale-95 transition-all"><Plus size={28} strokeWidth={4} /></button>
        </div>
      </nav>

      {(modal === 'ADD' || editing) && <TransactionForm transaction={editing} transactions={transactions} items={items} onSave={handleSave} onManageItems={setItemsCategory} onClose={closeForm} />}
      {itemsCategory && <ItemsModal items={items} initialCategory={itemsCategory} onChange={setItems} onClose={() => setItemsCategory(null)} />}
      {modal === 'EXPORT' && <ExportModal onClose={closeModal} transactions={transactions} recurringRules={recurringRules} items={items} onBackup={handleBackup} initialDate={currentDate} onSuccess={setNoticeMessage} />}
      {modal === 'IMPORT' && <ImportModal onClose={closeModal} onImport={handleImport} onSuccess={setNoticeMessage} />}
      <ThemeModal isOpen={modal === 'THEME'} onClose={closeModal} currentTheme={themeColor} onSelectTheme={setThemeColor} />
      <ConfirmModal isOpen={!!deleteId} title="刪除交易" message="這筆紀錄會被永遠擦掉喔，確定嗎？" onConfirm={() => { setTransactions(prev => prev.filter(t => t.id !== deleteId)); setDeleteId(null); }} onCancel={() => setDeleteId(null)} />
      <NoticeModal isOpen={!!noticeMessage} message={noticeMessage || ''} onClose={() => setNoticeMessage(null)} />
    </div>
  );
};

export default App;
