import { useMemo } from 'react';
import { motion } from 'framer-motion';

interface PasswordStrengthIndicatorProps {
  password: string;
}

export function PasswordStrengthIndicator({ password }: PasswordStrengthIndicatorProps) {
  const strength = useMemo(() => {
    if (!password) return { level: 0, label: '', color: '' };
    
    let score = 0;
    
    // First character is a letter
    if (/^[a-zA-Z]/.test(password)) score++;
    // At least 1 uppercase
    if (/[A-Z]/.test(password)) score++;
    // At least 1 number
    if (/[0-9]/.test(password)) score++;
    // At least 1 special character
    if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) score++;
    // Minimum 8 characters
    if (password.length >= 8) score++;
    
    if (score <= 1) return { level: 1, label: 'Weak', color: 'bg-red-500' };
    if (score === 2) return { level: 2, label: 'Good', color: 'bg-yellow-500' };
    if (score === 3 || score === 4) return { level: 3, label: 'Strong', color: 'bg-primary' };
    return { level: 4, label: 'Perfect', color: 'bg-green-500' };
  }, [password]);

  if (!password) return null;

  return (
    <div className="space-y-2">
      <div className="flex gap-1">
        {[1, 2, 3, 4].map((i) => (
          <motion.div
            key={i}
            className={`h-1.5 flex-1 rounded-full ${i <= strength.level ? strength.color : 'bg-muted'}`}
            initial={{ scaleX: 0 }}
            animate={{ scaleX: i <= strength.level ? 1 : 0.5 }}
            transition={{ duration: 0.2 }}
          />
        ))}
      </div>
      <p className={`text-xs ${strength.color.replace('bg-', 'text-')}`}>
        {strength.label}
      </p>
    </div>
  );
}
