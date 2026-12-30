import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { addMonths, toDateKey } from '../utils/date';

interface Props {
  value: string; // YYYY-MM-DD
  onSelect: (date: string) => void;
  onClose: () => void;
}

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];

// 手機內建的日期視窗有最小寬度，放大顯示時會超出螢幕，因此使用自己的月曆
const DatePickerModal: React.FC<Props> = ({ value, onSelect, onClose }) => {
  const [shown, setShown] = useState(() => new Date(Number(value.slice(0, 4)), Number(value.slice(5, 7)) - 1, 1));
  const today = new Date();
  const todayKey = toDateKey(today);
  const year = shown.getFullYear();
  const month = shown.getMonth();
  const dayCount = new Date(year, month + 1, 0).getDate();
  const firstYear = Math.min(year, today.getFullYear() - 10);
  const lastYear = Math.max(year, today.getFullYear() + 1);

  const pick = (key: string) => {
    onSelect(key);
    onClose();
  };

  const arrowClass = 'flex-shrink-0 p-1.5 text-gray-800 rounded-xl active:bg-gray-200';
  const selectClass = 'min-w-0 px-2 py-1.5 bg-deep/10 border-2 border-gray-800 rounded-xl text-lg font-black text-gray-800 text-center appearance-none outline-none';
  const actionClass = 'flex-1 py-2 border-2 border-gray-800 rounded-xl text-lg font-black whitespace-nowrap';

  return (
    <div onClick={onClose} className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-3">
      <div role="dialog" aria-modal="true" aria-label="選擇日期" onClick={e => e.stopPropagation()} className="w-full max-w-sm max-h-full overflow-y-auto bg-surface p-3 rounded-3xl border-4 border-gray-800">
        <div className="flex items-center justify-between mb-2">
          <button type="button" aria-label="上個月" onClick={() => setShown(d => addMonths(d, -1))} className={arrowClass}><ChevronLeft size={26} strokeWidth={3} /></button>
          <div className="flex flex-wrap justify-center gap-1.5 min-w-0">
            <select aria-label="年份" value={year} onChange={e => setShown(new Date(Number(e.target.value), month, 1))} className={selectClass}>
              {Array.from({ length: lastYear - firstYear + 1 }, (_, i) => firstYear + i).map(y => <option key={y} value={y}>{y}年</option>)}
            </select>
            <select aria-label="月份" value={month} onChange={e => setShown(new Date(year, Number(e.target.value), 1))} className={selectClass}>
              {Array.from({ length: 12 }, (_, m) => <option key={m} value={m}>{m + 1}月</option>)}
            </select>
          </div>
          <button type="button" aria-label="下個月" onClick={() => setShown(d => addMonths(d, 1))} className={arrowClass}><ChevronRight size={26} strokeWidth={3} /></button>
        </div>

        <div className="grid grid-cols-7 text-center tabular-nums">
          {WEEKDAYS.map(w => <span key={w} className="py-1 text-base font-bold text-gray-600">{w}</span>)}
          {Array.from({ length: dayCount }, (_, i) => {
            const day = new Date(year, month, i + 1);
            const key = toDateKey(day);
            const selected = key === value;
            return (
              <button
                key={key}
                type="button"
                aria-label={`${month + 1}月${i + 1}日`}
                aria-pressed={selected}
                onClick={() => pick(key)}
                style={i === 0 ? { gridColumnStart: day.getDay() + 1 } : undefined}
                className={`h-11 flex items-center justify-center rounded-xl border-2 text-lg font-bold ${selected ? 'bg-deep border-gray-800 text-white' : key === todayKey ? 'border-deep text-deep' : 'border-transparent text-gray-800 active:bg-gray-200'}`}
              >{i + 1}</button>
            );
          })}
        </div>

        <div className="flex gap-2 mt-3">
          <button type="button" onClick={onClose} className={`${actionClass} bg-white text-gray-800`}>取消</button>
          <button type="button" onClick={() => pick(todayKey)} className={`${actionClass} bg-deep text-white`}>今天</button>
        </div>
      </div>
    </div>
  );
};

export default DatePickerModal;
