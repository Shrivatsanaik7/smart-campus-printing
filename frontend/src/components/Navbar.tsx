import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Printer, UploadCloud, LayoutDashboard, LogOut, Shield, Wrench } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const Navbar: React.FC = () => {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-slate-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand */}
        <Link to="/" className="flex items-center space-x-3 group">
          <div className="w-10 h-10 rounded-xl bg-brand-600 flex items-center justify-center text-white shadow-md shadow-brand-500/20 group-hover:bg-brand-700 transition">
            <Printer className="w-5 h-5" />
          </div>
          <div>
            <span className="font-bold text-lg text-slate-900 tracking-tight block leading-tight">Smart Campus</span>
            <span className="text-xs font-medium text-brand-600 block uppercase tracking-wider">Zero-Queue Printing</span>
          </div>
        </Link>

        {/* Navigation items */}
        {isAuthenticated ? (
          <div className="flex items-center space-x-1 sm:space-x-3">
            <Link
              to="/dashboard"
              className={`flex items-center space-x-1.5 px-3 py-2 rounded-lg text-sm font-medium transition ${
                isActive('/dashboard') ? 'bg-brand-50 text-brand-700 font-bold' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span className="hidden sm:inline">Student Dashboard</span>
            </Link>

            <Link
              to="/upload"
              className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-lg text-sm font-medium transition ${
                isActive('/upload') ? 'bg-brand-600 text-white shadow-sm' : 'bg-brand-50 text-brand-700 hover:bg-brand-100'
              }`}
            >
              <UploadCloud className="w-4 h-4" />
              <span>Upload</span>
            </Link>

            {/* Operator Queue Tab */}
            <Link
              to="/operator"
              className={`flex items-center space-x-1.5 px-3 py-2 rounded-lg text-sm font-medium transition ${
                isActive('/operator') ? 'bg-amber-100 text-amber-900 font-bold' : 'text-amber-800 bg-amber-50 hover:bg-amber-100'
              }`}
              title="Shop Operator Queue Management"
            >
              <Wrench className="w-4 h-4 text-amber-700" />
              <span>Operator Queue</span>
            </Link>

            {/* Profile Dropdown / Logout */}
            <div className="flex items-center pl-2 border-l border-slate-200 space-x-2">
              <div className="hidden md:flex flex-col text-right">
                <span className="text-sm font-semibold text-slate-800">{user?.full_name}</span>
                <span className="text-[11px] text-slate-500 font-mono capitalize">
                  {user?.role} • {user?.email}
                </span>
              </div>
              <button
                onClick={logout}
                title="Log out"
                className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center space-x-3">
            <Link
              to="/login"
              className="text-sm font-medium text-slate-700 hover:text-brand-600 px-3 py-2 transition"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="text-sm font-medium bg-brand-600 text-white px-4 py-2 rounded-lg shadow-sm hover:bg-brand-700 transition"
            >
              Get Started
            </Link>
          </div>
        )}
      </div>
    </header>
  );
};
