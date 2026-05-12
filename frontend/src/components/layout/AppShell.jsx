import { Outlet } from 'react-router-dom';
import BottomNav from './BottomNav';
import ProgressBar from './ProgressBar';

export default function AppShell() {
  return (
    <div className="flex flex-col min-h-screen max-w-lg mx-auto bg-white shadow-sm">
      <ProgressBar />
      <main className="flex-1 overflow-y-auto pb-20 pt-2">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  );
}
