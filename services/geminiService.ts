
import { GoogleGenAI } from "@google/genai";
import { Transaction, TransactionType } from '../types';

// Vercel 環境變數會透過 vite.config.ts 注入到 process.env.API_KEY
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export const analyzeFinances = async (transactions: Transaction[]): Promise<string> => {
  if (!process.env.API_KEY) {
    return "尚未設定 API Key，請在 Vercel 環境變數中設定。";
  }
  
  if (transactions.length === 0) {
    return "目前沒有足夠的交易紀錄可供分析。請先記幾筆帳吧！";
  }

  const summary = transactions.reduce((acc, curr) => {
    const type = curr.type === TransactionType.INCOME ? '收入' : '支出';
    return acc + `- ${curr.date.split('T')[0]}: ${type} $${curr.amount} (${curr.category}) - ${curr.note}\n`;
  }, "");

  const prompt = `
    你是一位專業且幽默的個人理財顧問。請根據以下用戶近期的交易紀錄進行分析：

    ${summary}

    請提供以下內容：
    1. 總體收支狀況評語（簡短）。
    2. 支出習慣分析（是否在某個類別花太多？）。
    3. 具體的省錢或理財建議（條列式，最多 3 點）。
    
    請用繁體中文回答，語氣親切鼓勵。不要使用 Markdown 格式，直接純文字分段即可。
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });
    return response.text || "無法生成分析報告，請稍後再試。";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "分析服務暫時無法使用，請檢查網路連線或稍後再試。";
  }
};
