import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  doc,
  collection,
  onSnapshot,
  setDoc,
  updateDoc,
  writeBatch,
  query,
  orderBy,
  limit,
  serverTimestamp,
} from 'firebase/firestore';
import {
  MessageCircle,
  X,
  Send,
  Loader2,
  Check,
  CheckCheck,
  Volume2,
  VolumeX,
  RotateCcw,
} from 'lucide-react';
import { db, isFirebaseConfigured } from '../firebase';
import { useApp } from '../context/AppContext';
import { isValidMobile, normalizeMobile } from '../utils/validation';
import {
  DEFAULT_CHAT_SETTINGS,
  generateChatCredentials,
  loadStoredChatSession,
  saveStoredChatSession,
  clearStoredChatSession,
  formatChatTime,
  playNotificationChime,
  type StoredChatSession,
} from '../utils/chat';
import type { ChatMessageRecord, ChatRecord, ChatSettings } from '../types';

export const LiveChatWidget: React.FC = () => {
  const { lang, showToast } = useApp();
  const isHi = lang === 'hi';

  const [open, setOpen] = useState(false);
  const [chatSettings, setChatSettings] = useState<ChatSettings>(DEFAULT_CHAT_SETTINGS);
  const [session, setSession] = useState<StoredChatSession | null>(() => loadStoredChatSession());
  const [chatDoc, setChatDoc] = useState<ChatRecord | null>(null);
  const [messages, setMessages] = useState<ChatMessageRecord[]>([]);

  const [visitorName, setVisitorName] = useState('');
  const [visitorMobile, setVisitorMobile] = useState('');
  const [subject, setSubject] = useState('');
  const [formError, setFormError] = useState('');
  const [starting, setStarting] = useState(false);

  const [messageText, setMessageText] = useState('');
  const [sending, setSending] = useState(false);
  const [soundMuted, setSoundMuted] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimerRef = useRef<number | null>(null);
  const isTypingSentRef = useRef(false);
  const prevAdminMsgCountRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isFirebaseConfigured || !db) return;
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

  useEffect(() => {
    if (!session || !isFirebaseConfigured || !db) return;
    const chatRef = doc(db, 'chats', session.docId);
    const unsub = onSnapshot(
      chatRef,
      (snap) => {
        if (snap.exists()) {
          setChatDoc({
            docId: snap.id,
            ...(snap.data() as Omit<ChatRecord, 'docId'>),
          });
        } else {
          clearStoredChatSession();
          setSession(null);
          setChatDoc(null);
          setMessages([]);
        }
      },
      () => {}
    );
    return () => unsub();
  }, [session]);

  useEffect(() => {
    if (!session || !isFirebaseConfigured || !db) return;
    const q = query(
      collection(db, 'chats', session.docId, 'messages'),
      orderBy('createdAt', 'asc'),
      limit(100)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: ChatMessageRecord[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ChatMessageRecord, 'id'>),
        }));
        setMessages(list);

        const adminMsgCount = list.filter((m) => m.senderType === 'admin').length;
        if (
          prevAdminMsgCountRef.current !== null &&
          adminMsgCount > prevAdminMsgCountRef.current &&
          chatSettings.soundEnabled &&
          !soundMuted
        ) {
          playNotificationChime();
        }
        prevAdminMsgCountRef.current = adminMsgCount;
      },
      () => {}
    );
    return () => unsub();
  }, [session, chatSettings.soundEnabled, soundMuted]);

  useEffect(() => {
    if (!open || !session || !isFirebaseConfigured || !db) return;
    const unreadAdminMsgs = messages.filter(
      (m) => m.senderType === 'admin' && !m.readByVisitor
    );
    if (unreadAdminMsgs.length === 0 && (!chatDoc || chatDoc.visitorUnreadCount === 0)) {
      return;
    }

    const markRead = async () => {
      try {
        const batch = writeBatch(db);
        unreadAdminMsgs.forEach((m) => {
          batch.update(doc(db, 'chats', session.docId, 'messages', m.id), {
            readByVisitor: true,
          });
        });
        if (chatDoc && chatDoc.visitorUnreadCount > 0) {
          batch.update(doc(db, 'chats', session.docId), {
            visitorUnreadCount: 0,
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
      } catch {
        // Non-fatal
      }
    };
    void markRead();
  }, [open, session, messages, chatDoc]);

  useEffect(() => {
    if (open) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open, chatDoc?.adminTyping]);

  const setVisitorTypingSafe = useCallback(
    async (isTyping: boolean) => {
      if (!session || !isFirebaseConfigured || !db || !chatDoc || chatDoc.status !== 'open') return;
      if (isTypingSentRef.current === isTyping) return;
      isTypingSentRef.current = isTyping;
      try {
        await updateDoc(doc(db, 'chats', session.docId), {
          visitorTyping: isTyping,
          updatedAt: serverTimestamp(),
        });
      } catch {
        isTypingSentRef.current = false;
      }
    },
    [session, chatDoc]
  );

  const handleTypingChange = (val: string) => {
    setMessageText(val);
    if (!session || !chatDoc || chatDoc.status !== 'open') return;

    if (val.trim().length > 0) {
      void setVisitorTypingSafe(true);
      if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
      typingTimerRef.current = window.setTimeout(() => {
        void setVisitorTypingSafe(false);
      }, 2800);
    } else {
      if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
      void setVisitorTypingSafe(false);
    }
  };

  useEffect(() => {
    return () => {
      if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
    };
  }, []);

  const handleStartChat = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const cleanName = visitorName.trim();
    const cleanMobile = normalizeMobile(visitorMobile);

    if (cleanName.length < 2) {
      setFormError(isHi ? 'कृपया अपना पूरा नाम लिखें।' : 'Please enter your name.');
      return;
    }
    if (!isValidMobile(cleanMobile)) {
      setFormError(
        isHi
          ? 'कृपया 10 अंकों का सही मोबाइल नंबर दर्ज करें।'
          : 'Please enter a valid 10-digit mobile number.'
      );
      return;
    }

    if (!isFirebaseConfigured || !db) {
      showToast(
        isHi
          ? 'डेमो मोड: लाइव चैट के लिए Firebase कनेक्शन आवश्यक है।'
          : 'Demo mode: live chat requires Firebase configuration.',
        'error'
      );
      return;
    }

    setStarting(true);
    try {
      const { chatId, docId } = generateChatCredentials();
      const newChatData: Record<string, unknown> = {
        chatId,
        visitorName: cleanName.slice(0, 100),
        visitorMobile: cleanMobile,
        status: 'open',
        lastMessageText: '',
        lastSenderType: 'none',
        lastMessageAt: serverTimestamp(),
        adminUnreadCount: 0,
        visitorUnreadCount: 0,
        visitorTyping: false,
        adminTyping: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (subject.trim()) {
        newChatData.subject = subject.trim().slice(0, 150);
      }

      await setDoc(doc(db, 'chats', docId), newChatData);

      const newSession: StoredChatSession = {
        docId,
        chatId,
        visitorName: cleanName.slice(0, 100),
        visitorMobile: cleanMobile,
        ...(subject.trim() ? { subject: subject.trim().slice(0, 150) } : {}),
      };
      saveStoredChatSession(newSession);
      prevAdminMsgCountRef.current = 0;
      setSession(newSession);
      setVisitorName('');
      setVisitorMobile('');
      setSubject('');
    } catch {
      setFormError(
        isHi
          ? 'चैट शुरू करने में समस्या आई। कृपया पुनः प्रयास करें।'
          : 'Could not start chat. Please try again.'
      );
    } finally {
      setStarting(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || !chatDoc || sending) return;
    if (chatDoc.status !== 'open') return;

    const cleanText = messageText.trim().slice(0, 1500);
    if (!cleanText) return;

    if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
    isTypingSentRef.current = false;

    setSending(true);
    setMessageText('');
    try {
      const msgId = `m-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const batch = writeBatch(db);
      batch.set(doc(db, 'chats', session.docId, 'messages', msgId), {
        chatId: session.chatId,
        text: cleanText,
        senderType: 'visitor',
        readByVisitor: true,
        readByAdmin: false,
        createdAt: serverTimestamp(),
      });
      batch.update(doc(db, 'chats', session.docId), {
        lastMessageText: cleanText.slice(0, 500),
        lastSenderType: 'visitor',
        lastMessageAt: serverTimestamp(),
        adminUnreadCount: (chatDoc.adminUnreadCount || 0) + 1,
        visitorTyping: false,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } catch {
      setMessageText(cleanText);
      showToast(
        isHi ? 'संदेश भेजने में त्रुटि हुई।' : 'Failed to send message.',
        'error'
      );
    } finally {
      setSending(false);
    }
  };

  const handleStartNewConversation = () => {
    clearStoredChatSession();
    setSession(null);
    setChatDoc(null);
    setMessages([]);
    prevAdminMsgCountRef.current = null;
    setFormError('');
    setMessageText('');
  };

  if (!chatSettings.enabled) {
    return null;
  }

  const unreadCount = chatDoc?.visitorUnreadCount ?? 0;
  const welcomeText = isHi ? chatSettings.welcomeMessageHi : chatSettings.welcomeMessageEn;
  const offlineText = isHi ? chatSettings.offlineMessageHi : chatSettings.offlineMessageEn;
  const isClosed = chatDoc ? chatDoc.status !== 'open' : false;

  return (
    <div className="no-print fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40">
      {/* Luxury Chat Window */}
      {open && (
        <div
          className="fixed inset-x-3 bottom-20 sm:inset-auto sm:bottom-18 sm:right-0 sm:w-[395px] h-[min(78vh,570px)] bg-[#FFFDF7] border border-[#D6B36A]/70 rounded-2xl shadow-[0_20px_60px_rgba(53,16,23,0.28)] flex flex-col overflow-hidden animate-gentle-fade"
          role="dialog"
          aria-label="Live सहायता"
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-[#351017] to-[#581C24] text-[#FFFDF7] px-4 py-3.5 border-b border-[#D6B36A]/40 flex items-center justify-between gap-3 shrink-0">
            <div className="min-w-0">
              <span className="font-display text-base font-bold truncate block">
                {isHi ? 'श्री काली नदी धाम सहायता' : 'Kali Nadi Dhaam Support'}
              </span>
              <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#F4EBDD]/85">
                <span
                  className={`inline-block w-2 h-2 rounded-full ${
                    chatSettings.isOnline ? 'bg-emerald-400' : 'bg-[#D6B36A]'
                  }`}
                />
                <span>
                  {chatSettings.isOnline
                    ? isHi ? 'प्रशासन ऑनलाइन है' : 'Admin Online'
                    : isHi ? 'ऑफलाइन — संदेश छोड़ें' : 'Offline — Leave a message'}
                </span>
                {session && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums text-[#D6B36A]">{session.chatId}</span>
                  </>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setSoundMuted((p) => !p)}
                className="w-8 h-8 rounded-full hover:bg-white/10 text-[#D6B36A] flex items-center justify-center transition-colors cursor-pointer"
                title={soundMuted ? 'Unmute sound' : 'Mute sound'}
                aria-label={soundMuted ? 'Unmute sound' : 'Mute sound'}
              >
                {soundMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-white/10 text-[#FFFDF7] flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Close chat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Offline Notice */}
          {!chatSettings.isOnline && (
            <div className="bg-[#F4EBDD] border-b border-[#D6B36A]/50 px-3.5 py-2 text-[11.5px] text-[#351017] leading-snug shrink-0">
              {offlineText}
            </div>
          )}

          {/* Body: Intake Form OR Conversation */}
          {!session ? (
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 bg-[#FFFDF7]">
              <div className="bg-[#F4EBDD]/65 border border-[#D6B36A]/45 rounded-xl p-4 text-sm text-[#261316] whitespace-pre-line leading-relaxed">
                {welcomeText}
              </div>

              <form onSubmit={handleStartChat} className="mt-4 space-y-3.5">
                <div>
                  <label htmlFor="chat-v-name" className="block text-xs font-semibold text-[#351017] mb-1">
                    {isHi ? 'आपका नाम (Visitor Name) *' : 'Visitor Name *'}
                  </label>
                  <input
                    id="chat-v-name"
                    type="text"
                    required
                    value={visitorName}
                    onChange={(e) => setVisitorName(e.target.value)}
                    placeholder={isHi ? 'अपना पूरा नाम लिखें' : 'Enter your full name'}
                    className="w-full px-3 py-2.5 bg-white border border-[#E3D6C3] rounded-lg text-sm focus:outline-none focus:border-[#581C24]"
                  />
                </div>

                <div>
                  <label htmlFor="chat-v-mobile" className="block text-xs font-semibold text-[#351017] mb-1">
                    {isHi ? 'मोबाइल नंबर (Mobile Number) *' : 'Mobile Number *'}
                  </label>
                  <input
                    id="chat-v-mobile"
                    type="tel"
                    inputMode="numeric"
                    required
                    value={visitorMobile}
                    onChange={(e) =>
                      setVisitorMobile(e.target.value.replace(/\D/g, '').slice(0, 10))
                    }
                    placeholder="98XXXXXXXX"
                    className="w-full px-3 py-2.5 bg-white border border-[#E3D6C3] rounded-lg text-sm tabular-nums focus:outline-none focus:border-[#581C24]"
                  />
                </div>

                <div>
                  <label htmlFor="chat-v-subject" className="block text-xs font-semibold text-[#351017] mb-1">
                    {isHi ? 'विषय (वैकल्पिक / Optional)' : 'Subject (Optional)'}
                  </label>
                  <input
                    id="chat-v-subject"
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder={isHi ? 'उदा. कन्या विवाह पंजीकरण जानकारी' : 'e.g. Registration inquiry'}
                    className="w-full px-3 py-2.5 bg-white border border-[#E3D6C3] rounded-lg text-sm focus:outline-none focus:border-[#581C24]"
                  />
                </div>

                {formError && (
                  <p className="text-xs text-[#9B1C24]" role="alert">
                    {formError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={starting}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 bg-[#581C24] hover:bg-[#351017] disabled:opacity-60 text-[#FFFDF7] border border-[#D6B36A]/40 text-sm font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  {starting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {isHi ? 'चैट शुरू करें' : 'Start Chat'}
                </button>
              </form>
            </div>
          ) : (
            <>
              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F4EBDD]/35">
                <div className="flex justify-start">
                  <div className="max-w-[85%] bg-white border border-[#E3D6C3] rounded-2xl rounded-tl-sm px-3.5 py-2.5 text-xs sm:text-sm text-[#261316] whitespace-pre-line leading-relaxed">
                    {welcomeText}
                  </div>
                </div>

                {messages.map((msg) => {
                  const isVisitor = msg.senderType === 'visitor';
                  return (
                    <div
                      key={msg.id}
                      className={`flex ${isVisitor ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[82%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed break-words ${
                          isVisitor
                            ? 'bg-[#581C24] text-[#FFFDF7] rounded-br-sm'
                            : 'bg-white border border-[#E3D6C3] text-[#261316] rounded-bl-sm'
                        }`}
                      >
                        <p className="whitespace-pre-wrap">{msg.text}</p>
                        <div
                          className={`mt-1 flex items-center justify-end gap-1 text-[10px] tabular-nums ${
                            isVisitor ? 'text-[#F4EBDD]/75' : 'text-[#6A5255]'
                          }`}
                        >
                          <span>{formatChatTime(msg.createdAt)}</span>
                          {isVisitor &&
                            (msg.readByAdmin ? (
                              <CheckCheck className="w-3.5 h-3.5 text-[#D6B36A]" />
                            ) : (
                              <Check className="w-3 h-3 opacity-80" />
                            ))}
                        </div>
                      </div>
                    </div>
                  );
                })}

                {chatDoc?.adminTyping && (
                  <div className="flex justify-start">
                    <div className="bg-white border border-[#E3D6C3] rounded-2xl rounded-bl-sm px-3.5 py-2 text-xs text-[#6A5255] italic">
                      {isHi ? 'प्रशासन उत्तर लिख रहा है...' : 'Support is typing...'}
                    </div>
                  </div>
                )}

                {isClosed && (
                  <div className="mt-4 p-3.5 bg-[#F4EBDD] border border-[#D6B36A] rounded-xl text-center space-y-2">
                    <p className="text-xs font-medium text-[#351017]">
                      {chatDoc?.status === 'resolved'
                        ? isHi
                          ? 'यह बातचीत प्रशासन द्वारा हल (Resolved) के रूप में चिह्नित की गई है।'
                          : 'This conversation has been marked as resolved.'
                        : isHi
                        ? 'यह बातचीत बंद (Closed) कर दी गई है।'
                        : 'This conversation has been closed.'}
                    </p>
                    <button
                      type="button"
                      onClick={handleStartNewConversation}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#581C24] text-[#FFFDF7] text-xs font-semibold rounded-md cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      {isHi ? 'नई चैट शुरू करें' : 'Start New Chat'}
                    </button>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {!isClosed && (
                <form
                  onSubmit={handleSendMessage}
                  className="p-3 bg-[#FFFDF7] border-t border-[#E3D6C3] flex items-end gap-2 shrink-0"
                >
                  <textarea
                    rows={1}
                    value={messageText}
                    onChange={(e) => handleTypingChange(e.target.value)}
                    onBlur={() => void setVisitorTypingSafe(false)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        void handleSendMessage(e);
                      }
                    }}
                    placeholder={isHi ? 'अपना संदेश लिखें...' : 'Type your message...'}
                    className="flex-1 max-h-24 resize-none px-3.5 py-2.5 bg-white border border-[#E3D6C3] rounded-xl text-sm focus:outline-none focus:border-[#581C24]"
                  />
                  <button
                    type="submit"
                    disabled={sending || !messageText.trim()}
                    className="w-10 h-10 rounded-xl bg-[#581C24] hover:bg-[#351017] disabled:opacity-45 text-[#D6B36A] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                    aria-label="Send message"
                  >
                    {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      )}

      {/* Circular Royal Maroon & Champagne Gold Floating Live Chat Button */}
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-[#4B101B] hover:bg-[#360911] text-[#D6B36A] border-2 border-[#D6B36A] shadow-[0_12px_30px_rgba(54,9,17,0.42)] flex items-center justify-center transition-all duration-200 hover:scale-[1.06] active:scale-95 cursor-pointer"
        aria-label={isHi ? 'Live सहायता चैट खोलें' : 'Open Live Chat'}
        title="Live सहायता"
        aria-expanded={open}
      >
        {open ? (
          <X className="w-6 h-6 text-[#D6B36A]" />
        ) : (
          <MessageCircle className="w-6 h-6 sm:w-7 sm:h-7 text-[#D6B36A]" strokeWidth={1.8} />
        )}
        {!open && unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1.5 rounded-full bg-[#D6B36A] text-[#4B101B] border border-[#4B101B] text-[11px] font-bold flex items-center justify-center tabular-nums">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>
    </div>
  );
};
