
import React, { useState } from 'react';
import { Transaction } from '../types';
import { analyzeFinances } from '../services/geminiService';
import { Sparkles, Bot, ScrollText, RefreshCw, ArrowUpRight } from 'lucide-react';

interface Props {
  transactions: Transaction[];
}

const AIAdvisorView: React.FC<Props> = ({ transactions }) => {
  const [analysis, setAnalysis] = useState<string>("");
  const [loading, setLoading] = useState(false);

  const handleAnalyze = async () => {
    setLoading(true);
    const result = await analyzeFinances(transactions);
    setAnalysis(result);
    setLoading(false);
  };

  return (
    <div className="flex flex-col h-full pb-24 space-y-6 animate-in fade-in duration-500">
      
      {/* Page Title & Action Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="relative">
          <h2 className="text-3xl font-black text-gray-800 flex items-center gap-2 transform -rotate-1">
            <Sparkles className="text-primary" size={28} />
            AI 財務顧問
          </h2>
          {/* Hand-drawn style underline */}
          <div className="absolute -bottom-2 left-0 w-32 h-1.5 bg-primary/20 rounded-full -rotate-1"></div>
        </div>

        {/* Integrated Action Button */}
        <button
          onClick={handleAnalyze}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2.5 bg-primary text-white border-2 border-gray-800 rounded-2xl font-black text-lg shadow-sketch hover:-translate-y-0.5 active:translate-y-0 active:shadow-none disabled:opacity-70 disabled:cursor-not-allowed transition-all"
        >
          {loading ? (
            <RefreshCw className="animate-spin" size={20} strokeWidth={3} />
          ) : analysis ? (
            <RefreshCw size={20} strokeWidth={3} />
          ) : (
            <Bot size={20} strokeWidth={3} />
          )}
          <span>
            {loading ? "分析中" : analysis ? "重新分析" : "開始分析"}
          </span>
        </button>
      </div>

      {/* Result Card */}
      {analysis ? (
        <div className="bg-surface p-6 rounded-3xl shadow-sketch border-2 border-gray-800 flex flex-col animate-in slide-in-from-bottom-6 duration-500 transition-colors mt-4">
          <h3 className="font-black text-gray-800 mb-4 flex items-center justify-between border-b-2 border-dashed border-gray-200 pb-3">
            <span className="flex items-center gap-2 text-xl">
               <ScrollText size={24} className="text-primary" strokeWidth={3}/>
               分析報告
            </span>
            <span className="text-xs bg-gray-100 px-2 py-1 rounded-full text-gray-400 font-black">Powered by Gemini</span>
          </h3>

          {/* Scrollable Result Window - High contrast text */}
          <div className="max-h-[450px] overflow-y-auto pr-2 custom-scrollbar">
            <div className="text-gray-900 font-bold text-lg leading-relaxed whitespace-pre-wrap py-2">
              {analysis}
            </div>
          </div>
          
          <div className="mt-4 pt-3 border-t-2 border-dashed border-gray-100 text-center">
            <p className="text-sm text-gray-400 font-bold italic">※ 建議僅供參考，理財請謹慎評估喔！</p>
          </div>
        </div>
      ) : !loading && (
        <div className="flex-1 flex flex-col items-center justify-center text-gray-400 p-8 text-center opacity-70 mt-8 border-2 border-dashed border-gray-200 rounded-3xl bg-white/30 relative">
            {/* Guide arrow pointing to the button */}
            <div className="absolute top-4 right-8 text-primary animate-bounce">
                <ArrowUpRight size={32} strokeWidth={3} />
            </div>
            
            <div className="w-24 h-24 bg-gray-50 rounded-full flex items-center justify-center mb-4 border-2 border-gray-200">
               <Bot size={48} className="text-gray-300" />
            </div>
            <p className="font-black text-2xl text-gray-500">準備好聽聽建議了嗎？</p>
            <p className="font-bold text-lg mt-2 text-gray-400">點擊右上角按鈕，讓 AI 深入分析您的收支</p>
        </div>
      )}

      {/* Internal Style for Scrollbar */}
      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(0, 0, 0, 0.03);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgb(var(--color-primary) / 0.4);
          border-radius: 10px;
        }
      `}</style>
    </div>
  );
};

export default AIAdvisorView;
