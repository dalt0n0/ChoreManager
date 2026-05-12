import { createContext, useContext, useState, useEffect } from 'react';
import { getActive } from '../api/sessions';

const TimerContext = createContext(null);

export function TimerProvider({ children }) {
  const [activeSession, setActiveSession] = useState(null);

  useEffect(() => {
    getActive().then(s => setActiveSession(s || null)).catch(() => {});
  }, []);

  return (
    <TimerContext.Provider value={{ activeSession, setActiveSession }}>
      {children}
    </TimerContext.Provider>
  );
}

export const useTimer = () => useContext(TimerContext);
