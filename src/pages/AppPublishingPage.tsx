import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { HelpCircle, Store, Apple, Check } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { HelpSlidePanel } from '@/components/HelpSlidePanel';
import { useAuth } from '@/context/AuthContext';
import { API_ENDPOINTS } from '@/config/api';

type PublishOption = 'playstore' | 'appstore' | 'both';

export default function AppPublishingPage() {
  const [publishOption, setPublishOption] = useState<PublishOption | null>(null);
  const [playStoreUrl, setPlayStoreUrl] = useState('');
  const [appStoreUrl, setAppStoreUrl] = useState('');
  const [playStoreError, setPlayStoreError] = useState(false);
  const [appStoreError, setAppStoreError] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [helpPanel, setHelpPanel] = useState<{ isOpen: boolean; type: 'playstore' | 'appstore' | null }>({
    isOpen: false,
    type: null,
  });

  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const { login } = useAuth();

  const signupData = location.state as { customerId: string; appName?: string; email?: string } | null;

  // Validation
  const validatePlayStoreUrl = (url: string) =>
    /^https:\/\/play\.google\.com\/store\/apps\/details\?id=[\w.]+/.test(url);

  const validateAppStoreUrl = (url: string) =>
    /^https:\/\/apps\.apple\.com\/[\w-]+\/app\/[\w-]+\/id\d+/.test(url);

  const isFormValid = () => {
    if (!publishOption) return false;
    if (publishOption === 'playstore') return validatePlayStoreUrl(playStoreUrl);
    if (publishOption === 'appstore') return validateAppStoreUrl(appStoreUrl);
    if (publishOption === 'both') return validatePlayStoreUrl(playStoreUrl) && validateAppStoreUrl(appStoreUrl);
    return false;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isFormValid()) {
      toast({ title: 'Invalid URLs', description: 'Please enter valid app store URLs', variant: 'destructive' });
      return;
    }

    setPlayStoreError(false);
    setAppStoreError(false);
    setIsLoading(true);

    try {
      const urls = [];
      if (publishOption === 'playstore' || publishOption === 'both') urls.push(playStoreUrl);
      if (publishOption === 'appstore' || publishOption === 'both') urls.push(appStoreUrl);

      const response = await fetch(API_ENDPOINTS.AUTH.VALIDATE_APPLINK, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'accept': 'application/json',
        },
        body: JSON.stringify({
          customerId: signupData?.customerId,
          urls: urls
        }),
      });

      const data = await response.json();

      if (response.ok && data.results) {
        let allExists = true;
        const appId: any = {};

        data.results.forEach((res: any) => {
          if (!res.exists) {
            allExists = false;
            if (res.platform === 'google') setPlayStoreError(true);
            if (res.platform === 'apple') setAppStoreError(true);
          } else {
            if (res.platform === 'google') appId.playstoreid = res.store_id;
            if (res.platform === 'apple') appId.appstoreID = res.store_id;
          }
        });

        if (!allExists) {
          toast({
            title: 'Validation Failed',
            description: 'One or more apps could not be found. Please check the URLs highlighted in red.',
            variant: 'destructive'
          });
        } else {
          // Success! Store user details and redirect
          if (signupData?.email) {
            await login(signupData.email, { customerId: signupData.customerId, appId });
          }

          toast({ title: 'Setup Complete!', description: 'Welcome to your dashboard' });
          navigate('/');
        }
      } else {
        toast({ title: 'Validation error', description: data.detail || 'Failed to validate app links', variant: 'destructive' });
      }
    } catch (error) {
      console.error('Validation error:', error);
      toast({ title: 'Setup failed', description: 'Please try again', variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  const getHelpContent = (type: 'playstore' | 'appstore') => {
    // Placeholder API response
    if (type === 'playstore') {
      return `
        <h4 class="text-foreground font-semibold mb-2">How to find your Play Store URL</h4>
        <ol class="list-decimal list-inside space-y-2 text-muted-foreground">
          <li>Open Google Play Store in your browser</li>
          <li>Search for your app</li>
          <li>Click on your app to open its page</li>
          <li>Copy the URL from the address bar</li>
        </ol>
        <p class="mt-4 text-sm text-muted-foreground">
          The URL should look like:<br/>
          <code class="text-primary">https://play.google.com/store/apps/details?id=com.example.app</code>
        </p>
      `;
    }
    return `
      <h4 class="text-foreground font-semibold mb-2">How to find your App Store URL</h4>
      <ol class="list-decimal list-inside space-y-2 text-muted-foreground">
        <li>Open App Store Connect or Apple App Store</li>
        <li>Navigate to your app</li>
        <li>Click "Share" or copy the link</li>
      </ol>
      <p class="mt-4 text-sm text-muted-foreground">
        The URL should look like:<br/>
        <code class="text-primary">https://apps.apple.com/in/app/example-app/id1234567890</code>
      </p>
    `;
  };

  const options = [
    { id: 'playstore' as const, icon: Store, label: 'Google Play Store', color: 'text-green-500' },
    { id: 'appstore' as const, icon: Apple, label: 'Apple App Store', color: 'text-muted-foreground' },
    { id: 'both' as const, icon: Check, label: 'Both', color: 'text-primary' },
  ];

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, x: 50 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="w-full max-w-md"
      >
        <div className="card-premium p-8 backdrop-blur-sm">
          {/* Logo */}
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="flex justify-center mb-6"
          >
            <div className="w-14 h-14 rounded-[20px] bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center shadow-glow">
              <span className="text-xl font-bold text-primary-foreground">AI</span>
            </div>
          </motion.div>

          {/* Title */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-center mb-8"
          >
            <h1 className="text-2xl font-bold text-foreground mb-2">Where is your app published?</h1>
            <p className="text-muted-foreground text-sm">Select your app's distribution platform</p>
          </motion.div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Options */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="grid grid-cols-3 gap-3"
            >
              {options.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setPublishOption(option.id)}
                  className={`p-4 rounded-[20px] border-2 transition-all flex flex-col items-center gap-2 ${publishOption === option.id
                    ? 'border-primary bg-primary/10'
                    : 'border-border bg-card hover:border-primary/50'
                    }`}
                >
                  <option.icon className={`w-6 h-6 ${option.color}`} />
                  <span className="text-xs text-foreground font-medium text-center">{option.label}</span>
                </button>
              ))}
            </motion.div>

            {/* Play Store URL */}
            {(publishOption === 'playstore' || publishOption === 'both') && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3 }}
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <label className="text-sm font-medium text-muted-foreground">Play Store URL</label>
                  <button
                    type="button"
                    onClick={() => setHelpPanel({ isOpen: true, type: 'playstore' })}
                    className="text-muted-foreground hover:text-primary transition-colors"
                  >
                    <HelpCircle className="w-4 h-4" />
                  </button>
                </div>
                <input
                  type="url"
                  value={playStoreUrl}
                  onChange={(e) => {
                    setPlayStoreUrl(e.target.value);
                    setPlayStoreError(false);
                  }}
                  placeholder="https://play.google.com/store/apps/details?id=com.example.app"
                  className={`input-premium w-full text-sm ${(playStoreUrl && !validatePlayStoreUrl(playStoreUrl)) || playStoreError ? 'border-red-500 shadow-[0_0_0_1px_rgba(239,68,68,1)]' : ''
                    }`}
                />
                {((playStoreUrl && !validatePlayStoreUrl(playStoreUrl)) || playStoreError) && (
                  <p className="text-xs text-red-500 mt-1">
                    {playStoreError ? 'App does not exist in Play Store. Please check the URL.' : 'Invalid Play Store URL format'}
                  </p>
                )}
              </motion.div>
            )}

            {/* App Store URL */}
            {(publishOption === 'appstore' || publishOption === 'both') && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3 }}
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <label className="text-sm font-medium text-muted-foreground">App Store URL</label>
                  <button
                    type="button"
                    onClick={() => setHelpPanel({ isOpen: true, type: 'appstore' })}
                    className="text-muted-foreground hover:text-primary transition-colors"
                  >
                    <HelpCircle className="w-4 h-4" />
                  </button>
                </div>
                <input
                  type="url"
                  value={appStoreUrl}
                  onChange={(e) => {
                    setAppStoreUrl(e.target.value);
                    setAppStoreError(false);
                  }}
                  placeholder="https://apps.apple.com/in/app/example-app/id1234567890"
                  className={`input-premium w-full text-sm ${(appStoreUrl && !validateAppStoreUrl(appStoreUrl)) || appStoreError ? 'border-red-500 shadow-[0_0_0_1px_rgba(239,68,68,1)]' : ''
                    }`}
                />
                {((appStoreUrl && !validateAppStoreUrl(appStoreUrl)) || appStoreError) && (
                  <p className="text-xs text-red-500 mt-1">
                    {appStoreError ? 'App does not exist in App Store. Please check the URL.' : 'Invalid App Store URL format'}
                  </p>
                )}
              </motion.div>
            )}

            {/* Submit */}
            <motion.button
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              type="submit"
              disabled={isLoading || !isFormValid()}
              className="btn-gradient w-full py-3.5 flex items-center justify-center gap-2 disabled:opacity-50 rounded-[20px]"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                'Continue'
              )}
            </motion.button>
          </form>
        </div>
      </motion.div>

      {/* Help Panel */}
      <HelpSlidePanel
        isOpen={helpPanel.isOpen}
        onClose={() => setHelpPanel({ isOpen: false, type: null })}
        content={helpPanel.type ? getHelpContent(helpPanel.type) : ''}
        title={helpPanel.type === 'playstore' ? 'Play Store Help' : 'App Store Help'}
      />
    </div>
  );
}
