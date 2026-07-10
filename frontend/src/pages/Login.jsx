import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Mail, Lock, AlertCircle, ArrowRight, ShieldCheck } from 'lucide-react';
import { motion } from 'framer-motion';

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();

  const onSubmit = async (data) => {
    setServerError('');
    setLoading(true);
    try {
      const user = await login(data.email, data.password);
      // Route user to appropriate dashboard based on role
      if (user.role === 'admin') {
        navigate('/admin/dashboard');
      } else if (user.role === 'staff') {
        navigate('/staff/dashboard');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      console.error(err);
      setServerError(err.response?.data?.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-darkBg px-4 py-8 relative overflow-hidden">
      {/* Decorative backdrop blurred bubbles */}
      <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] bg-brand-500/10 rounded-full blur-3xl" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[400px] h-[400px] bg-indigo-500/10 rounded-full blur-3xl" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        <div className="glass-card p-8 border border-slate-200/60 dark:border-slate-800 shadow-xl relative z-10">
          
          {/* Brand header */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-brand-600 text-white mb-3 shadow-md shadow-brand-500/20">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-800 dark:text-white">Welcome back</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Sign in to your ResolveX campus complaint account</p>
          </div>

          {/* Server Error Alert */}
          {serverError && (
            <div className="flex items-center gap-2 p-3.5 mb-6 text-xs text-rose-600 bg-rose-50 border border-rose-200/50 rounded-xl dark:bg-rose-950/20 dark:text-rose-400 dark:border-rose-900/30">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{serverError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            
            {/* Email Field */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5 uppercase tracking-wide">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
                <input
                  type="email"
                  placeholder="name@university.edu"
                  {...register('email', {
                    required: 'Email address is required',
                    pattern: {
                      value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                      message: 'Invalid email address syntax',
                    },
                  })}
                  className={`custom-input pl-11 ${errors.email ? 'border-rose-500 ring-rose-500/20' : ''}`}
                />
              </div>
              {errors.email && (
                <span className="text-[10px] text-rose-500 mt-1 block font-semibold">{errors.email.message}</span>
              )}
            </div>

            {/* Password Field */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5 uppercase tracking-wide">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
                <input
                  type="password"
                  placeholder="••••••••"
                  {...register('password', {
                    required: 'Password is required',
                  })}
                  className={`custom-input pl-11 ${errors.password ? 'border-rose-500 ring-rose-500/20' : ''}`}
                />
              </div>
              {errors.password && (
                <span className="text-[10px] text-rose-500 mt-1 block font-semibold">{errors.password.message}</span>
              )}
            </div>

            {/* Login button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full mt-6 py-3.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-semibold text-sm transition-all duration-200 shadow-md shadow-brand-500/10 flex items-center justify-center gap-2 interactive-btn"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  Sign In <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Footer switch to register */}
          <div className="text-center mt-6 pt-6 border-t border-slate-200/50 dark:border-slate-800">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              New student user?{' '}
              <Link to="/register" className="text-brand-500 hover:underline font-bold">
                Create student account
              </Link>
            </p>
          </div>
        </div>

        {/* Demo credentials tip */}
        <div className="mt-6 text-center text-xs text-slate-400 dark:text-slate-500 bg-white/40 dark:bg-slate-900/40 backdrop-blur-md p-4 border border-slate-200/40 dark:border-slate-800/40 rounded-2xl shadow-sm">
          <p className="font-bold mb-1.5 uppercase tracking-wider text-[10px]">Testing Credentials</p>
          <div className="grid grid-cols-2 gap-2 text-left">
            <div>
              <p><strong className="dark:text-slate-300">Admin:</strong> admin@resolvex.edu</p>
              <p><strong className="dark:text-slate-300">Pass:</strong> AdminPass123</p>
            </div>
            <div>
              <p><strong className="dark:text-slate-300">IT Staff:</strong> it_staff@resolvex.edu</p>
              <p><strong className="dark:text-slate-300">Pass:</strong> StaffPass123</p>
            </div>
            <div>
              <p><strong className="dark:text-slate-300">Facilities:</strong> hostel_staff@resolvex.edu</p>
              <p><strong className="dark:text-slate-300">Pass:</strong> StaffPass123</p>
            </div>
            <div>
              <p><strong className="dark:text-slate-300">Student:</strong> aarav@resolvex.edu</p>
              <p><strong className="dark:text-slate-300">Pass:</strong> StudentPass123</p>
            </div>
          </div>
        </div>

      </motion.div>
    </div>
  );
};

export default Login;
