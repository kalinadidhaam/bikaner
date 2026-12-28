import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  HeartHandshake,
  Sparkles,
  UserCheck,
  Flower2,
  Images,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ASSETS } from '../data/defaults';
import { Reveal } from '../components/Reveal';

export const HomePage: React.FC = () => {
  const { lang, settings, gallery } = useApp();
  const isHi = lang === 'hi';

  const heroImage = settings.bannerImageUrl || ASSETS.heroTemple;
  const previewGallery = gallery.slice(0, 6);

  return (
    <div className="bg-[#FFFDF7] text-[#261316]">
      {/* 2. CINEMATIC HERO BANNER */}
      <section className="relative w-full min-h-[82vh] sm:min-h-[86vh] flex items-center overflow-hidden bg-[#360911]">
        <img
          src={heroImage}
          alt={isHi ? settings.siteNameHi : settings.siteNameEn}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center scale-[1.015] transition-transform duration-1000"
        />
        {/* Clean dark maroon transparent overlay (restrained, no heavy gradients) */}
        <div
          className="absolute inset-0 bg-[#4B101B]/60"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#360911]/92 via-transparent to-[#360911]/65"
          aria-hidden="true"
        />

        {/* Delicate decorative gold architectural frame */}
        <div
          className="pointer-events-none hidden sm:block absolute inset-5 md:inset-8 border border-[#D6B36A]/45"
          aria-hidden="true"
        >
          <span className="absolute -top-px -left-px w-8 h-8 border-t-2 border-l-2 border-[#D6B36A]" />
          <span className="absolute -top-px -right-px w-8 h-8 border-t-2 border-r-2 border-[#D6B36A]" />
          <span className="absolute -bottom-px -left-px w-8 h-8 border-b-2 border-l-2 border-[#D6B36A]" />
          <span className="absolute -bottom-px -right-px w-8 h-8 border-b-2 border-r-2 border-[#D6B36A]" />
        </div>

        {/* Inner hairline diamond accent top-center */}
        <div
          className="pointer-events-none hidden sm:flex absolute top-8 left-1/2 -translate-x-1/2 items-center gap-2"
          aria-hidden="true"
        >
          <span className="w-12 h-px bg-[#D6B36A]/65" />
          <span className="w-2 h-2 rotate-45 border border-[#D6B36A] bg-[#4B101B]" />
          <span className="w-12 h-px bg-[#D6B36A]/65" />
        </div>

        <div className="relative z-10 max-w-5xl mx-auto px-6 sm:px-12 py-24 sm:py-32 w-full text-center">
          <p className="animate-hero-reveal text-xs sm:text-sm font-medium text-[#F0D594] tracking-[0.26em] uppercase mb-5">
            {isHi ? '॥ जय माँ काली · बीकानेर ॥' : 'Jai Maa Kali · Bikaner'}
          </p>

          {/* Main Heading in Large Elegant Gold Typography */}
          <h1 className="animate-hero-reveal animate-hero-delay-1 font-display text-4xl sm:text-5xl md:text-6xl lg:text-[68px] font-bold text-[#D6B36A] leading-[1.15] tracking-tight drop-shadow-[0_4px_24px_rgba(0,0,0,0.45)]">
            {isHi ? 'श्री काली नदी धाम बीकानेर' : 'Kali Nadi Dhaam Bikaner'}
          </h1>

          {/* Subtitle */}
          <p className="animate-hero-reveal animate-hero-delay-2 mt-5 font-display text-lg sm:text-2xl md:text-[26px] text-[#FFFDF7] tracking-[0.06em]">
            {isHi ? 'आस्था • सेवा • समर्पण • मानवता' : 'Faith • Service • Dedication • Humanity'}
          </p>

          {/* Minimal ornamental gold divider */}
          <div
            className="animate-hero-reveal animate-hero-delay-2 mt-6 gold-ornament max-w-xs mx-auto"
            aria-hidden="true"
          >
            <span className="w-2 h-2 rotate-45 bg-[#D6B36A] shrink-0" />
          </div>

          {/* Supporting description */}
          <p className="animate-hero-reveal animate-hero-delay-2 mt-6 text-sm sm:text-base md:text-lg text-[#F4EBDD]/95 leading-relaxed max-w-2xl mx-auto">
            {isHi
              ? 'धर्म, संस्कृति और समाज सेवा के पावन संकल्प को समर्पित।'
              : 'Dedicated to the sacred resolve of dharma, heritage, and selfless social service.'}
          </p>

          {/* Two Premium Buttons */}
          <div className="animate-hero-reveal animate-hero-delay-3 mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/register"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-3.5 bg-[#D6B36A] hover:bg-[#E4C580] text-[#4B101B] text-sm sm:text-base font-bold rounded-md shadow-[0_10px_30px_rgba(0,0,0,0.3)] border border-[#F0D594]/80 transition-all duration-200 whitespace-nowrap shrink-0"
            >
              {isHi ? 'कन्या विवाह पंजीकरण' : 'Kanya Vivah Registration'}
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="#about"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 bg-transparent hover:bg-[#D6B36A]/15 text-[#FFFDF7] border border-[#D6B36A] text-sm sm:text-base font-medium rounded-md transition-all duration-200 whitespace-nowrap shrink-0"
            >
              {isHi ? 'हमारे बारे में जानें' : 'Learn About Us'}
            </a>
          </div>
        </div>
      </section>

      {/* 3. ROYAL INTRODUCTION SECTION (Ivory White) */}
      <section
        id="about"
        className="bg-[#FFFDF7] py-20 sm:py-28 border-b border-[#E3D6C3] scroll-mt-20"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
              {/* Beautiful Temple / Maa Kali Darshan Image */}
              <div className="lg:col-span-5 relative">
                <div
                  className="hidden sm:block absolute -top-3.5 -left-3.5 w-full h-full border border-[#D6B36A]/70 rounded-lg pointer-events-none"
                  aria-hidden="true"
                />
                <div className="relative overflow-hidden rounded-lg border border-[#D6B36A]/55 bg-[#4B101B] aspect-[4/3] lg:aspect-[4/5] shadow-[0_14px_40px_rgba(75,16,27,0.14)]">
                  <img
                    src={ASSETS.maaKaliDarshan}
                    alt={isHi ? 'श्री काली नदी धाम — माता रानी के पावन दर्शन' : 'Sacred Darshan of Maa Kali'}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-center hover:scale-[1.03] transition-transform duration-700"
                  />
                </div>
              </div>

              {/* Meaningful Hindi Introduction */}
              <div className="lg:col-span-7 space-y-6">
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#B89346]">
                  {isHi ? 'श्री काली नदी धाम परिचय' : 'Sacred Introduction'}
                </p>
                <h2 className="font-display text-3xl sm:text-4xl lg:text-[44px] font-bold text-[#4B101B] leading-tight">
                  {isHi ? 'सेवा ही सबसे बड़ा धर्म है' : 'Service is the Highest Form of Dharma'}
                </h2>
                <div className="w-28 flex items-center gap-2" aria-hidden="true">
                  <span className="h-[1.5px] flex-1 bg-[#D6B36A]" />
                  <span className="w-2 h-2 rotate-45 bg-[#D6B36A]" />
                </div>
                <p className="text-base sm:text-[17px] text-[#351B20] leading-[1.95] max-w-2xl">
                  {isHi ? settings.aboutHi : settings.aboutEn}
                </p>

                <div className="pt-6 border-t border-[#E3D6C3] flex flex-wrap gap-x-10 gap-y-4">
                  <div>
                    <p className="font-display text-xl font-bold text-[#4B101B]">
                      {isHi ? 'प्रातः 06:00' : '6:00 AM'}
                    </p>
                    <p className="text-xs text-[#6A5255] mt-0.5">
                      {isHi ? 'प्रातः मंगला आरती' : 'Morning Mangala Aarti'}
                    </p>
                  </div>
                  <div>
                    <p className="font-display text-xl font-bold text-[#4B101B]">
                      {isHi ? 'सायं 07:00' : '7:00 PM'}
                    </p>
                    <p className="text-xs text-[#6A5255] mt-0.5">
                      {isHi ? 'संध्या महाआरती' : 'Evening Maha Aarti'}
                    </p>
                  </div>
                  <div>
                    <Link
                      to="/status"
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#4B101B] border-b border-[#D6B36A] pb-0.5 hover:text-[#B89346] transition-colors mt-1.5"
                    >
                      {isHi ? 'आवेदन स्थिति जांचें' : 'Check Registration Status'}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 4. PREMIUM STATISTICS SECTION — 3 Maroon Cards with Gold Icons */}
      <section className="bg-[#F6EFE4] py-20 sm:py-24 border-b border-[#E3D6C3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="text-center max-w-2xl mx-auto mb-12">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#B89346]">
                {isHi ? 'हमारा पावन संकल्प' : 'Our Commitments'}
              </p>
              <h2 className="mt-2.5 font-display text-3xl sm:text-4xl font-bold text-[#4B101B]">
                {isHi ? 'सेवा और विश्वास की पहचान' : 'Pillars of Trust & Service'}
              </h2>
              <div className="mt-4 gold-ornament max-w-[200px] mx-auto" aria-hidden="true">
                <span className="w-1.5 h-1.5 rotate-45 bg-[#D6B36A] shrink-0" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
              {/* Card 1 */}
              <div className="bg-[#4B101B] text-[#FFFDF7] border border-[#D6B36A]/55 rounded-lg p-8 text-center shadow-[0_12px_34px_rgba(75,16,27,0.16)] hover:border-[#D6B36A] hover:-translate-y-1 transition-all duration-300">
                <div className="w-14 h-14 mx-auto rounded-full border border-[#D6B36A]/70 bg-[#360911] flex items-center justify-center text-[#D6B36A]">
                  <Award className="w-6 h-6" strokeWidth={1.6} />
                </div>
                <p className="mt-6 font-display text-4xl sm:text-5xl font-bold text-[#D6B36A] tabular-nums tracking-tight">
                  {settings.annualGoalCount.toLocaleString('en-IN')}
                </p>
                <div className="my-4 w-12 h-px bg-[#D6B36A]/50 mx-auto" aria-hidden="true" />
                <p className="text-sm sm:text-base text-[#F4EBDD] leading-relaxed">
                  {isHi
                    ? 'हर वर्ष कन्या विवाह का संकल्प'
                    : 'Annual pledge for Kanya Vivah'}
                </p>
              </div>

              {/* Card 2 */}
              <div className="bg-[#4B101B] text-[#FFFDF7] border border-[#D6B36A]/55 rounded-lg p-8 text-center shadow-[0_12px_34px_rgba(75,16,27,0.16)] hover:border-[#D6B36A] hover:-translate-y-1 transition-all duration-300">
                <div className="w-14 h-14 mx-auto rounded-full border border-[#D6B36A]/70 bg-[#360911] flex items-center justify-center text-[#D6B36A]">
                  <HeartHandshake className="w-6 h-6" strokeWidth={1.6} />
                </div>
                <p className="mt-6 font-display text-4xl sm:text-5xl font-bold text-[#D6B36A] tabular-nums tracking-tight">
                  {settings.totalMarriedCount.toLocaleString('en-IN')}+
                </p>
                <div className="my-4 w-12 h-px bg-[#D6B36A]/50 mx-auto" aria-hidden="true" />
                <p className="text-sm sm:text-base text-[#F4EBDD] leading-relaxed">
                  {isHi
                    ? 'अब तक विवाह संपन्न होने का दावा'
                    : 'Claimed marriages solemnized to date'}
                </p>
              </div>

              {/* Card 3 */}
              <div className="bg-[#4B101B] text-[#FFFDF7] border border-[#D6B36A]/55 rounded-lg p-8 text-center shadow-[0_12px_34px_rgba(75,16,27,0.16)] hover:border-[#D6B36A] hover:-translate-y-1 transition-all duration-300">
                <div className="w-14 h-14 mx-auto rounded-full border border-[#D6B36A]/70 bg-[#360911] flex items-center justify-center text-[#D6B36A]">
                  <Sparkles className="w-6 h-6" strokeWidth={1.6} />
                </div>
                <p className="mt-6 font-display text-3xl sm:text-[34px] font-bold text-[#D6B36A] leading-tight">
                  {isHi ? 'सेवा और समर्पण' : 'Seva & Dedication'}
                </p>
                <div className="my-4 w-12 h-px bg-[#D6B36A]/50 mx-auto" aria-hidden="true" />
                <p className="text-sm sm:text-base text-[#F4EBDD] leading-relaxed">
                  {isHi
                    ? 'समाज कल्याण का संकल्प'
                    : 'Commitment to social welfare'}
                </p>
              </div>
            </div>

            <p className="mt-6 text-center text-xs text-[#6A5255] max-w-2xl mx-auto flex items-center justify-center gap-1.5">
              {settings.statsVerified ? (
                <>
                  <ShieldCheck className="w-4 h-4 text-[#174A2B] shrink-0" />
                  <span>
                    {isHi
                      ? 'ये आंकड़े ट्रस्ट प्रशासन द्वारा सत्यापित एवं प्रकाशित हैं।'
                      : 'These figures are verified and published by the trust administration.'}
                  </span>
                </>
              ) : (
                <span>
                  {isHi
                    ? `* ${settings.statsNoteHi || 'संगठन द्वारा सत्यापन के उपरांत अंतिम आंकड़े अद्यतन किए जाते हैं।'}`
                    : `* ${settings.statsNoteEn || 'Published statistics are updated after verification by the organization.'}`}
                </span>
              )}
            </p>
          </Reveal>
        </div>
      </section>

      {/* 5. KANYA VIVAH FEATURE SECTION */}
      <section className="relative bg-[#4B101B] text-[#FFFDF7] py-20 sm:py-28 overflow-hidden">
        <img
          src={ASSETS.samuhikVivah}
          alt={isHi ? 'सामूहिक कन्या विवाह महोत्सव' : 'Samuhik Kanya Vivah Mahotsav'}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-15"
        />
        <div
          className="absolute inset-0 bg-[#4B101B]/80"
          aria-hidden="true"
        />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              {/* Left: Featured Samuhik Vivah Photograph */}
              <div className="lg:col-span-5">
                <div className="relative p-2 border border-[#D6B36A]/65 rounded-lg bg-[#360911]/60 shadow-2xl">
                  <div className="aspect-[4/3] overflow-hidden rounded">
                    <img
                      src={ASSETS.samuhikVivah}
                      alt={isHi ? 'सामूहिक कन्या विवाह मंडप दृश्य' : 'Samuhik Kanya Vivah Mandap'}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover hover:scale-[1.04] transition-transform duration-700"
                    />
                  </div>
                </div>
              </div>

              {/* Right: Heading, Fee, 2 Gold-Bordered Cards & Prominent Button */}
              <div className="lg:col-span-7 space-y-6">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D6B36A]">
                    {isHi ? 'पावन सामाजिक महोत्सव' : 'Sacred Social Initiative'}
                  </p>
                  <h2 className="mt-2.5 font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-[#D6B36A] leading-tight">
                    {isHi ? 'सामूहिक कन्या विवाह महोत्सव' : 'Samuhik Kanya Vivah Mahotsav'}
                  </h2>
                  <p className="mt-4 text-sm sm:text-base text-[#F4EBDD]/90 leading-relaxed max-w-2xl">
                    {isHi
                      ? 'जरूरतमंद परिवारों की सहायता और बेटियों के सुखद भविष्य के लिए समर्पित सामाजिक पहल।'
                      : 'A dedicated social initiative supporting underprivileged families and securing a joyful future for daughters.'}
                  </p>
                </div>

                {/* Two Golden-Bordered Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-1">
                  <Link
                    to="/register?role=groom"
                    className="group bg-[#360911]/85 border border-[#D6B36A]/75 hover:border-[#F0D594] hover:bg-[#360911] rounded-lg p-6 transition-all duration-200 flex flex-col justify-between"
                  >
                    <div className="flex items-center justify-between">
                      <div className="w-11 h-11 rounded-full border border-[#D6B36A]/60 flex items-center justify-center text-[#D6B36A]">
                        <UserCheck className="w-5 h-5" />
                      </div>
                      <span className="text-xs text-[#D6B36A] font-medium tabular-nums">
                        {isHi ? 'न्यूनतम आयु 21 वर्ष' : 'Min Age 21'}
                      </span>
                    </div>
                    <div className="mt-5">
                      <h3 className="font-display text-2xl font-bold text-[#FFFDF7] group-hover:text-[#D6B36A] transition-colors">
                        {isHi ? 'वर पंजीकरण' : 'Groom Registration'}
                      </h3>
                      <p className="mt-1 text-xs text-[#F4EBDD]/75">
                        {isHi ? 'पंजीकरण शुल्क: ' : 'Registration Fee: '}
                        <strong className="text-[#D6B36A] tabular-nums">₹{settings.registrationFee}</strong>
                      </p>
                    </div>
                  </Link>

                  <Link
                    to="/register?role=bride"
                    className="group bg-[#360911]/85 border border-[#D6B36A]/75 hover:border-[#F0D594] hover:bg-[#360911] rounded-lg p-6 transition-all duration-200 flex flex-col justify-between"
                  >
                    <div className="flex items-center justify-between">
                      <div className="w-11 h-11 rounded-full border border-[#D6B36A]/60 flex items-center justify-center text-[#D6B36A]">
                        <Flower2 className="w-5 h-5" />
                      </div>
                      <span className="text-xs text-[#D6B36A] font-medium tabular-nums">
                        {isHi ? 'न्यूनतम आयु 18 वर्ष' : 'Min Age 18'}
                      </span>
                    </div>
                    <div className="mt-5">
                      <h3 className="font-display text-2xl font-bold text-[#FFFDF7] group-hover:text-[#D6B36A] transition-colors">
                        {isHi ? 'वधू पंजीकरण' : 'Bride Registration'}
                      </h3>
                      <p className="mt-1 text-xs text-[#F4EBDD]/75">
                        {isHi ? 'पंजीकरण शुल्क: ' : 'Registration Fee: '}
                        <strong className="text-[#D6B36A] tabular-nums">₹{settings.registrationFee}</strong>
                      </p>
                    </div>
                  </Link>
                </div>

                {/* Fee line + Prominent Golden Registration Button */}
                <div className="pt-2 flex flex-col sm:flex-row sm:items-center gap-5">
                  <Link
                    to="/register"
                    className="inline-flex items-center justify-center gap-2.5 px-8 py-3.5 bg-[#D6B36A] hover:bg-[#E4C580] text-[#4B101B] text-sm sm:text-base font-bold rounded-md shadow-lg border border-[#F0D594]/80 transition-all duration-200 whitespace-nowrap shrink-0"
                  >
                    {isHi ? 'अभी पंजीकरण करें' : 'Register Now'}
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <p className="text-sm text-[#F4EBDD]/90 tabular-nums">
                    {isHi
                      ? `पंजीकरण शुल्क: ₹${settings.registrationFee} (UPI / QR Code)`
                      : `Registration Fee: ₹${settings.registrationFee} (UPI / QR Code)`}
                  </p>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 6. PHOTO GALLERY PREVIEW — 6 Photographs in Editorial Grid */}
      <section className="bg-[#FFFDF7] py-20 sm:py-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="text-center max-w-2xl mx-auto">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#B89346]">
                {isHi ? 'पावन झलकियां' : 'Visual Archive'}
              </p>
              <h2 className="mt-2.5 font-display text-3xl sm:text-4xl font-bold text-[#4B101B]">
                {isHi ? 'हमारे सेवा कार्य एवं धार्मिक आयोजन' : 'Our Service Work & Religious Events'}
              </h2>
              <div className="mt-4 gold-ornament max-w-[200px] mx-auto" aria-hidden="true">
                <span className="w-1.5 h-1.5 rotate-45 bg-[#D6B36A] shrink-0" />
              </div>
            </div>

            <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {previewGallery.map((item) => (
                <Link
                  key={item.id}
                  to="/gallery"
                  className="group relative bg-white border border-[#E3D6C3] hover:border-[#D6B36A] rounded-lg overflow-hidden shadow-[0_6px_22px_rgba(75,16,27,0.06)] transition-all duration-300"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-[#360911]">
                    <img
                      src={item.imageUrl}
                      alt={isHi ? item.titleHi : item.titleEn}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-[1.05] transition-transform duration-700"
                    />
                  </div>
                  <div className="p-4 sm:p-5 bg-[#FFFDF7] border-t border-[#E3D6C3]/70">
                    <h3 className="font-display text-base sm:text-lg font-bold text-[#4B101B] line-clamp-1 group-hover:text-[#B89346] transition-colors">
                      {isHi ? item.titleHi : item.titleEn}
                    </h3>
                    {(item.captionHi || item.captionEn) && (
                      <p className="mt-1 text-xs text-[#6A5255] line-clamp-2 leading-relaxed">
                        {isHi ? item.captionHi : item.captionEn}
                      </p>
                    )}
                  </div>
                </Link>
              ))}
            </div>

            <div className="mt-12 text-center">
              <Link
                to="/gallery"
                className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 bg-[#4B101B] hover:bg-[#360911] text-[#D6B36A] border border-[#D6B36A]/70 text-sm font-semibold rounded-md shadow-md transition-all duration-200 whitespace-nowrap"
              >
                <Images className="w-4 h-4" />
                {isHi ? 'संपूर्ण गैलरी देखें' : 'View Full Gallery'}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
};
