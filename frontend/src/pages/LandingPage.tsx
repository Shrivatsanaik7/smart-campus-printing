import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Printer, Zap, ShieldCheck, Clock, FileText, CheckCircle2, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const LandingPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleQuickLogin = async (email: string, pass: string) => {
    try {
      await login(email, pass);
      navigate('/dashboard');
    } catch (e) {
      alert('Login failed. Please check backend server.');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-50">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-16 pb-24 lg:pt-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-full bg-brand-50 border border-brand-100 text-brand-700 text-xs font-semibold mb-6">
            <span className="w-2 h-2 rounded-full bg-brand-600 animate-pulse"></span>
            <span>Zero-Touch Physical Printing Engine Live</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold text-slate-900 tracking-tight max-w-4xl mx-auto leading-tight sm:leading-none">
            Skip the print queue. <br className="hidden sm:inline" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-600 to-indigo-600">
              Print from your laptop or phone.
            </span>
          </h1>

          <p className="mt-6 text-lg sm:text-xl text-slate-600 max-w-2xl mx-auto">
            Upload your assignments, slides, or documents. Configure pages, pay online, and watch the campus printer spit out your pages automatically.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/upload"
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-brand-600 text-white font-semibold shadow-lg shadow-brand-500/25 hover:bg-brand-700 transition flex items-center justify-center space-x-2"
            >
              <span>Upload Document Now</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <Link
              to="/login"
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-white text-slate-700 border border-slate-300 font-semibold hover:bg-slate-50 transition"
            >
              Sign In to Account
            </Link>
          </div>

          {/* Quick Demo Credentials Card */}
          <div className="mt-12 max-w-2xl mx-auto bg-white/80 backdrop-blur-sm border border-slate-200 rounded-2xl p-6 shadow-sm text-left">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">⚡ Instant 1-Click Demo Login</h3>
                <p className="text-xs text-slate-500">Select any role to test the application instantly:</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                onClick={() => handleQuickLogin('student@iie.edu', 'StudentPassword123!')}
                className="p-3 rounded-xl border border-indigo-100 bg-indigo-50/50 hover:bg-indigo-100/60 transition text-left group"
              >
                <div className="text-xs font-semibold text-indigo-700">Student Account</div>
                <div className="text-xs text-slate-600 font-mono mt-0.5">student@iie.edu</div>
                <span className="text-[11px] text-indigo-600 mt-2 block font-medium group-hover:underline">Login as Student →</span>
              </button>

              <button
                onClick={() => handleQuickLogin('operator@campusprint.edu', 'OperatorPassword123!')}
                className="p-3 rounded-xl border border-amber-100 bg-amber-50/50 hover:bg-amber-100/60 transition text-left group"
              >
                <div className="text-xs font-semibold text-amber-800">Shop Operator</div>
                <div className="text-xs text-slate-600 font-mono mt-0.5">operator@campus...</div>
                <span className="text-[11px] text-amber-700 mt-2 block font-medium group-hover:underline">Login as Operator →</span>
              </button>

              <button
                onClick={() => handleQuickLogin('admin@campusprint.edu', 'AdminPassword123!')}
                className="p-3 rounded-xl border border-emerald-100 bg-emerald-50/50 hover:bg-emerald-100/60 transition text-left group"
              >
                <div className="text-xs font-semibold text-emerald-800">Campus Admin</div>
                <div className="text-xs text-slate-600 font-mono mt-0.5">admin@campus...</div>
                <span className="text-[11px] text-emerald-700 mt-2 block font-medium group-hover:underline">Login as Admin →</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="py-16 bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl font-bold text-slate-900">How Smart Campus Printing Works</h2>
            <p className="mt-3 text-slate-600">Completely autonomous printing cycle engineered for campus life.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200">
              <div className="w-12 h-12 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center font-bold text-lg mb-4">
                1
              </div>
              <h3 className="font-semibold text-slate-900 text-lg mb-2">Upload Files</h3>
              <p className="text-sm text-slate-600">
                Drag and drop PDF, DOCX, PPTX, or image files. Automatic page count and colour detection.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200">
              <div className="w-12 h-12 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center font-bold text-lg mb-4">
                2
              </div>
              <h3 className="font-semibold text-slate-900 text-lg mb-2">Configure & Pay</h3>
              <p className="text-sm text-slate-600">
                Choose copies, duplex, and page ranges. Instant dynamic price calculation and secure Razorpay payment.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200">
              <div className="w-12 h-12 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center font-bold text-lg mb-4">
                3
              </div>
              <h3 className="font-semibold text-slate-900 text-lg mb-2">Automatic Print</h3>
              <p className="text-sm text-slate-600">
                Zero manual shop clicks. The shop desktop background agent immediately downloads and triggers the printer.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200">
              <div className="w-12 h-12 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center font-bold text-lg mb-4">
                4
              </div>
              <h3 className="font-semibold text-slate-900 text-lg mb-2">OTP Pickup</h3>
              <p className="text-sm text-slate-600">
                Receive an in-app pickup notification with a secure 4-digit token. Flash it at the counter and take your prints!
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
