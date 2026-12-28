import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  doc,
  collection,
  getDocs,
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
  Search,
  Send,
  Check,
  CheckCheck,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Trash2,
  Loader2,
  Volume2,
  VolumeX,
  ArrowLeft,
  Save,
  MessageCircle,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useApp } from '../context/AppContext';
import {
  DEFAULT_CHAT_SETTINGS,
  formatChatListTime,
  formatChatTime,
} from '../utils/chat';
import type { ChatMessageRecord, ChatRecord, ChatSettings, ChatStatus } from '../types';

interface LiveChatPanelProps {
  chats: ChatRecord[];
  soundMuted: boolean;
  onToggleSound: () => void;
}

function chatStatusLabel(status: ChatStatus, isHi: boolean): string {
  switch (status) {
    case 'resolved':
      return isHi ? 'हल (Resolved)' : 'Resolved';
    case 'closed':
      return isHi ? 'बंद (Closed)' : 'Closed';
    default:
      return isHi ? 'सक्रिय (Open)' : 'Open';
  }
}

export const AdminLiveChatPanel: React.FC<LiveChatPanelProps> = ({
  chats,
  soundMuted,
  onToggleSound,
}) => {
  const { lang, showToast } = useApp();
  const isHi = lang === 'hi';

  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessageRecord[]>([]);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ChatStatus>('all');
  const [busyAction, setBusyAction] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimerRef = useRef<number | null>(null);
  const isAdminTypingSentRef = useRef(false);

  const selectedChat = chats.find((c) => c.docId === selectedDocId) || null;

  const filteredChats = chats.filter((c) => {
    if (statusFilter !== 'all' && c.status !== statusFilter) return false;
    if (searchTerm.trim()) {
      const q = searchTerm.trim().toLowerCase();
      return (
        c.visitorName.toLowerCase().includes(q) ||
        c.visitorMobile.includes(q) ||
        c.chatId.toLowerCase().includes(q) ||
        (c.subject || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  useEffect(() => {
    if (!selectedDocId) {
      setMessages([]);
      return;
    }
    const q = query(
      collection(db, 'chats', selectedDocId, 'messages'),
      orderBy('createdAt', 'asc'),
      limit(150)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setMessages(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ChatMessageRecord, 'id'>),
          }))
        );
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, `chats/${selectedDocId}/messages`);
      }
    );
    return () => unsub();
  }, [selectedDocId]);

  useEffect(() => {
    if (!selectedChat) return;
    const unreadVisitorMsgs = messages.filter(
      (m) => m.senderType === 'visitor' && !m.readByAdmin
    );
    if (unreadVisitorMsgs.length === 0 && selectedChat.adminUnreadCount === 0) return;

    const markRead = async () => {
      try {
        const batch = writeBatch(db);
        unreadVisitorMsgs.forEach((m) => {
          batch.update(doc(db, 'chats', selectedChat.docId, 'messages', m.id), {
            readByAdmin: true,
          });
        });
        if (selectedChat.adminUnreadCount > 0) {
          batch.update(doc(db, 'chats', selectedChat.docId), {
            adminUnreadCount: 0,
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
      } catch {
        // Non-fatal
      }
    };
    void markRead();
  }, [selectedChat, messages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, selectedChat?.visitorTyping]);

  const setAdminTypingSafe = useCallback(
    async (isTyping: boolean) => {
      if (!selectedChat) return;
      if (isAdminTypingSentRef.current === isTyping) return;
      isAdminTypingSentRef.current = isTyping;
      try {
        await updateDoc(doc(db, 'chats', selectedChat.docId), {
          adminTyping: isTyping,
          updatedAt: serverTimestamp(),
        });
      } catch {
        isAdminTypingSentRef.current = false;
      }
    },
    [selectedChat]
  );

  const handleReplyChange = (val: string) => {
    setReplyText(val);
    if (!selectedChat) return;
    if (val.trim().length > 0) {
      void setAdminTypingSafe(true);
      if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
      typingTimerRef.current = window.setTimeout(() => {
        void setAdminTypingSafe(false);
      }, 2800);
    } else {
      if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
      void setAdminTypingSafe(false);
    }
  };

  useEffect(() => {
    return () => {
      if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
    };
  }, []);

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedChat || sending) return;
    const cleanText = replyText.trim().slice(0, 1500);
    if (!cleanText) return;

    if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
    isAdminTypingSentRef.current = false;

    setSending(true);
    setReplyText('');
    try {
      const msgId = `m-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const batch = writeBatch(db);
      batch.set(doc(db, 'chats', selectedChat.docId, 'messages', msgId), {
        chatId: selectedChat.chatId,
        text: cleanText,
        senderType: 'admin',
        readByAdmin: true,
        readByVisitor: false,
        createdAt: serverTimestamp(),
      });
      batch.update(doc(db, 'chats', selectedChat.docId), {
        lastMessageText: cleanText.slice(0, 500),
        lastSenderType: 'admin',
        lastMessageAt: serverTimestamp(),
        visitorUnreadCount: (selectedChat.visitorUnreadCount || 0) + 1,
        adminTyping: false,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } catch (error) {
      setReplyText(cleanText);
      handleFirestoreError(error, OperationType.WRITE, `chats/${selectedChat.docId}/messages`);
      showToast(isHi ? 'उत्तर भेजने में समस्या आई।' : 'Failed to send reply.', 'error');
    } finally {
      setSending(false);
    }
  };

  const handleChangeChatStatus = async (status: ChatStatus) => {
    if (!selectedChat) return;
    setBusyAction(true);
    try {
      await updateDoc(doc(db, 'chats', selectedChat.docId), {
        status,
        adminTyping: false,
        updatedAt: serverTimestamp(),
      });
      showToast(
        isHi ? `स्थिति अपडेट हुई: ${chatStatusLabel(status, true)}` : `Chat marked ${status}.`,
        'success'
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `chats/${selectedChat.docId}`);
    } finally {
      setBusyAction(false);
    }
  };

  const handleDeleteChat = async (chat: ChatRecord) => {
    setBusyAction(true);
    try {
      const msgsSnap = await getDocs(
        query(collection(db, 'chats', chat.docId, 'messages'), limit(300))
      );
      const batch = writeBatch(db);
      msgsSnap.docs.forEach((d) => batch.delete(d.ref));
      batch.delete(doc(db, 'chats', chat.docId));
      await batch.commit();
      if (selectedDocId === chat.docId) {
        setSelectedDocId(null);
      }
      showToast(isHi ? 'चैट हटाई गई।' : 'Conversation deleted.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `chats/${chat.docId}`);
    } finally {
      setBusyAction(false);
    }
  };

  return (
    <div className="bg-white border border-[#E3D6C3] rounded-xl overflow-hidden shadow-[0_6px_24px_rgba(53,16,23,0.04)] animate-gentle-fade">
      <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[600px] lg:h-[680px]">
        {/* Conversations Inbox */}
        <div
          className={`lg:col-span-4 border-r border-[#E3D6C3] flex flex-col ${
            selectedChat ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="p-4 border-b border-[#E3D6C3] bg-[#FFFDF7] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-[#351017]">
                {isHi ? 'लाइव चैट इनबॉक्स' : 'Live Chat Inbox'}
              </h2>
              <button
                type="button"
                onClick={onToggleSound}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs border border-[#E3D6C3] rounded-md bg-white text-[#351017] hover:border-[#D6B36A] cursor-pointer"
                title={soundMuted ? 'Unmute notifications' : 'Mute notifications'}
              >
                {soundMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-[#581C24]" />}
                <span>{soundMuted ? (isHi ? 'म्यूट' : 'Muted') : (isHi ? 'साउंड' : 'Sound')}</span>
              </button>
            </div>
            <div className="relative">
              <Search className="w-4 h-4 text-[#B89346] absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={isHi ? 'नाम या मोबाइल से खोजें...' : 'Search name or mobile...'}
                className="w-full pl-9 pr-3 py-2 bg-white border border-[#E3D6C3] rounded-md text-xs focus:outline-none focus:border-[#581C24]"
              />
            </div>
            <div className="flex gap-1.5 overflow-x-auto">
              {(['all', 'open', 'resolved', 'closed'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1 rounded text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    statusFilter === st
                      ? 'bg-[#581C24] text-[#FFFDF7]'
                      : 'bg-white border border-[#E3D6C3] text-[#6A5255] hover:border-[#D6B36A]'
                  }`}
                >
                  {st === 'all'
                    ? isHi ? 'सभी' : 'All'
                    : st === 'open'
                    ? isHi ? 'सक्रिय' : 'Open'
                    : st === 'resolved'
                    ? isHi ? 'हल' : 'Resolved'
                    : isHi ? 'बंद' : 'Closed'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#F4EBDD]">
            {filteredChats.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#6A5255]">
                {isHi ? 'कोई बातचीत उपलब्ध नहीं है।' : 'No conversations found.'}
              </div>
            ) : (
              filteredChats.map((c) => {
                const active = c.docId === selectedDocId;
                return (
                  <button
                    key={c.docId}
                    type="button"
                    onClick={() => setSelectedDocId(c.docId)}
                    className={`w-full text-left p-4 transition-colors cursor-pointer ${
                      active ? 'bg-[#F4EBDD]/75' : 'hover:bg-[#FFFDF7]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#261316] truncate">
                          {c.visitorName}
                        </p>
                        <p className="text-[11px] text-[#6A5255] tabular-nums">
                          {c.visitorMobile} · {c.chatId}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <span className="text-[10px] text-[#6A5255] tabular-nums">
                          {formatChatListTime(c.lastMessageAt)}
                        </span>
                        {c.adminUnreadCount > 0 && (
                          <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#D6B36A] text-[#351017] text-[10px] font-bold flex items-center justify-center tabular-nums">
                            {c.adminUnreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                    <p className="mt-1.5 text-xs text-[#6A5255] truncate">
                      {c.lastMessageText || (isHi ? '(नया संवाद प्रारंभ)' : '(Conversation started)')}
                    </p>
                    <p className="mt-1 text-[10px] font-semibold text-[#581C24]">
                      {chatStatusLabel(c.status, isHi)}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Active Conversation */}
        <div
          className={`lg:col-span-8 flex flex-col ${
            selectedChat ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {!selectedChat ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-[#6A5255] bg-[#FFFDF7]">
              <div className="w-14 h-14 rounded-full bg-[#F4EBDD] flex items-center justify-center mb-3 text-[#581C24]">
                <MessageCircle className="w-7 h-7" />
              </div>
              <p className="text-sm font-medium max-w-sm">
                {isHi
                  ? 'बातचीत देखने और उत्तर देने के लिए बाईं सूची से किसी विज़िटर को चुनें।'
                  : 'Select a visitor conversation from the left to view messages and reply.'}
              </p>
            </div>
          ) : (
            <>
              <div className="p-4 border-b border-[#E3D6C3] bg-[#FFFDF7] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => setSelectedDocId(null)}
                    className="lg:hidden p-1.5 rounded hover:bg-[#F4EBDD] text-[#581C24] cursor-pointer"
                    aria-label="Back to list"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <div className="min-w-0">
                    <h3 className="text-sm sm:text-base font-bold text-[#351017] truncate">
                      {selectedChat.visitorName}
                    </h3>
                    <p className="text-xs text-[#6A5255] tabular-nums">
                      {selectedChat.visitorMobile} · {selectedChat.chatId}
                      {selectedChat.subject ? ` · ${selectedChat.subject}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {selectedChat.status === 'open' ? (
                    <>
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={() => void handleChangeChatStatus('resolved')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#174A2B] text-white text-xs font-medium rounded-md cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {isHi ? 'हल (Resolve)' : 'Resolve'}
                      </button>
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={() => void handleChangeChatStatus('closed')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#581C24] text-[#FFFDF7] text-xs font-medium rounded-md cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        {isHi ? 'बंद करें' : 'Close'}
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => void handleChangeChatStatus('open')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#D6B36A] text-[#351017] text-xs font-semibold rounded-md cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      {isHi ? 'पुनः खोलें' : 'Reopen'}
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() => void handleDeleteChat(selectedChat)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[#E8B4B8] text-[#9B1C24] hover:bg-[#FDF2F2] text-xs font-medium rounded-md cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {isHi ? 'हटाएं' : 'Delete'}
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 bg-[#F4EBDD]/30">
                {messages.length === 0 ? (
                  <p className="text-center text-xs text-[#6A5255] py-8">
                    {isHi ? 'अभी कोई संदेश नहीं भेजा गया है।' : 'No messages yet in this chat.'}
                  </p>
                ) : (
                  messages.map((m) => {
                    const isAdminMsg = m.senderType === 'admin';
                    return (
                      <div
                        key={m.id}
                        className={`flex ${isAdminMsg ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed break-words ${
                            isAdminMsg
                              ? 'bg-[#581C24] text-[#FFFDF7] rounded-br-sm'
                              : 'bg-white border border-[#E3D6C3] text-[#261316] rounded-bl-sm'
                          }`}
                        >
                          <p className="whitespace-pre-wrap">{m.text}</p>
                          <div
                            className={`mt-1 flex items-center justify-end gap-1 text-[10px] tabular-nums ${
                              isAdminMsg ? 'text-[#F4EBDD]/75' : 'text-[#6A5255]'
                            }`}
                          >
                            <span>{formatChatTime(m.createdAt)}</span>
                            {isAdminMsg &&
                              (m.readByVisitor ? (
                                <CheckCheck className="w-3.5 h-3.5 text-[#D6B36A]" />
                              ) : (
                                <Check className="w-3 h-3 opacity-80" />
                              ))}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}

                {selectedChat.visitorTyping && (
                  <div className="flex justify-start">
                    <div className="bg-white border border-[#E3D6C3] rounded-2xl rounded-bl-sm px-3.5 py-2 text-xs text-[#6A5255] italic">
                      {isHi ? `${selectedChat.visitorName} लिख रहे हैं...` : 'Visitor is typing...'}
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              <form
                onSubmit={handleSendReply}
                className="p-3 sm:p-4 bg-white border-t border-[#E3D6C3] flex items-end gap-2"
              >
                <textarea
                  rows={1}
                  value={replyText}
                  onChange={(e) => handleReplyChange(e.target.value)}
                  onBlur={() => void setAdminTypingSafe(false)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      void handleSendReply(e);
                    }
                  }}
                  placeholder={
                    isHi ? 'विज़िटर को तुरंत उत्तर लिखें...' : 'Type your reply to the visitor...'
                  }
                  className="flex-1 max-h-28 resize-none px-3.5 py-2.5 bg-[#FFFDF7] border border-[#E3D6C3] rounded-lg text-sm focus:outline-none focus:border-[#581C24]"
                />
                <button
                  type="submit"
                  disabled={sending || !replyText.trim()}
                  className="inline-flex items-center justify-center gap-1.5 px-4 h-10 bg-[#581C24] hover:bg-[#351017] disabled:opacity-45 text-[#FFFDF7] text-sm font-semibold rounded-lg shrink-0 cursor-pointer"
                >
                  {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4 text-[#D6B36A]" />}
                  <span className="hidden sm:inline">{isHi ? 'भेजें' : 'Send'}</span>
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

interface ChatSettingsPanelProps {
  chatSettings: ChatSettings;
  onSaved: (next: ChatSettings) => void;
}

export const AdminChatSettingsPanel: React.FC<ChatSettingsPanelProps> = ({
  chatSettings,
  onSaved,
}) => {
  const { lang, showToast } = useApp();
  const isHi = lang === 'hi';

  const [form, setForm] = useState<ChatSettings>(chatSettings || DEFAULT_CHAT_SETTINGS);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(chatSettings);
  }, [chatSettings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        enabled: Boolean(form.enabled),
        isOnline: Boolean(form.isOnline),
        welcomeMessageHi: form.welcomeMessageHi.trim().slice(0, 600),
        welcomeMessageEn: form.welcomeMessageEn.trim().slice(0, 600),
        offlineMessageHi: form.offlineMessageHi.trim().slice(0, 600),
        offlineMessageEn: form.offlineMessageEn.trim().slice(0, 600),
        soundEnabled: Boolean(form.soundEnabled),
        updatedAt: serverTimestamp(),
      };
      await setDoc(doc(db, 'chatSettings', 'main'), payload);
      onSaved({ ...form });
      showToast(isHi ? 'चैट सेटिंग्स सुरक्षित हो गईं।' : 'Chat settings saved.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'chatSettings/main');
      showToast(isHi ? 'सेटिंग्स सेव करने में समस्या आई।' : 'Failed to save chat settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="max-w-2xl bg-white border border-[#E3D6C3] rounded-xl p-6 sm:p-8 space-y-6 shadow-[0_6px_24px_rgba(53,16,23,0.04)] animate-gentle-fade"
    >
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B89346]">
          {isHi ? 'लाइव सहायता प्रबंधन' : 'Support Controls'}
        </p>
        <h2 className="mt-1 font-display text-2xl font-bold text-[#351017]">
          {isHi ? 'लाइव चैट सेटिंग्स' : 'Live Chat Settings'}
        </h2>
      </div>

      <div className="space-y-4">
        <label className="flex items-center justify-between gap-4 p-4 border border-[#E3D6C3] rounded-xl cursor-pointer bg-[#FFFDF7]">
          <div>
            <p className="text-sm font-semibold text-[#261316]">
              {isHi ? 'Live सहायता चैट सक्षम करें' : 'Enable Live Chat'}
            </p>
            <p className="text-xs text-[#6A5255]">
              {isHi
                ? 'बंद करने पर वेबसाइट से चैट बटन छिप जाएगा।'
                : 'Hides the floating chat button from public pages when disabled.'}
            </p>
          </div>
          <input
            type="checkbox"
            checked={form.enabled}
            onChange={(e) => setForm((p) => ({ ...p, enabled: e.target.checked }))}
            className="w-5 h-5 accent-[#581C24]"
          />
        </label>

        <div className="p-4 border border-[#E3D6C3] rounded-xl bg-[#FFFDF7]">
          <p className="text-sm font-semibold text-[#261316] mb-3">
            {isHi ? 'उपलब्धता स्थिति (Availability Status)' : 'Availability Status'}
          </p>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setForm((p) => ({ ...p, isOnline: true }))}
              className={`flex-1 py-2.5 px-4 rounded-md text-sm font-semibold border cursor-pointer transition-colors ${
                form.isOnline
                  ? 'bg-[#174A2B] text-white border-[#174A2B]'
                  : 'bg-white text-[#6A5255] border-[#E3D6C3]'
              }`}
            >
              {isHi ? 'ऑनलाइन (Online)' : 'Online'}
            </button>
            <button
              type="button"
              onClick={() => setForm((p) => ({ ...p, isOnline: false }))}
              className={`flex-1 py-2.5 px-4 rounded-md text-sm font-semibold border cursor-pointer transition-colors ${
                !form.isOnline
                  ? 'bg-[#B89346] text-[#351017] border-[#B89346]'
                  : 'bg-white text-[#6A5255] border-[#E3D6C3]'
              }`}
            >
              {isHi ? 'ऑफलाइन (Offline)' : 'Offline'}
            </button>
          </div>
        </div>

        <label className="flex items-center justify-between gap-4 p-4 border border-[#E3D6C3] rounded-xl cursor-pointer bg-[#FFFDF7]">
          <div>
            <p className="text-sm font-semibold text-[#261316]">
              {isHi ? 'नए संदेश पर साउंड नोटिफिकेशन' : 'Notification Sound'}
            </p>
            <p className="text-xs text-[#6A5255]">
              {isHi
                ? 'नया संदेश आने पर हल्की ध्वनि बजाएं।'
                : 'Play a gentle chime when a new message arrives.'}
            </p>
          </div>
          <input
            type="checkbox"
            checked={form.soundEnabled}
            onChange={(e) => setForm((p) => ({ ...p, soundEnabled: e.target.checked }))}
            className="w-5 h-5 accent-[#581C24]"
          />
        </label>
      </div>

      <div className="space-y-4 pt-2 border-t border-[#E3D6C3]">
        <div>
          <label className="block text-sm font-medium text-[#261316] mb-1">
            {isHi ? 'स्वागत संदेश (हिंदी)' : 'Welcome Message (Hindi)'}
          </label>
          <textarea
            rows={3}
            required
            value={form.welcomeMessageHi}
            onChange={(e) => setForm((p) => ({ ...p, welcomeMessageHi: e.target.value }))}
            className="w-full px-3.5 py-2 bg-[#FFFDF7] border border-[#E3D6C3] rounded-md text-sm focus:outline-none focus:border-[#581C24]"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-[#261316] mb-1">
            {isHi ? 'स्वागत संदेश (English)' : 'Welcome Message (English)'}
          </label>
          <textarea
            rows={2}
            required
            value={form.welcomeMessageEn}
            onChange={(e) => setForm((p) => ({ ...p, welcomeMessageEn: e.target.value }))}
            className="w-full px-3.5 py-2 bg-[#FFFDF7] border border-[#E3D6C3] rounded-md text-sm focus:outline-none focus:border-[#581C24]"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-[#261316] mb-1">
            {isHi ? 'ऑफलाइन संदेश (हिंदी)' : 'Offline Message (Hindi)'}
          </label>
          <textarea
            rows={2}
            required
            value={form.offlineMessageHi}
            onChange={(e) => setForm((p) => ({ ...p, offlineMessageHi: e.target.value }))}
            className="w-full px-3.5 py-2 bg-[#FFFDF7] border border-[#E3D6C3] rounded-md text-sm focus:outline-none focus:border-[#581C24]"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-[#261316] mb-1">
            {isHi ? 'ऑफलाइन संदेश (English)' : 'Offline Message (English)'}
          </label>
          <textarea
            rows={2}
            required
            value={form.offlineMessageEn}
            onChange={(e) => setForm((p) => ({ ...p, offlineMessageEn: e.target.value }))}
            className="w-full px-3.5 py-2 bg-[#FFFDF7] border border-[#E3D6C3] rounded-md text-sm focus:outline-none focus:border-[#581C24]"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="inline-flex items-center gap-2 px-6 py-3 bg-[#581C24] hover:bg-[#351017] disabled:opacity-60 text-[#FFFDF7] text-sm font-semibold rounded-md cursor-pointer"
      >
        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4 text-[#D6B36A]" />}
        {isHi ? 'चैट सेटिंग्स सेव करें' : 'Save Chat Settings'}
      </button>
    </form>
  );
};
