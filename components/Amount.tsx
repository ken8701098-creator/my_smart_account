import React, { useLayoutEffect, useRef } from 'react';
import { formatMoney } from '../utils/format';

interface Props {
  value: number;
  showPlus?: boolean;
  className?: string;
}

// 金額永遠完整顯示在一行：先靠外層 flex-wrap 換行，仍放不下才縮小字級。
// 以實際量到的寬度計算，所以系統字體放大也適用。
const Amount: React.FC<Props> = ({ value, showPlus, className = '' }) => {
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    const box = el?.parentElement;
    if (!el || !box) return;

    const fit = () => {
      el.style.fontSize = '';
      const style = getComputedStyle(box);
      const available = box.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      const needed = el.scrollWidth;
      if (available > 0 && needed > available) {
        el.style.fontSize = `${Math.floor(parseFloat(getComputedStyle(el).fontSize) * (available / needed) * 0.98)}px`;
      }
    };

    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    document.fonts.addEventListener('loadingdone', fit);
    return () => {
      observer.disconnect();
      document.fonts.removeEventListener('loadingdone', fit);
    };
  }, [value, showPlus, className]);

  return (
    <span ref={ref} className={`inline-block flex-shrink-0 whitespace-nowrap tabular-nums font-black ${className}`}>
      {formatMoney(value, showPlus)}
    </span>
  );
};

export default Amount;
