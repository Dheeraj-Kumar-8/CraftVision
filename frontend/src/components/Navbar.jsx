import { useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { LogOut, Palette } from 'lucide-react';

export default function Navbar() {
  const { auth, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="bg-white border-b border-amber-100 px-6 py-3 flex items-center justify-between sticky top-0 z-50 shadow-sm">
      <div className="flex items-center gap-2">
        <Palette size={22} className="text-amber-600" />
        <span className="text-xl font-bold text-amber-700 tracking-tight">CraftVision</span>
      </div>
      {auth && (
        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-600 hidden sm:block">{auth.name}</span>
          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize ${
            auth.role === 'artisan'
              ? 'bg-purple-100 text-purple-700'
              : 'bg-amber-100 text-amber-700'
          }`}>
            {auth.role}
          </span>
          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-red-500 transition-colors ml-1"
          >
            <LogOut size={15} />
            <span className="hidden sm:block">Logout</span>
          </button>
        </div>
      )}
    </header>
  );
}
