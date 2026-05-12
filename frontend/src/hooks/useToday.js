import { useState, useEffect, useCallback } from 'react';
import { getDay } from '../api/schedule';
import { format } from 'date-fns';

export function useToday(date) {
  const dateStr = date || format(new Date(), 'yyyy-MM-dd');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(() => {
    setLoading(true);
    getDay(dateStr).then(d => { setData(d); setLoading(false); }).catch(() => setLoading(false));
  }, [dateStr]);

  useEffect(() => { refresh(); }, [refresh]);

  return { data, loading, refresh };
}
