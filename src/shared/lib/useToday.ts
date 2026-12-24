import { useEffect, useState } from 'react';
import { todayStr } from './dates';

/** 오늘 날짜. 앱이 다시 보이거나 자정이 지나면 갱신된다 */
export function useToday() {
  const [today, setToday] = useState(todayStr());
  useEffect(() => {
    const tick = () => setToday(todayStr());
    const id = setInterval(tick, 60_000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);
  return today;
}
