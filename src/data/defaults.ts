import type { GalleryItem, SiteSettings, GalleryCategory } from '../types';

const BASE_URL = import.meta.env.BASE_URL.replace(/\/?$/, '/');

/**
 * Resolves root-relative local asset URLs (e.g. "/src/assets/images/...")
 * against the configured Vite base path (e.g. "/bikaner/") while
 * leaving external HTTPS and data URLs untouched.
 */
export function resolveAssetUrl(url?: string): string {
  if (!url) return '';
  if (url.startsWith('/src/assets/')) {
    return `${BASE_URL}${url.slice(1)}`;
  }
  return url;
}

export const ASSETS = {
  heroTemple: `${BASE_URL}src/assets/images/hero_kali_temple_bikaner_1798462877350.jpg`,
  samuhikVivah: `${BASE_URL}src/assets/images/samuhik_vivah_banner_1798462876483.jpg`,
  maaKaliDarshan: `${BASE_URL}src/assets/images/maa_kali_darshan_1798462877016.jpg`,
  sevaPrasad: `${BASE_URL}src/assets/images/seva_karya_prasad_1798462879114.jpg`,
  mahaAarti: `${BASE_URL}src/assets/images/dharmik_aarti_utsav_1798462879771.jpg`,
  socialWelfare: `${BASE_URL}src/assets/images/social_service_welfare_1798462880262.jpg`,
};

export const DEFAULT_ADMIN_EMAIL = 'kamalsumlanlgh28@gmail.com';

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  siteNameHi: 'श्री काली नदी धाम बीकानेर',
  siteNameEn: 'Kali Nadi Dhaam Bikaner',
  subtitleHi: 'सेवा, श्रद्धा और मानवता का पावन धाम',
  subtitleEn: 'A Sacred Sanctuary of Devotion, Service, and Humanity',
  logoUrl: '',
  bannerImageUrl: ASSETS.heroTemple,
  contactPhone: '+91 98290 00000',
  whatsappNumber: '919829000000',
  email: 'kalinadidhaambikaner@gmail.com',
  addressHi: 'श्री काली नदी धाम ट्रस्ट, काली नदी रोड, बीकानेर, राजस्थान - 334001',
  addressEn: 'Shri Kali Nadi Dhaam Trust, Kali Nadi Road, Bikaner, Rajasthan - 334001',
  aboutHi:
    'श्री काली नदी धाम बीकानेर, आस्था, सेवा और सामाजिक समरसता का एक पावन केंद्र है। यहाँ माँ काली की नित्य पूजा-अर्चना, संध्या महाआरती एवं धार्मिक अनुष्ठानों के साथ-साथ समाज के जरूरतमंद परिवारों के उत्थान हेतु निरंतर सेवा कार्य संचालित किए जाते हैं। धाम द्वारा प्रतिवर्ष सामूहिक कन्या विवाह महोत्सव का भव्य एवं सम्मानजनक आयोजन किया जाता है, जिसमें आर्थिक रूप से कमजोर परिवारों की कन्याओं का विवाह वैदिक रीति-रिवाजों से संपन्न कराया जाता है।',
  aboutEn:
    'Shri Kali Nadi Dhaam Bikaner is a sacred center dedicated to faith, selfless service, and social harmony. Alongside daily worship of Maa Kali, evening Maha Aarti, and spiritual observances, the trust runs continuous charitable programs to uplift underserved families. Each year, the Dhaam organizes a dignified Samuhik Kanya Vivah Mahotsav celebrating marriages according to traditional Vedic rites.',
  annualGoalCount: 1000,
  totalMarriedCount: 14000,
  statsVerified: false,
  statsNoteHi: 'संगठन द्वारा सत्यापन के उपरांत अंतिम आंकड़े अद्यतन किए जाते हैं।',
  statsNoteEn: 'Published statistics are updated and confirmed after trust verification.',
  registrationFee: 501,
  upiId: 'kalinadidhaam@upi',
  qrCodeUrl: '',
};

export const INITIAL_GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 'sample-vivah-1',
    titleHi: 'सामूहिक कन्या विवाह हवन मंडप',
    titleEn: 'Samuhik Kanya Vivah Sacred Mandap',
    captionHi: 'वैदिक मंत्रोच्चारण एवं पावन अग्नि के समक्ष सामूहिक विवाह महोत्सव का दृश्य।',
    captionEn: 'Sacred community wedding ceremony performed with traditional Vedic rites.',
    category: 'vivah',
    imageUrl: ASSETS.samuhikVivah,
  },
  {
    id: 'sample-darshan-1',
    titleHi: 'माता रानी के पावन दर्शन',
    titleEn: 'Sacred Darshan of Maa Kali',
    captionHi: 'लाल गुड़हल पुष्पों एवं दीपों से सुसज्जित माँ काली का पावन गर्भगृह।',
    captionEn: 'Sanctum adorned with red hibiscus garlands and traditional brass oil lamps.',
    category: 'darshan',
    imageUrl: ASSETS.maaKaliDarshan,
  },
  {
    id: 'sample-dharmik-1',
    titleHi: 'संध्या महाआरती उत्सव',
    titleEn: 'Evening Maha Aarti Ritual',
    captionHi: 'धाम प्रांगण में श्रद्धा और भक्ति भाव से संपन्न होती संध्या महाआरती।',
    captionEn: 'Evening Maha Aarti gathering inside the carved sandstone courtyard.',
    category: 'dharmik',
    imageUrl: ASSETS.mahaAarti,
  },
  {
    id: 'sample-seva-1',
    titleHi: 'अन्नदान एवं महाप्रसाद सेवा',
    titleEn: 'Annadaan & Prasad Seva',
    captionHi: 'धाम में श्रद्धालुओं एवं जरूरतमंदों के लिए निरंतर संचालित अन्नदान सेवा।',
    captionEn: 'Volunteers serving freshly prepared satvik prasad in the temple courtyard.',
    category: 'seva',
    imageUrl: ASSETS.sevaPrasad,
  },
  {
    id: 'sample-social-1',
    titleHi: 'कन्यादान एवं उपहार सामग्री वितरण',
    titleEn: 'Bridal Blessing & Gift Distribution',
    captionHi: 'नवविवाहित कन्याओं के सुखमय गृहस्थ जीवन हेतु सम्मानपूर्वक उपहार भेंट।',
    captionEn: 'Traditional bridal hampers and blessings prepared for newlywed families.',
    category: 'social',
    imageUrl: ASSETS.socialWelfare,
  },
  {
    id: 'sample-dharmik-2',
    titleHi: 'श्री काली नदी धाम संध्या दृश्य',
    titleEn: 'Kali Nadi Dhaam at Dusk',
    captionHi: 'दीपों की पावन रोशनी में चमकता श्री काली नदी धाम बीकानेर का प्रांगण।',
    captionEn: 'Temple domes and sandstone arches illuminated with evening diyas in Bikaner.',
    category: 'dharmik',
    imageUrl: ASSETS.heroTemple,
  },
];

export const GALLERY_CATEGORIES: { id: GalleryCategory | 'all'; labelHi: string; labelEn: string }[] = [
  { id: 'all', labelHi: 'सभी श्रेणियां', labelEn: 'All Categories' },
  { id: 'vivah', labelHi: 'सामूहिक विवाह समारोह', labelEn: 'Samuhik Vivah' },
  { id: 'dharmik', labelHi: 'धार्मिक कार्यक्रम', labelEn: 'Religious Events' },
  { id: 'darshan', labelHi: 'माता रानी के दर्शन', labelEn: 'Maa Kali Darshan' },
  { id: 'seva', labelHi: 'सेवा कार्य', labelEn: 'Seva Work' },
  { id: 'social', labelHi: 'सामाजिक कार्यक्रम', labelEn: 'Social Programs' },
];

export const INDIAN_STATES = [
  'राजस्थान (Rajasthan)',
  'हरियाणा (Haryana)',
  'पंजाब (Punjab)',
  'गुजरात (Gujarat)',
  'मध्य प्रदेश (Madhya Pradesh)',
  'उत्तर प्रदेश (Uttar Pradesh)',
  'दिल्ली (Delhi)',
  'महाराष्ट्र (Maharashtra)',
  'उत्तराखंड (Uttarakhand)',
  'हिमाचल प्रदेश (Himachal Pradesh)',
  'बिहार (Bihar)',
  'पश्चिम बंगाल (West Bengal)',
  'अन्य (Other)',
];
