import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Printer, ArrowUpRight, LogOut, LayoutDashboard, Plus, Wrench, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const Navbar: React.FC = () => {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  return (
    <header className="sticky top-0 z-50 bg-[#FAF8F5]/90 backdrop-blur-md border-b border-[#EAE4D9]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        {/* Brand Logo matching Screenshot */}
        <Link to="/" className="flex items-center space-x-2.5 group">
          <div className="w-10 h-10 rounded-xl bg-[#1B3B2B] text-white flex items-center justify-center shadow-sm group-hover:bg-[#153123] transition-colors">
            <Printer className="w-5 h-5" />
          </div>
          <span className="font-extrabold text-2xl tracking-tight text-[#163326] font-sans">
            campusprint<span className="text-[#3D7055]">.</span>
          </span>
        </Link>

        {/* Right Nav */}
        {isAuthenticated ? (
          <div className="flex items-center space-x-2 sm:space-x-3">
            <Link
              to="/dashboard"
              className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition ${
                isActive('/dashboard')
                  ? 'bg-[#E7EFE9] text-[#1B3B2B] font-bold'
                  : 'text-[#4A5D52] hover:text-[#163326] hover:bg-[#F3EFE7]'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Overview</span>
            </Link>

            <Link
              to="/upload"
              className="flex items-center space-x-1 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold bg-[#1B3B2B] text-white hover:bg-[#153123] transition shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>New Print</span>
            </Link>

            <Link
              to="/operator"
              className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold transition ${
                isActive('/operator')
                  ? 'bg-[#EFE8D8] text-[#543E1A] font-bold'
                  : 'text-[#543E1A] bg-[#F7F2E7] hover:bg-[#EFE8D8]'
              }`}
            >
              <Wrench className="w-4 h-4 text-[#8C6929]" />
              <span className="hidden sm:inline">Operator Desk</span>
            </Link>

            {/* User Profile & Logout */}
            <div className="flex items-center pl-2 border-l border-[#EAE4D9] space-x-2">
              <div className="hidden md:flex flex-col text-right">
                <span className="text-xs font-bold text-[#163326]">{user?.full_name}</span>
                <span className="text-[10px] text-[#5A6D62] font-mono capitalize">
                  {user?.role}
                </span>
              </div>
              <div className="w-8 h-8 rounded-full bg-[#E5ECE7] text-[#1B3B2B] flex items-center justify-center font-bold text-xs">
                {user?.full_name?.slice(0, 2).toUpperCase() || 'CP'}
              </div>
              <button
                onClick={logout}
                title="Log out"
                className="p-1.5 rounded-lg text-[#6E7F75] hover:text-rose-700 hover:bg-rose-50 transition"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center space-x-6 text-sm font-medium">
            <a href="#how-it-works" className="hidden sm:inline text-[#5A6D62] hover:text-[#163326] transition">
              How it works
            </a>
            <a href="#why-campus-print" className="hidden sm:inline text-[#5A6D62] hover:text-[#163326] transition">
              Why Campus Print
            </a>
            <Link
              to="/login"
              className="inline-flex items-center space-x-1.5 px-5 py-2.5 rounded-xl bg-[#1B3B2B] hover:bg-[#153123] text-white font-bold text-xs sm:text-sm shadow-sm transition"
            >
              <span>Sign in</span>
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </div>
    </header>
  );
};
