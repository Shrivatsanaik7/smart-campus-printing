import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Printer, Lock, Mail, AlertCircle, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const isExpired = new URLSearchParams(location.search).get('expired');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Invalid email or password. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const fillDemo = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError('');
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-[#FAF8F5]">
      <div className="max-w-md w-full space-y-8 bg-white p-8 sm:p-10 rounded-3xl shadow-xs border border-[#EAE4D9]">
        <div className="text-center">
          <div className="inline-flex w-12 h-12 rounded-2xl bg-[#E8EFEA] text-[#1B3B2B] items-center justify-center mb-3 shadow-xs">
            <Printer className="w-6 h-6" />
          </div>
          <span className="text-[11px] font-extrabold uppercase tracking-widest text-[#386B4D] block mb-1">
            campusprint.
          </span>
          <h2 className="text-2xl sm:text-3xl font-serif text-[#163326] tracking-tight">Sign in to Smart Campus</h2>
          <p className="mt-1 text-xs sm:text-sm text-[#52665B]">Enter your campus credentials or choose a quick demo account</p>
        </div>

        {isExpired && (
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-2xl text-amber-800 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>Your session expired. Please sign in again.</span>
          </div>
        )}

        {error && (
          <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-rose-700 text-sm flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Demo Fast-Fill Buttons */}
        <div className="bg-[#FAF8F5] p-3.5 rounded-2xl border border-[#EAE4D9] space-y-2">
          <div className="text-[11px] font-bold text-[#52665B] uppercase tracking-wider">Fast Demo Accounts:</div>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => fillDemo('student@iie.edu', 'StudentPassword123!')}
              className="py-1.5 px-2 text-xs font-bold rounded-xl bg-white border border-[#D5E3D8] hover:border-[#1B3B2B] text-[#163326] transition shadow-xs"
            >
              🎓 Student
            </button>
            <button
              type="button"
              onClick={() => fillDemo('operator@campusprint.edu', 'OperatorPassword123!')}
              className="py-1.5 px-2 text-xs font-bold rounded-xl bg-white border border-[#D5E3D8] hover:border-[#8C6929] text-[#8C6929] transition shadow-xs"
            >
              🛠 Operator
            </button>
            <button
              type="button"
              onClick={() => fillDemo('admin@campusprint.edu', 'AdminPassword123!')}
              className="py-1.5 px-2 text-xs font-bold rounded-xl bg-white border border-[#D5E3D8] hover:border-[#1B3B2B] text-[#1B3B2B] transition shadow-xs"
            >
              👑 Admin
            </button>
          </div>
        </div>

        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <div>
            <label className="block text-xs font-bold text-[#52665B] uppercase tracking-wider mb-1">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#7D9185] absolute left-3.5 top-3.5" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@iie.edu"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#D5E3D8] focus:outline-none focus:ring-2 focus:ring-[#1B3B2B] text-sm text-[#163326]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#52665B] uppercase tracking-wider mb-1">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#7D9185] absolute left-3.5 top-3.5" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#D5E3D8] focus:outline-none focus:ring-2 focus:ring-[#1B3B2B] text-sm text-[#163326]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full mt-2 py-3 rounded-xl bg-[#1B3B2B] hover:bg-[#142F22] text-white font-bold text-sm transition shadow-xs disabled:opacity-50 flex items-center justify-center space-x-2"
          >
            {isSubmitting ? (
              <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
            ) : (
              <>
                <span>Sign In</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="text-center text-sm text-[#52665B]">
          New to Smart Campus Printing?{' '}
          <Link to="/register" className="font-bold text-[#1B3B2B] hover:underline">
            Create an account
          </Link>
        </div>
      </div>
    </div>
  );
};
