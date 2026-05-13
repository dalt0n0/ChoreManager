import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const BASE_LINKS = [
  { to: '/', label: 'Today', icon: '📋' },
  { to: '/library', label: 'Library', icon: '📚' },
  { to: '/schedule', label: 'Schedule', icon: '📅' },
  { to: '/metrics', label: 'Stats', icon: '📊' },
];

const ADMIN_LINK = { to: '/admin', label: 'Admin', icon: '🛡' };

export default function BottomNav() {
  const { isAdmin } = useAuth();
  const links = isAdmin ? [...BASE_LINKS, ADMIN_LINK] : BASE_LINKS;

  return (
    <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-lg bg-white border-t border-gray-200 flex z-50">
      {links.map(({ to, label, icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          className={({ isActive }) =>
            `flex-1 flex flex-col items-center py-2 text-xs font-medium transition-colors ${
              isActive ? 'text-indigo-600' : 'text-gray-500 hover:text-gray-700'
            }`
          }
        >
          <span className="text-xl mb-0.5">{icon}</span>
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
