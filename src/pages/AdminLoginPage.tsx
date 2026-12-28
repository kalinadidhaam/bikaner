import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithPopup,
} from 'firebase/auth';
import {
  ShieldCheck,
  Loader2,
  LogOut,
  Eye,
  EyeOff,
  ArrowLeft,
  Mail,
  Lock,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { auth, googleProvider, isFirebaseConfigured } from '../firebase';
import { useApp } from '../context/AppContext';
import { BrandMark } from '../components/BrandMark';

export const AdminLoginPage: React.FC = () => {
  const { lang, settings, user, isAdmin, signOutAdmin, showToast } = useApp();
  const isHi = lang === 'hi';
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [forgotMode, setForgotMode] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetSending, setResetSending] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!isFirebaseConfigured || !auth) {
      setErrorMsg(
        isHi
          ? 'Firebase कॉन्फ़िगरेशन उपलब्ध नहीं है।'
          : 'Firebase configuration is unavailable.'
      );
      return;
    }

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setErrorMsg(
        isHi
          ? 'कृपया ईमेल पता और पासवर्ड दोनों दर्ज करें।'
          : 'Please enter both email address and password.'
      );
      return;
    }

    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, cleanEmail, password);
      showToast(isHi ? 'सत्यापन सफल रहा।' : 'Login successful.', 'success');
      navigate('/admin/dashboard', { replace: true });
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: string }).code)
          : '';
      if (
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found'
      ) {
        setErrorMsg(
          isHi
            ? 'ईमेल या पासवर्ड गलत है। कृपया पुनः जांचें।'
            : 'Invalid email address or password.'
        );
      } else if (code === 'auth/too-many-requests') {
        setErrorMsg(
          isHi
            ? 'बहुत अधिक प्रयास हुए। कृपया कुछ समय बाद पुनः प्रयास करें।'
            : 'Too many failed attempts. Please try again later.'
        );
      } else if (code === 'auth/operation-not-allowed') {
        setErrorMsg(
          isHi
            ? 'Firebase Console में Email/Password साइन-इन सक्षम करें।'
            : 'Please enable Email/Password sign-in in the Firebase Console.'
        );
      } else {
        setErrorMsg(
          isHi
            ? 'लॉगिन करने में समस्या आई। कृपया पुनः प्रयास करें।'
            : 'Unable to sign in. Please try again.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setResetSent(false);

    if (!isFirebaseConfigured || !auth) {
      setErrorMsg(
        isHi
          ? 'Firebase कॉन्फ़िगरेशन उपलब्ध नहीं है।'
          : 'Firebase configuration is unavailable.'
      );
      return;
    }

    const cleanEmail = resetEmail.trim();
    if (!cleanEmail) {
      setErrorMsg(
        isHi ? 'कृपया अपना पंजीकृत ईमेल पता दर्ज करें।' : 'Please enter your registered email address.'
      );
      return;
    }

    setResetSending(true);
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      setResetSent(true);
      showToast(
        isHi
          ? 'पासवर्ड रीसेट लिंक आपके ईमेल पर भेजा गया है।'
          : 'Password reset link has been sent to your email.',
        'success'
      );
    } catch {
      setErrorMsg(
        isHi
          ? 'रीसेट लिंक भेजने में समस्या आई। कृपया सही ईमेल पता जांचें।'
          : 'Could not send reset email. Please verify your email address.'
      );
    } finally {
      setResetSending(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (!isFirebaseConfigured || !auth) {
      setErrorMsg(isHi ? 'Firebase कॉन्फ़िगरेशन उपलब्ध नहीं है।' : 'Firebase is not configured.');
      return;
    }
    setErrorMsg('');
    setGoogleLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      navigate('/admin/dashboard', { replace: true });
    } catch {
      setErrorMsg(
        isHi
          ? 'Google लॉगिन रद्द हुआ या त्रुटि आई।'
          : 'Google Sign-In failed or was cancelled.'
      );
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-[78vh] bg-[#F4EBDD] flex items-center justify-center px-4 py-16">
      <div className="max-w-md w-full bg-[#FFFDF7] border border-[#D6B36A]/60 rounded-xl p-8 sm:p-10 shadow-[0_14px_45px_rgba(53,16,23,0.1)]">
        <div className="text-center">
          <div className="flex justify-center">
            <BrandMark logoUrl={settings.logoUrl} size={58} variant="dark" />
          </div>
          <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#B89346]">
            {isHi ? settings.siteNameHi : settings.siteNameEn}
          </p>
          <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-[#351017]">
            {forgotMode
              ? isHi ? 'पासवर्ड रीसेट करें' : 'Reset Password'
              : isHi ? 'प्रशासन लॉगिन' : 'Admin Login'}
          </h1>
          <div className="mt-3 gold-ornament max-w-[160px] mx-auto">
            <span className="w-1.5 h-1.5 rotate-45 bg-[#D6B36A] shrink-0" aria-hidden="true" />
          </div>
          <p className="mt-3 text-xs sm:text-sm text-[#6A5255] leading-relaxed">
            {forgotMode
              ? isHi
                ? 'अपने पंजीकृत ईमेल पर पासवर्ड रीसेट लिंक प्राप्त करें।'
                : 'Enter your administrator email to receive a password reset link.'
              : isHi
              ? 'केवल अधिकृत प्रशासकों के लिए सुरक्षित प्रवेश द्वार।'
              : 'Restricted access for authorized trust administrators only.'}
          </p>
        </div>

        {/* Signed-in non-admin notice (no admin credentials exposed) */}
        {user && !isAdmin && (
          <div className="mt-6 p-4 bg-[#FDF2F2] border border-[#E8B4B8] rounded-lg text-left space-y-3">
            <p className="text-sm font-semibold text-[#581C24]">
              {isHi ? 'अनधिकृत खाता' : 'Unauthorized Account'}
            </p>
            <p className="text-xs text-[#6A5255] leading-relaxed">
              {isHi
                ? 'इस खाते को एडमिन डैशबोर्ड एक्सेस करने की अनुमति नहीं है। कृपया अधिकृत एडमिन खाते से लॉगिन करें।'
                : 'This account does not have administrator access. Please sign in with an authorized administrator account.'}
            </p>
            <button
              type="button"
              onClick={() => void signOutAdmin()}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#581C24] text-[#FFFDF7] text-xs font-semibold rounded-md cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              {isHi ? 'लॉग आउट करें' : 'Sign Out'}
            </button>
          </div>
        )}

        {/* Forgot Password Form */}
        {forgotMode ? (
          <form onSubmit={handlePasswordReset} className="mt-7 space-y-4">
            <div>
              <label htmlFor="reset-email" className="block text-sm font-medium text-[#261316] mb-1.5">
                {isHi ? 'ईमेल पता (Email Address)' : 'Email Address'}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#B89346] absolute left-3 top-3" />
                <input
                  id="reset-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2.5 bg-white border border-[#E3D6C3] rounded-md text-sm focus:outline-none focus:border-[#581C24]"
                  placeholder="name@example.com"
                />
              </div>
            </div>

            {resetSent && (
              <div className="p-3 bg-[#F0F7F2] border border-[#9EC8AC] rounded-md flex items-start gap-2 text-xs text-[#174A2B]">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  {isHi
                    ? 'पासवर्ड रीसेट लिंक भेज दिया गया है। कृपया अपना ईमेल इनबॉक्स या स्पैम फ़ोल्डर जांचें।'
                    : 'A reset link has been sent. Please check your inbox or spam folder.'}
                </span>
              </div>
            )}

            {errorMsg && (
              <div className="p-3 bg-[#FDF2F2] border border-[#E8B4B8] rounded-md flex items-start gap-2 text-xs text-[#581C24]" role="alert">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={resetSending || !isFirebaseConfigured}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#581C24] hover:bg-[#351017] disabled:opacity-50 text-[#FFFDF7] text-sm font-semibold rounded-md transition-colors cursor-pointer"
            >
              {resetSending && <Loader2 className="w-4 h-4 animate-spin" />}
              {isHi ? 'रीसेट लिंक भेजें' : 'Send Reset Link'}
            </button>

            <button
              type="button"
              onClick={() => {
                setForgotMode(false);
                setErrorMsg('');
                setResetSent(false);
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 text-xs font-medium text-[#6A5255] hover:text-[#581C24] pt-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {isHi ? 'लॉगिन पर वापस जाएं' : 'Back to Login'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleEmailLogin} className="mt-7 space-y-4">
            <div>
              <label htmlFor="admin-email" className="block text-sm font-medium text-[#261316] mb-1.5">
                {isHi ? 'ईमेल पता (Email Address)' : 'Email Address'}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#B89346] absolute left-3 top-3" />
                <input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2.5 bg-white border border-[#E3D6C3] rounded-md text-sm focus:outline-none focus:border-[#581C24]"
                  placeholder="name@example.com"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="admin-password" className="block text-sm font-medium text-[#261316]">
                  {isHi ? 'पासवर्ड (Password)' : 'Password'}
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setForgotMode(true);
                    setResetEmail(email);
                    setErrorMsg('');
                  }}
                  className="text-xs text-[#581C24] hover:text-[#B89346] hover:underline cursor-pointer"
                >
                  {isHi ? 'पासवर्ड भूल गए?' : 'Forgot Password?'}
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#B89346] absolute left-3 top-3" />
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-10 py-2.5 bg-white border border-[#E3D6C3] rounded-md text-sm focus:outline-none focus:border-[#581C24]"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-2.5 p-0.5 text-[#6A5255] hover:text-[#581C24] cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {errorMsg && (
              <div className="p-3 bg-[#FDF2F2] border border-[#E8B4B8] rounded-md flex items-start gap-2 text-xs text-[#581C24]" role="alert">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !isFirebaseConfigured}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#581C24] hover:bg-[#351017] disabled:opacity-50 text-[#FFFDF7] text-sm font-semibold rounded-md transition-colors cursor-pointer"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ShieldCheck className="w-4 h-4 text-[#D6B36A]" />
              )}
              {isHi ? 'लॉगिन करें' : 'Login'}
            </button>

            <div className="pt-4 border-t border-[#E3D6C3]">
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={googleLoading || !isFirebaseConfigured}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-[#E3D6C3] text-[#351017] hover:bg-[#F4EBDD]/60 disabled:opacity-50 text-xs font-medium rounded-md transition-colors cursor-pointer"
              >
                {googleLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {isHi ? 'Google खाते से साइन इन करें' : 'Sign in with Google'}
              </button>
            </div>
          </form>
        )}

        {!isFirebaseConfigured && (
          <p className="mt-4 text-xs text-center text-[#92620A]">
            {isHi
              ? 'डेमो मोड में एडमिन प्रमाणीकरण उपलब्ध नहीं है।'
              : 'Admin authentication requires Firebase configuration.'}
          </p>
        )}
      </div>
    </div>
  );
};
