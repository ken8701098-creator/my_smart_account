import React from 'react';
import { ChevronRight, FileDown, FileUp, ListChecks, LucideIcon, Palette } from 'lucide-react';

interface Props {
  itemCount: number;
  lastBackup: string | null;
  themeName: string;
  onOpen: (modal: 'ITEMS' | 'EXPORT' | 'IMPORT' | 'THEME') => void;
}

const SettingsView: React.FC<Props> = ({ itemCount, lastBackup, themeName, onOpen }) => {
  const groups: { title: string; rows: { modal: Parameters<Props['onOpen']>[0]; Icon: LucideIcon; label: string; detail: string }[] }[] = [
    { title: '記帳', rows: [{ modal: 'ITEMS', Icon: ListChecks, label: '常用項目', detail: `目前 ${itemCount} 個` }] },
    {
      title: '資料', rows: [
        { modal: 'EXPORT', Icon: FileDown, label: '匯出備份', detail: lastBackup ? `上次完整備份：${lastBackup.replace(/-/g, '/')}` : '還沒有完整備份過' },
        { modal: 'IMPORT', Icon: FileUp, label: '匯入還原', detail: '換手機時使用' }
      ]
    },
    { title: '外觀', rows: [{ modal: 'THEME', Icon: Palette, label: '風格', detail: `目前：${themeName}` }] }
  ];

  return (
    <div className="space-y-4">
      {groups.map(group => (
        <section key={group.title}>
          <h2 className="mb-1.5 ml-1 text-base font-black text-gray-800">{group.title}</h2>
          <div className="bg-surface rounded-2xl border-2 border-gray-800 divide-y-2 divide-dashed divide-gray-300">
            {group.rows.map(({ modal, Icon, label, detail }) => (
              <button key={modal} onClick={() => onOpen(modal)} className="w-full flex items-center gap-3 px-3.5 py-3 text-left text-gray-800">
                <Icon size={24} strokeWidth={2.4} className="flex-shrink-0 text-deep" />
                <span className="flex-1 min-w-0">
                  <span className="block text-lg font-black">{label}</span>
                  <span className="block text-sm font-bold text-gray-600">{detail}</span>
                </span>
                <ChevronRight size={20} strokeWidth={2.5} className="flex-shrink-0" />
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
};

export default SettingsView;
