import React, { useState } from 'react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { MapPin, Phone, Mail, MessageCircle, Send, Loader2, CheckCircle2 } from 'lucide-react';
import { db, isFirebaseConfigured, handleFirestoreError, OperationType } from '../firebase';
import { useApp } from '../context/AppContext';
import { isValidMobile, normalizeMobile } from '../utils/validation';

export const ContactPage: React.FC = () => {
  const { lang, settings, showToast } = useApp();
  const isHi = lang === 'hi';

  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanMobile = normalizeMobile(mobile);
    if (name.trim().length < 2) {
      showToast(isHi ? 'कृपया अपना पूरा नाम लिखें।' : 'Please enter your full name.', 'error');
      return;
    }
    if (!isValidMobile(cleanMobile)) {
      showToast(isHi ? 'कृपया 10 अंकों का सही मोबाइल नंबर लिखें।' : 'Please enter a valid 10-digit mobile number.', 'error');
      return;
    }
    if (subject.trim().length < 2 || message.trim().length < 5) {
      showToast(isHi ? 'कृपया विषय और संदेश विस्तार से लिखें।' : 'Please enter subject and message.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      if (!isFirebaseConfigured || !db) {
        setSubmitted(true);
        showToast(
          isHi ? 'डेमो मोड: संदेश स्थानीय रूप से स्वीकार किया गया।' : 'Demo mode: inquiry recorded locally.',
          'info'
        );
        return;
      }

      const payload: Record<string, unknown> = {
        name: name.trim().slice(0, 100),
        mobile: cleanMobile,
        subject: subject.trim().slice(0, 150),
        message: message.trim().slice(0, 1500),
        createdAt: serverTimestamp(),
      };
      if (email.trim()) {
        payload.email = email.trim().slice(0, 120);
      }

      await addDoc(collection(db, 'contactMessages'), payload);
      setSubmitted(true);
      setName('');
      setMobile('');
      setEmail('');
      setSubject('');
      setMessage('');
      showToast(
        isHi ? 'आपका संदेश सफलतापूर्वक प्राप्त हो गया।' : 'Your message has been sent successfully.',
        'success'
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'contactMessages');
      showToast(isHi ? 'संदेश भेजने में त्रुटि हुई।' : 'Failed to send message.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#FFFDF7] min-h-[75vh]">
      <section className="relative bg-[#351017] text-[#FFFDF7] py-16 sm:py-20 border-b border-[#D6B36A]/45 overflow-hidden">
        <div className="pointer-events-none hidden sm:block absolute inset-4 border border-[#D6B36A]/20" aria-hidden="true" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D6B36A]">
            {isHi ? settings.siteNameHi : settings.siteNameEn}
          </p>
          <h1 className="mt-3 font-display text-3xl sm:text-5xl font-bold">
            {isHi ? 'संपर्क करें' : 'Contact Us'}
          </h1>
          <div className="mt-4 gold-ornament max-w-xs mx-auto">
            <span className="w-2 h-2 rotate-45 bg-[#D6B36A] shrink-0" aria-hidden="true" />
          </div>
          <p className="mt-4 text-sm sm:text-base text-[#F4EBDD]/85 max-w-2xl mx-auto">
            {isHi
              ? 'मंदिर दर्शन, सामूहिक कन्या विवाह महोत्सव पंजीकरण अथवा सेवा सहयोग के लिए हमसे संपर्क करें।'
              : 'Reach our trust office for temple timings, Samuhik Kanya Vivah registration support, or service inquiries.'}
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Contact details + Map link card */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white border border-[#E3D6C3] rounded-xl p-7 space-y-6 shadow-[0_6px_24px_rgba(53,16,23,0.04)]">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B89346]">
                  {isHi ? 'कार्यालय विवरण' : 'Trust Office'}
                </p>
                <h2 className="mt-1.5 font-display text-2xl font-bold text-[#351017]">
                  {isHi ? settings.siteNameHi : settings.siteNameEn}
                </h2>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-full bg-[#F4EBDD] text-[#581C24] flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs text-[#6A5255]">{isHi ? 'पता' : 'Address'}</p>
                  <p className="text-sm text-[#261316] leading-relaxed mt-0.5">
                    {isHi ? settings.addressHi : settings.addressEn}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-full bg-[#F4EBDD] text-[#581C24] flex items-center justify-center shrink-0">
                  <Phone className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs text-[#6A5255]">{isHi ? 'संपर्क नंबर' : 'Contact Number'}</p>
                  <a
                    href={`tel:${settings.contactPhone.replace(/\s+/g, '')}`}
                    className="text-sm font-semibold text-[#261316] tabular-nums hover:text-[#581C24]"
                  >
                    {settings.contactPhone}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-full bg-[#F4EBDD] text-[#581C24] flex items-center justify-center shrink-0">
                  <MessageCircle className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs text-[#6A5255]">{isHi ? 'व्हाट्सएप संपर्क' : 'WhatsApp Contact'}</p>
                  <a
                    href={`https://wa.me/${settings.whatsappNumber.replace(/\D/g, '')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm font-semibold text-[#261316] tabular-nums hover:text-[#581C24]"
                  >
                    +{settings.whatsappNumber.replace(/\D/g, '')}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-full bg-[#F4EBDD] text-[#581C24] flex items-center justify-center shrink-0">
                  <Mail className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs text-[#6A5255]">{isHi ? 'जीमेल / ईमेल' : 'Email'}</p>
                  <a
                    href={`mailto:${settings.email}`}
                    className="text-sm text-[#261316] break-all hover:text-[#581C24]"
                  >
                    {settings.email}
                  </a>
                </div>
              </div>
            </div>

            <div className="bg-[#F4EBDD] border border-[#D6B36A]/50 rounded-xl p-7 text-center space-y-2.5">
              <div className="w-12 h-12 mx-auto rounded-full bg-[#351017] text-[#D6B36A] flex items-center justify-center">
                <MapPin className="w-5 h-5" />
              </div>
              <p className="font-display text-xl font-bold text-[#351017]">
                {isHi ? 'बीकानेर, राजस्थान लोकेशन' : 'Bikaner, Rajasthan Location'}
              </p>
              <p className="text-xs text-[#6A5255] max-w-xs mx-auto leading-relaxed">
                {isHi ? settings.addressHi : settings.addressEn}
              </p>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                  `${settings.siteNameEn} Bikaner Rajasthan`
                )}`}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex items-center justify-center px-5 py-2.5 bg-[#581C24] hover:bg-[#351017] text-[#FFFDF7] text-xs font-semibold rounded-md transition-colors"
              >
                {isHi ? 'Google Maps में खोलें' : 'Open in Google Maps'}
              </a>
            </div>
          </div>

          {/* Contact Inquiry Form */}
          <div className="lg:col-span-7">
            <div className="bg-white border border-[#E3D6C3] rounded-xl p-7 sm:p-10 shadow-[0_6px_24px_rgba(53,16,23,0.04)]">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B89346]">
                {isHi ? 'संदेश प्रेषित करें' : 'Write to Us'}
              </p>
              <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-[#351017]">
                {isHi ? 'हमें संदेश भेजें' : 'Send Us a Message'}
              </h2>
              <p className="mt-1.5 text-sm text-[#6A5255]">
                {isHi
                  ? 'प्रशासनिक टीम शीघ्र ही आपसे संपर्क करेगी।'
                  : 'Our trust administration will respond as soon as possible.'}
              </p>

              {submitted ? (
                <div className="mt-8 p-7 bg-[#F0F7F2] border border-[#9EC8AC] rounded-xl text-center">
                  <CheckCircle2 className="w-10 h-10 text-[#174A2B] mx-auto" />
                  <h3 className="mt-3 font-display text-xl font-bold text-[#174A2B]">
                    {isHi ? 'संदेश सफलतापूर्वक भेजा गया' : 'Message Sent Successfully'}
                  </h3>
                  <p className="mt-1.5 text-sm text-[#174A2B]/90">
                    {isHi
                      ? 'संपर्क करने के लिए धन्यवाद। जय माँ काली।'
                      : 'Thank you for reaching out. Jai Maa Kali.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="mt-5 px-6 py-2.5 bg-[#581C24] hover:bg-[#351017] text-[#FFFDF7] text-sm font-semibold rounded-md cursor-pointer"
                  >
                    {isHi ? 'नया संदेश भेजें' : 'Send Another Message'}
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-7 space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label htmlFor="c-name" className="block text-sm font-medium text-[#261316] mb-1.5">
                        {isHi ? 'पूरा नाम *' : 'Full Name *'}
                      </label>
                      <input
                        id="c-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-[#FFFDF7] border border-[#E3D6C3] rounded-md text-sm focus:outline-none focus:border-[#581C24]"
                      />
                    </div>
                    <div>
                      <label htmlFor="c-mobile" className="block text-sm font-medium text-[#261316] mb-1.5">
                        {isHi ? 'मोबाइल नंबर *' : 'Mobile Number *'}
                      </label>
                      <input
                        id="c-mobile"
                        type="tel"
                        inputMode="numeric"
                        required
                        value={mobile}
                        onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                        className="w-full px-3.5 py-2.5 bg-[#FFFDF7] border border-[#E3D6C3] rounded-md text-sm tabular-nums focus:outline-none focus:border-[#581C24]"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="c-email" className="block text-sm font-medium text-[#261316] mb-1.5">
                      {isHi ? 'ईमेल (वैकल्पिक)' : 'Email (Optional)'}
                    </label>
                    <input
                      id="c-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[#FFFDF7] border border-[#E3D6C3] rounded-md text-sm focus:outline-none focus:border-[#581C24]"
                    />
                  </div>

                  <div>
                    <label htmlFor="c-subject" className="block text-sm font-medium text-[#261316] mb-1.5">
                      {isHi ? 'विषय *' : 'Subject *'}
                    </label>
                    <input
                      id="c-subject"
                      type="text"
                      required
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[#FFFDF7] border border-[#E3D6C3] rounded-md text-sm focus:outline-none focus:border-[#581C24]"
                    />
                  </div>

                  <div>
                    <label htmlFor="c-msg" className="block text-sm font-medium text-[#261316] mb-1.5">
                      {isHi ? 'संदेश *' : 'Message *'}
                    </label>
                    <textarea
                      id="c-msg"
                      rows={5}
                      required
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[#FFFDF7] border border-[#E3D6C3] rounded-md text-sm focus:outline-none focus:border-[#581C24] resize-y"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center justify-center gap-2 px-7 py-3 bg-[#581C24] hover:bg-[#351017] disabled:opacity-60 text-[#FFFDF7] text-sm font-semibold rounded-md transition-colors cursor-pointer"
                  >
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4 text-[#D6B36A]" />}
                    {isHi ? 'संदेश भेजें' : 'Submit Inquiry'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
