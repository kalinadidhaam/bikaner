import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { Search, CheckCircle2, Clock, XCircle, Loader2, Phone } from 'lucide-react';
import { db, isFirebaseConfigured } from '../firebase';
import { useApp } from '../context/AppContext';
import { buildStatusLookupKey, isValidMobile, normalizeMobile } from '../utils/validation';
import type { PublicStatusRecord } from '../types';

export const StatusCheckPage: React.FC = () => {
  const { lang, settings, showToast } = useApp();
  const isHi = lang === 'hi';
  const [searchParams] = useSearchParams();

  const [regId, setRegId] = useState(searchParams.get('id') || '');
  const [mobile, setMobile] = useState(searchParams.get('mobile') || '');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PublicStatusRecord | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleLookup = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMsg('');
    setNotFound(false);
    setResult(null);

    const cleanId = regId.trim().toUpperCase();
    const cleanMobile = normalizeMobile(mobile);

    if (cleanId.length < 6) {
      setErrorMsg(isHi ? 'कृपया सही पंजीकरण संख्या दर्ज करें।' : 'Please enter a valid Registration ID.');
      return;
    }
    if (!isValidMobile(cleanMobile)) {
      setErrorMsg(isHi ? 'कृपया 10 अंकों का पंजीकृत मोबाइल नंबर दर्ज करें।' : 'Please enter a valid 10-digit registered mobile number.');
      return;
    }

    setLoading(true);
    try {
      const lookupKey = buildStatusLookupKey(cleanId, cleanMobile);

      if (!isFirebaseConfigured || !db) {
        const raw = sessionStorage.getItem(`knd_demo_${lookupKey}`);
        if (raw) {
          setResult(JSON.parse(raw) as PublicStatusRecord);
        } else {
          setNotFound(true);
        }
        return;
      }

      const snap = await getDoc(doc(db, 'publicStatus', lookupKey));
      if (snap.exists()) {
        setResult(snap.data() as PublicStatusRecord);
      } else {
        setNotFound(true);
      }
    } catch {
      showToast(
        isHi ? 'स्थिति जांचने में समस्या आई। कृपया पुनः प्रयास करें।' : 'Unable to check status. Please try again.',
        'error'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (searchParams.get('id') && searchParams.get('mobile')) {
      void handleLookup();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const steps = result
    ? [
        {
          labelHi: 'आवेदन प्राप्त',
          labelEn: 'Application Submitted',
          done: true,
        },
        {
          labelHi: 'भुगतान सत्यापन लंबित',
          labelEn: 'Payment Verification Pending',
          done: true,
        },
        {
          labelHi: 'भुगतान सत्यापित',
          labelEn: 'Payment Verified',
          done: result.status === 'payment_verified' || result.status === 'confirmed',
        },
        {
          labelHi: 'पंजीकरण कन्फर्म',
          labelEn: 'Registration Confirmed',
          done: result.status === 'confirmed',
        },
      ]
    : [];

  return (
    <div className="bg-[#FFFDF7] min-h-[75vh]">
      <section className="relative bg-[#351017] text-[#FFFDF7] py-16 sm:py-20 border-b border-[#D6B36A]/45 overflow-hidden">
        <div className="pointer-events-none hidden sm:block absolute inset-4 border border-[#D6B36A]/20" aria-hidden="true" />
        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D6B36A]">
            {isHi ? 'सामूहिक कन्या विवाह महोत्सव' : 'Samuhik Kanya Vivah Mahotsav'}
          </p>
          <h1 className="mt-3 font-display text-3xl sm:text-5xl font-bold">
            {isHi ? 'पंजीकरण स्थिति जांचें' : 'Check Registration Status'}
          </h1>
          <div className="mt-4 gold-ornament max-w-xs mx-auto">
            <span className="w-2 h-2 rotate-45 bg-[#D6B36A] shrink-0" aria-hidden="true" />
          </div>
          <p className="mt-4 text-sm text-[#F4EBDD]/85">
            {isHi
              ? 'अपनी पंजीकरण संख्या (Registration ID) एवं पंजीकृत मोबाइल नंबर दर्ज करें।'
              : 'Enter your Registration ID and registered mobile number to track your application.'}
          </p>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <form
          onSubmit={handleLookup}
          className="bg-white border border-[#E3D6C3] rounded-xl p-6 sm:p-9 shadow-[0_8px_30px_rgba(53,16,23,0.04)]"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="status-reg-id" className="block text-sm font-medium text-[#261316] mb-1.5">
                {isHi ? 'पंजीकरण संख्या (Registration ID) *' : 'Registration ID *'}
              </label>
              <input
                id="status-reg-id"
                type="text"
                value={regId}
                onChange={(e) => setRegId(e.target.value.toUpperCase())}
                placeholder="KND-2026-XXXXXX"
                className="w-full px-3.5 py-2.5 bg-[#FFFDF7] border border-[#E3D6C3] rounded-md text-sm tabular-nums focus:outline-none focus:border-[#581C24]"
                required
              />
            </div>

            <div>
              <label htmlFor="status-mobile" className="block text-sm font-medium text-[#261316] mb-1.5">
                {isHi ? 'पंजीकृत मोबाइल नंबर *' : 'Registered Mobile Number *'}
              </label>
              <input
                id="status-mobile"
                type="tel"
                inputMode="numeric"
                value={mobile}
                onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder="98XXXXXXXX"
                className="w-full px-3.5 py-2.5 bg-[#FFFDF7] border border-[#E3D6C3] rounded-md text-sm tabular-nums focus:outline-none focus:border-[#581C24]"
                required
              />
            </div>
          </div>

          {errorMsg && (
            <p className="mt-4 text-sm text-[#9B1C24]" role="alert">
              {errorMsg}
            </p>
          )}

          <div className="mt-7">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 px-7 py-3 bg-[#581C24] hover:bg-[#351017] disabled:opacity-60 text-[#FFFDF7] text-sm font-semibold rounded-md transition-colors cursor-pointer"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4 text-[#D6B36A]" />}
              {isHi ? 'स्थिति देखें' : 'Check Status'}
            </button>
          </div>
        </form>

        {notFound && (
          <div className="mt-8 p-7 bg-[#FDF2F2] border border-[#E8B4B8] rounded-xl text-center">
            <XCircle className="w-9 h-9 text-[#9B1C24] mx-auto" />
            <h2 className="mt-3 font-display text-xl font-bold text-[#581C24]">
              {isHi ? 'कोई आवेदन नहीं मिला' : 'No Matching Application Found'}
            </h2>
            <p className="mt-1.5 text-sm text-[#6A5255]">
              {isHi
                ? 'कृपया अपनी पंजीकरण संख्या और मोबाइल नंबर पुनः जांचें।'
                : 'Please double-check your Registration ID and registered mobile number.'}
            </p>
          </div>
        )}

        {result && (
          <div className="mt-8 bg-white border border-[#D6B36A] rounded-xl p-6 sm:p-9 shadow-[0_8px_30px_rgba(53,16,23,0.06)] animate-gentle-fade">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E3D6C3]">
              <div>
                <p className="text-xs uppercase tracking-[0.12em] text-[#B89346] font-semibold">
                  {isHi ? 'पंजीकरण संख्या' : 'Registration ID'}
                </p>
                <p className="text-2xl font-display font-bold text-[#581C24] tabular-nums mt-0.5">
                  {result.registrationId}
                </p>
                <p className="text-sm text-[#261316] mt-1">
                  {result.applicantDisplayName} ·{' '}
                  {result.role === 'groom' ? (isHi ? 'वर (Groom)' : 'Groom') : (isHi ? 'वधू (Bride)' : 'Bride')} ·{' '}
                  <span className="tabular-nums font-semibold">₹{result.amount}</span>
                </p>
              </div>
              <div className="sm:text-right">
                <p className="text-xs text-[#6A5255]">{isHi ? 'UTR संदर्भ' : 'UTR Reference'}</p>
                <p className="text-sm font-semibold tabular-nums text-[#351017] mt-0.5">{result.utrMasked}</p>
              </div>
            </div>

            {result.status === 'rejected' ? (
              <div className="mt-6 p-5 bg-[#FDF2F2] border border-[#E8B4B8] rounded-lg">
                <div className="flex items-start gap-3">
                  <XCircle className="w-6 h-6 text-[#9B1C24] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-base font-bold text-[#581C24]">
                      {isHi ? 'आवेदन / भुगतान अस्वीकृत (Rejected)' : 'Application Rejected'}
                    </h3>
                    {result.adminRemarks && (
                      <p className="mt-1 text-sm text-[#4A2D31]">{result.adminRemarks}</p>
                    )}
                    <p className="mt-3 text-sm text-[#6A5255]">
                      {isHi
                        ? 'कृपया अधिक जानकारी अथवा पुनः सत्यापन हेतु मंदिर प्रशासन से संपर्क करें:'
                        : 'Please contact the trust administration for assistance:'}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-3">
                      <a
                        href={`tel:${settings.contactPhone.replace(/\s+/g, '')}`}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#581C24] text-[#FFFDF7] text-xs font-semibold rounded-md"
                      >
                        <Phone className="w-3.5 h-3.5 text-[#D6B36A]" />
                        {settings.contactPhone}
                      </a>
                      <Link
                        to="/contact"
                        className="inline-flex items-center px-4 py-2 border border-[#D6B36A] text-[#351017] text-xs font-semibold rounded-md hover:bg-[#F4EBDD]"
                      >
                        {isHi ? 'संपर्क पृष्ठ' : 'Contact Page'}
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-6">
                <ol className="space-y-4">
                  {steps.map((step, i) => (
                    <li key={step.labelEn} className="flex items-start gap-3">
                      {step.done ? (
                        <CheckCircle2 className="w-5 h-5 text-[#174A2B] shrink-0 mt-0.5" />
                      ) : (
                        <Clock className="w-5 h-5 text-[#B89346] shrink-0 mt-0.5" />
                      )}
                      <div>
                        <p
                          className={`text-sm font-semibold ${
                            step.done ? 'text-[#174A2B]' : 'text-[#6A5255]'
                          }`}
                        >
                          {i + 1}. {isHi ? step.labelHi : step.labelEn}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>

                {result.status === 'payment_verification_pending' && (
                  <p className="mt-6 p-4 bg-[#F4EBDD]/70 border border-[#D6B36A] rounded-lg text-xs text-[#351017] leading-relaxed">
                    {isHi
                      ? 'आपका भुगतान अभी ट्रस्ट प्रशासन द्वारा सत्यापन के लिए लंबित है। कृपया 24–48 कार्य घंटों के बाद पुनः स्थिति जांचें।'
                      : 'Your payment is currently pending manual verification by the trust administration.'}
                  </p>
                )}

                {result.adminRemarks && (
                  <div className="mt-4 p-4 bg-[#FFFDF7] border border-[#E3D6C3] rounded-lg text-sm text-[#351017]">
                    <span className="font-semibold text-[#581C24]">
                      {isHi ? 'प्रशासनिक टिप्पणी: ' : 'Admin Note: '}
                    </span>
                    {result.adminRemarks}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
