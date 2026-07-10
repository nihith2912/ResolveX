import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { User, Phone, Lock, Save, Sparkles, Check } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const AVATARS = [
  'Aria', 'Leo', 'Mia', 'Felix', 'Jasper', 'Chloe', 'Ruby', 'Oscar'
].map(name => `https://api.dicebear.com/7.x/adventurer/svg?seed=${name}`);

const Profile = () => {
  const { user, updateProfile } = useAuth();
  const [selectedAvatar, setSelectedAvatar] = useState(user?.profileImage || AVATARS[0]);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } = useForm();

  const onSubmit = async (data) => {
    setSaving(true);
    setSuccess(false);
    
    const payload = {
      fullName: data.fullName,
      phoneNumber: data.phoneNumber,
      profileImage: selectedAvatar,
    };

    if (data.password) {
      payload.password = data.password;
    }

    try {
      await updateProfile(payload);
      setSuccess(true);
      reset({ password: '', confirmPassword: '' });
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      alert(err.response?.data?.message || 'Error updating profile settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-6 px-4 space-y-6">
      
      {/* Header */}
      <div>
        <h1 className="text-xl font-extrabold text-slate-800 dark:text-white flex items-center gap-2">
          Profile Settings <Sparkles className="w-5 h-5 text-indigo-500" />
        </h1>
        <p className="text-xs text-slate-400">Configure your profile details and security passwords.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Side: Avatar Selector Card */}
        <div className="glass-card p-6 border border-slate-200/60 dark:border-slate-800 shadow-sm text-center space-y-5">
          <div>
            <span className="text-[10px] font-bold text-slate-400 block uppercase mb-3">Active Profile Image</span>
            <img
              src={selectedAvatar}
              alt="Active Avatar"
              className="w-24 h-24 rounded-full mx-auto border-2 border-brand-500 p-1 bg-white shadow"
            />
          </div>

          <div className="border-t pt-4 dark:border-slate-800 space-y-3">
            <span className="text-[10px] font-bold text-slate-400 block uppercase">Choose Avatar Seed</span>
            <div className="grid grid-cols-4 gap-2">
              {AVATARS.map((url, idx) => {
                const isActive = url === selectedAvatar;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedAvatar(url)}
                    className={`relative p-0.5 rounded-full border-2 overflow-hidden transition hover:scale-105 active:scale-95 ${
                      isActive ? 'border-brand-500 bg-brand-50' : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <img src={url} alt="Option" className="w-10 h-10 rounded-full bg-white" />
                    {isActive && (
                      <span className="absolute inset-0 bg-brand-500/20 flex items-center justify-center text-white">
                        <Check className="w-4 h-4 text-brand-600 dark:text-brand-400 stroke-[3px]" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Side: Profile Details form */}
        <div className="lg:col-span-2">
          <div className="glass-card p-6 border border-slate-200/60 dark:border-slate-800 shadow-sm">
            
            {success && (
              <div className="flex items-center gap-2 p-3.5 mb-5 text-xs text-emerald-600 bg-emerald-50 border border-emerald-200/50 rounded-xl dark:bg-emerald-950/20 dark:text-emerald-400">
                <Check className="w-4 h-4" />
                <span>Profile updated successfully!</span>
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Full name */}
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5 uppercase">Full Name</label>
                  <div className="relative">
                    <User className="absolute left-3 top-3.5 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      defaultValue={user?.fullName || ''}
                      placeholder="Your name"
                      {...register('fullName', { required: 'Name is required' })}
                      className="custom-input pl-10"
                    />
                  </div>
                  {errors.fullName && <span className="text-[10px] text-rose-500">{errors.fullName.message}</span>}
                </div>

                {/* Phone */}
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5 uppercase">Phone Number</label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-3.5 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      defaultValue={user?.phoneNumber || ''}
                      placeholder="Phone number"
                      {...register('phoneNumber', {
                        pattern: {
                          value: /^\+?[0-9\s-]{10,15}$/,
                          message: 'Invalid phone number format',
                        },
                      })}
                      className="custom-input pl-10"
                    />
                  </div>
                  {errors.phoneNumber && <span className="text-[10px] text-rose-500">{errors.phoneNumber.message}</span>}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t dark:border-slate-800">
                {/* Password */}
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5 uppercase">Change Password</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3.5 w-4 h-4 text-slate-400" />
                    <input
                      type="password"
                      placeholder="Leave blank to keep current"
                      {...register('password', {
                        minLength: { value: 6, message: 'Password must be at least 6 characters' },
                      })}
                      className="custom-input pl-10"
                    />
                  </div>
                  {errors.password && <span className="text-[10px] text-rose-500">{errors.password.message}</span>}
                </div>

                {/* Confirm password */}
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5 uppercase">Confirm Password Change</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3.5 w-4 h-4 text-slate-400" />
                    <input
                      type="password"
                      placeholder="••••••••"
                      {...register('confirmPassword', {
                        validate: (value, formValues) =>
                          !formValues.password || value === formValues.password || 'Passwords do not match',
                      })}
                      className="custom-input pl-10"
                    />
                  </div>
                  {errors.confirmPassword && <span className="text-[10px] text-rose-500">{errors.confirmPassword.message}</span>}
                </div>
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={saving}
                className="w-full py-3.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-bold text-xs shadow flex items-center justify-center gap-2 interactive-btn"
              >
                <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Profile Changes'}
              </button>

            </form>
          </div>
        </div>

      </div>
    </div>
  );
};

export default Profile;
