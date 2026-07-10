import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { User, Mail, Phone, Lock, Hash, AlertCircle, ArrowRight, ShieldCheck } from 'lucide-react';
import { motion } from 'framer-motion';

const Register = () => {
  const { register: signup } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm();

  const password = watch('password');

  const onSubmit = async (data) => {
    setServerError('');
    setLoading(true);
    try {
      const userData = {
        fullName: data.fullName,
        email: data.email,
        phoneNumber: data.phoneNumber,
        studentId: data.studentId,
        role: 'student', // student role is default self-registration
        password: data.password,
      };
      await signup(userData);
      navigate('/dashboard');
    } catch (err) {
      console.error(err);
      setServerError(err.response?.data?.message || 'Registration failed. Please check input parameters.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-darkBg px-4 py-8 relative overflow-hidden">
      {/* Background decorations */}
      <div className="absolute top-[-20%] right-[-10%] w-[500px] h-[500px] bg-brand-500/10 rounded-full blur-3xl" />
      <div className="absolute bottom-[-10%] left-[-10%] w-[400px] h-[400px] bg-indigo-500/10 rounded-full blur-3xl" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-lg"
      >
        <div className="glass-card p-8 border border-slate-200/60 dark:border-slate-800 shadow-xl relative z-10">
          
          {/* Header */}
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-brand-600 text-white mb-3 shadow-md">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-800 dark:text-white">Create Student Account</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Register to start submitting issues on campus</p>
          </div>

          {/* Server error alert */}
          {serverError && (
            <div className="flex items-center gap-2 p-3.5 mb-5 text-xs text-rose-600 bg-rose-50 border border-rose-200/50 rounded-xl dark:bg-rose-950/20 dark:text-rose-400">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{serverError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Full Name */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5 uppercase">
                  Full Name
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="John Doe"
                    {...register('fullName', { required: 'Full name is required' })}
                    className={`custom-input pl-11 ${errors.fullName ? 'border-rose-500' : ''}`}
                  />
                </div>
                {errors.fullName && (
                  <span className="text-[10px] text-rose-500 mt-1 block font-semibold">{errors.fullName.message}</span>
                )}
              </div>

              {/* Student ID */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5 uppercase">
                  Student ID / Roll No.
                </label>
                <div className="relative">
                  <Hash className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="STU/2026/001"
                    {...register('studentId', { required: 'Student ID is required' })}
                    className={`custom-input pl-11 ${errors.studentId ? 'border-rose-500' : ''}`}
                  />
                </div>
                {errors.studentId && (
                  <span className="text-[10px] text-rose-500 mt-1 block font-semibold">{errors.studentId.message}</span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Email Address */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5 uppercase">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
                  <input
                    type="email"
                    placeholder="john@university.edu"
                    {...register('email', {
                      required: 'Email is required',
                      pattern: {
                        value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                        message: 'Invalid email address syntax',
                      },
                    })}
                    className={`custom-input pl-11 ${errors.email ? 'border-rose-500' : ''}`}
                  />
                </div>
                {errors.email && (
                  <span className="text-[10px] text-rose-500 mt-1 block font-semibold">{errors.email.message}</span>
                )}
              </div>

              {/* Phone Number */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5 uppercase">
                  Phone Number
                </label>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="+919988776655"
                    {...register('phoneNumber', {
                      required: 'Phone number is required',
                      pattern: {
                        value: /^\+?[0-9\s-]{10,15}$/,
                        message: 'Invalid phone number format',
                      },
                    })}
                    className={`custom-input pl-11 ${errors.phoneNumber ? 'border-rose-500' : ''}`}
                  />
                </div>
                {errors.phoneNumber && (
                  <span className="text-[10px] text-rose-500 mt-1 block font-semibold">{errors.phoneNumber.message}</span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Password */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5 uppercase">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
                  <input
                    type="password"
                    placeholder="••••••••"
                    {...register('password', {
                      required: 'Password is required',
                      minLength: { value: 6, message: 'Password must be at least 6 characters long' },
                    })}
                    className={`custom-input pl-11 ${errors.password ? 'border-rose-500' : ''}`}
                  />
                </div>
                {errors.password && (
                  <span className="text-[10px] text-rose-500 mt-1 block font-semibold">{errors.password.message}</span>
                )}
              </div>

              {/* Confirm Password */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5 uppercase">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
                  <input
                    type="password"
                    placeholder="••••••••"
                    {...register('confirmPassword', {
                      required: 'Confirm password is required',
                      validate: (value) => value === password || 'Passwords do not match',
                    })}
                    className={`custom-input pl-11 ${errors.confirmPassword ? 'border-rose-500' : ''}`}
                  />
                </div>
                {errors.confirmPassword && (
                  <span className="text-[10px] text-rose-500 mt-1 block font-semibold">{errors.confirmPassword.message}</span>
                )}
              </div>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full mt-4 py-3.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-semibold text-sm transition-all duration-200 shadow-md shadow-brand-500/10 flex items-center justify-center gap-2 interactive-btn"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  Register Student Account <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Footer switch to login */}
          <div className="text-center mt-6 pt-5 border-t border-slate-200/50 dark:border-slate-800">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Already have an account?{' '}
              <Link to="/login" className="text-brand-500 hover:underline font-bold">
                Sign In
              </Link>
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default Register;
