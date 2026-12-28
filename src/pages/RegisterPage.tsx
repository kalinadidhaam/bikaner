import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  doc,
  getDoc,
  writeBatch,
  serverTimestamp,
} from 'firebase/firestore';
import {
  Upload,
  Download,
  Printer,
  FileText,
  Search,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Copy,
  ArrowLeft,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';
import { db, isFirebaseConfigured, handleFirestoreError, OperationType } from '../firebase';
import { useApp } from '../context/AppContext';
import { ASSETS, INDIAN_STATES } from '../data/defaults';
import { uploadOrEncodeImage } from '../utils/image';
import { downloadElementAsPdf } from '../utils/pdf';
import {
  calculateAge,
  getMinAgeForRole,
  generateRegistrationId,
  normalizeMobile,
  normalizeUtr,
  isValidMobile,
  isValidEmail,
  isValidUtr,
  maskUtr,
  buildStatusLookupKey,
  getFirstDisplayName,
} from '../utils/validation';
import {
  RegistrationReceiptSheet,
  FullRegistrationFormSheet,
} from '../components/PrintableDocuments';
import type { Gender, RegistrationRecord, RegistrationRole, PublicStatusRecord } from '../types';

type Step = 'select' | 'form' | 'payment' | 'receipt';

interface FormState {
  fullName: string;
  fatherName: string;
  dob: string;
  gender: Gender;
  address: string;
  state: string;
  district: string;
  tehsil: string;
  villageCity: string;
  mobile: string;
  whatsapp: string;
  email: string;
  aadhaarRef: string;
  photoUrl: string;
  consentAccepted: boolean;
}

const INITIAL_FORM: FormState = {
  fullName: '',
  fatherName: '',
  dob: '',
  gender: 'male',
  address: '',
  state: 'राजस्थान (Rajasthan)',
  district: 'बीकानेर',
  tehsil: '',
  villageCity: '',
  mobile: '',
  whatsapp: '',
  email: '',
  aadhaarRef: '',
  photoUrl: '',
  consentAccepted: false,
};

export const RegisterPage: React.FC = () => {
  const { lang, settings, showToast } = useApp();
  const isHi = lang === 'hi';
  const [searchParams] = useSearchParams();

  const [step, setStep] = useState<Step>('select');
  const [role, setRole] = useState<RegistrationRole>('bride');
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [formError, setFormError] = useState('');

  const [utrInput, setUtrInput] = useState('');
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [screenshotUrl, setScreenshotUrl] = useState('');
  const [screenshotUploading, setScreenshotUploading] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [generatedUpiQr, setGeneratedUpiQr] = useState('');

  const [submittedRecord, setSubmittedRecord] = useState<RegistrationRecord | null>(null);
  const [docTab, setDocTab] = useState<'receipt' | 'form'>('receipt');
  const [downloadingPdf, setDownloadingPdf] = useState<'receipt' | 'form' | null>(null);

  const receiptRef = useRef<HTMLDivElement>(null);
  const fullFormRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const urlRole = searchParams.get('role');
    if (urlRole === 'groom' || urlRole === 'bride') {
      setRole(urlRole);
      setForm((prev) => ({
        ...prev,
        gender: urlRole === 'groom' ? 'male' : 'female',
      }));
      setStep('form');
    }
  }, [searchParams]);

  useEffect(() => {
    if (settings.qrCodeUrl) {
      setGeneratedUpiQr('');
      return;
    }
    const upiStr = `upi://pay?pa=${encodeURIComponent(settings.upiId || 'kalinadidhaam@upi')}&pn=${encodeURIComponent(
      settings.siteNameEn
    )}&am=${encodeURIComponent(String(settings.registrationFee))}&cu=INR&tn=${encodeURIComponent(
      'Samuhik Kanya Vivah Registration'
    )}`;
    QRCode.toDataURL(upiStr, {
      width: 320,
      margin: 2,
      color: { dark: '#351017', light: '#FFFFFF' },
    })
      .then((url) => setGeneratedUpiQr(url))
      .catch(() => {});
  }, [settings.qrCodeUrl, settings.upiId, settings.siteNameEn, settings.registrationFee]);

  const activeQrUrl = settings.qrCodeUrl || generatedUpiQr;
  const computedAge = calculateAge(form.dob);
  const minRequiredAge = getMinAgeForRole(role);
  const isUnderage = computedAge !== null && computedAge < minRequiredAge;

  const chooseRole = (nextRole: RegistrationRole) => {
    setRole(nextRole);
    setForm((prev) => ({
      ...prev,
      gender: nextRole === 'groom' ? 'male' : 'female',
    }));
    setFormError('');
    setStep('form');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast(isHi ? 'कृपया केवल इमेज फाइल (JPG/PNG) चुनें।' : 'Please select an image file.', 'error');
      return;
    }
    setPhotoUploading(true);
    try {
      const url = await uploadOrEncodeImage(file, 'applicant_photos', {
        maxWidth: 420,
        maxHeight: 500,
        quality: 0.72,
        maxDataUrlLength: 180000,
      });
      setForm((prev) => ({ ...prev, photoUrl: url }));
      showToast(isHi ? 'पासपोर्ट फोटो अपलोड हो गई।' : 'Passport photograph uploaded.', 'success');
    } catch {
      showToast(isHi ? 'फोटो अपलोड करने में समस्या आई।' : 'Failed to process photo.', 'error');
    } finally {
      setPhotoUploading(false);
    }
  };

  const handleScreenshotChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast(isHi ? 'कृपया केवल इमेज फाइल चुनें।' : 'Please select an image file.', 'error');
      return;
    }
    setScreenshotUploading(true);
    try {
      const url = await uploadOrEncodeImage(file, 'payment_screenshots', {
        maxWidth: 720,
        maxHeight: 960,
        quality: 0.72,
        maxDataUrlLength: 260000,
      });
      setScreenshotUrl(url);
      showToast(isHi ? 'भुगतान स्क्रीनशॉट संलग्न किया गया।' : 'Payment screenshot attached.', 'success');
    } catch {
      showToast(isHi ? 'स्क्रीनशॉट अपलोड करने में समस्या आई।' : 'Failed to process screenshot.', 'error');
    } finally {
      setScreenshotUploading(false);
    }
  };

  const handleProceedToPayment = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (form.fullName.trim().length < 2) {
      setFormError(isHi ? 'कृपया आवेदक का पूरा नाम दर्ज करें।' : 'Please enter full name.');
      return;
    }
    if (form.fatherName.trim().length < 2) {
      setFormError(isHi ? 'कृपया पिता का नाम दर्ज करें।' : 'Please enter father name.');
      return;
    }
    if (computedAge === null) {
      setFormError(isHi ? 'कृपया सही जन्म तिथि चुनें।' : 'Please enter a valid date of birth.');
      return;
    }
    if (computedAge < minRequiredAge) {
      setFormError(
        role === 'groom'
          ? `वर (Groom) पंजीकरण के लिए न्यूनतम आयु 21 वर्ष अनिवार्य है। वर्तमान गणना की गई आयु ${computedAge} वर्ष है, इसलिए पंजीकरण आगे नहीं बढ़ सकता।`
          : `वधू (Bride) पंजीकरण के लिए न्यूनतम आयु 18 वर्ष अनिवार्य है। वर्तमान गणना की गई आयु ${computedAge} वर्ष है, इसलिए पंजीकरण आगे नहीं बढ़ सकता।`
      );
      return;
    }
    if (form.address.trim().length < 5) {
      setFormError(isHi ? 'कृपया पूरा आवासीय पता दर्ज करें।' : 'Please enter complete residential address.');
      return;
    }
    if (!form.state || !form.district.trim() || !form.tehsil.trim() || !form.villageCity.trim()) {
      setFormError(isHi ? 'कृपया राज्य, जिला, तहसील और गांव/शहर भरें।' : 'Please complete state, district, tehsil, and village/city.');
      return;
    }

    const cleanMobile = normalizeMobile(form.mobile);
    const cleanWhatsapp = normalizeMobile(form.whatsapp);
    if (!isValidMobile(cleanMobile)) {
      setFormError(isHi ? 'कृपया 10 अंकों का सही मोबाइल नंबर दर्ज करें।' : 'Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!isValidMobile(cleanWhatsapp)) {
      setFormError(isHi ? 'कृपया 10 अंकों का सही व्हाट्सएप नंबर दर्ज करें।' : 'Please enter a valid 10-digit WhatsApp number.');
      return;
    }
    if (!isValidEmail(form.email)) {
      setFormError(isHi ? 'कृपया सही जीमेल/ईमेल पता दर्ज करें।' : 'Please enter a valid email address.');
      return;
    }
    if (!form.photoUrl) {
      setFormError(isHi ? 'कृपया पासपोर्ट साइज फोटो अपलोड करें।' : 'Please upload a recent passport-size photograph.');
      return;
    }
    if (!form.consentAccepted) {
      setFormError(
        isHi
          ? 'कृपया आगे बढ़ने से पहले घोषणा और सहमति बॉक्स पर टिक करें।'
          : 'Please accept the declaration and consent checkbox.'
      );
      return;
    }

    setStep('payment');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDownloadQr = () => {
    if (!activeQrUrl) return;
    const link = document.createElement('a');
    link.href = activeQrUrl;
    link.download = `Kali-Nadi-Dhaam-UPI-QR-${settings.registrationFee}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(isHi ? 'QR Code डाउनलोड प्रारंभ हुआ।' : 'QR Code download started.', 'success');
  };

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(settings.upiId);
      showToast(isHi ? 'UPI ID कॉपी हो गई।' : 'UPI ID copied.', 'success');
    } catch {
      showToast(settings.upiId, 'info');
    }
  };

  const handleFinalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setPaymentError('');

    const cleanUtr = normalizeUtr(utrInput);
    if (!isValidUtr(cleanUtr)) {
      setPaymentError(
        isHi
          ? 'कृपया सही UPI Transaction ID / UTR Number दर्ज करें (कम से कम 6 अक्षर/अंक)।'
          : 'Please enter a valid UPI Transaction ID / UTR Number (6–32 alphanumeric characters).'
      );
      return;
    }
    if (!paymentDate || !/^\d{4}-\d{2}-\d{2}$/.test(paymentDate)) {
      setPaymentError(isHi ? 'कृपया भुगतान की सही तिथि चुनें।' : 'Please select a valid payment date.');
      return;
    }
    if (computedAge === null || computedAge < minRequiredAge) {
      setPaymentError(isHi ? 'आयु पात्रता पूरी नहीं है।' : 'Minimum age requirement not met.');
      return;
    }

    setSubmitting(true);
    try {
      const registrationId = generateRegistrationId();
      const cleanMobile = normalizeMobile(form.mobile);
      const cleanWhatsapp = normalizeMobile(form.whatsapp);
      const statusLookupKey = buildStatusLookupKey(registrationId, cleanMobile);
      const nowIso = new Date().toISOString();

      const fullRecord: RegistrationRecord = {
        registrationId,
        statusLookupKey,
        role,
        fullName: form.fullName.trim().slice(0, 120),
        fatherName: form.fatherName.trim().slice(0, 120),
        dob: form.dob,
        age: computedAge,
        gender: role === 'groom' ? 'male' : 'female',
        address: form.address.trim().slice(0, 400),
        state: form.state.slice(0, 80),
        district: form.district.trim().slice(0, 80),
        tehsil: form.tehsil.trim().slice(0, 80),
        villageCity: form.villageCity.trim().slice(0, 100),
        mobile: cleanMobile,
        whatsapp: cleanWhatsapp,
        email: form.email.trim().slice(0, 120),
        ...(form.aadhaarRef.trim() ? { aadhaarRef: form.aadhaarRef.trim().slice(0, 20) } : {}),
        photoUrl: form.photoUrl,
        amount: settings.registrationFee,
        utrNumber: cleanUtr,
        paymentDate,
        ...(screenshotUrl ? { paymentScreenshotUrl: screenshotUrl } : {}),
        status: 'payment_verification_pending',
        paymentStatus: 'pending',
        consentAccepted: true,
        createdAtIso: nowIso,
      };

      const publicStatusData: PublicStatusRecord = {
        registrationId,
        applicantDisplayName: getFirstDisplayName(fullRecord.fullName),
        role,
        amount: settings.registrationFee,
        utrMasked: maskUtr(cleanUtr),
        status: 'payment_verification_pending',
        paymentStatus: 'pending',
      };

      if (!isFirebaseConfigured || !db) {
        const demoUtrKey = `knd_demo_utr_${cleanUtr}`;
        if (sessionStorage.getItem(demoUtrKey)) {
          setPaymentError(
            isHi
              ? 'यह UTR / संदर्भ संख्या पहले ही दर्ज की जा चुकी है।'
              : 'This UTR / reference number has already been submitted.'
          );
          setSubmitting(false);
          return;
        }
        sessionStorage.setItem(demoUtrKey, '1');
        sessionStorage.setItem(`knd_demo_${statusLookupKey}`, JSON.stringify(publicStatusData));
        setSubmittedRecord(fullRecord);
        setStep('receipt');
        showToast(
          isHi
            ? 'डेमो मोड: आवेदन तैयार है (यह स्थायी रूप से डेटाबेस में सुरक्षित नहीं है)।'
            : 'Demo mode: receipt generated (not permanently persisted).',
          'info'
        );
        return;
      }

      const existingUtr = await getDoc(doc(db, 'utrClaims', cleanUtr));
      if (existingUtr.exists()) {
        setPaymentError(
          isHi
            ? 'यह UTR / ट्रांजेक्शन संदर्भ संख्या पहले ही किसी आवेदन में उपयोग की जा चुकी है। कृपया अपना सही UTR नंबर जांचें।'
            : 'This UTR / Transaction Reference Number has already been used for another registration.'
        );
        setSubmitting(false);
        return;
      }

      const firestoreRegistration = {
        registrationId: fullRecord.registrationId,
        statusLookupKey: fullRecord.statusLookupKey,
        role: fullRecord.role,
        fullName: fullRecord.fullName,
        fatherName: fullRecord.fatherName,
        dob: fullRecord.dob,
        age: fullRecord.age,
        gender: fullRecord.gender,
        address: fullRecord.address,
        state: fullRecord.state,
        district: fullRecord.district,
        tehsil: fullRecord.tehsil,
        villageCity: fullRecord.villageCity,
        mobile: fullRecord.mobile,
        whatsapp: fullRecord.whatsapp,
        email: fullRecord.email,
        ...(fullRecord.aadhaarRef ? { aadhaarRef: fullRecord.aadhaarRef } : {}),
        photoUrl: fullRecord.photoUrl,
        amount: fullRecord.amount,
        utrNumber: fullRecord.utrNumber,
        paymentDate: fullRecord.paymentDate,
        ...(fullRecord.paymentScreenshotUrl ? { paymentScreenshotUrl: fullRecord.paymentScreenshotUrl } : {}),
        status: 'payment_verification_pending' as const,
        paymentStatus: 'pending' as const,
        consentAccepted: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const firestorePublicStatus = {
        registrationId: publicStatusData.registrationId,
        applicantDisplayName: publicStatusData.applicantDisplayName,
        role: publicStatusData.role,
        amount: publicStatusData.amount,
        utrMasked: publicStatusData.utrMasked,
        status: 'payment_verification_pending' as const,
        paymentStatus: 'pending' as const,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const batch = writeBatch(db);
      batch.set(doc(db, 'registrations', registrationId), firestoreRegistration);
      batch.set(doc(db, 'publicStatus', statusLookupKey), firestorePublicStatus);
      batch.set(doc(db, 'utrClaims', cleanUtr), {
        claimed: true,
        createdAt: serverTimestamp(),
      });

      await batch.commit();

      setSubmittedRecord(fullRecord);
      setStep('receipt');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      showToast(
        isHi
          ? 'आवेदन सफलतापूर्वक जमा हो गया। भुगतान सत्यापन लंबित है।'
          : 'Application submitted successfully. Payment verification is pending.',
        'success'
      );
    } catch (error) {
      const msg = error instanceof Error ? error.message : '';
      if (msg.toLowerCase().includes('already exists') || msg.toLowerCase().includes('permission')) {
        setPaymentError(
          isHi
            ? 'यह UTR नंबर पहले ही उपयोग हो चुका है या डेटा सत्यापन में त्रुटि आई। कृपया जांच कर पुनः प्रयास करें।'
            : 'Duplicate UTR or validation error. Please verify your payment reference number and try again.'
        );
      } else {
        handleFirestoreError(error, OperationType.WRITE, 'registrations');
      }
      showToast(isHi ? 'पंजीकरण जमा करने में समस्या आई।' : 'Submission failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadPdf = async (kind: 'receipt' | 'form') => {
    if (!submittedRecord) return;
    const el = kind === 'receipt' ? receiptRef.current : fullFormRef.current;
    if (!el) return;
    setDownloadingPdf(kind);
    try {
      const fileName =
        kind === 'receipt'
          ? `${submittedRecord.registrationId}-Receipt.pdf`
          : `${submittedRecord.registrationId}-Application-Form.pdf`;
      await downloadElementAsPdf(el, fileName);
      showToast(isHi ? 'PDF डाउनलोड पूर्ण हुआ।' : 'PDF downloaded.', 'success');
    } catch {
      showToast(
        isHi
          ? 'PDF बनाने में समस्या आई। कृपया "रसीद प्रिंट करें" बटन का उपयोग करें।'
          : 'Could not generate PDF. Please use the Print button.',
        'error'
      );
    } finally {
      setDownloadingPdf(null);
    }
  };

  const inputClass =
    'w-full px-3.5 py-2.5 bg-[#FFFDF7] border border-[#E3D6C3] rounded-md text-sm text-[#261316] focus:outline-none focus:border-[#581C24] transition-colors';

  return (
    <div className="bg-[#FFFDF7] min-h-[80vh]">
      {/* Luxury Deep Burgundy Banner Header */}
      <section className="no-print relative overflow-hidden bg-[#351017] text-[#FFFDF7] border-b border-[#D6B36A]/45">
        <img
          src={ASSETS.samuhikVivah}
          alt={isHi ? 'सामूहिक कन्या विवाह महोत्सव' : 'Samuhik Kanya Vivah Mahotsav'}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-20"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#351017]/95 via-[#581C24]/75 to-[#351017]/80"
          aria-hidden="true"
        />
        <div className="pointer-events-none hidden sm:block absolute inset-4 border border-[#D6B36A]/25" aria-hidden="true" />
        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D6B36A]">
            {isHi ? settings.siteNameHi : settings.siteNameEn}
          </p>
          <h1 className="mt-3 font-display text-3xl sm:text-5xl font-bold">
            {isHi ? 'सामूहिक कन्या विवाह महोत्सव' : 'Samuhik Kanya Vivah Mahotsav'}
          </h1>
          <div className="mt-4 gold-ornament max-w-xs mx-auto">
            <span className="w-2 h-2 rotate-45 bg-[#D6B36A] shrink-0" aria-hidden="true" />
          </div>
          <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-center gap-x-6 gap-y-2 text-sm text-[#F4EBDD]">
            <span>
              •{' '}
              {isHi
                ? `हर वर्ष ${settings.annualGoalCount.toLocaleString('en-IN')} गरीब एवं जरूरतमंद कन्याओं के विवाह का संकल्प।`
                : `Annual goal of ${settings.annualGoalCount.toLocaleString('en-IN')} underprivileged brides.`}
            </span>
            <span>
              •{' '}
              {isHi
                ? `अब तक ${settings.totalMarriedCount.toLocaleString('en-IN')} कन्याओं के विवाह संपन्न होने का दावा।`
                : `Claimed milestone: ${settings.totalMarriedCount.toLocaleString('en-IN')} marriages to date.`}
            </span>
          </div>
          {!settings.statsVerified && (
            <p className="mt-2.5 text-xs text-[#F4EBDD]/70">
              {isHi
                ? `* ${settings.statsNoteHi || 'संगठन द्वारा सत्यापन के उपरांत अंतिम आंकड़े प्रकाशित किए जाते हैं।'}`
                : `* ${settings.statsNoteEn || 'Statistics are published after organization verification.'}`}
            </p>
          )}
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        {/* Refined Stepper */}
        {step !== 'select' && (
          <div className="no-print mb-9 flex items-center justify-between gap-4 text-xs sm:text-sm border-b border-[#E3D6C3] pb-4 overflow-x-auto">
            {[
              { id: 'form', label: isHi ? '1. आवेदन फॉर्म' : '1. Application Form' },
              {
                id: 'payment',
                label: isHi
                  ? `2. शुल्क भुगतान (₹${settings.registrationFee})`
                  : `2. Fee Payment (₹${settings.registrationFee})`,
              },
              { id: 'receipt', label: isHi ? '3. रसीद एवं PDF' : '3. Receipt & PDF' },
            ].map((item) => {
              const active = step === item.id;
              return (
                <span
                  key={item.id}
                  className={`whitespace-nowrap shrink-0 pb-1 transition-colors ${
                    active
                      ? 'text-[#581C24] font-bold border-b-2 border-[#D6B36A]'
                      : 'text-[#6A5255] font-medium'
                  }`}
                >
                  {item.label}
                </span>
              );
            })}
          </div>
        )}

        {/* STEP 1: Luxury Groom / Bride Selection */}
        {step === 'select' && (
          <div className="animate-gentle-fade">
            <div className="text-center max-w-2xl mx-auto">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#B89346]">
                {isHi ? 'ऑनलाइन आवेदन' : 'Online Registration'}
              </p>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-[#351017]">
                {isHi ? 'पंजीकरण श्रेणी चुनें' : 'Choose Registration Category'}
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[#6A5255]">
                {isHi
                  ? `पंजीकरण शुल्क ₹${settings.registrationFee} (UPI / QR Code द्वारा)। कृपया अपनी सही श्रेणी का चयन करें।`
                  : `Registration fee is ₹${settings.registrationFee} via UPI / QR Code. Please choose the appropriate category.`}
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-8">
              <button
                type="button"
                onClick={() => chooseRole('groom')}
                className="text-left bg-white border border-[#D6B36A]/60 hover:border-[#581C24] rounded-xl p-8 sm:p-10 shadow-[0_8px_30px_rgba(53,16,23,0.05)] hover:-translate-y-1 transition-all duration-300 cursor-pointer group"
              >
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B89346]">
                  {isHi ? 'श्रेणी 01 · न्यूनतम आयु 21 वर्ष' : 'Category 01 · Min Age 21'}
                </p>
                <h3 className="mt-3 font-display text-3xl font-bold text-[#351017]">
                  {isHi ? 'वर (Groom) पंजीकरण' : 'Groom Registration'}
                </h3>
                <p className="mt-3 text-sm text-[#6A5255] leading-relaxed">
                  {isHi
                    ? 'न्यूनतम आयु: 21 वर्ष अनिवार्य। पासपोर्ट फोटो एवं वैध पता आवश्यक।'
                    : 'Minimum age: 21 years mandatory. Passport photograph and complete address required.'}
                </p>
                <div className="mt-6 pt-5 border-t border-[#E3D6C3] flex items-center justify-between">
                  <span className="font-display text-2xl font-bold text-[#581C24] tabular-nums">
                    ₹{settings.registrationFee}
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-5 py-2.5 border border-[#B89346] text-[#351017] group-hover:bg-[#D6B36A] text-sm font-semibold rounded-md transition-colors">
                    {isHi ? 'वर फॉर्म भरें' : 'Open Groom Form'}
                    <ArrowRight className="w-4 h-4" />
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => chooseRole('bride')}
                className="text-left bg-white border border-[#D6B36A]/60 hover:border-[#581C24] rounded-xl p-8 sm:p-10 shadow-[0_8px_30px_rgba(53,16,23,0.05)] hover:-translate-y-1 transition-all duration-300 cursor-pointer group"
              >
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B89346]">
                  {isHi ? 'श्रेणी 02 · न्यूनतम आयु 18 वर्ष' : 'Category 02 · Min Age 18'}
                </p>
                <h3 className="mt-3 font-display text-3xl font-bold text-[#351017]">
                  {isHi ? 'वधू (Bride) पंजीकरण' : 'Bride Registration'}
                </h3>
                <p className="mt-3 text-sm text-[#6A5255] leading-relaxed">
                  {isHi
                    ? 'न्यूनतम आयु: 18 वर्ष अनिवार्य। पासपोर्ट फोटो एवं वैध पता आवश्यक।'
                    : 'Minimum age: 18 years mandatory. Passport photograph and complete address required.'}
                </p>
                <div className="mt-6 pt-5 border-t border-[#E3D6C3] flex items-center justify-between">
                  <span className="font-display text-2xl font-bold text-[#581C24] tabular-nums">
                    ₹{settings.registrationFee}
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-5 py-2.5 border border-[#B89346] text-[#351017] group-hover:bg-[#D6B36A] text-sm font-semibold rounded-md transition-colors">
                    {isHi ? 'वधू फॉर्म भरें' : 'Open Bride Form'}
                    <ArrowRight className="w-4 h-4" />
                  </span>
                </div>
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: Detailed 14-Field Registration Form */}
        {step === 'form' && (
          <form
            onSubmit={handleProceedToPayment}
            className="bg-white border border-[#E3D6C3] rounded-xl p-6 sm:p-10 shadow-[0_8px_30px_rgba(53,16,23,0.04)] animate-gentle-fade"
            noValidate
          >
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#E3D6C3]">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B89346]">
                  {role === 'groom'
                    ? isHi ? 'वर पंजीकरण आवेदन' : 'Groom Application'
                    : isHi ? 'वधू पंजीकरण आवेदन' : 'Bride Application'}
                </p>
                <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#351017]">
                  {role === 'groom'
                    ? isHi ? 'वर (Groom) का विवरण भरें' : 'Enter Groom Details'
                    : isHi ? 'वधू (Bride) का विवरण भरें' : 'Enter Bride Details'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setStep('select')}
                className="inline-flex items-center gap-1.5 text-sm text-[#6A5255] hover:text-[#581C24] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                {isHi ? 'श्रेणी बदलें' : 'Change Category'}
              </button>
            </div>

            <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label htmlFor="r-fullname" className="block text-sm font-medium text-[#261316] mb-1.5">
                  {isHi ? '1. पूरा नाम (Full Name) *' : '1. Full Name *'}
                </label>
                <input
                  id="r-fullname"
                  type="text"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="r-father" className="block text-sm font-medium text-[#261316] mb-1.5">
                  {isHi ? "2. पिता का नाम (Father's Name) *" : "2. Father's Name *"}
                </label>
                <input
                  id="r-father"
                  type="text"
                  required
                  value={form.fatherName}
                  onChange={(e) => setForm((p) => ({ ...p, fatherName: e.target.value }))}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="r-dob" className="block text-sm font-medium text-[#261316] mb-1.5">
                  {isHi ? '3. जन्म तिथि (Date of Birth) *' : '3. Date of Birth *'}
                </label>
                <input
                  id="r-dob"
                  type="date"
                  required
                  max={new Date().toISOString().split('T')[0]}
                  value={form.dob}
                  onChange={(e) => setForm((p) => ({ ...p, dob: e.target.value }))}
                  className={`w-full px-3.5 py-2.5 border rounded-md text-sm tabular-nums focus:outline-none ${
                    isUnderage
                      ? 'border-[#9B1C24] bg-[#FDF2F2]'
                      : 'bg-[#FFFDF7] border-[#E3D6C3] focus:border-[#581C24]'
                  }`}
                />
                {computedAge !== null && (
                  <p
                    className={`mt-1.5 text-xs font-medium ${
                      isUnderage ? 'text-[#9B1C24]' : 'text-[#174A2B]'
                    }`}
                    role={isUnderage ? 'alert' : undefined}
                  >
                    {isUnderage
                      ? role === 'groom'
                        ? `वर्तमान आयु: ${computedAge} वर्ष — वर (Groom) के लिए न्यूनतम आयु 21 वर्ष अनिवार्य है। आप पंजीकरण आगे नहीं बढ़ा सकते।`
                        : `वर्तमान आयु: ${computedAge} वर्ष — वधू (Bride) के लिए न्यूनतम आयु 18 वर्ष अनिवार्य है। आप पंजीकरण आगे नहीं बढ़ा सकते।`
                      : isHi
                      ? `गणना की गई आयु: ${computedAge} वर्ष (पात्र)`
                      : `Calculated age: ${computedAge} years (Eligible)`}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="r-gender" className="block text-sm font-medium text-[#261316] mb-1.5">
                  {isHi ? '4. लिंग (Gender) *' : '4. Gender *'}
                </label>
                <select
                  id="r-gender"
                  value={role === 'groom' ? 'male' : 'female'}
                  disabled
                  className="w-full px-3.5 py-2.5 border border-[#E3D6C3] rounded-md text-sm bg-[#F4EBDD] text-[#351017]"
                >
                  <option value="male">{isHi ? 'पुरुष (Male)' : 'Male'}</option>
                  <option value="female">{isHi ? 'महिला (Female)' : 'Female'}</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="r-address" className="block text-sm font-medium text-[#261316] mb-1.5">
                  {isHi ? '5. पूरा आवासीय पता (Complete Residential Address) *' : '5. Complete Residential Address *'}
                </label>
                <textarea
                  id="r-address"
                  rows={2}
                  required
                  value={form.address}
                  onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="r-state" className="block text-sm font-medium text-[#261316] mb-1.5">
                  {isHi ? '6. राज्य (State) *' : '6. State *'}
                </label>
                <select
                  id="r-state"
                  required
                  value={form.state}
                  onChange={(e) => setForm((p) => ({ ...p, state: e.target.value }))}
                  className={inputClass}
                >
                  {INDIAN_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="r-district" className="block text-sm font-medium text-[#261316] mb-1.5">
                  {isHi ? '7. जिला (District) *' : '7. District *'}
                </label>
                <input
                  id="r-district"
                  type="text"
                  required
                  value={form.district}
                  onChange={(e) => setForm((p) => ({ ...p, district: e.target.value }))}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="r-tehsil" className="block text-sm font-medium text-[#261316] mb-1.5">
                  {isHi ? '8. तहसील (Tehsil) *' : '8. Tehsil *'}
                </label>
                <input
                  id="r-tehsil"
                  type="text"
                  required
                  value={form.tehsil}
                  onChange={(e) => setForm((p) => ({ ...p, tehsil: e.target.value }))}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="r-village" className="block text-sm font-medium text-[#261316] mb-1.5">
                  {isHi ? '9. गांव / शहर (Village/City) *' : '9. Village / City *'}
                </label>
                <input
                  id="r-village"
                  type="text"
                  required
                  value={form.villageCity}
                  onChange={(e) => setForm((p) => ({ ...p, villageCity: e.target.value }))}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="r-mobile" className="block text-sm font-medium text-[#261316] mb-1.5">
                  {isHi ? '10. मोबाइल नंबर (Mobile Number) *' : '10. Mobile Number *'}
                </label>
                <input
                  id="r-mobile"
                  type="tel"
                  inputMode="numeric"
                  required
                  value={form.mobile}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, mobile: e.target.value.replace(/\D/g, '').slice(0, 10) }))
                  }
                  placeholder="98XXXXXXXX"
                  className={`${inputClass} tabular-nums`}
                />
              </div>

              <div>
                <label htmlFor="r-whatsapp" className="block text-sm font-medium text-[#261316] mb-1.5">
                  {isHi ? '11. व्हाट्सएप नंबर (WhatsApp Number) *' : '11. WhatsApp Number *'}
                </label>
                <input
                  id="r-whatsapp"
                  type="tel"
                  inputMode="numeric"
                  required
                  value={form.whatsapp}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, whatsapp: e.target.value.replace(/\D/g, '').slice(0, 10) }))
                  }
                  placeholder="98XXXXXXXX"
                  className={`${inputClass} tabular-nums`}
                />
              </div>

              <div>
                <label htmlFor="r-email" className="block text-sm font-medium text-[#261316] mb-1.5">
                  {isHi ? '12. जीमेल पता (Gmail Address) *' : '12. Gmail Address *'}
                </label>
                <input
                  id="r-email"
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                  placeholder="example@gmail.com"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="r-aadhaar" className="block text-sm font-medium text-[#261316] mb-1.5">
                  {isHi
                    ? '14. आधार / पहचान सत्यापन (वैकल्पिक — अंतिम 4 अंक)'
                    : '14. Aadhaar / ID Ref (Optional — last 4 digits)'}
                </label>
                <input
                  id="r-aadhaar"
                  type="text"
                  maxLength={12}
                  value={form.aadhaarRef}
                  onChange={(e) => setForm((p) => ({ ...p, aadhaarRef: e.target.value }))}
                  placeholder={isHi ? 'उदा. XXXX-1234' : 'e.g. XXXX-1234'}
                  className={`${inputClass} tabular-nums`}
                />
                <p className="mt-1 text-[11px] text-[#6A5255]">
                  {isHi
                    ? 'सुरक्षा की दृष्टि से पूरा आधार नंबर दर्ज करना अनिवार्य नहीं है।'
                    : 'For privacy, full Aadhaar number is not required online.'}
                </p>
              </div>

              <div className="sm:col-span-2 pt-2">
                <label className="block text-sm font-medium text-[#261316] mb-2">
                  {isHi
                    ? '13. नवीनतम पासपोर्ट साइज फोटो (Passport Size Photograph) *'
                    : '13. Recent Passport Size Photograph *'}
                </label>
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 p-5 border border-dashed border-[#D6B36A] rounded-xl bg-[#FFFDF7]">
                  {form.photoUrl ? (
                    <img
                      src={form.photoUrl}
                      alt="Applicant preview"
                      className="w-24 h-28 object-cover rounded border border-[#E3D6C3] bg-white shrink-0"
                    />
                  ) : (
                    <div className="w-24 h-28 rounded border border-[#E3D6C3] bg-[#F4EBDD]/50 flex items-center justify-center text-xs text-[#6A5255] shrink-0 text-center px-2">
                      {isHi ? 'फोटो प्रीव्यू' : 'Photo Preview'}
                    </div>
                  )}
                  <div className="space-y-2">
                    <label className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#581C24] hover:bg-[#351017] text-[#FFFDF7] text-sm font-medium rounded-md cursor-pointer transition-colors">
                      {photoUploading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Upload className="w-4 h-4 text-[#D6B36A]" />
                      )}
                      {form.photoUrl
                        ? isHi ? 'फोटो बदलें' : 'Change Photo'
                        : isHi ? 'फोटो चुनें एवं अपलोड करें' : 'Choose & Upload Photo'}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoChange}
                        className="sr-only"
                      />
                    </label>
                    <p className="text-xs text-[#6A5255]">
                      {isHi
                        ? 'JPG या PNG फाइल अपलोड करें। स्पष्ट चेहरे वाली नवीनतम फोटो अनिवार्य है।'
                        : 'Upload a clear recent passport-size JPG or PNG photo.'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-7 p-5 bg-[#F4EBDD]/55 border border-[#D6B36A]/50 rounded-xl space-y-3">
              <div className="flex items-start gap-2.5 text-xs text-[#351017] leading-relaxed">
                <ShieldCheck className="w-4 h-4 text-[#581C24] shrink-0 mt-0.5" />
                <p>
                  {isHi
                    ? 'गोपनीयता एवं डेटा सुरक्षा सूचना: आपके द्वारा प्रदान की गई व्यक्तिगत जानकारी और फोटो केवल श्री काली नदी धाम बीकानेर ट्रस्ट के सामूहिक कन्या विवाह महोत्सव सत्यापन एवं प्रबंधन हेतु सुरक्षित रखी जाती है। इसे किसी बाहरी संस्था के साथ साझा नहीं किया जाता।'
                    : 'Privacy Notice: Your personal details and photograph are stored securely exclusively for trust verification and management of Samuhik Kanya Vivah Mahotsav.'}
                </p>
              </div>
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.consentAccepted}
                  onChange={(e) => setForm((p) => ({ ...p, consentAccepted: e.target.checked }))}
                  className="mt-1 w-4 h-4 accent-[#581C24] shrink-0"
                  required
                />
                <span className="text-sm font-medium text-[#261316] leading-snug">
                  मैंने दी गई सभी जानकारियां सही भरी हैं और इनके उपयोग के लिए सहमति देता/देती हूं।
                </span>
              </label>
            </div>

            {formError && (
              <div className="mt-5 p-3.5 bg-[#FDF2F2] border border-[#E8B4B8] rounded-md flex items-start gap-2.5 text-sm text-[#581C24]" role="alert">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            <div className="mt-8">
              <button
                type="submit"
                disabled={isUnderage || photoUploading}
                className="inline-flex items-center justify-center gap-2 px-8 py-3.5 bg-[#D6B36A] hover:bg-[#C6A052] disabled:opacity-50 text-[#351017] text-sm sm:text-base font-semibold rounded-md transition-colors cursor-pointer shadow-sm"
              >
                {isHi
                  ? `भुगतान चरण पर आगे बढ़ें (₹${settings.registrationFee})`
                  : `Proceed to Payment (₹${settings.registrationFee})`}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        )}

        {/* STEP 3: Simple ₹501 UPI Payment Page */}
        {step === 'payment' && (
          <div className="bg-white border border-[#E3D6C3] rounded-xl p-6 sm:p-10 shadow-[0_8px_30px_rgba(53,16,23,0.04)] animate-gentle-fade">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#E3D6C3]">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B89346]">
                  {isHi ? 'पंजीकरण शुल्क भुगतान' : 'Registration Fee Payment'}
                </p>
                <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#351017] tabular-nums">
                  {isHi
                    ? `पंजीकरण शुल्क: ₹${settings.registrationFee}`
                    : `Registration Fee: ₹${settings.registrationFee}`}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setStep('form')}
                className="inline-flex items-center gap-1.5 text-sm text-[#6A5255] hover:text-[#581C24] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                {isHi ? 'फॉर्म संशोधित करें' : 'Edit Form'}
              </button>
            </div>

            <div className="mt-6 p-4 bg-[#F4EBDD]/70 border border-[#D6B36A] rounded-lg text-sm text-[#351017] leading-relaxed">
              दिए गए QR Code को स्कैन करके ₹{settings.registrationFee} का भुगतान करें। भुगतान करने के बाद अपना UPI Transaction ID / UTR Number दर्ज करें।
            </div>

            <div className="mt-8 grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
              {/* QR Display */}
              <div className="md:col-span-5 flex flex-col items-center p-6 bg-[#FFFDF7] border border-[#D6B36A]/60 rounded-xl text-center">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#581C24] mb-4">
                  {isHi ? 'आधिकारिक UPI QR Code' : 'Official UPI QR Code'}
                </p>
                {activeQrUrl ? (
                  <img
                    src={activeQrUrl}
                    alt="UPI QR Code"
                    referrerPolicy="no-referrer"
                    className="w-56 h-56 object-contain bg-white p-2 border border-[#E3D6C3] rounded-lg"
                  />
                ) : (
                  <div className="w-56 h-56 bg-white border border-[#E3D6C3] rounded-lg flex items-center justify-center text-xs text-[#6A5255]">
                    <Loader2 className="w-5 h-5 animate-spin text-[#581C24]" />
                  </div>
                )}

                <div className="mt-5 w-full">
                  <p className="text-xs text-[#6A5255]">UPI ID</p>
                  <div className="mt-1 flex items-center justify-center gap-2">
                    <span className="text-sm font-bold text-[#351017] break-all">
                      {settings.upiId || '—'}
                    </span>
                    {settings.upiId && (
                      <button
                        type="button"
                        onClick={handleCopyUpi}
                        className="p-1.5 text-[#581C24] hover:bg-[#F4EBDD] rounded cursor-pointer"
                        title="Copy UPI ID"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleDownloadQr}
                  disabled={!activeQrUrl}
                  className="mt-5 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#581C24] hover:bg-[#351017] disabled:opacity-50 text-[#FFFDF7] text-sm font-semibold rounded-md transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4 text-[#D6B36A]" />
                  QR Code डाउनलोड करें
                </button>
              </div>

              {/* UTR Reference Submission Form */}
              <form onSubmit={handleFinalSubmit} className="md:col-span-7 space-y-5">
                <div>
                  <label htmlFor="p-utr" className="block text-sm font-medium text-[#261316] mb-1.5">
                    UPI Transaction ID / UTR Reference Number *
                  </label>
                  <input
                    id="p-utr"
                    type="text"
                    required
                    value={utrInput}
                    onChange={(e) => setUtrInput(normalizeUtr(e.target.value))}
                    placeholder="उदा. 412345678901"
                    className={`${inputClass} tabular-nums tracking-wide`}
                  />
                  <p className="mt-1 text-xs text-[#6A5255]">
                    {isHi
                      ? 'PhonePe, Google Pay, Paytm या बैंक ऐप में भुगतान के बाद प्राप्त 12 अंकों का UTR नंबर दर्ज करें।'
                      : 'Enter the 12-digit UTR / Reference ID shown in your UPI app after paying.'}
                  </p>
                </div>

                <div>
                  <label htmlFor="p-date" className="block text-sm font-medium text-[#261316] mb-1.5">
                    {isHi ? 'भुगतान की तिथि (Payment Date) *' : 'Payment Date *'}
                  </label>
                  <input
                    id="p-date"
                    type="date"
                    required
                    max={new Date().toISOString().split('T')[0]}
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    className={`${inputClass} tabular-nums`}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#261316] mb-1.5">
                    {isHi
                      ? 'भुगतान स्क्रीनशॉट (वैकल्पिक / Optional Payment Screenshot)'
                      : 'Payment Screenshot (Optional)'}
                  </label>
                  <div className="flex items-center gap-4">
                    <label className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#D6B36A] text-[#351017] hover:bg-[#F4EBDD]/60 text-sm font-medium rounded-md cursor-pointer transition-colors">
                      {screenshotUploading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Upload className="w-4 h-4 text-[#581C24]" />
                      )}
                      {screenshotUrl
                        ? isHi ? 'स्क्रीनशॉट बदलें' : 'Change Screenshot'
                        : isHi ? 'स्क्रीनशॉट अपलोड करें' : 'Upload Screenshot'}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleScreenshotChange}
                        className="sr-only"
                      />
                    </label>
                    {screenshotUrl && (
                      <span className="text-xs text-[#174A2B] font-medium inline-flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4" />
                        {isHi ? 'संलग्न है' : 'Attached'}
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-4 bg-[#FFFDF7] border border-[#E3D6C3] rounded-lg text-xs text-[#6A5255] leading-relaxed">
                  {isHi
                    ? 'ध्यान दें: UTR जमा करने के बाद आपका आवेदन "भुगतान सत्यापन लंबित (Payment Verification Pending)" स्थिति में सहेजा जाएगा। एडमिन द्वारा भुगतान सत्यापित होने के बाद ही पंजीकरण कन्फर्म होगा।'
                    : 'Note: After submitting UTR, your registration is saved as "Payment Verification Pending" until manually verified by the admin.'}
                </div>

                {paymentError && (
                  <div className="p-3.5 bg-[#FDF2F2] border border-[#E8B4B8] rounded-md flex items-start gap-2.5 text-sm text-[#581C24]" role="alert">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{paymentError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || screenshotUploading}
                  className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-[#D6B36A] hover:bg-[#C6A052] disabled:opacity-60 text-[#351017] text-sm sm:text-base font-bold rounded-md transition-colors cursor-pointer shadow-sm"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {isHi ? 'आवेदन जमा करें और रसीद प्राप्त करें' : 'Submit Registration & Generate Receipt'}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* STEP 4: Receipt & Complete Application Form Download */}
        {step === 'receipt' && submittedRecord && (
          <div className="animate-gentle-fade space-y-6">
            <div className="no-print bg-[#F0F7F2] border border-[#9EC8AC] rounded-xl p-5 flex items-start gap-3">
              <CheckCircle2 className="w-6 h-6 text-[#174A2B] shrink-0 mt-0.5" />
              <div>
                <h2 className="text-base sm:text-lg font-bold text-[#174A2B]">
                  {isHi
                    ? 'आपका आवेदन सफलतापूर्वक दर्ज हो गया है!'
                    : 'Your application has been submitted!'}
                </h2>
                <p className="mt-1 text-sm text-[#174A2B]">
                  {isHi
                    ? `पंजीकरण संख्या: ${submittedRecord.registrationId} · वर्तमान स्थिति: भुगतान सत्यापन लंबित (Payment Verification Pending)`
                    : `Registration ID: ${submittedRecord.registrationId} · Status: Payment Verification Pending`}
                </p>
              </div>
            </div>

            {/* Required 4 Action Buttons */}
            <div className="no-print flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => handleDownloadPdf('receipt')}
                disabled={downloadingPdf !== null}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#581C24] hover:bg-[#351017] disabled:opacity-60 text-[#FFFDF7] text-sm font-semibold rounded-md cursor-pointer"
              >
                {downloadingPdf === 'receipt' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4 text-[#D6B36A]" />
                )}
                Download Receipt as PDF
              </button>

              <button
                type="button"
                onClick={() => {
                  setDocTab('receipt');
                  setTimeout(() => window.print(), 150);
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#D6B36A] hover:bg-[#C6A052] text-[#351017] text-sm font-semibold rounded-md cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Print Receipt
              </button>

              <button
                type="button"
                onClick={() => handleDownloadPdf('form')}
                disabled={downloadingPdf !== null}
                className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#581C24] text-[#581C24] hover:bg-[#F4EBDD] disabled:opacity-60 text-sm font-semibold rounded-md cursor-pointer"
              >
                {downloadingPdf === 'form' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <FileText className="w-4 h-4" />
                )}
                Download Complete Registration Form
              </button>

              <Link
                to={`/status?id=${encodeURIComponent(submittedRecord.registrationId)}&mobile=${encodeURIComponent(
                  submittedRecord.mobile
                )}`}
                className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#E3D6C3] text-[#351017] hover:bg-[#F4EBDD] text-sm font-semibold rounded-md"
              >
                <Search className="w-4 h-4" />
                Check Registration Status
              </Link>
            </div>

            <div className="no-print flex gap-2 border-b border-[#E3D6C3]">
              <button
                type="button"
                onClick={() => setDocTab('receipt')}
                className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
                  docTab === 'receipt'
                    ? 'border-[#D6B36A] text-[#581C24]'
                    : 'border-transparent text-[#6A5255] hover:text-[#261316]'
                }`}
              >
                {isHi ? 'पंजीकरण रसीद (Receipt)' : 'Registration Receipt'}
              </button>
              <button
                type="button"
                onClick={() => setDocTab('form')}
                className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
                  docTab === 'form'
                    ? 'border-[#D6B36A] text-[#581C24]'
                    : 'border-transparent text-[#6A5255] hover:text-[#261316]'
                }`}
              >
                {isHi ? 'पूर्ण आवेदन पत्र (Full Form)' : 'Complete Application Form'}
              </button>
            </div>

            <div className={docTab === 'receipt' ? 'block' : 'fixed -left-[9999px] top-0 w-[794px] print:hidden'}>
              <div ref={receiptRef}>
                <RegistrationReceiptSheet record={submittedRecord} settings={settings} />
              </div>
            </div>

            <div className={docTab === 'form' ? 'block' : 'fixed -left-[9999px] top-0 w-[794px] print:hidden'}>
              <div ref={fullFormRef}>
                <FullRegistrationFormSheet record={submittedRecord} settings={settings} />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
