import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Printer, Mail, Lock, User, Phone, School, AlertCircle, ArrowRight } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { College } from '../types';

export const RegisterPage: React.FC = () => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [collegeId, setCollegeId] = useState('');
  const [colleges, setColleges] = useState<College[]>([]);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchColleges = async () => {
      try {
        const res = await api.get<College[]>('/colleges/');
        setColleges(res.data);
        if (res.data.length > 0) {
          setCollegeId(res.data[0].id);
        }
      } catch (err) {
        console.error('Failed to fetch colleges', err);
      }
    };
    fetchColleges();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      await register({
        full_name: fullName,
        email,
        phone: phone || undefined,
        password,
        college_id: collegeId || undefined,
        role: 'student',
      });
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Registration failed. Please check inputs.');
    } finally {
      setIsSubmitting(false);
    }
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
          <h2 className="text-2xl sm:text-3xl font-serif text-[#163326] tracking-tight">Create Student Account</h2>
          <p className="mt-1 text-xs sm:text-sm text-[#52665B]">Sign up to upload and print documents without waiting in queues</p>
        </div>

        {error && (
          <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-rose-700 text-sm flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <div>
            <label className="block text-xs font-bold text-[#52665B] uppercase tracking-wider mb-1">
              Full Name
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-[#7D9185] absolute left-3.5 top-3.5" />
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Aarav Sharma"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#D5E3D8] focus:outline-none focus:ring-2 focus:ring-[#1B3B2B] text-sm text-[#163326]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#52665B] uppercase tracking-wider mb-1">
              College Email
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
              Mobile Phone (For Pickup SMS / OTP)
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-[#7D9185] absolute left-3.5 top-3.5" />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#D5E3D8] focus:outline-none focus:ring-2 focus:ring-[#1B3B2B] text-sm text-[#163326]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#52665B] uppercase tracking-wider mb-1">
              College Campus
            </label>
            <div className="relative">
              <School className="w-4 h-4 text-[#7D9185] absolute left-3.5 top-3.5" />
              <select
                value={collegeId}
                onChange={(e) => setCollegeId(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#D5E3D8] focus:outline-none focus:ring-2 focus:ring-[#1B3B2B] text-sm bg-white text-[#163326]"
              >
                {colleges.map((col) => (
                  <option key={col.id} value={col.id}>
                    {col.name} ({col.code})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#52665B] uppercase tracking-wider mb-1">
              Password (Min 6 chars)
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#7D9185] absolute left-3.5 top-3.5" />
              <input
                type="password"
                required
                minLength={6}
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
                <span>Complete Registration ↗</span>
              </>
            )}
          </button>
        </form>

        <div className="text-center text-sm text-[#52665B]">
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-[#1B3B2B] hover:underline">
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
};
