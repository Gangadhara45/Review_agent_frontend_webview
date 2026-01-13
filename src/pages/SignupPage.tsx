import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Lock, Eye, EyeOff, User, Phone, AppWindow } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { PasswordStrengthIndicator } from '@/components/PasswordStrengthIndicator';
import { CountryCodeSelect } from '@/components/CountryCodeSelect';
import { API_ENDPOINTS } from '@/config/api';

export default function SignupPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [countryCode, setCountryCode] = useState('+91');
  const [phone, setPhone] = useState('');
  const [appName, setAppName] = useState('');
  const [isLoading, setIsLoading] = npm run devuseState(false);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [shake, setShake] = useState(false);

  const navigate = useNavigate();
  const { toast } = useToast();

  // Validation functions
  const validateEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const validatePassword = (pwd: string) => {
    return {
      startsWithLetter: /^[a-zA-Z]/.test(pwd),
      hasUppercase: /[A-Z]/.test(pwd),
      hasNumber: /[0-9]/.test(pwd),
      hasSpecial: /[!@#$%^&*(),.?":{}|<>]/.test(pwd),
      minLength: pwd.length >= 8,
    };
  };

  const isPasswordValid = (pwd: string) => {
    const v = validatePassword(pwd);
    return v.startsWithLetter && v.hasUppercase && v.hasNumber && v.hasSpecial && v.minLength;
  };

  const validatePhone = (phone: string) => /^\d{10}$/.test(phone);

  const errors = {
    name: touched.name && name.length < 2 ? 'Name must be at least 2 characters' : '',
    email: touched.email && !validateEmail(email) ? 'Invalid email format' : '',
    password: touched.password && !isPasswordValid(password) ? 'Password does not meet requirements' : '',
    confirmPassword: touched.confirmPassword && password !== confirmPassword ? 'Passwords do not match' : '',
    phone: touched.phone && !validatePhone(phone) ? 'Enter a valid 10-digit phone number' : '',
    appName: touched.appName && appName.length < 1 ? 'App name is required' : '',
  };

  const isFormValid =
    name.length >= 2 &&
    validateEmail(email) &&
    isPasswordValid(password) &&
    password === confirmPassword &&
    validatePhone(phone) &&
    appName.length >= 1;

  const handleBlur = (field: string) => {
    setTouched(prev => ({ ...prev, [field]: true }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Touch all fields
    setTouched({
      name: true,
      email: true,
      password: true,
      confirmPassword: true,
      phone: true,
      appName: true,
    });

    if (!isFormValid) {
      setShake(true);
      setTimeout(() => setShake(false), 500);
      toast({ title: 'Validation Error', description: 'Please fix the errors above', variant: 'destructive' });
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(API_ENDPOINTS.AUTH.SIGNUP, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'accept': 'application/json',
        },
        body: JSON.stringify({
          email: email,
          password: password,
          phonenumber: `${countryCode}${phone}`,
          appname: appName,
        }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        toast({ title: 'Account Created!', description: data.message || 'Please complete your app setup' });
        navigate('/app-publishing', { state: { customerId: data.customerId, appName, email } });
      } else if (response.status === 400 && data.detail === 'Email already registered') {
        toast({ title: 'Account Exists', description: 'Email already registered. Redirecting to sign in...', variant: 'default' });
        setTimeout(() => navigate('/login'), 2000);
      } else {
        toast({
          title: 'Signup failed',
          description: data.detail || data.message || 'An error occurred during signup',
          variant: 'destructive'
        });
      }
    } catch (error) {
      console.error('Signup error:', error);
      toast({ title: 'Signup failed', description: 'Please check your connection and try again', variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  const inputClass = (error: string) =>
    `input-premium w-full pl-12 transition-all ${error ? 'border-red-500 focus:border-red-500' : ''}`;

  return (
    <div className="min-h-screen flex items-center justify-center p-4 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className={`w-full max-w-md my-8 ${shake ? 'animate-shake' : ''}`}
      >
        <div className="card-premium p-8 backdrop-blur-sm">
          {/* Logo */}
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="flex justify-center mb-6"
          >
            <img
              src="/logo.png"
              alt="App Logo"
              className="w-16 h-16 object-contain drop-shadow-2xl"
            />
          </motion.div>

          {/* Title */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-center mb-6"
          >
            <h1 className="text-2xl font-bold text-foreground mb-1">Create your account</h1>
          </motion.div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Name */}
            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.35 }}>
              <label className="block text-sm font-medium text-muted-foreground mb-1.5">Name</label>
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onBlur={() => handleBlur('name')}
                  placeholder="John Doe"
                  className={inputClass(errors.name)}
                  required
                />
              </div>
              {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
            </motion.div>

            {/* Email */}
            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 }}>
              <label className="block text-sm font-medium text-muted-foreground mb-1.5">Email</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onBlur={() => handleBlur('email')}
                  placeholder="you@company.com"
                  className={inputClass(errors.email)}
                  required
                />
              </div>
              {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
            </motion.div>

            {/* Password */}
            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.45 }}>
              <label className="block text-sm font-medium text-muted-foreground mb-1.5">Password</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onBlur={() => handleBlur('password')}
                  placeholder="••••••••"
                  className={`${inputClass(errors.password)} pr-12`}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              <PasswordStrengthIndicator password={password} />
              {errors.password && <p className="text-xs text-red-500 mt-1">{errors.password}</p>}
            </motion.div>

            {/* Confirm Password */}
            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 }}>
              <label className="block text-sm font-medium text-muted-foreground mb-1.5">Confirm Password</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  onBlur={() => handleBlur('confirmPassword')}
                  placeholder="••••••••"
                  className={`${inputClass(errors.confirmPassword)} pr-12`}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              {errors.confirmPassword && <p className="text-xs text-red-500 mt-1">{errors.confirmPassword}</p>}
            </motion.div>

            {/* Phone */}
            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.55 }}>
              <label className="block text-sm font-medium text-muted-foreground mb-1.5">Phone Number</label>
              <div className="flex gap-2">
                <CountryCodeSelect value={countryCode} onChange={setCountryCode} />
                <div className="relative flex-1">
                  <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    onBlur={() => handleBlur('phone')}
                    placeholder="9876543210"
                    className={`${inputClass(errors.phone)} pl-12`}
                    required
                  />
                </div>
              </div>
              {errors.phone && <p className="text-xs text-red-500 mt-1">{errors.phone}</p>}
            </motion.div>

            {/* App Name */}
            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.6 }}>
              <label className="block text-sm font-medium text-muted-foreground mb-1.5">App Name</label>
              <div className="relative">
                <AppWindow className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <input
                  type="text"
                  value={appName}
                  onChange={(e) => setAppName(e.target.value)}
                  onBlur={() => handleBlur('appName')}
                  placeholder="Zerodha"
                  className={inputClass(errors.appName)}
                  required
                />
              </div>
              {errors.appName && <p className="text-xs text-red-500 mt-1">{errors.appName}</p>}
            </motion.div>

            {/* Submit */}
            <motion.button
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.65 }}
              type="submit"
              disabled={isLoading}
              className="btn-gradient w-full py-3.5 flex items-center justify-center gap-2 disabled:opacity-50 rounded-[20px] mt-6"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                'Create Account'
              )}
            </motion.button>

            {/* Login Link */}
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.7 }}
              className="text-center text-sm text-muted-foreground mt-4"
            >
              Already have an account?{' '}
              <Link to="/login" className="text-primary hover:text-primary-light transition-colors font-medium">
                Sign in
              </Link>
            </motion.p>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
