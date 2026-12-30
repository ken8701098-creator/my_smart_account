import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip, Bar, XAxis, YAxis, CartesianGrid, ComposedChart, Line, ReferenceLine } from 'recharts';
import { Transaction, TransactionType } from '../types';
import { addMonths, toMonthKey } from '../utils/date';
import { formatMoney } from '../utils/format';
import Amount from './Amount';
import { ChevronLeft, ChevronRight, Calendar, BarChart3, PieChart as PieChartIcon } from 'lucide-react';

interface Props {
  transactions: Transaction[];
}

// High-contrast accessible color palette for Pie Chart
const COLORS = [
  '#2563EB', // Blue 600
  '#EA580C', // Orange 600
  '#059669', // Emerald 600
  '#7C3AED', // Violet 600
  '#DB2777', // Pink 600
  '#0891B2', // Cyan 600
  '#DC2626', // Red 600
  '#D97706', // Amber 600
  '#4F46E5', // Indigo 600
  '#57534E', // Stone 600
  '#65A30D', // Lime 600
  '#92400E', // Amber 800
];

const formatAxis = (value: number) =>
  Math.abs(value) >= 1e8 ? `${value / 1e8}億` : Math.abs(value) >= 1e4 ? `${value / 1e4}萬` : value.toLocaleString();

type ViewMode = 'MONTH' | 'YEAR';

const StatsView: React.FC<Props> = ({ transactions }) => {
  // State to track the currently viewed date and mode
  const [viewDate, setViewDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<ViewMode>('MONTH');

  // Helper to change date based on mode
  const changeDate = (delta: number) => {
    setViewDate(prev => addMonths(prev, viewMode === 'MONTH' ? delta : delta * 12));
  };

  // Format header string
  const headerDateString = viewMode === 'MONTH' 
    ? `${viewDate.getFullYear()}年 ${viewDate.getMonth() + 1}月`
    : `${viewDate.getFullYear()}年`;

  // --- MONTHLY VIEW LOGIC ---
  const currentMonthKey = toMonthKey(viewDate);

  const monthlyTransactions = useMemo(() => {
    return transactions.filter(t => toMonthKey(t.date) === currentMonthKey);
  }, [transactions, currentMonthKey, viewMode]);

  const expenseTransactions = useMemo(() => {
    return monthlyTransactions.filter(t => t.type === TransactionType.EXPENSE);
  }, [monthlyTransactions]);

  const categoryData = useMemo(() => {
    const map = new Map<string, number>();
    expenseTransactions.forEach(t => {
      map.set(t.category, (map.get(t.category) || 0) + t.amount);
    });
    return Array.from(map.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [expenseTransactions]);

  const currentMonthExpenseTotal = useMemo(() => {
    return expenseTransactions.reduce((sum, t) => sum + t.amount, 0);
  }, [expenseTransactions]);

  const currentMonthIncomeTotal = useMemo(() => {
    return monthlyTransactions
      .filter(t => t.type === TransactionType.INCOME)
      .reduce((sum, t) => sum + t.amount, 0);
  }, [monthlyTransactions]);

  const currentMonthBalance = currentMonthIncomeTotal - currentMonthExpenseTotal;


  // --- YEARLY VIEW LOGIC ---
  const yearlyData = useMemo(() => {
    if (viewMode !== 'YEAR') return [];
    
    const yearStr = viewDate.getFullYear().toString();
    // Filter ALL transactions for the year
    const yearTransactions = transactions.filter(t => toMonthKey(t.date).startsWith(yearStr));
    
    // Initialize array for 12 months
    const monthlyStats = Array(12).fill(0).map(() => ({ income: 0, expense: 0 }));
    
    yearTransactions.forEach(t => {
        const d = new Date(t.date);
        const m = d.getMonth();
        if (t.type === TransactionType.EXPENSE) {
            monthlyStats[m].expense += t.amount;
        } else {
            monthlyStats[m].income += t.amount;
        }
    });

    return monthlyStats.map((stat, index) => ({
        name: `${index + 1}月`,
        expense: stat.expense,
        income: stat.income,
        balance: stat.income - stat.expense
    }));
  }, [transactions, viewDate, viewMode]);

  const currentYearTotals = useMemo(() => {
     if (viewMode !== 'YEAR') return { income: 0, expense: 0, balance: 0 };
     return yearlyData.reduce((acc, curr) => ({
         income: acc.income + curr.income,
         expense: acc.expense + curr.expense,
         balance: acc.balance + curr.balance
     }), { income: 0, expense: 0, balance: 0 });
  }, [yearlyData, viewMode]);

  // 點選的月份明細固定顯示在圖表上方，不會被捲動範圍切掉
  const [selectedMonth, setSelectedMonth] = useState(() => new Date().getMonth());
  const chartScrollRef = useRef<HTMLDivElement>(null);
  const selected = yearlyData[selectedMonth];

  // 進入年檢視時，先捲到目前選取的月份
  useEffect(() => {
    const box = chartScrollRef.current;
    if (viewMode === 'YEAR' && box) box.scrollLeft = (box.scrollWidth * (selectedMonth + 1.5)) / 13 - box.clientWidth / 2;
  }, [viewMode]);

  // Use absolute black for maximum prominence
  const axisColor = '#000000'; 

  return (
    <div className="space-y-4">
      
      {/* View Mode Toggle */}
      <div className="flex p-1.5 bg-gray-200/80 rounded-2xl border-2 border-gray-800">
        <button
          onClick={() => setViewMode('MONTH')}
          className={`flex-1 py-2.5 min-w-0 rounded-xl text-lg font-black flex items-center justify-center gap-2 transition-all ${
            viewMode === 'MONTH'
              ? 'bg-white text-deep shadow-sm border-2 border-primary'
              : 'text-gray-600 hover:text-gray-800'
          }`}
        >
          <PieChartIcon size={22} strokeWidth={2.5} />
          月檢視
        </button>
        <button
          onClick={() => setViewMode('YEAR')}
          className={`flex-1 py-2.5 min-w-0 rounded-xl text-lg font-black flex items-center justify-center gap-2 transition-all ${
            viewMode === 'YEAR'
              ? 'bg-white text-deep shadow-sm border-2 border-primary'
              : 'text-gray-600 hover:text-gray-800'
          }`}
        >
          <BarChart3 size={22} strokeWidth={2.5} />
          年檢視
        </button>
      </div>

      {/* Date Navigation Header */}
      <div className="flex items-center justify-between bg-surface p-1.5 rounded-2xl shadow-sm border-2 border-gray-800">
        <button 
            onClick={() => changeDate(-1)}
            className="p-2 rounded-xl hover:bg-gray-100 active:scale-95 transition-all border-2 border-transparent hover:border-gray-200"
        >
            <ChevronLeft size={24} className="text-gray-800" strokeWidth={2.5}/>
        </button>
        
        <div className="flex items-center gap-2">
            <Calendar size={20} className="text-deep" strokeWidth={2.5} />
            <h2 className="text-xl font-black text-gray-800 whitespace-nowrap">
                {headerDateString}
            </h2>
        </div>

        <button 
            onClick={() => changeDate(1)}
            className="p-2 rounded-xl hover:bg-gray-100 active:scale-95 transition-all border-2 border-transparent hover:border-gray-200"
            disabled={viewMode === 'MONTH' && viewDate > new Date()} 
        >
            <ChevronRight size={24} className="text-gray-800" strokeWidth={2.5}/>
        </button>
      </div>

      {/* Content Area */}
      {viewMode === 'MONTH' ? (
        // --- MONTHLY PIE CHART ---
        monthlyTransactions.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-72 text-gray-500 border-2 border-dashed border-gray-300 rounded-3xl bg-white/50 transform rotate-1">
                <p className="font-bold text-2xl">{viewDate.getMonth() + 1}月 沒有交易紀錄</p>
                <p className="text-lg mt-2">該月份尚無數據可顯示</p>
            </div>
        ) : (
            <div className="bg-surface p-4 rounded-3xl shadow-sm border-2 border-gray-800 transition-colors">
                <div className="flex flex-col gap-3 mb-6 border-b-2 border-dashed border-gray-200 pb-4">
                     <h3 className="text-2xl font-black text-gray-900">支出類別分佈</h3>
                     <div className="flex flex-wrap items-center gap-2">
                         <div className="flex items-center gap-1 bg-emerald-50 px-2 py-1 rounded-lg border border-emerald-100">
                            <span className="text-sm font-bold text-emerald-700">收</span>
                            <span className="text-base font-black text-emerald-600">${currentMonthIncomeTotal.toLocaleString()}</span>
                         </div>
                         <div className="flex items-center gap-1 bg-red-50 px-2 py-1 rounded-lg border border-red-100">
                             <span className="text-sm font-bold text-red-700">支</span>
                             <span className="text-base font-black text-red-500">${currentMonthExpenseTotal.toLocaleString()}</span>
                         </div>
                         <div className={`flex items-center gap-1 px-3 py-1 rounded-lg border-2 ${currentMonthBalance >= 0 ? 'bg-gray-800 text-white border-gray-800' : 'bg-red-100 text-red-600 border-red-200'}`}>
                             <span className="text-sm font-bold opacity-80">餘</span>
                             <span className="text-lg font-black">{formatMoney(currentMonthBalance)}</span>
                         </div>
                     </div>
                </div>
                
                {expenseTransactions.length > 0 ? (
                    <>
                    <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                        <Pie
                            data={categoryData}
                            cx="50%"
                            cy="50%"
                            innerRadius="55%"
                            outerRadius="92%"
                            paddingAngle={3}
                            dataKey="value"
                            stroke={'#000000'}
                            strokeWidth={3}
                        >
                            {categoryData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                        </Pie>
                        <Tooltip 
                            formatter={(value: number) => formatMoney(value)}
                            contentStyle={{
                                backgroundColor: '#fff',
                                borderColor: '#000000',
                                borderWidth: '3px',
                                color: '#000',
                                borderRadius: '12px',
                                fontWeight: '900',
                                fontSize: '18px',
                                boxShadow: '5px 5px 0px 0px rgba(0, 0, 0, 0.2)'
                            }}
                            itemStyle={{ color: '#000000' }}
                        />
                        </PieChart>
                    </ResponsiveContainer>
                    </div>
                    <ul className="mt-4">
                        {categoryData.map((entry, index) => (
                            <li key={entry.name} className="flex items-center gap-2 py-2 border-t-2 border-dashed border-gray-200 text-gray-800">
                                <span className="w-4 h-4 flex-shrink-0 rounded border-2 border-gray-800" style={{ backgroundColor: COLORS[index % COLORS.length] }}></span>
                                <div className="flex flex-1 min-w-0 flex-wrap items-baseline justify-between gap-x-3">
                                    <span className="text-base font-bold whitespace-nowrap">{entry.name} {Math.round((entry.value / currentMonthExpenseTotal) * 100)}%</span>
                                    <Amount value={entry.value} className="ml-auto text-lg" />
                                </div>
                            </li>
                        ))}
                    </ul>
                    </>
                ) : (
                    <div className="h-80 flex items-center justify-center text-gray-500 font-bold text-xl">本月無支出</div>
                )}
            </div>
        )
      ) : (
        // --- YEARLY COMPOSED CHART (Income/Expense/Balance) ---
        <div className="bg-surface p-4 rounded-3xl shadow-sm border-2 border-gray-800 transition-colors">
             <div className="flex flex-col gap-2 mb-6 border-b-2 border-dashed border-gray-200 pb-4">
                 <h3 className="text-2xl font-black text-gray-900">年度收支趨勢</h3>
                 <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-gray-500">年結餘:</span>
                    <span className={`text-xl font-black ${currentYearTotals.balance >= 0 ? 'text-gray-800' : 'text-red-500'}`}>
                        {formatMoney(currentYearTotals.balance)}
                    </span>
                    <span className="text-sm font-bold text-gray-600 whitespace-nowrap">收 {formatMoney(currentYearTotals.income)}</span>
                    <span className="text-sm font-bold text-gray-600 whitespace-nowrap">支 {formatMoney(currentYearTotals.expense)}</span>
                 </div>
             </div>

             {selected && (
                <div aria-live="polite" className="mb-3 p-3 rounded-2xl border-2 border-gray-800 bg-deep/10 text-gray-800">
                    <p className="flex flex-wrap items-baseline justify-between gap-x-3">
                        <b className="text-xl font-black">{selected.name}</b>
                        <span className="text-sm font-bold text-gray-600">點圖表可換月份</span>
                    </p>
                    {([['收入', selected.income, 'text-emerald-800'], ['支出', selected.expense, 'text-red-700'], ['結餘', selected.balance, selected.balance < 0 ? 'text-red-700' : 'text-gray-800']] as const).map(([label, value, color]) => (
                        <div key={label} className="flex flex-wrap items-baseline justify-between gap-x-3 text-base font-bold">
                            {label}<Amount value={value} className={`ml-auto text-lg ${color}`} />
                        </div>
                    ))}
                </div>
             )}

             <div ref={chartScrollRef} className="w-full overflow-x-auto pb-4">
                <div className="min-w-[800px] h-96"> 
                    <ResponsiveContainer width="100%" height="100%">
                        <ComposedChart 
                            data={yearlyData} 
                            onClick={state => { if (state?.activeLabel) setSelectedMonth(parseInt(String(state.activeLabel), 10) - 1); }}
                            margin={{ top: 20, right: 10, left: 10, bottom: 20 }} 
                        >
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                            <XAxis 
                                dataKey="name" 
                                axisLine={{ stroke: '#000', strokeWidth: 2 }}
                                tickLine={false}
                                dy={15}
                                tick={{ fill: axisColor, fontSize: 16, fontWeight: '900' }}
                            />
                            <YAxis 
                                axisLine={{ stroke: '#000', strokeWidth: 2 }}
                                tickLine={false}
                                tick={{ fill: axisColor, fontSize: 15, fontWeight: '900' }}
                                width={76}
                                tickFormatter={formatAxis}
                            />
                            {selected && <ReferenceLine x={selected.name} stroke="rgb(var(--color-primary) / 0.3)" strokeWidth={54} />}
                            <Legend wrapperStyle={{ paddingTop: '30px', fontWeight: '900', fontSize: '16px', color: axisColor }} />
                            
                            <Bar dataKey="income" name="收入" fill="#10b981" radius={[4, 4, 0, 0]} barSize={20} />
                            <Bar dataKey="expense" name="支出" fill="#f87171" radius={[4, 4, 0, 0]} barSize={20} />
                            <Line type="monotone" dataKey="balance" name="結餘" stroke="#000000" strokeWidth={4} dot={{ r: 6, strokeWidth: 3, fill: '#fff', stroke: '#000000' }} />
                        </ComposedChart>
                    </ResponsiveContainer>
                </div>
             </div>
             
             {currentYearTotals.income === 0 && currentYearTotals.expense === 0 && (
                <div className="text-center text-lg font-bold text-gray-500 mt-2">
                    該年度尚無交易資料
                </div>
             )}
        </div>
      )}
    </div>
  );
};

export default StatsView;
