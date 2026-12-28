import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  collection,
  getDocs,
  onSnapshot,
  doc,
  setDoc,
  deleteDoc,
  updateDoc,
  writeBatch,
  query,
  orderBy,
  limit,
  serverTimestamp,
} from 'firebase/firestore';
import {
  LayoutDashboard,
  Users,
  QrCode,
  Images,
  Settings,
  Mail,
  LogOut,
  Search,
  CheckCircle2,
  XCircle,
  Eye,
  Trash2,
  Upload,
  Loader2,
  Download,
  X,
  Save,
  MessageCircle,
  SlidersHorizontal,
  Menu,
  ExternalLink,
  Globe,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useApp } from '../context/AppContext';
import { GALLERY_CATEGORIES, INITIAL_GALLERY_ITEMS } from '../data/defaults';
import { uploadOrEncodeImage } from '../utils/image';
import { downloadElementAsPdf } from '../utils/pdf';
import { DEFAULT_CHAT_SETTINGS, playNotificationChime } from '../utils/chat';
import { BrandMark } from '../components/BrandMark';
import { FullRegistrationFormSheet } from '../components/PrintableDocuments';
import {
  AdminLiveChatPanel,
  AdminChatSettingsPanel,
} from '../components/AdminLiveChatPanel';
import type {
  ChatRecord,
  ChatSettings,
  ContactMessage,
  GalleryCategory,
  GalleryItem,
  RegistrationRecord,
  SiteSettings,
} from '../types';

type AdminTab =
  | 'overview'
  | 'registrations'
  | 'payments'
  | 'livechat'
  | 'chatsettings'
  | 'gallery'
  | 'settings'
  | 'messages';

function getStatusText(status: RegistrationRecord['status'], isHi: boolean): string {
  switch (status) {
    case 'confirmed':
      return isHi ? 'कन्फर्म' : 'Confirmed';
    case 'payment_verified':
      return isHi ? 'भुगतान सत्यापित' : 'Payment Verified';
    case 'rejected':
      return isHi ? 'अस्वीकृत' : 'Rejected';
    default:
      return isHi ? 'सत्यापन लंबित' : 'Pending';
  }
}

function getStatusBadgeClass(status: RegistrationRecord['status']): string {
  switch (status) {
    case 'confirmed':
      return 'bg-[#F0F7F2] text-[#174A2B] border-[#9EC8AC]';
    case 'payment_verified':
      return 'bg-[#F4EBDD] text-[#581C24] border-[#D6B36A]';
    case 'rejected':
      return 'bg-[#FDF2F2] text-[#9B1C24] border-[#E8B4B8]';
    default:
      return 'bg-[#FFFDF7] text-[#92620A] border-[#D6B36A]/70';
  }
}

export const AdminDashboardPage: React.FC = () => {
  const {
    lang,
    setLang,
    user,
    settings,
    refreshSettings,
    gallery,
    refreshGallery,
    signOutAdmin,
    showToast,
  } = useApp();
  const isHi = lang === 'hi';

  const [tab, setTab] = useState<AdminTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [registrations, setRegistrations] = useState<RegistrationRecord[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  const [chats, setChats] = useState<ChatRecord[]>([]);
  const [chatSettings, setChatSettings] = useState<ChatSettings>(DEFAULT_CHAT_SETTINGS);
  const [chatSoundMuted, setChatSoundMuted] = useState(false);
  const prevTotalUnreadRef = useRef<number | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'groom' | 'bride'>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedReg, setSelectedReg] = useState<RegistrationRecord | null>(null);
  const [remarksInput, setRemarksInput] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [pdfDownloading, setPdfDownloading] = useState(false);
  const modalPdfRef = useRef<HTMLDivElement>(null);

  // Payment settings state (STRICTLY ONLY UPI ID + QR Code + Save Settings)
  const [payUpiId, setPayUpiId] = useState(settings.upiId || '');
  const [payQrUrl, setPayQrUrl] = useState(settings.qrCodeUrl || '');
  const [uploadingQr, setUploadingQr] = useState(false);
  const [savingPaySettings, setSavingPaySettings] = useState(false);

  const [siteForm, setSiteForm] = useState<SiteSettings>(settings);
  const [savingSite, setSavingSite] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);

  const [gTitleHi, setGTitleHi] = useState('');
  const [gTitleEn, setGTitleEn] = useState('');
  const [gCaptionHi, setGCaptionHi] = useState('');
  const [gCaptionEn, setGCaptionEn] = useState('');
  const [gCategory, setGCategory] = useState<GalleryCategory>('vivah');
  const [gImageUrl, setGImageUrl] = useState('');
  const [uploadingGalleryImg, setUploadingGalleryImg] = useState(false);
  const [savingGallery, setSavingGallery] = useState(false);
  const [editingGalleryId, setEditingGalleryId] = useState<string | null>(null);
  const [editCaptionHi, setEditCaptionHi] = useState('');
  const [editCaptionEn, setEditCaptionEn] = useState('');

  useEffect(() => {
    setPayUpiId(settings.upiId || '');
    setPayQrUrl(settings.qrCodeUrl || '');
    setSiteForm(settings);
  }, [settings]);

  const loadAdminData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [regSnap, msgSnap] = await Promise.all([
        getDocs(query(collection(db, 'registrations'), orderBy('createdAt', 'desc'), limit(200))),
        getDocs(query(collection(db, 'contactMessages'), orderBy('createdAt', 'desc'), limit(100))),
      ]);
      setRegistrations(regSnap.docs.map((d) => d.data() as RegistrationRecord));
      setMessages(
        msgSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ContactMessage, 'id'>) }))
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'registrations');
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  // Real-time listener for all visitor live chats & notifications
  useEffect(() => {
    const q = query(collection(db, 'chats'), orderBy('lastMessageAt', 'desc'), limit(80));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: ChatRecord[] = snap.docs.map((d) => ({
          docId: d.id,
          ...(d.data() as Omit<ChatRecord, 'docId'>),
        }));
        setChats(list);
        const totalUnread = list.reduce((sum, c) => sum + (c.adminUnreadCount || 0), 0);
        if (prevTotalUnreadRef.current !== null && totalUnread > prevTotalUnreadRef.current) {
          showToast(
            isHi
              ? 'लाइव चैट में एक नया विज़िटर संदेश प्राप्त हुआ है!'
              : 'New visitor message received in Live Chat!',
            'info'
          );
          if (chatSettings.soundEnabled && !chatSoundMuted) {
            playNotificationChime();
          }
        }
        prevTotalUnreadRef.current = totalUnread;
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'chats');
      }
    );
    return () => unsub();
  }, [isHi, showToast, chatSettings.soundEnabled, chatSoundMuted]);

  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, 'chatSettings', 'main'),
      (snap) => {
        if (snap.exists()) {
          setChatSettings({
            ...DEFAULT_CHAT_SETTINGS,
            ...(snap.data() as Partial<ChatSettings>),
          });
        }
      },
      () => {}
    );
    return () => unsub();
  }, []);

  const totalUnreadChats = chats.reduce((sum, c) => sum + (c.adminUnreadCount || 0), 0);

  const totalCount = registrations.length;
  const groomCount = registrations.filter((r) => r.role === 'groom').length;
  const brideCount = registrations.filter((r) => r.role === 'bride').length;
  const pendingPayCount = registrations.filter((r) => r.paymentStatus === 'pending').length;
  const verifiedPayCount = registrations.filter((r) => r.paymentStatus === 'verified').length;
  const rejectedPayCount = registrations.filter((r) => r.paymentStatus === 'rejected').length;
  const confirmedCount = registrations.filter((r) => r.status === 'confirmed').length;

  const filteredRegs = registrations.filter((r) => {
    if (roleFilter !== 'all' && r.role !== roleFilter) return false;
    if (statusFilter !== 'all' && r.status !== statusFilter) return false;
    if (searchTerm.trim()) {
      const q = searchTerm.trim().toLowerCase();
      return (
        r.registrationId.toLowerCase().includes(q) ||
        r.fullName.toLowerCase().includes(q) ||
        r.mobile.includes(q) ||
        r.utrNumber.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleStatusUpdate = async (
    reg: RegistrationRecord,
    nextStatus: RegistrationRecord['status'],
    nextPaymentStatus: RegistrationRecord['paymentStatus'],
    remarks?: string
  ) => {
    setUpdatingStatus(true);
    try {
      const batch = writeBatch(db);
      const cleanRemarks = (remarks ?? '').trim().slice(0, 500);
      batch.update(doc(db, 'registrations', reg.registrationId), {
        status: nextStatus,
        paymentStatus: nextPaymentStatus,
        adminRemarks: cleanRemarks,
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'publicStatus', reg.statusLookupKey), {
        status: nextStatus,
        paymentStatus: nextPaymentStatus,
        adminRemarks: cleanRemarks,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();

      setRegistrations((prev) =>
        prev.map((item) =>
          item.registrationId === reg.registrationId
            ? {
                ...item,
                status: nextStatus,
                paymentStatus: nextPaymentStatus,
                adminRemarks: cleanRemarks,
              }
            : item
        )
      );
      if (selectedReg?.registrationId === reg.registrationId) {
        setSelectedReg({
          ...reg,
          status: nextStatus,
          paymentStatus: nextPaymentStatus,
          adminRemarks: cleanRemarks,
        });
      }
      showToast(isHi ? 'स्थिति सफलतापूर्वक अपडेट की गई।' : 'Status updated successfully.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `registrations/${reg.registrationId}`);
      showToast(isHi ? 'स्थिति अपडेट करने में त्रुटि।' : 'Failed to update status.', 'error');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleSavePaymentSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPaySettings(true);
    try {
      const payload = {
        ...settings,
        upiId: payUpiId.trim().slice(0, 120),
        qrCodeUrl: payQrUrl || '',
        updatedAt: serverTimestamp(),
      };
      await setDoc(doc(db, 'siteSettings', 'main'), payload);
      await refreshSettings();
      showToast(isHi ? 'भुगतान सेटिंग्स सुरक्षित हो गईं।' : 'Payment settings saved.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'siteSettings/main');
      showToast(isHi ? 'सेटिंग्स सेव करने में त्रुटि।' : 'Failed to save payment settings.', 'error');
    } finally {
      setSavingPaySettings(false);
    }
  };

  const handleQrUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingQr(true);
    try {
      const url = await uploadOrEncodeImage(file, 'payment_qr', {
        maxWidth: 640,
        maxHeight: 640,
        quality: 0.85,
        maxDataUrlLength: 280000,
      });
      setPayQrUrl(url);
      showToast(
        isHi ? 'QR Code अपलोड हो गया। अब Save Settings दबाएं।' : 'QR uploaded. Click Save Settings.',
        'info'
      );
    } catch {
      showToast(isHi ? 'QR अपलोड त्रुटि।' : 'QR upload failed.', 'error');
    } finally {
      setUploadingQr(false);
    }
  };

  const handleSaveSiteSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSite(true);
    try {
      await setDoc(doc(db, 'siteSettings', 'main'), {
        siteNameHi: siteForm.siteNameHi.trim(),
        siteNameEn: siteForm.siteNameEn.trim(),
        subtitleHi: siteForm.subtitleHi.trim(),
        subtitleEn: siteForm.subtitleEn.trim(),
        logoUrl: siteForm.logoUrl || '',
        bannerImageUrl: siteForm.bannerImageUrl || '',
        contactPhone: siteForm.contactPhone.trim(),
        whatsappNumber: siteForm.whatsappNumber.trim(),
        email: siteForm.email.trim(),
        addressHi: siteForm.addressHi.trim(),
        addressEn: siteForm.addressEn.trim(),
        aboutHi: siteForm.aboutHi.trim(),
        aboutEn: siteForm.aboutEn.trim(),
        annualGoalCount: Number(siteForm.annualGoalCount) || 0,
        totalMarriedCount: Number(siteForm.totalMarriedCount) || 0,
        statsVerified: Boolean(siteForm.statsVerified),
        statsNoteHi: (siteForm.statsNoteHi || '').trim(),
        statsNoteEn: (siteForm.statsNoteEn || '').trim(),
        registrationFee: Number(siteForm.registrationFee) || 501,
        upiId: payUpiId.trim() || siteForm.upiId,
        qrCodeUrl: payQrUrl || siteForm.qrCodeUrl || '',
        updatedAt: serverTimestamp(),
      });
      await refreshSettings();
      showToast(isHi ? 'वेबसाइट सेटिंग्स सुरक्षित हो गईं।' : 'Website settings saved.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'siteSettings/main');
      showToast(isHi ? 'सेटिंग्स सेव करने में समस्या।' : 'Failed to save website settings.', 'error');
    } finally {
      setSavingSite(false);
    }
  };

  const handleGalleryImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingGalleryImg(true);
    try {
      const url = await uploadOrEncodeImage(file, 'gallery', {
        maxWidth: 960,
        maxHeight: 720,
        quality: 0.78,
        maxDataUrlLength: 360000,
      });
      setGImageUrl(url);
      showToast(isHi ? 'फोटो अपलोड के लिए तैयार है।' : 'Image ready to publish.', 'success');
    } catch {
      showToast(isHi ? 'फोटो प्रोसेस नहीं हो सकी।' : 'Failed to process image.', 'error');
    } finally {
      setUploadingGalleryImg(false);
    }
  };

  const handleAddGalleryItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gImageUrl || !gTitleHi.trim()) {
      showToast(isHi ? 'कृपया फोटो और शीर्षक चुनें।' : 'Please provide an image and title.', 'error');
      return;
    }
    setSavingGallery(true);
    try {
      const id = `img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      await setDoc(doc(db, 'gallery', id), {
        id,
        titleHi: gTitleHi.trim().slice(0, 120),
        titleEn: (gTitleEn.trim() || gTitleHi.trim()).slice(0, 120),
        captionHi: gCaptionHi.trim().slice(0, 400),
        captionEn: gCaptionEn.trim().slice(0, 400),
        category: gCategory,
        imageUrl: gImageUrl,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setGTitleHi('');
      setGTitleEn('');
      setGCaptionHi('');
      setGCaptionEn('');
      setGImageUrl('');
      await refreshGallery();
      showToast(isHi ? 'गैलरी फोटो जोड़ी गई।' : 'Photo added to gallery.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'gallery');
      showToast(isHi ? 'गैलरी में फोटो जोड़ने में त्रुटि।' : 'Failed to add photo.', 'error');
    } finally {
      setSavingGallery(false);
    }
  };

  const handleSeedSamples = async () => {
    setSavingGallery(true);
    try {
      const batch = writeBatch(db);
      for (const sample of INITIAL_GALLERY_ITEMS) {
        batch.set(doc(db, 'gallery', sample.id), {
          ...sample,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      await refreshGallery();
      showToast(isHi ? 'नमूना फोटो डेटाबेस में जोड़े गए।' : 'Sample photos published.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'gallery');
    } finally {
      setSavingGallery(false);
    }
  };

  const handleSaveGalleryCaption = async (item: GalleryItem) => {
    try {
      await updateDoc(doc(db, 'gallery', item.id), {
        captionHi: editCaptionHi.trim().slice(0, 400),
        captionEn: editCaptionEn.trim().slice(0, 400),
        updatedAt: serverTimestamp(),
      });
      setEditingGalleryId(null);
      await refreshGallery();
      showToast(isHi ? 'कैप्शन अपडेट हुआ।' : 'Caption updated.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `gallery/${item.id}`);
    }
  };

  const handleDeleteGalleryItem = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'gallery', id));
      await refreshGallery();
      showToast(isHi ? 'फोटो हटाई गई।' : 'Photo deleted.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `gallery/${id}`);
    }
  };

  const handleDeleteMessage = async (id?: string) => {
    if (!id) return;
    try {
      await deleteDoc(doc(db, 'contactMessages', id));
      setMessages((prev) => prev.filter((m) => m.id !== id));
      showToast(isHi ? 'संदेश हटाया गया।' : 'Message deleted.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `contactMessages/${id}`);
    }
  };

  const handleDownloadSelectedPdf = async () => {
    if (!selectedReg || !modalPdfRef.current) return;
    setPdfDownloading(true);
    try {
      await downloadElementAsPdf(modalPdfRef.current, `${selectedReg.registrationId}-Form.pdf`);
      showToast(isHi ? 'PDF डाउनलोड पूर्ण।' : 'PDF downloaded.', 'success');
    } catch {
      showToast(isHi ? 'PDF बनाने में समस्या आई।' : 'Failed to export PDF.', 'error');
    } finally {
      setPdfDownloading(false);
    }
  };

  const tabs: { id: AdminTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'overview', label: isHi ? 'ओवरव्यू' : 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'registrations', label: isHi ? 'पंजीकरण प्रबंधन' : 'Registrations', icon: <Users className="w-4 h-4" /> },
    { id: 'payments', label: isHi ? 'भुगतान सेटिंग्स' : 'Payment Settings', icon: <QrCode className="w-4 h-4" /> },
    {
      id: 'livechat',
      label: isHi ? 'लाइव चैट' : 'Live Chat',
      icon: <MessageCircle className="w-4 h-4" />,
      badge: totalUnreadChats,
    },
    { id: 'chatsettings', label: isHi ? 'चैट सेटिंग्स' : 'Chat Settings', icon: <SlidersHorizontal className="w-4 h-4" /> },
    { id: 'gallery', label: isHi ? 'फोटो गैलरी' : 'Gallery', icon: <Images className="w-4 h-4" /> },
    { id: 'settings', label: isHi ? 'वेबसाइट सेटिंग्स' : 'Website Settings', icon: <Settings className="w-4 h-4" /> },
    { id: 'messages', label: isHi ? 'संपर्क संदेश' : 'Messages', icon: <Mail className="w-4 h-4" /> },
  ];

  const activeTabObj = tabs.find((t) => t.id === tab);

  const selectTab = (next: AdminTab) => {
    setTab(next);
    setSidebarOpen(false);
  };

  const inputClass =
    'w-full px-3.5 py-2.5 bg-[#FFFDF7] border border-[#E3D6C3] rounded-md text-sm text-[#261316] focus:outline-none focus:border-[#581C24]';

  const SidebarContent = (
    <div className="h-full flex flex-col bg-[#351017] text-[#F4EBDD]">
      {/* Brand */}
      <div className="px-5 py-5 border-b border-[#D6B36A]/20 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <BrandMark logoUrl={settings.logoUrl} size={38} variant="light" />
          <div className="min-w-0">
            <p className="font-display text-base font-bold text-[#FFFDF7] truncate">
              {isHi ? 'काली नदी धाम' : 'Kali Nadi Dhaam'}
            </p>
            <p className="text-[10px] uppercase tracking-[0.16em] text-[#D6B36A]">
              {isHi ? 'प्रशासन पोर्टल' : 'Admin Console'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 text-[#F4EBDD]/70 hover:text-white cursor-pointer"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-1">
        {tabs.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => selectTab(t.id)}
              className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-[#581C24] text-[#FFFDF7] border border-[#D6B36A]/45 shadow-sm'
                  : 'text-[#F4EBDD]/75 hover:bg-white/5 hover:text-[#FFFDF7] border border-transparent'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <span className={active ? 'text-[#D6B36A]' : 'text-[#D6B36A]/70'}>{t.icon}</span>
                <span className="truncate">{t.label}</span>
              </span>
              {t.badge !== undefined && t.badge > 0 && (
                <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#D6B36A] text-[#351017] text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {t.badge > 99 ? '99+' : t.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom User & Actions */}
      <div className="p-4 border-t border-[#D6B36A]/20 space-y-3 bg-[#2B0C12]">
        <div className="px-2">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#D6B36A]/80">
            {isHi ? 'अधिकृत प्रशासक' : 'Administrator'}
          </p>
          <p className="text-xs text-[#F4EBDD]/90 truncate mt-0.5">{user?.email}</p>
        </div>

        <Link
          to="/"
          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-md border border-[#D6B36A]/35 text-[#D6B36A] hover:bg-white/5 text-xs font-medium transition-colors"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          {isHi ? 'वेबसाइट देखें' : 'Back to Website'}
        </Link>

        <button
          type="button"
          onClick={() => void signOutAdmin()}
          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-md bg-[#581C24] hover:bg-[#6E232D] text-[#FFFDF7] text-xs font-semibold transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          {isHi ? 'लॉग आउट (Logout)' : 'Sign Out'}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F4EBDD]/40 text-[#261316]">
      {/* Desktop Fixed Left Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-[#1C070B]/60 backdrop-blur-xs flex"
          onClick={() => setSidebarOpen(false)}
        >
          <div className="w-64 max-w-[82vw] h-full shadow-2xl" onClick={(e) => e.stopPropagation()}>
            {SidebarContent}
          </div>
        </div>
      )}

      {/* Right Main SaaS Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean Ivory Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-[#FFFDF7]/95 backdrop-blur-sm border-b border-[#E3D6C3] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-md text-[#351017] hover:bg-[#F4EBDD] cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-display text-lg sm:text-xl font-bold text-[#351017] truncate">
              {activeTabObj?.label}
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {totalUnreadChats > 0 && (
              <button
                type="button"
                onClick={() => selectTab('livechat')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#581C24] text-[#FFFDF7] text-xs font-semibold cursor-pointer"
              >
                <MessageCircle className="w-3.5 h-3.5 text-[#D6B36A]" />
                <span className="tabular-nums">{totalUnreadChats}</span>
                <span className="hidden sm:inline">{isHi ? 'अपठित चैट' : 'Unread'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setLang(isHi ? 'en' : 'hi')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#E3D6C3] bg-white hover:border-[#D6B36A] text-xs font-medium text-[#351017] cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-[#B89346]" />
              <span>{isHi ? 'EN' : 'हिंदी'}</span>
            </button>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {loadingData ? (
            <div className="py-24 flex items-center justify-center gap-2.5 text-[#581C24]">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span className="text-sm">{isHi ? 'डेटा लोड हो रहा है...' : 'Loading dashboard data...'}</span>
            </div>
          ) : (
            <>
              {/* OVERVIEW */}
              {tab === 'overview' && (
                <div className="space-y-8 animate-gentle-fade">
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
                    {[
                      { label: isHi ? 'कुल पंजीकरण' : 'Total Registrations', value: totalCount },
                      { label: isHi ? 'वर पंजीकरण (Groom)' : 'Groom Registrations', value: groomCount },
                      { label: isHi ? 'वधू पंजीकरण (Bride)' : 'Bride Registrations', value: brideCount },
                      { label: isHi ? 'लंबित भुगतान' : 'Pending Payments', value: pendingPayCount },
                      { label: isHi ? 'सत्यापित भुगतान' : 'Verified Payments', value: verifiedPayCount },
                      { label: isHi ? 'अस्वीकृत भुगतान' : 'Rejected Payments', value: rejectedPayCount },
                      { label: isHi ? 'कन्फर्म आवेदन' : 'Confirmed Applications', value: confirmedCount },
                      { label: isHi ? 'प्राप्त संदेश' : 'Contact Messages', value: messages.length },
                    ].map((stat) => (
                      <div
                        key={stat.label}
                        className="bg-white border border-[#E3D6C3] rounded-xl p-5 shadow-[0_4px_16px_rgba(53,16,23,0.03)] hover:border-[#D6B36A]/70 transition-colors"
                      >
                        <p className="text-xs font-medium text-[#6A5255]">{stat.label}</p>
                        <p className="mt-2 font-display text-3xl font-bold text-[#351017] tabular-nums">
                          {stat.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="bg-white border border-[#E3D6C3] rounded-xl p-6 shadow-[0_4px_16px_rgba(53,16,23,0.03)]">
                    <div className="flex items-center justify-between gap-4 mb-4">
                      <h2 className="font-display text-xl font-bold text-[#351017]">
                        {isHi ? 'नवीनतम आवेदन' : 'Recent Applications'}
                      </h2>
                      <button
                        type="button"
                        onClick={() => selectTab('registrations')}
                        className="text-xs font-semibold text-[#581C24] hover:text-[#B89346] cursor-pointer"
                      >
                        {isHi ? 'सभी देखें →' : 'View all →'}
                      </button>
                    </div>
                    {registrations.length === 0 ? (
                      <p className="py-6 text-sm text-[#6A5255]">
                        {isHi ? 'अभी कोई पंजीकरण प्राप्त नहीं हुआ है।' : 'No registrations submitted yet.'}
                      </p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                          <thead>
                            <tr className="border-b border-[#E3D6C3] text-xs uppercase tracking-wider text-[#6A5255]">
                              <th className="py-2.5 pr-4">ID</th>
                              <th className="py-2.5 pr-4">{isHi ? 'नाम' : 'Name'}</th>
                              <th className="py-2.5 pr-4">{isHi ? 'श्रेणी' : 'Category'}</th>
                              <th className="py-2.5 pr-4">UTR</th>
                              <th className="py-2.5 pr-4">{isHi ? 'स्थिति' : 'Status'}</th>
                              <th className="py-2.5 text-right">{isHi ? 'देखें' : 'View'}</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#F4EBDD]">
                            {registrations.slice(0, 8).map((r) => (
                              <tr key={r.registrationId} className="hover:bg-[#FFFDF7]">
                                <td className="py-3 pr-4 font-semibold text-[#581C24] tabular-nums whitespace-nowrap">
                                  {r.registrationId}
                                </td>
                                <td className="py-3 pr-4 whitespace-nowrap font-medium">{r.fullName}</td>
                                <td className="py-3 pr-4 whitespace-nowrap text-[#6A5255]">
                                  {r.role === 'groom' ? (isHi ? 'वर' : 'Groom') : (isHi ? 'वधू' : 'Bride')}
                                </td>
                                <td className="py-3 pr-4 tabular-nums whitespace-nowrap font-mono text-xs">{r.utrNumber}</td>
                                <td className="py-3 pr-4 whitespace-nowrap">
                                  <span className={`inline-block px-2.5 py-0.5 text-[11px] font-semibold rounded-full border ${getStatusBadgeClass(r.status)}`}>
                                    {getStatusText(r.status, isHi)}
                                  </span>
                                </td>
                                <td className="py-3 text-right">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedReg(r);
                                      setRemarksInput(r.adminRemarks || '');
                                    }}
                                    className="text-xs font-semibold text-[#581C24] hover:underline cursor-pointer"
                                  >
                                    {isHi ? 'विवरण' : 'Details'}
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* REGISTRATIONS MANAGEMENT */}
              {tab === 'registrations' && (
                <div className="space-y-6 animate-gentle-fade">
                  <div className="bg-white border border-[#E3D6C3] rounded-xl p-5 flex flex-col md:flex-row gap-4 shadow-[0_4px_16px_rgba(53,16,23,0.03)]">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-[#B89346] absolute left-3 top-3" />
                      <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder={
                          isHi
                            ? 'पंजीकरण ID, नाम, मोबाइल या UTR से खोजें...'
                            : 'Search by ID, Name, Mobile or UTR...'
                        }
                        className="w-full pl-9 pr-3.5 py-2 bg-[#FFFDF7] border border-[#E3D6C3] rounded-md text-sm focus:outline-none focus:border-[#581C24]"
                      />
                    </div>
                    <select
                      value={roleFilter}
                      onChange={(e) => setRoleFilter(e.target.value as 'all' | 'groom' | 'bride')}
                      className="px-3.5 py-2 border border-[#E3D6C3] rounded-md text-sm bg-[#FFFDF7]"
                    >
                      <option value="all">{isHi ? 'सभी श्रेणियां' : 'All Roles'}</option>
                      <option value="groom">{isHi ? 'वर (Groom)' : 'Groom'}</option>
                      <option value="bride">{isHi ? 'वधू (Bride)' : 'Bride'}</option>
                    </select>
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="px-3.5 py-2 border border-[#E3D6C3] rounded-md text-sm bg-[#FFFDF7]"
                    >
                      <option value="all">{isHi ? 'सभी स्थितियां' : 'All Statuses'}</option>
                      <option value="payment_verification_pending">{isHi ? 'भुगतान सत्यापन लंबित' : 'Pending'}</option>
                      <option value="payment_verified">{isHi ? 'भुगतान सत्यापित' : 'Payment Verified'}</option>
                      <option value="confirmed">{isHi ? 'कन्फर्म' : 'Confirmed'}</option>
                      <option value="rejected">{isHi ? 'अस्वीकृत' : 'Rejected'}</option>
                    </select>
                  </div>

                  <div className="bg-white border border-[#E3D6C3] rounded-xl overflow-hidden shadow-[0_4px_16px_rgba(53,16,23,0.03)]">
                    {filteredRegs.length === 0 ? (
                      <div className="p-12 text-center text-sm text-[#6A5255]">
                        {isHi ? 'कोई आवेदन नहीं मिला।' : 'No matching registrations found.'}
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                          <thead className="bg-[#FFFDF7] border-b border-[#E3D6C3] text-xs uppercase tracking-wider text-[#6A5255]">
                            <tr>
                              <th className="p-3.5">{isHi ? 'फोटो' : 'Photo'}</th>
                              <th className="p-3.5">Registration ID</th>
                              <th className="p-3.5">{isHi ? 'आवेदक' : 'Applicant'}</th>
                              <th className="p-3.5">{isHi ? 'मोबाइल' : 'Mobile'}</th>
                              <th className="p-3.5">UTR</th>
                              <th className="p-3.5">{isHi ? 'स्थिति' : 'Status'}</th>
                              <th className="p-3.5 text-right">{isHi ? 'कार्य' : 'Actions'}</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#F4EBDD]">
                            {filteredRegs.map((r) => (
                              <tr key={r.registrationId} className="hover:bg-[#FFFDF7]">
                                <td className="p-3.5">
                                  <img
                                    src={r.photoUrl}
                                    alt={r.fullName}
                                    className="w-10 h-12 object-cover rounded border border-[#E3D6C3]"
                                  />
                                </td>
                                <td className="p-3.5 font-semibold text-[#581C24] tabular-nums whitespace-nowrap">
                                  {r.registrationId}
                                </td>
                                <td className="p-3.5 whitespace-nowrap">
                                  <p className="font-medium text-[#261316]">{r.fullName}</p>
                                  <p className="text-xs text-[#6A5255]">
                                    {r.role === 'groom' ? (isHi ? 'वर' : 'Groom') : (isHi ? 'वधू' : 'Bride')} · {r.age}{' '}
                                    {isHi ? 'वर्ष' : 'yrs'}
                                  </p>
                                </td>
                                <td className="p-3.5 tabular-nums whitespace-nowrap">{r.mobile}</td>
                                <td className="p-3.5 tabular-nums whitespace-nowrap font-mono text-xs">{r.utrNumber}</td>
                                <td className="p-3.5 whitespace-nowrap">
                                  <span className={`inline-block px-2.5 py-0.5 text-[11px] font-semibold rounded-full border ${getStatusBadgeClass(r.status)}`}>
                                    {getStatusText(r.status, isHi)}
                                  </span>
                                </td>
                                <td className="p-3.5 whitespace-nowrap text-right">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedReg(r);
                                      setRemarksInput(r.adminRemarks || '');
                                    }}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#581C24] hover:bg-[#351017] text-[#FFFDF7] text-xs font-medium rounded-md cursor-pointer"
                                  >
                                    <Eye className="w-3.5 h-3.5 text-[#D6B36A]" />
                                    {isHi ? 'सत्यापन' : 'Review'}
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* PAYMENT SETTINGS TAB (STRICTLY ONLY: UPI ID, QR Upload, Save Settings button) */}
              {tab === 'payments' && (
                <div className="space-y-8 animate-gentle-fade">
                  <form
                    onSubmit={handleSavePaymentSettings}
                    className="max-w-xl bg-white border border-[#E3D6C3] rounded-xl p-6 sm:p-8 space-y-6 shadow-[0_4px_16px_rgba(53,16,23,0.03)]"
                  >
                    <h2 className="font-display text-2xl font-bold text-[#351017]">
                      {isHi ? 'भुगतान सेटिंग्स (UPI / QR Code)' : 'Payment Settings'}
                    </h2>

                    {/* 1. UPI ID input */}
                    <div>
                      <label htmlFor="admin-upi" className="block text-sm font-medium text-[#261316] mb-1.5">
                        UPI ID
                      </label>
                      <input
                        id="admin-upi"
                        type="text"
                        value={payUpiId}
                        onChange={(e) => setPayUpiId(e.target.value)}
                        placeholder="kalinadidhaam@upi"
                        className={inputClass}
                        required
                      />
                    </div>

                    {/* 2. QR Code image upload */}
                    <div>
                      <label className="block text-sm font-medium text-[#261316] mb-2">
                        {isHi ? 'QR Code इमेज अपलोड करें' : 'QR Code Image Upload'}
                      </label>
                      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
                        {payQrUrl ? (
                          <img
                            src={payQrUrl}
                            alt="Admin QR Code"
                            className="w-36 h-36 object-contain border border-[#E3D6C3] p-1 bg-white rounded-lg"
                          />
                        ) : (
                          <div className="w-36 h-36 border border-dashed border-[#D6B36A] bg-[#FFFDF7] rounded-lg flex items-center justify-center text-xs text-[#6A5255] text-center px-2">
                            {isHi ? 'कोई QR अपलोड नहीं' : 'No QR uploaded'}
                          </div>
                        )}
                        <label className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#581C24] text-[#581C24] hover:bg-[#F4EBDD] text-sm font-medium rounded-md cursor-pointer">
                          {uploadingQr ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Upload className="w-4 h-4" />
                          )}
                          {payQrUrl
                            ? isHi ? 'QR Code बदलें' : 'Replace QR Code'
                            : isHi ? 'QR Code अपलोड करें' : 'Upload QR Code'}
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleQrUpload}
                            className="sr-only"
                          />
                        </label>
                      </div>
                    </div>

                    {/* 3. Save Settings button */}
                    <button
                      type="submit"
                      disabled={savingPaySettings || uploadingQr}
                      className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#581C24] hover:bg-[#351017] disabled:opacity-60 text-[#FFFDF7] text-sm font-semibold rounded-md cursor-pointer"
                    >
                      {savingPaySettings ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4 text-[#D6B36A]" />}
                      Save Settings
                    </button>
                  </form>

                  {/* Manual Payment Verification Table */}
                  <div className="bg-white border border-[#E3D6C3] rounded-xl p-6 shadow-[0_4px_16px_rgba(53,16,23,0.03)]">
                    <h3 className="font-display text-xl font-bold text-[#351017]">
                      {isHi ? 'भुगतान सत्यापन सूची (UTR Verification)' : 'Manual Payment Verification'}
                    </h3>
                    {registrations.length === 0 ? (
                      <p className="mt-4 text-sm text-[#6A5255]">
                        {isHi ? 'सत्यापन हेतु कोई भुगतान उपलब्ध नहीं।' : 'No payment records yet.'}
                      </p>
                    ) : (
                      <div className="mt-4 overflow-x-auto">
                        <table className="w-full text-sm text-left">
                          <thead className="border-b border-[#E3D6C3] text-xs uppercase tracking-wider text-[#6A5255]">
                            <tr>
                              <th className="py-2.5 pr-4">ID</th>
                              <th className="py-2.5 pr-4">{isHi ? 'नाम' : 'Name'}</th>
                              <th className="py-2.5 pr-4">UTR / Ref</th>
                              <th className="py-2.5 pr-4">{isHi ? 'तिथि' : 'Date'}</th>
                              <th className="py-2.5 pr-4">{isHi ? 'स्क्रीनशॉट' : 'Proof'}</th>
                              <th className="py-2.5 pr-4">{isHi ? 'स्थिति' : 'Status'}</th>
                              <th className="py-2.5 text-right">{isHi ? 'सत्यापन' : 'Verify'}</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#F4EBDD]">
                            {registrations.map((r) => (
                              <tr key={r.registrationId} className="hover:bg-[#FFFDF7]">
                                <td className="py-3 pr-4 font-semibold tabular-nums whitespace-nowrap text-[#581C24]">{r.registrationId}</td>
                                <td className="py-3 pr-4 whitespace-nowrap">{r.fullName}</td>
                                <td className="py-3 pr-4 font-mono tabular-nums text-xs whitespace-nowrap">{r.utrNumber}</td>
                                <td className="py-3 pr-4 tabular-nums whitespace-nowrap">{r.paymentDate}</td>
                                <td className="py-3 pr-4 whitespace-nowrap">
                                  {r.paymentScreenshotUrl ? (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSelectedReg(r);
                                        setRemarksInput(r.adminRemarks || '');
                                      }}
                                      className="text-xs font-semibold text-[#581C24] underline cursor-pointer"
                                    >
                                      {isHi ? 'देखें' : 'View'}
                                    </button>
                                  ) : (
                                    <span className="text-xs text-[#6A5255]">—</span>
                                  )}
                                </td>
                                <td className="py-3 pr-4 whitespace-nowrap">
                                  <span className={`inline-block px-2.5 py-0.5 text-[11px] font-semibold rounded-full border ${getStatusBadgeClass(r.status)}`}>
                                    {getStatusText(r.status, isHi)}
                                  </span>
                                </td>
                                <td className="py-3 whitespace-nowrap text-right">
                                  <div className="inline-flex gap-2">
                                    <button
                                      type="button"
                                      disabled={updatingStatus}
                                      onClick={() => void handleStatusUpdate(r, 'confirmed', 'verified', r.adminRemarks)}
                                      className="px-2.5 py-1 bg-[#174A2B] text-white text-xs font-medium rounded cursor-pointer"
                                    >
                                      {isHi ? 'स्वीकृत' : 'Approve'}
                                    </button>
                                    <button
                                      type="button"
                                      disabled={updatingStatus}
                                      onClick={() => void handleStatusUpdate(r, 'rejected', 'rejected', r.adminRemarks)}
                                      className="px-2.5 py-1 bg-[#9B1C24] text-white text-xs font-medium rounded cursor-pointer"
                                    >
                                      {isHi ? 'अस्वीकृत' : 'Reject'}
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* GALLERY MANAGEMENT */}
              {tab === 'gallery' && (
                <div className="space-y-8 animate-gentle-fade">
                  <form
                    onSubmit={handleAddGalleryItem}
                    className="bg-white border border-[#E3D6C3] rounded-xl p-6 space-y-5 shadow-[0_4px_16px_rgba(53,16,23,0.03)]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <h2 className="font-display text-2xl font-bold text-[#351017]">
                        {isHi ? 'नई फोटो जोड़ें' : 'Upload New Gallery Photo'}
                      </h2>
                      <button
                        type="button"
                        onClick={() => void handleSeedSamples()}
                        disabled={savingGallery}
                        className="text-xs font-semibold text-[#581C24] underline cursor-pointer"
                      >
                        {isHi ? 'प्रारंभिक नमूना फोटो जोड़ें' : 'Load Sample Photos'}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <input
                        type="text"
                        required
                        value={gTitleHi}
                        onChange={(e) => setGTitleHi(e.target.value)}
                        placeholder={isHi ? 'शीर्षक (हिंदी) *' : 'Title (Hindi) *'}
                        className={inputClass}
                      />
                      <input
                        type="text"
                        value={gTitleEn}
                        onChange={(e) => setGTitleEn(e.target.value)}
                        placeholder={isHi ? 'शीर्षक (English)' : 'Title (English)'}
                        className={inputClass}
                      />
                      <input
                        type="text"
                        value={gCaptionHi}
                        onChange={(e) => setGCaptionHi(e.target.value)}
                        placeholder={isHi ? 'कैप्शन (हिंदी)' : 'Caption (Hindi)'}
                        className={inputClass}
                      />
                      <select
                        value={gCategory}
                        onChange={(e) => setGCategory(e.target.value as GalleryCategory)}
                        className={inputClass}
                      >
                        {GALLERY_CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
                          <option key={c.id} value={c.id}>
                            {isHi ? c.labelHi : c.labelEn}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-wrap items-center gap-4">
                      <label className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#581C24] text-[#581C24] hover:bg-[#F4EBDD] text-sm font-medium rounded-md cursor-pointer">
                        {uploadingGalleryImg ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Upload className="w-4 h-4" />
                        )}
                        {isHi ? 'फोटो चुनें' : 'Select Image'}
                        <input type="file" accept="image/*" onChange={handleGalleryImageUpload} className="sr-only" />
                      </label>
                      {gImageUrl && (
                        <img src={gImageUrl} alt="Preview" className="w-16 h-12 object-cover rounded border border-[#E3D6C3]" />
                      )}
                      <button
                        type="submit"
                        disabled={savingGallery || uploadingGalleryImg}
                        className="px-6 py-2.5 bg-[#581C24] hover:bg-[#351017] disabled:opacity-60 text-[#FFFDF7] text-sm font-semibold rounded-md cursor-pointer"
                      >
                        {isHi ? 'गैलरी में प्रकाशित करें' : 'Publish Photo'}
                      </button>
                    </div>
                  </form>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {gallery.map((item) => (
                      <div key={item.id} className="bg-white border border-[#E3D6C3] rounded-xl overflow-hidden shadow-[0_4px_16px_rgba(53,16,23,0.03)]">
                        <img src={item.imageUrl} alt={item.titleHi} className="w-full h-44 object-cover" />
                        <div className="p-4 space-y-2">
                          <p className="text-sm font-semibold text-[#261316] truncate">{isHi ? item.titleHi : item.titleEn}</p>
                          {editingGalleryId === item.id ? (
                            <div className="space-y-2">
                              <input
                                type="text"
                                value={editCaptionHi}
                                onChange={(e) => setEditCaptionHi(e.target.value)}
                                className="w-full px-2.5 py-1.5 border border-[#E3D6C3] rounded text-xs"
                                placeholder="कैप्शन (हिंदी)"
                              />
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => void handleSaveGalleryCaption(item)}
                                  className="px-3 py-1 bg-[#174A2B] text-white text-xs rounded cursor-pointer"
                                >
                                  {isHi ? 'सेव' : 'Save'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingGalleryId(null)}
                                  className="px-3 py-1 border border-[#E3D6C3] text-xs rounded cursor-pointer"
                                >
                                  {isHi ? 'रद्द' : 'Cancel'}
                                </button>
                              </div>
                            </div>
                          ) : (
                            <>
                              <p className="text-xs text-[#6A5255] line-clamp-2">{item.captionHi || '—'}</p>
                              <div className="flex items-center justify-between pt-2 border-t border-[#F4EBDD]">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingGalleryId(item.id);
                                    setEditCaptionHi(item.captionHi || '');
                                    setEditCaptionEn(item.captionEn || '');
                                  }}
                                  className="text-xs text-[#581C24] font-semibold cursor-pointer"
                                >
                                  {isHi ? 'कैप्शन बदलें' : 'Edit Caption'}
                                </button>
                                {!item.id.startsWith('sample-') && (
                                  <button
                                    type="button"
                                    onClick={() => void handleDeleteGalleryItem(item.id)}
                                    className="inline-flex items-center gap-1 text-xs text-[#9B1C24] cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    {isHi ? 'हटाएं' : 'Delete'}
                                  </button>
                                )}
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* WEBSITE SETTINGS */}
              {tab === 'settings' && (
                <form
                  onSubmit={handleSaveSiteSettings}
                  className="bg-white border border-[#E3D6C3] rounded-xl p-6 sm:p-8 space-y-6 shadow-[0_4px_16px_rgba(53,16,23,0.03)] animate-gentle-fade"
                >
                  <h2 className="font-display text-2xl font-bold text-[#351017]">
                    {isHi ? 'वेबसाइट सेटिंग्स एवं आंकड़े' : 'Website Settings & Statistics'}
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-sm font-medium mb-1">वेबसाइट का नाम (हिंदी)</label>
                      <input
                        type="text"
                        value={siteForm.siteNameHi}
                        onChange={(e) => setSiteForm((p) => ({ ...p, siteNameHi: e.target.value }))}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Website Name (English)</label>
                      <input
                        type="text"
                        value={siteForm.siteNameEn}
                        onChange={(e) => setSiteForm((p) => ({ ...p, siteNameEn: e.target.value }))}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">{isHi ? 'संपर्क नंबर' : 'Contact Phone'}</label>
                      <input
                        type="text"
                        value={siteForm.contactPhone}
                        onChange={(e) => setSiteForm((p) => ({ ...p, contactPhone: e.target.value }))}
                        className={`${inputClass} tabular-nums`}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">{isHi ? 'व्हाट्सएप नंबर' : 'WhatsApp Number'}</label>
                      <input
                        type="text"
                        value={siteForm.whatsappNumber}
                        onChange={(e) => setSiteForm((p) => ({ ...p, whatsappNumber: e.target.value }))}
                        className={`${inputClass} tabular-nums`}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">{isHi ? 'जीमेल / ईमेल' : 'Email'}</label>
                      <input
                        type="email"
                        value={siteForm.email}
                        onChange={(e) => setSiteForm((p) => ({ ...p, email: e.target.value }))}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">{isHi ? 'पंजीकरण शुल्क (₹)' : 'Registration Fee (₹)'}</label>
                      <input
                        type="number"
                        min={0}
                        max={50000}
                        value={siteForm.registrationFee}
                        onChange={(e) => setSiteForm((p) => ({ ...p, registrationFee: Number(e.target.value) }))}
                        className={`${inputClass} tabular-nums`}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">{isHi ? 'वार्षिक विवाह संकल्प संख्या' : 'Annual Goal Count'}</label>
                      <input
                        type="number"
                        value={siteForm.annualGoalCount}
                        onChange={(e) => setSiteForm((p) => ({ ...p, annualGoalCount: Number(e.target.value) }))}
                        className={`${inputClass} tabular-nums`}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">{isHi ? 'अब तक संपन्न विवाह संख्या' : 'Total Claimed Marriages'}</label>
                      <input
                        type="number"
                        value={siteForm.totalMarriedCount}
                        onChange={(e) => setSiteForm((p) => ({ ...p, totalMarriedCount: Number(e.target.value) }))}
                        className={`${inputClass} tabular-nums`}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="inline-flex items-center gap-2.5 cursor-pointer text-sm font-medium">
                        <input
                          type="checkbox"
                          checked={siteForm.statsVerified}
                          onChange={(e) => setSiteForm((p) => ({ ...p, statsVerified: e.target.checked }))}
                          className="w-4 h-4 accent-[#581C24]"
                        />
                        {isHi
                          ? 'संगठन द्वारा उपरोक्त आंकड़े सत्यापित कर दिए गए हैं (सत्यापित चिह्न दिखाएं)'
                          : 'Mark these statistics as verified by the organization'}
                      </label>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-sm font-medium mb-1">पता (हिंदी)</label>
                      <input
                        type="text"
                        value={siteForm.addressHi}
                        onChange={(e) => setSiteForm((p) => ({ ...p, addressHi: e.target.value }))}
                        className={inputClass}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-sm font-medium mb-1">Address (English)</label>
                      <input
                        type="text"
                        value={siteForm.addressEn}
                        onChange={(e) => setSiteForm((p) => ({ ...p, addressEn: e.target.value }))}
                        className={inputClass}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-sm font-medium mb-1">हमारे विषय में (About Us — हिंदी)</label>
                      <textarea
                        rows={4}
                        value={siteForm.aboutHi}
                        onChange={(e) => setSiteForm((p) => ({ ...p, aboutHi: e.target.value }))}
                        className={inputClass}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-sm font-medium mb-1">About Us (English)</label>
                      <textarea
                        rows={4}
                        value={siteForm.aboutEn}
                        onChange={(e) => setSiteForm((p) => ({ ...p, aboutEn: e.target.value }))}
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-2">{isHi ? 'लोगो (Logo)' : 'Trust Logo'}</label>
                      <label className="inline-flex items-center gap-2 px-4 py-2 border border-[#581C24] text-[#581C24] hover:bg-[#F4EBDD] text-xs font-medium rounded-md cursor-pointer">
                        {uploadingLogo ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                        {isHi ? 'लोगो अपलोड करें' : 'Upload Logo'}
                        <input
                          type="file"
                          accept="image/*"
                          className="sr-only"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            setUploadingLogo(true);
                            try {
                              const url = await uploadOrEncodeImage(f, 'branding', {
                                maxWidth: 256,
                                maxHeight: 256,
                                quality: 0.85,
                                maxDataUrlLength: 120000,
                              });
                              setSiteForm((p) => ({ ...p, logoUrl: url }));
                            } finally {
                              setUploadingLogo(false);
                            }
                          }}
                        />
                      </label>
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2">{isHi ? 'होमपेज बैनर इमेज' : 'Homepage Banner'}</label>
                      <label className="inline-flex items-center gap-2 px-4 py-2 border border-[#581C24] text-[#581C24] hover:bg-[#F4EBDD] text-xs font-medium rounded-md cursor-pointer">
                        {uploadingBanner ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                        {isHi ? 'बैनर अपलोड करें' : 'Upload Banner'}
                        <input
                          type="file"
                          accept="image/*"
                          className="sr-only"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            setUploadingBanner(true);
                            try {
                              const url = await uploadOrEncodeImage(f, 'branding', {
                                maxWidth: 1280,
                                maxHeight: 720,
                                quality: 0.78,
                                maxDataUrlLength: 320000,
                              });
                              setSiteForm((p) => ({ ...p, bannerImageUrl: url }));
                            } finally {
                              setUploadingBanner(false);
                            }
                          }}
                        />
                      </label>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={savingSite || uploadingLogo || uploadingBanner}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-[#581C24] hover:bg-[#351017] disabled:opacity-60 text-[#FFFDF7] text-sm font-semibold rounded-md cursor-pointer"
                  >
                    {savingSite ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4 text-[#D6B36A]" />}
                    {isHi ? 'सेटिंग्स सुरक्षित करें' : 'Save Website Settings'}
                  </button>
                </form>
              )}

              {/* LIVE CHAT */}
              {tab === 'livechat' && (
                <AdminLiveChatPanel
                  chats={chats}
                  soundMuted={chatSoundMuted}
                  onToggleSound={() => setChatSoundMuted((p) => !p)}
                />
              )}

              {/* CHAT SETTINGS */}
              {tab === 'chatsettings' && (
                <AdminChatSettingsPanel
                  chatSettings={chatSettings}
                  onSaved={(next) => setChatSettings(next)}
                />
              )}

              {/* CONTACT MESSAGES */}
              {tab === 'messages' && (
                <div className="space-y-4 animate-gentle-fade">
                  {messages.length === 0 ? (
                    <div className="bg-white border border-[#E3D6C3] rounded-xl p-12 text-center text-sm text-[#6A5255]">
                      {isHi ? 'अभी कोई संपर्क संदेश प्राप्त नहीं हुआ है।' : 'No contact inquiries yet.'}
                    </div>
                  ) : (
                    messages.map((m) => (
                      <div
                        key={m.id}
                        className="bg-white border border-[#E3D6C3] rounded-xl p-6 space-y-2 shadow-[0_4px_16px_rgba(53,16,23,0.03)]"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="font-semibold text-[#351017]">{m.subject}</p>
                            <p className="text-xs text-[#6A5255] tabular-nums mt-0.5">
                              {m.name} · {m.mobile} {m.email ? `· ${m.email}` : ''}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleDeleteMessage(m.id)}
                            className="inline-flex items-center gap-1 text-xs text-[#9B1C24] hover:underline cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            {isHi ? 'हटाएं' : 'Delete'}
                          </button>
                        </div>
                        <p className="text-sm text-[#3B2125] leading-relaxed">{m.message}</p>
                      </div>
                    ))
                  )}
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* Registration Details & Verification Modal */}
      {selectedReg && (
        <div
          className="fixed inset-0 z-50 bg-[#1C070B]/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedReg(null)}
        >
          <div
            className="bg-[#FFFDF7] border border-[#D6B36A]/60 rounded-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#E3D6C3] pb-4">
              <div>
                <p className="text-xs text-[#B89346] font-semibold tabular-nums tracking-wide">
                  {selectedReg.registrationId}
                </p>
                <h2 className="font-display text-2xl font-bold text-[#351017]">
                  {selectedReg.fullName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReg(null)}
                className="p-1.5 rounded-md hover:bg-[#F4EBDD] text-[#351017] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 text-sm">
              <div className="sm:col-span-4 space-y-4">
                <img
                  src={selectedReg.photoUrl}
                  alt={selectedReg.fullName}
                  className="w-full max-w-[160px] h-44 object-cover rounded-lg border border-[#E3D6C3]"
                />
                {selectedReg.paymentScreenshotUrl && (
                  <div>
                    <p className="text-xs font-semibold text-[#6A5255] mb-1">
                      {isHi ? 'भुगतान स्क्रीनशॉट' : 'Payment Screenshot'}
                    </p>
                    <img
                      src={selectedReg.paymentScreenshotUrl}
                      alt="Payment proof"
                      className="w-full max-w-[160px] rounded-lg border border-[#E3D6C3]"
                    />
                  </div>
                )}
              </div>

              <div className="sm:col-span-8 space-y-2 text-[#261316]">
                <p><span className="text-[#6A5255]">श्रेणी:</span> <strong>{selectedReg.role === 'groom' ? 'वर (Groom)' : 'वधू (Bride)'}</strong></p>
                <p><span className="text-[#6A5255]">पिता का नाम:</span> {selectedReg.fatherName}</p>
                <p><span className="text-[#6A5255]">जन्म तिथि / आयु:</span> <span className="tabular-nums">{selectedReg.dob} ({selectedReg.age} वर्ष)</span></p>
                <p><span className="text-[#6A5255]">मोबाइल / व्हाट्सएप:</span> <span className="tabular-nums">{selectedReg.mobile} / {selectedReg.whatsapp}</span></p>
                <p><span className="text-[#6A5255]">ईमेल:</span> {selectedReg.email}</p>
                <p><span className="text-[#6A5255]">पता:</span> {selectedReg.address}, {selectedReg.villageCity}, {selectedReg.tehsil}, {selectedReg.district}, {selectedReg.state}</p>
                {selectedReg.aadhaarRef && (
                  <p><span className="text-[#6A5255]">आधार/पहचान संदर्भ:</span> <span className="tabular-nums">{selectedReg.aadhaarRef}</span></p>
                )}
                <div className="pt-3 border-t border-[#E3D6C3] space-y-1.5">
                  <p><span className="text-[#6A5255]">शुल्क:</span> <strong className="tabular-nums">₹{selectedReg.amount}</strong></p>
                  <p><span className="text-[#6A5255]">UTR / Ref Number:</span> <strong className="font-mono tabular-nums">{selectedReg.utrNumber}</strong></p>
                  <p><span className="text-[#6A5255]">भुगतान तिथि:</span> <span className="tabular-nums">{selectedReg.paymentDate}</span></p>
                  <p><span className="text-[#6A5255]">वर्तमान स्थिति:</span> <strong className="text-[#581C24]">{getStatusText(selectedReg.status, isHi)}</strong></p>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[#E3D6C3] space-y-3">
              <label className="block text-xs font-medium text-[#6A5255]">
                {isHi
                  ? 'प्रशासनिक टिप्पणी (आवेदक को स्थिति पृष्ठ पर दिखेगी)'
                  : 'Admin Remarks (Visible to applicant on status page)'}
              </label>
              <input
                type="text"
                value={remarksInput}
                onChange={(e) => setRemarksInput(e.target.value)}
                placeholder={
                  isHi
                    ? 'उदा. भुगतान बैंक स्टेटमेंट से सत्यापित'
                    : 'e.g. Payment verified against bank statement'
                }
                className="w-full px-3.5 py-2.5 bg-white border border-[#E3D6C3] rounded-md text-sm focus:outline-none focus:border-[#581C24]"
              />
              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  disabled={updatingStatus}
                  onClick={() => void handleStatusUpdate(selectedReg, 'payment_verified', 'verified', remarksInput)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#B89346] text-[#351017] text-xs font-semibold rounded-md cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {isHi ? 'भुगतान सत्यापित करें' : 'Mark Payment Verified'}
                </button>
                <button
                  type="button"
                  disabled={updatingStatus}
                  onClick={() => void handleStatusUpdate(selectedReg, 'confirmed', 'verified', remarksInput)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#174A2B] text-white text-xs font-semibold rounded-md cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {isHi ? 'पंजीकरण कन्फर्म करें' : 'Approve & Confirm'}
                </button>
                <button
                  type="button"
                  disabled={updatingStatus}
                  onClick={() => void handleStatusUpdate(selectedReg, 'rejected', 'rejected', remarksInput)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#9B1C24] text-white text-xs font-semibold rounded-md cursor-pointer"
                >
                  <XCircle className="w-4 h-4" />
                  {isHi ? 'अस्वीकृत करें' : 'Reject Application'}
                </button>
                <button
                  type="button"
                  disabled={pdfDownloading}
                  onClick={() => void handleDownloadSelectedPdf()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#581C24] text-[#581C24] text-xs font-semibold rounded-md cursor-pointer"
                >
                  {pdfDownloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                  {isHi ? 'PDF डाउनलोड करें' : 'Download PDF'}
                </button>
              </div>
            </div>

            <div className="fixed -left-[9999px] top-0 w-[794px]">
              <div ref={modalPdfRef}>
                <FullRegistrationFormSheet record={selectedReg} settings={settings} />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
