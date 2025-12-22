
import React, { useState, useEffect, useMemo } from 'react';
import { Home, PieChart, Plus, Wallet, ArrowUpDown, Palette, CalendarClock, ChevronLeft, ChevronRight, Calendar, Calculator, CircleDollarSign, FileDown, FileUp } from 'lucide-react';
import { Transaction, TransactionType, ViewState, Category, MonthlyBudget, ThemeColor, RecurringTransaction, RecurringFrequency } from './types';
import { 
  loadTransactions, saveTransactions, 
  loadBudget, saveBudget, 
  loadThemeColor, saveThemeColor,
  loadRecurringTransactions, saveRecurringTransactions
} from './services/storageService';
import TransactionCard from './components/TransactionCard';
import AddTransactionModal from './components/AddTransactionModal';
import ConfirmModal from './components/ConfirmModal';
import ThemeModal from './components/ThemeModal';
import RecurringRulesModal from './components/RecurringRulesModal';
import BudgetModal from './components/BudgetModal';
import StatsView from './components/StatsView';
import AIAdvisorView from './components/AIAdvisorView';
import NoticeModal from './components/NoticeModal';
import ExportModal from './components/ExportModal';
import ImportModal from './components/ImportModal';

// Cute doodle SVGs
const CatDoodle = () => (
  <svg width="60" height="60" viewBox="0 0 100 100" className="opacity-80" style={{ transform: 'rotate(-10deg)' }}>
    <path d="M20 70 Q 10 30 40 30 Q 50 10 60 30 Q 90 30 80 70 Z" fill="#fff" stroke="currentColor" strokeWidth="3" fillOpacity="0.4" />
    <path d="M35 50 Q 40 55 45 50" stroke="currentColor" strokeWidth="3" fill="none" />
    <path d="M55 50 Q 60 55 65 50" stroke="currentColor" strokeWidth="3" fill="none" />
    <circle cx="50" cy="60" r="3" fill="currentColor" />
  </svg>
);

const StarDoodle = ({ className }: { className?: string }) => (
  <svg width="24" height="24" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
  </svg>
);

const CloudDoodle = () => (
   <svg width="100" height="60" viewBox="0 0 100 60" className="opacity-20 absolute -top-4 right-10">
      <path d="M10 40 Q 10 20 30 20 Q 40 5 60 20 Q 80 10 90 30 Q 100 50 80 55 L 20 55 Q 0 50 10 40" fill="white" stroke="currentColor" strokeWidth="2"/>
   </svg>
);

const App: React.FC = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [recurringRules, setRecurringRules] = useState<RecurringTransaction[]>([]);
  const [monthlyBudget, setMonthlyBudget] = useState<MonthlyBudget>(0);
  const [view, setView] = useState<ViewState>('HOME');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isThemeModalOpen, setIsThemeModalOpen] = useState(false);
  const [isRecurringModalOpen, setIsRecurringModalOpen] = useState(false);
  const [isBudgetModalOpen, setIsBudgetModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [themeColor, setThemeColor] = useState<ThemeColor>(() => loadThemeColor());
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<'DATE' | 'AMOUNT' | 'CATEGORY'>('DATE');
  const [sortOrder, setSortOrder] = useState<'ASC' | 'DESC'>('DESC');

  useEffect(() => {
    const loadedTransactions = loadTransactions();
    const loadedRules = loadRecurringTransactions();
    setMonthlyBudget(loadBudget());

    const today = new Date();
    const currentDay = today.getDate();
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();
    
    let newTransactions: Transaction[] = [];
    let rulesUpdated = false;

    const updatedRules = loadedRules.map(rule => {
      const frequency = rule.frequency || RecurringFrequency.MONTHLY;
      const lastRun = rule.lastProcessedDate ? new Date(rule.lastProcessedDate) : null;
      let shouldRun = false;

      if (frequency === RecurringFrequency.MONTHLY) {
        const ranThisMonth = lastRun && lastRun.getMonth() === currentMonth && lastRun.getFullYear() === currentYear;
        if (!ranThisMonth && currentDay >= rule.dayOfMonth) shouldRun = true;
      } else if (frequency === RecurringFrequency.YEARLY) {
        const ranThisYear = lastRun && lastRun.getFullYear() === currentYear;
        const isTargetMonth = rule.monthOfYear ? (rule.monthOfYear - 1) === currentMonth : false;
        if (!ranThisYear && isTargetMonth && currentDay >= rule.dayOfMonth) shouldRun = true;
      }

      if (shouldRun) {
        const newTx: Transaction = {
          id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
          amount: rule.amount, type: rule.type, category: rule.category,
          note: rule.note ? `(自動) ${rule.note}` : `(自動) ${rule.category}`,
          date: new Date().toISOString()
        };
        newTransactions.push(newTx);
        rulesUpdated = true;
        return { ...rule, lastProcessedDate: new Date().toISOString() };
      }
      return rule;
    });

    if (newTransactions.length > 0) {
      setTransactions([...newTransactions, ...loadedTransactions]);
    } else {
      setTransactions(loadedTransactions);
    }

    if (rulesUpdated) {
      setRecurringRules(updatedRules);
      saveRecurringTransactions(updatedRules);
    } else {
      setRecurringRules(loadedRules);
    }
  }, []);

  useEffect(() => {
    const root = window.document.documentElement;
    root.setAttribute('data-theme', themeColor);
    saveThemeColor(themeColor);
  }, [themeColor]);

  useEffect(() => { saveTransactions(transactions); }, [transactions]);
  useEffect(() => { saveRecurringTransactions(recurringRules); }, [recurringRules]);
  useEffect(() => { saveBudget(monthlyBudget); }, [monthlyBudget]);

  const handleAddTransaction = (amount: number, type: TransactionType, category: Category, note: string, date: string) => {
    const newTransaction: Transaction = {
      id: Date.now().toString(),
      amount, type, category, note,
      date: new Date(date).toISOString()
    };
    setTransactions(prev => [newTransaction, ...prev]);
  };

  const handleImportData = ({ transactions: newTx, rules: newRules }: { transactions: Transaction[], rules: RecurringTransaction[] }) => {
    setTransactions(prev => [...newTx, ...prev]);
    // 規則部分，我們採「聯集」方式，避免重複匯入可以手動刪除
    setRecurringRules(prev => [...newRules, ...prev]);
  };

  const onRequestDelete = (id: string) => setDeleteId(id);
  const confirmDelete = () => {
    if (deleteId) {
      setTransactions(prev => prev.filter(t => t.id !== deleteId));
      setDeleteId(null);
    }
  };

  const handleAddRecurringRule = (rule: Omit<RecurringTransaction, 'id' | 'lastProcessedDate'>) => {
    const today = new Date();
    const currentDay = today.getDate();
    const currentMonth = today.getMonth();
    let isPastDate = false;
    const frequency = rule.frequency || RecurringFrequency.MONTHLY;

    if (frequency === RecurringFrequency.MONTHLY) {
      if (currentDay > rule.dayOfMonth) isPastDate = true;
    } else if (frequency === RecurringFrequency.YEARLY) {
      const isTargetMonth = rule.monthOfYear ? (rule.monthOfYear - 1) === currentMonth : false;
      const monthPassed = rule.monthOfYear ? (rule.monthOfYear - 1) < currentMonth : false;
      if (monthPassed || (isTargetMonth && currentDay > rule.dayOfMonth)) isPastDate = true;
    }

    let initialLastProcessedDate = null;
    if (isPastDate) {
      initialLastProcessedDate = new Date().toISOString();
      setNoticeMessage("新增的週期性交易日期已超過，會在下個週期才執行");
    }

    const newRule: RecurringTransaction = {
      ...rule,
      id: Date.now().toString(),
      lastProcessedDate: initialLastProcessedDate
    };
    setRecurringRules(prev => [...prev, newRule]);
  };

  const handleDeleteRecurringRule = (id: string) => setRecurringRules(prev => prev.filter(r => r.id !== id));

  const changeMonth = (delta: number) => {
    setCurrentDate(prev => {
      const newDate = new Date(prev);
      newDate.setMonth(newDate.getMonth() + delta);
      return newDate;
    });
  };

  const currentMonthKey = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;
  const headerDateString = `${currentDate.getFullYear()}年 ${currentDate.getMonth() + 1}月`;

  const monthlyTransactions = useMemo(() => transactions.filter(t => t.date.startsWith(currentMonthKey)), [transactions, currentMonthKey]);
  const sortedMonthlyTransactions = useMemo(() => {
    return [...monthlyTransactions].sort((a, b) => {
      let comparison = 0;
      switch (sortBy) {
        case 'DATE': comparison = new Date(a.date).getTime() - new Date(b.date).getTime(); break;
        case 'AMOUNT': comparison = a.amount - b.amount; break;
        case 'CATEGORY': comparison = a.category.localeCompare(b.category); break;
      }
      return sortOrder === 'ASC' ? comparison : -comparison;
    });
  }, [monthlyTransactions, sortBy, sortOrder]);

  const totalBalance = transactions.reduce((acc, curr) => curr.type === TransactionType.INCOME ? acc + curr.amount : acc - curr.amount, 0);
  const monthlyIncome = monthlyTransactions.filter(t => t.type === TransactionType.INCOME).reduce((acc, t) => acc + t.amount, 0);
  const monthlyExpense = monthlyTransactions.filter(t => t.type === TransactionType.EXPENSE).reduce((acc, t) => acc + t.amount, 0);

  const budgetProgress = useMemo(() => monthlyBudget <= 0 ? 0 : (monthlyExpense / monthlyBudget) * 100, [monthlyExpense, monthlyBudget]);
  let progressColor = "bg-emerald-500";
  let progressTextColor = "text-emerald-600";
  if (budgetProgress >= 80) { progressColor = "bg-red-500"; progressTextColor = "text-red-500"; }
  else if (budgetProgress >= 50) { progressColor = "bg-amber-500"; progressTextColor = "text-amber-600"; }

  return (
    <div className="min-h-screen font-sans selection:bg-primary/20 transition-colors duration-300">
      <header className="sticky top-0 z-50 bg-surface/90 backdrop-blur-md border-b-2 border-gray-800 px-4 sm:px-6 py-4 shadow-sm">
        <div className="max-w-lg mx-auto flex flex-row items-center justify-between">
          <div className="flex flex-col items-start relative">
            <div className="flex items-center gap-2 group">
              <CircleDollarSign size={28} className="text-primary transform group-hover:rotate-12 transition-transform duration-300" strokeWidth={3} />
              <h1 className="text-2xl sm:text-3xl font-black text-gray-800 tracking-tighter transform -rotate-1 relative z-10">智能記帳</h1>
            </div>
            <div className="absolute -bottom-1 left-7 w-20 h-1.5 bg-primary/20 rounded-full -rotate-1"></div>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2">
             <button onClick={() => setIsImportModalOpen(true)} className="p-2 sm:p-2.5 rounded-xl border-2 border-gray-800 bg-emerald-50 text-emerald-600 hover:shadow-sketch active:translate-y-0.5 transition-all"><FileUp size={22} strokeWidth={2.5} /></button>
             <button onClick={() => setIsExportModalOpen(true)} className="p-2 sm:p-2.5 rounded-xl border-2 border-gray-800 bg-white text-gray-800 hover:shadow-sketch active:translate-y-0.5 transition-all"><FileDown size={22} strokeWidth={2.5} /></button>
             <button onClick={() => setIsBudgetModalOpen(true)} className="p-2 sm:p-2.5 rounded-xl border-2 border-gray-800 bg-white text-gray-800 hover:shadow-sketch active:translate-y-0.5 transition-all"><Calculator size={22} strokeWidth={2.5} /></button>
             <button onClick={() => setIsRecurringModalOpen(true)} className="p-2 sm:p-2.5 rounded-xl border-2 border-gray-800 bg-white text-gray-800 hover:shadow-sketch active:translate-y-0.5 transition-all"><CalendarClock size={22} strokeWidth={2.5} /></button>
             <button onClick={() => setIsThemeModalOpen(true)} className="p-2 sm:p-2.5 rounded-xl border-2 border-gray-800 bg-white text-gray-800 hover:shadow-sketch active:translate-y-0.5 transition-all"><Palette size={22} strokeWidth={2.5} /></button>
          </div>
        </div>
      </header>

      <main className="max-w-lg mx-auto p-6 pb-32">
        {view === 'HOME' && (
          <div className="space-y-6 animate-in fade-in duration-500">
            <div className="flex items-center justify-between bg-surface p-2 rounded-2xl shadow-sm border-2 border-gray-800">
                <button onClick={() => changeMonth(-1)} className="p-2 rounded-xl hover:bg-gray-100 active:scale-95 transition-all"><ChevronLeft size={24} strokeWidth={2.5}/></button>
                <div className="flex items-center gap-2"><Calendar size={20} className="text-primary" strokeWidth={2.5} /><span className="text-xl font-black text-gray-800 pt-1">{headerDateString}</span></div>
                <button onClick={() => changeMonth(1)} className="p-2 rounded-xl hover:bg-gray-100 active:scale-95 transition-all"><ChevronRight size={24} strokeWidth={2.5}/></button>
            </div>
            <div className="bg-primary text-white p-6 rounded-3xl border-4 border-gray-800 shadow-sketch-bold relative overflow-hidden transition-all duration-300">
              <div className="absolute top-2 right-4 text-white/50"><CloudDoodle /></div>
              <div className="absolute bottom-4 right-4 text-white/40"><CatDoodle /></div>
              <div className="relative z-10">
                <div className="flex items-center gap-2 mb-2 opacity-90"><StarDoodle className="w-5 h-5 text-yellow-300" /><p className="text-lg font-bold">總資產</p></div>
                <h2 className="text-6xl font-black mb-8 tracking-tighter drop-shadow-md decoration-white underline decoration-wavy decoration-2 underline-offset-8">${totalBalance.toLocaleString()}</h2>
                <div className="flex gap-4">
                  <div className="flex-1 bg-white/20 backdrop-blur-sm p-4 rounded-2xl border-2 border-white/40"><span className="text-base font-bold block mb-1">{currentDate.getMonth() + 1}月收入</span><p className="font-black text-2xl tracking-wide">+${monthlyIncome.toLocaleString()}</p></div>
                  <div className="flex-1 bg-white/20 backdrop-blur-sm p-4 rounded-2xl border-2 border-white/40"><span className="text-base font-bold block mb-1">{currentDate.getMonth() + 1}月支出</span><p className="font-black text-2xl tracking-wide">-${monthlyExpense.toLocaleString()}</p></div>
                </div>
              </div>
            </div>
            {monthlyBudget > 0 && (
                <div className="bg-surface p-5 rounded-2xl border-2 border-gray-800 shadow-sketch transition-all duration-300">
                   <div className="flex justify-between items-end mb-2"><span className="text-base font-black text-gray-700">本月預算使用</span><span className={`font-black text-xl ${progressTextColor}`}>{budgetProgress.toFixed(0)}%</span></div>
                   <div className="w-full bg-gray-100 rounded-full h-4 border-2 border-gray-800 overflow-hidden relative"><div className={`h-full transition-all duration-500 ${progressColor}`} style={{ width: `${Math.min(budgetProgress, 100)}%` }}></div></div>
                   <div className="flex justify-between mt-3 px-1">
                        <span className={`text-sm font-bold ${progressTextColor}`}>總預算 ${monthlyBudget.toLocaleString()}</span>
                        <span className={`text-sm font-black ${progressTextColor} ${budgetProgress >= 100 ? 'animate-pulse' : ''}`}>{budgetProgress >= 100 ? '已超出 ' : '剩餘可用 '}${Math.abs(monthlyBudget - monthlyExpense).toLocaleString()}</span>
                   </div>
                </div>
            )}
            <div>
              <div className="flex justify-between items-end mb-4 border-b-2 border-dashed border-gray-300 pb-2">
                <h3 className="text-2xl font-black text-gray-800 flex items-center gap-2"><span className="text-primary transform rotate-12">✎</span> {currentDate.getMonth() + 1}月紀錄</h3>
                <div className="flex items-center gap-2">
                  <select value={sortBy} onChange={(e) => setSortBy(e.target.value as any)} className="text-lg font-bold py-2 px-4 bg-white border-2 border-gray-800 rounded-xl outline-none appearance-none"><option value="DATE">日期</option><option value="AMOUNT">金額</option><option value="CATEGORY">分類</option></select>
                  <button onClick={() => setSortOrder(prev => prev === 'ASC' ? 'DESC' : 'ASC')} className="p-2 bg-white border-2 border-gray-800 rounded-xl text-gray-800"><ArrowUpDown size={22} strokeWidth={3} /></button>
                </div>
              </div>
              {sortedMonthlyTransactions.length === 0 ? (
                <div className="text-center py-16 text-gray-400 bg-white rounded-3xl border-2 border-dashed border-gray-300"><p className="font-bold text-xl text-gray-500">本月空空如也...</p></div>
              ) : (
                <div className="space-y-3">{sortedMonthlyTransactions.map(t => <TransactionCard key={t.id} transaction={t} onDelete={onRequestDelete} />)}</div>
              )}
            </div>
          </div>
        )}
        {view === 'STATS' && <div className="animate-in fade-in slide-in-from-right-4 duration-300"><StatsView transactions={transactions} monthlyBudget={monthlyBudget} onUpdateBudget={setMonthlyBudget} /></div>}
        {view === 'AI_ADVISOR' && <div className="animate-in fade-in slide-in-from-right-4 duration-300"><AIAdvisorView transactions={transactions} /></div>}
      </main>

      <button onClick={() => setIsModalOpen(true)} className="fixed bottom-24 right-6 w-14 h-14 bg-primary border-2 border-gray-900 text-white rounded-full shadow-sketch-bold flex items-center justify-center hover:scale-110 active:scale-95 transition-all z-40"><Plus size={28} strokeWidth={4} /></button>

      <nav className="fixed bottom-0 left-0 right-0 bg-surface/90 backdrop-blur-xl border-t-2 border-gray-800 pb-safe z-30 rounded-t-3xl shadow-sm">
        <div className="max-w-lg mx-auto flex justify-around items-center p-2">
          <button onClick={() => setView('HOME')} className={`flex flex-col items-center p-2 w-24 ${view === 'HOME' ? 'text-primary' : 'text-gray-400'}`}><Home size={28} strokeWidth={view === 'HOME' ? 3 : 2.5} /><span className="text-sm mt-1 font-bold">首頁</span></button>
          <button onClick={() => setView('STATS')} className={`flex flex-col items-center p-2 w-24 ${view === 'STATS' ? 'text-primary' : 'text-gray-400'}`}><PieChart size={28} strokeWidth={view === 'STATS' ? 3 : 2.5} /><span className="text-sm mt-1 font-bold">圖表</span></button>
          <button onClick={() => setView('AI_ADVISOR')} className={`flex flex-col items-center p-2 w-24 ${view === 'AI_ADVISOR' ? 'text-primary' : 'text-gray-400'}`}><Wallet size={28} strokeWidth={view === 'AI_ADVISOR' ? 3 : 2.5} /><span className="text-sm mt-1 font-bold">AI 顧問</span></button>
        </div>
      </nav>

      {isModalOpen && <AddTransactionModal onSave={handleAddTransaction} onClose={() => setIsModalOpen(false)} />}
      <BudgetModal isOpen={isBudgetModalOpen} onClose={() => setIsBudgetModalOpen(false)} currentBudget={monthlyBudget} onSave={setMonthlyBudget} recurringRules={recurringRules} transactions={transactions} />
      <ThemeModal isOpen={isThemeModalOpen} onClose={() => setIsThemeModalOpen(false)} currentTheme={themeColor} onSelectTheme={setThemeColor} />
      <RecurringRulesModal isOpen={isRecurringModalOpen} onClose={() => setIsRecurringModalOpen(false)} rules={recurringRules} onAddRule={handleAddRecurringRule} onDeleteRule={handleDeleteRecurringRule} />
      <ConfirmModal isOpen={!!deleteId} title="刪除交易" message="這筆紀錄會被永遠擦掉喔，確定嗎？" onConfirm={confirmDelete} onCancel={() => setDeleteId(null)} />
      <NoticeModal isOpen={!!noticeMessage} message={noticeMessage || ""} onClose={() => setNoticeMessage(null)} />
      <ExportModal isOpen={isExportModalOpen} onClose={() => setIsExportModalOpen(false)} transactions={transactions} recurringRules={recurringRules} initialDate={currentDate} onSuccess={(msg) => setNoticeMessage(msg)} />
      <ImportModal isOpen={isImportModalOpen} onClose={() => setIsImportModalOpen(false)} onImport={handleImportData} onSuccess={(msg) => setNoticeMessage(msg)} />
    </div>
  );
};

export default App;
