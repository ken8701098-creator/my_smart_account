import React, { useState } from 'react';
import { ChevronDown, Pencil, Trash2, X } from 'lucide-react';
import { Category, FavoriteItem } from '../types';
import { hasItem } from '../utils/items';

interface Props {
  items: FavoriteItem[];
  initialCategory: Category;
  onChange: (items: FavoriteItem[]) => void;
  onClose: () => void;
}

const ItemsModal: React.FC<Props> = ({ items, initialCategory, onChange, onClose }) => {
  const [category, setCategory] = useState(initialCategory);
  const [newName, setNewName] = useState('');
  const [editing, setEditing] = useState<{ from: string; to: string } | null>(null);
  const [error, setError] = useState('');
  const names = items.filter(i => i.category === category).map(i => i.name);

  const validate = (name: string) => {
    const message = !name ? '請輸入項目名稱' : hasItem(items, category, name) ? `「${name}」已經在清單裡了` : '';
    setError(message);
    return !message;
  };

  const addItem = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newName.trim();
    if (!validate(name)) return;
    onChange([...items, { category, name }]);
    setNewName('');
  };

  const renameItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const name = editing.to.trim();
    if (name !== editing.from) {
      if (!validate(name)) return;
      onChange(items.map(i => (i.category === category && i.name === editing.from ? { ...i, name } : i)));
    }
    setEditing(null);
    setError('');
  };

  const inputClass = 'flex-1 min-w-0 px-3 py-2 border-2 border-gray-800 rounded-xl text-lg font-bold text-gray-800 outline-none focus:bg-deep/10';
  const buttonClass = 'px-4 py-2 bg-deep text-white border-2 border-gray-800 rounded-xl text-base font-black whitespace-nowrap';

  return (
    <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center backdrop-blur-sm p-4">
      <div className="bg-surface w-full max-w-md max-h-full flex flex-col rounded-3xl p-4 shadow-2xl border-4 border-gray-800">
        <div className="flex justify-between items-center gap-2 mb-3">
          <h3 className="text-2xl font-black text-gray-800">常用項目</h3>
          <button onClick={onClose} aria-label="關閉" className="p-2 bg-gray-100 border-2 border-gray-800 rounded-full text-gray-800"><X size={20} strokeWidth={3} /></button>
        </div>

        <div className="relative mb-2">
          <select aria-label="類別" value={category} onChange={e => { setCategory(e.target.value as Category); setEditing(null); setError(''); }} className="w-full px-3 py-2 border-2 border-gray-800 rounded-xl text-lg font-bold text-gray-800 bg-deep/10 appearance-none outline-none">
            {Object.values(Category).map(c => <option key={c} value={c}>{c}（{items.filter(i => i.category === c).length}）</option>)}
          </select>
          <ChevronDown size={20} strokeWidth={3} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-700" />
        </div>
        <form onSubmit={addItem} className="flex gap-2">
          <input value={newName} onChange={e => setNewName(e.target.value)} placeholder="新的項目" aria-label="新的項目" autoComplete="off" className={inputClass} />
          <button type="submit" className={buttonClass}>新增</button>
        </form>
        {error && <p role="alert" className="mt-2 text-base font-black text-red-700">{error}</p>}

        <ul className="mt-3 min-h-0 overflow-y-auto">
          {names.length === 0 && <li className="py-6 text-center text-base font-bold text-gray-600">「{category}」還沒有常用項目</li>}
          {names.map(name => (
            <li key={name} className="py-2 border-t-2 border-dashed border-gray-300">
              {editing?.from === name ? (
                <form onSubmit={renameItem} className="flex gap-2">
                  <input autoFocus value={editing.to} onChange={e => setEditing({ from: name, to: e.target.value })} aria-label="項目名稱" autoComplete="off" className={inputClass} />
                  <button type="submit" className={buttonClass}>儲存</button>
                </form>
              ) : (
                <div className="flex flex-wrap items-center justify-end gap-x-3 text-base font-bold">
                  <span className="mr-auto text-lg text-gray-800 break-all">{name}</span>
                  <button onClick={() => { setEditing({ from: name, to: name }); setError(''); }} className="flex items-center gap-1 py-1.5 text-deep whitespace-nowrap"><Pencil size={17} strokeWidth={2.5} />改名</button>
                  <button onClick={() => onChange(items.filter(i => !(i.category === category && i.name === name)))} className="flex items-center gap-1 py-1.5 text-gray-600 whitespace-nowrap"><Trash2 size={18} strokeWidth={2.5} />刪除</button>
                </div>
              )}
            </li>
          ))}
        </ul>
        <p className="pt-2 text-sm font-bold text-gray-600">改名或刪除只影響選單，不會改到以前的紀錄。</p>
      </div>
    </div>
  );
};

export default ItemsModal;
