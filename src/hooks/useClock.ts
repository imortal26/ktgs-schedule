import { useEffect, useState } from 'react';
import { getCollegeNow, type CollegeNow } from '../utils/timeUtils';

export function useClock(intervalMs = 15000): CollegeNow {
  const [collegeNow, setCollegeNow] = useState<CollegeNow>(() => getCollegeNow());

  useEffect(() => {
    const update = () => setCollegeNow(getCollegeNow());
    const timer = window.setInterval(update, intervalMs);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        update();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [intervalMs]);

  return collegeNow;
}
