import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Printer,
  ArrowUpRight,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Sparkles,
  ArrowRight,
  Layers,
  Zap,
  Lock,
  Smartphone
} from 'lucide-react';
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
    <div className="min-h-screen bg-[#FAF8F5] text-[#1E2E25] selection:bg-[#DCEAE0]">
      {/* Hero Section matching Screenshot 1 */}
      <section className="relative overflow-hidden pt-12 pb-20 lg:pt-20 lg:pb-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
            
            {/* Left Column: Editorial Headline & Copy */}
            <div className="lg:col-span-7 space-y-6 sm:space-y-8 text-left">
              <div className="inline-flex items-center space-x-2 text-xs font-bold tracking-widest text-[#3D7055] uppercase">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Your campus. A little simpler.</span>
              </div>

              <h1 className="text-5xl sm:text-7xl font-serif text-[#163326] leading-[1.08] tracking-tight">
                Big ideas.<br />
                Fresh prints.<br />
                <span className="italic font-normal text-[#386B4D]">Zero queues.</span>
              </h1>

              <p className="text-lg sm:text-xl text-[#52665B] max-w-xl leading-relaxed">
                Your next assignment, last-minute notes, or something you're proud to put on paper. Send it ahead. Pick it up.
              </p>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  to="/upload"
                  className="inline-flex items-center space-x-2 px-8 py-4 rounded-2xl bg-[#1B3B2B] hover:bg-[#142F22] text-white font-bold text-base shadow-sm transition-all transform hover:-translate-y-0.5"
                >
                  <span>Let's get printing</span>
                  <ArrowUpRight className="w-5 h-5" />
                </Link>

                <a
                  href="#how-it-works"
                  className="inline-flex items-center space-x-1.5 px-6 py-4 rounded-2xl text-sm font-bold text-[#163326] hover:bg-[#F0ECE3] transition"
                >
                  <span>Take a look around</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>

              {/* Trust Badges */}
              <div className="flex flex-wrap items-center gap-6 pt-2 text-xs font-semibold text-[#5A6E63]">
                <div className="flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-[#386B4D]" />
                  <span>Private by design</span>
                </div>
                <div className="flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-[#386B4D]" />
                  <span>Pay only for your pages</span>
                </div>
              </div>
            </div>

            {/* Right Column: Arched Illustration Card matching Screenshot 1 */}
            <div className="lg:col-span-5 flex justify-center">
              <div className="relative w-full max-w-md bg-[#E6EFE8] rounded-t-[140px] rounded-b-[40px] p-8 sm:p-10 border border-[#D5E4D8] flex flex-col items-center justify-between min-h-[460px] shadow-sm overflow-hidden">
                
                {/* Subtle Star decorations */}
                <span className="absolute top-8 right-8 text-xl text-[#6B9E7E]">✦</span>
                <span className="absolute bottom-20 left-6 text-base text-[#6B9E7E]">✦</span>

                {/* Arched Top Header */}
                <div className="text-center pt-2">
                  <h3 className="font-serif italic text-2xl text-[#244A36]">
                    less waiting,<br />more living.
                  </h3>
                </div>

                {/* 2D Isometric Printer Illustration */}
                <div className="relative my-8 w-64 h-48 bg-white/95 rounded-3xl p-5 shadow-lg border border-[#D5E3D8] flex flex-col justify-between items-center transform -rotate-1 hover:rotate-0 transition duration-300">
                  {/* Top Paper Feed */}
                  <div className="w-36 h-12 bg-[#F9F7F2] rounded-t-lg border-2 border-dashed border-[#CFDDD2] flex items-center justify-center -mt-8 shadow-sm">
                    <div className="w-24 h-2 bg-[#E1ECE3] rounded-full"></div>
                  </div>

                  {/* Printer Front Slot */}
                  <div className="w-full flex items-center justify-between px-2 pt-2">
                    <div className="flex space-x-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                      <span className="w-2.5 h-2.5 rounded-full bg-[#CFDDD2]"></span>
                    </div>
                    <span className="text-[10px] font-mono text-[#7B9585] uppercase tracking-wider">campusprint.</span>
                  </div>

                  {/* Fresh Output Paper Sheet with Sticker */}
                  <div className="w-48 bg-[#FAF8F5] rounded-xl p-3 shadow-md border border-[#E1ECE3] flex items-center justify-between">
                    <div>
                      <div className="w-20 h-1.5 bg-[#4A7A5C] rounded-full mb-1"></div>
                      <div className="w-14 h-1 bg-[#D1E0D5] rounded-full"></div>
                    </div>
                    <span className="text-xs bg-[#EAF3EC] text-[#244A36] px-2 py-0.5 rounded-full font-bold">
                      ✓ Ready
                    </span>
                  </div>
                </div>

                {/* Bottom Sticker Pills */}
                <div className="w-full space-y-2">
                  <div className="inline-flex items-center space-x-2 bg-[#1B3B2B] text-white text-xs font-semibold px-4 py-2 rounded-xl shadow-md">
                    <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                    <span>A little less waiting.</span>
                  </div>

                  <div className="bg-white rounded-2xl p-3 border border-[#D5E3D8] shadow-sm flex items-center space-x-3">
                    <div className="w-7 h-7 rounded-full bg-[#EAF3EC] text-[#244A36] flex items-center justify-center font-bold text-xs">
                      ✓
                    </div>
                    <div>
                      <div className="text-xs font-bold text-[#163326]">Printed. Ready. Yours.</div>
                      <div className="text-[10px] text-[#5A6E63]">Your next great idea is in good hands</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

          </div>

          {/* Quick Demo Credentials in Clean Warm Cards */}
          <div className="mt-16 max-w-4xl mx-auto bg-white rounded-3xl p-6 sm:p-8 border border-[#EAE4D9] shadow-sm text-left">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-[#F0ECE3] gap-2">
              <div>
                <h3 className="text-xs font-extrabold text-[#163326] uppercase tracking-wider">
                  ⚡ 1-Click Fast Demo Logins
                </h3>
                <p className="text-xs text-[#5A6E63] mt-0.5">
                  Click any role to test instant zero-touch physical printing:
                </p>
              </div>
              <span className="text-[11px] font-mono text-[#386B4D] bg-[#EAF3EC] px-3 py-1 rounded-full font-semibold">
                ● Live Campus Sandbox
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 mt-5">
              <button
                type="button"
                onClick={() => handleQuickLogin('student@iie.edu', 'StudentPassword123!')}
                className="p-4 rounded-2xl border border-[#E1ECE3] bg-[#FAF8F5] hover:bg-[#F0F5F1] transition text-left group shadow-xs"
              >
                <div className="text-xs font-bold text-[#1B3B2B]">Student Account</div>
                <div className="text-xs text-[#52665B] font-mono mt-0.5">student@iie.edu</div>
                <span className="text-xs text-[#386B4D] mt-3 block font-bold group-hover:underline flex items-center space-x-1">
                  <span>Enter Student Desk</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickLogin('operator@campusprint.edu', 'OperatorPassword123!')}
                className="p-4 rounded-2xl border border-[#F0E5D0] bg-[#FAF7F0] hover:bg-[#F5EEDC] transition text-left group shadow-xs"
              >
                <div className="text-xs font-bold text-[#6B501F]">Shop Operator</div>
                <div className="text-xs text-[#735A29] font-mono mt-0.5">operator@campus...</div>
                <span className="text-xs text-[#8C6929] mt-3 block font-bold group-hover:underline flex items-center space-x-1">
                  <span>Open Operator Desk</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickLogin('admin@campusprint.edu', 'AdminPassword123!')}
                className="p-4 rounded-2xl border border-[#D5E3D8] bg-[#F4F8F5] hover:bg-[#EAF2EC] transition text-left group shadow-xs"
              >
                <div className="text-xs font-bold text-[#1F4730]">Campus Admin</div>
                <div className="text-xs text-[#52665B] font-mono mt-0.5">admin@campus...</div>
                <span className="text-xs text-[#2A593E] mt-3 block font-bold group-hover:underline flex items-center space-x-1">
                  <span>Admin Workspace</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* How it Works Section */}
      <section id="how-it-works" className="py-20 bg-white border-t border-[#EAE4D9]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="text-xs font-bold uppercase tracking-widest text-[#386B4D]">Simple 3-Step Flow</span>
            <h2 className="text-3xl sm:text-4xl font-serif text-[#163326] mt-2">How Campus Print Works</h2>
            <p className="text-sm text-[#52665B] mt-2">
              Engineered for seamless campus life without lines, waiting, or manual shop owner clicks.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-[#FAF8F5] rounded-3xl p-8 border border-[#EAE4D9] flex flex-col justify-between">
              <div>
                <span className="font-serif italic text-4xl text-[#386B4D] block mb-4">01</span>
                <h3 className="font-bold text-lg text-[#163326]">Upload Files or Photos</h3>
                <p className="text-xs sm:text-sm text-[#52665B] mt-2 leading-relaxed">
                  Drop any PDF, DOCX, slides, or pictures. Automatic page count and color detection inspect every sheet.
                </p>
              </div>
            </div>

            <div className="bg-[#FAF8F5] rounded-3xl p-8 border border-[#EAE4D9] flex flex-col justify-between">
              <div>
                <span className="font-serif italic text-4xl text-[#386B4D] block mb-4">02</span>
                <h3 className="font-bold text-lg text-[#163326]">Configure & Pay Online</h3>
                <p className="text-xs sm:text-sm text-[#52665B] mt-2 leading-relaxed">
                  Choose copies, duplex, and color mode. Scan the dynamic UPI QR code or pay with one tap.
                </p>
              </div>
            </div>

            <div className="bg-[#FAF8F5] rounded-3xl p-8 border border-[#EAE4D9] flex flex-col justify-between">
              <div>
                <span className="font-serif italic text-4xl text-[#386B4D] block mb-4">03</span>
                <h3 className="font-bold text-lg text-[#163326]">Instant Physical Print</h3>
                <p className="text-xs sm:text-sm text-[#52665B] mt-2 leading-relaxed">
                  Your document automatically spools to the shop's physical printer. Flash your 4-digit OTP at the counter and grab your pages!
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
