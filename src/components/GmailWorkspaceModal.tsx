import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Inbox,
  LogOut,
  Mail,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useAuthNotifications } from '../context/AuthNotificationsContext';
import type { GmailMessageDetail, GmailMessageSummary } from '../utils/gmailLogic';
import { isValidGmailRecipient } from '../utils/gmailLogic';
import { GoogleSignInButton } from './GoogleSignInButton';

export interface GmailInitialDraft {
  to?: string;
  subject?: string;
  textBody?: string;
  fromName?: string;
}

export function GmailWorkspacePanel({
  initialTab = 'inbox',
  initialDraft,
  onClose,
}: {
  initialTab?: 'inbox' | 'compose';
  initialDraft?: GmailInitialDraft | null;
  onClose?: () => void;
}) {
  const {
    gmailAccessToken,
    gmailEmail,
    connectGmailAccount,
    disconnectGmailAccount,
    invalidateGmailToken,
  } = useAuthNotifications();

  const [activeTab, setActiveTab] = useState<'inbox' | 'compose'>(
    initialDraft ? 'compose' : initialTab
  );
  const [connecting, setConnecting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Inbox state
  const [searchQuery, setSearchQuery] = useState('');
  const [messages, setMessages] = useState<GmailMessageSummary[]>([]);
  const [loadingInbox, setLoadingInbox] = useState(false);
  const [inboxError, setInboxError] = useState<string | null>(null);
  const [selectedMessage, setSelectedMessage] = useState<GmailMessageDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Compose & confirmation state
  const [to, setTo] = useState(initialDraft?.to || '');
  const [subject, setSubject] = useState(initialDraft?.subject || '');
  const [textBody, setTextBody] = useState(initialDraft?.textBody || '');
  const [composeError, setComposeError] = useState<string | null>(null);
  const [confirmSendOpen, setConfirmSendOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [sentNotice, setSentNotice] = useState<{ to: string; subject: string; id: string } | null>(
    null
  );

  useEffect(() => {
    if (!initialDraft) return;
    setActiveTab('compose');
    if (initialDraft.to !== undefined) setTo(initialDraft.to);
    if (initialDraft.subject !== undefined) setSubject(initialDraft.subject);
    if (initialDraft.textBody !== undefined) setTextBody(initialDraft.textBody);
    setConfirmSendOpen(false);
    setSentNotice(null);
    setComposeError(null);
  }, [initialDraft]);

  const fetchInbox = useCallback(
    async (queryText = searchQuery) => {
      if (!gmailAccessToken) return;
      setLoadingInbox(true);
      setInboxError(null);
      try {
        const params = new URLSearchParams({ maxResults: '10' });
        if (queryText.trim()) params.set('q', queryText.trim());
        const res = await fetch(`/api/gmail/messages?${params.toString()}`, {
          headers: { Authorization: `Bearer ${gmailAccessToken}` },
        });
        if (res.status === 401) {
          invalidateGmailToken();
          setInboxError('Gmail session expired. Please sign in with Google again.');
          return;
        }
        const data = (await res.json()) as {
          messages?: GmailMessageSummary[];
          error?: string;
        };
        if (!res.ok) {
          setInboxError(data.error || 'Unable to load Gmail inbox.');
          return;
        }
        setMessages(Array.isArray(data.messages) ? data.messages : []);
      } catch {
        setInboxError('Network error while reading Gmail messages.');
      } finally {
        setLoadingInbox(false);
      }
    },
    [gmailAccessToken, invalidateGmailToken, searchQuery]
  );

  useEffect(() => {
    if (gmailAccessToken && activeTab === 'inbox') {
      void fetchInbox('');
    }
  }, [gmailAccessToken, activeTab]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleOpenMessage = async (id: string) => {
    if (!gmailAccessToken) return;
    setLoadingDetail(true);
    setInboxError(null);
    try {
      const res = await fetch(`/api/gmail/messages/${encodeURIComponent(id)}`, {
        headers: { Authorization: `Bearer ${gmailAccessToken}` },
      });
      if (res.status === 401) {
        invalidateGmailToken();
        setInboxError('Gmail session expired. Please reconnect with Google.');
        return;
      }
      const data = (await res.json()) as {
        message?: GmailMessageDetail;
        error?: string;
      };
      if (!res.ok || !data.message) {
        setInboxError(data.error || 'Could not open this message.');
        return;
      }
      setSelectedMessage(data.message);
    } catch {
      setInboxError('Network error while opening email.');
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleConnectGoogle = async () => {
    setConnecting(true);
    setAuthError(null);
    try {
      const res = await connectGmailAccount();
      if (!res.ok) {
        setAuthError(res.error || 'Could not connect Gmail.');
      }
    } finally {
      setConnecting(false);
    }
  };

  const handleRequestSendConfirmation = (e: React.FormEvent) => {
    e.preventDefault();
    setComposeError(null);
    setSentNotice(null);

    if (!isValidGmailRecipient(to)) {
      setComposeError('Please enter a valid recipient Gmail or email address.');
      return;
    }
    if (!subject.trim()) {
      setComposeError('Please enter an email subject.');
      return;
    }
    if (!textBody.trim()) {
      setComposeError('Please enter the email message.');
      return;
    }

    // Always require explicit user confirmation before sending via Gmail API
    setConfirmSendOpen(true);
  };

  const handleConfirmSend = async () => {
    if (!gmailAccessToken) {
      setConfirmSendOpen(false);
      return;
    }
    setSending(true);
    setComposeError(null);
    try {
      const res = await fetch('/api/gmail/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${gmailAccessToken}`,
        },
        body: JSON.stringify({
          to: to.trim(),
          subject: subject.trim(),
          textBody: textBody.trim(),
          fromName: initialDraft?.fromName || 'Kumars MED',
        }),
      });
      if (res.status === 401) {
        invalidateGmailToken();
        setConfirmSendOpen(false);
        setComposeError('Gmail permission expired. Please reconnect with Google.');
        return;
      }
      const data = (await res.json()) as {
        ok?: boolean;
        id?: string;
        to?: string;
        subject?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setConfirmSendOpen(false);
        setComposeError(data.error || 'Could not send email via Gmail.');
        return;
      }
      setConfirmSendOpen(false);
      setSentNotice({
        to: data.to || to.trim(),
        subject: data.subject || subject.trim(),
        id: data.id || 'sent',
      });
    } catch {
      setConfirmSendOpen(false);
      setComposeError('Network error sending email via Gmail.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#ECFDF5] text-[#064E3B] flex items-center justify-center shrink-0">
            <Mail className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-base font-editorial font-semibold text-stone-900">
              Gmail Workspace
            </h3>
            <p className="text-xs text-stone-500">
              {gmailAccessToken
                ? `Connected as ${gmailEmail || 'your Gmail account'}`
                : 'Connect Gmail with Google to read patient replies and send prescriptions'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {gmailAccessToken && (
            <button
              type="button"
              onClick={() => void disconnectGmailAccount()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#991B1B] bg-white border border-stone-300 hover:border-[#991B1B] rounded-lg"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Disconnect</span>
            </button>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Gmail workspace"
              className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {!gmailAccessToken ? (
        <div className="p-5 rounded-xl bg-[#F4FBF8] border border-stone-200 space-y-3.5">
          <p className="text-xs text-stone-700 leading-relaxed">
            Sign in with your Google account to read incoming patient messages and send digital
            prescriptions directly through Gmail. No manual API keys are needed.
          </p>
          {authError && (
            <div
              role="alert"
              className="flex items-start gap-2 p-2.5 rounded-lg bg-[#FEF2F2] border border-[#FCA5A5] text-xs text-[#991B1B]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{authError}</span>
            </div>
          )}
          <GoogleSignInButton
            onClick={() => void handleConnectGoogle()}
            disabled={connecting}
            label={connecting ? 'Connecting Google...' : 'Sign in with Google'}
            className="w-full sm:w-auto"
          />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-stone-200 pb-2">
            <div className="inline-flex p-1 bg-[#ECFDF5] rounded-lg">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('inbox');
                  setSelectedMessage(null);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  activeTab === 'inbox'
                    ? 'bg-white text-[#064E3B] shadow-2xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <Inbox className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Inbox</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('compose')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  activeTab === 'compose'
                    ? 'bg-white text-[#064E3B] shadow-2xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Send Email</span>
              </button>
            </div>
          </div>

          {activeTab === 'inbox' && (
            <div className="space-y-3">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void fetchInbox(searchQuery);
                }}
                className="flex flex-col sm:flex-row gap-2"
              >
                <div className="relative flex-1">
                  <Search
                    className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search Gmail (e.g. bKash, TrxID, patient name)..."
                    className="w-full min-h-[40px] pl-8 pr-3 py-2 text-xs bg-[#F4FBF8] border border-stone-300 rounded-lg focus:outline-none focus:border-[#064E3B]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loadingInbox}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#064E3B] hover:bg-[#04392B] disabled:opacity-60 rounded-lg whitespace-nowrap"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${loadingInbox ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{loadingInbox ? 'Loading...' : 'Refresh'}</span>
                </button>
              </form>

              {inboxError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 p-2.5 rounded-lg bg-[#FEF2F2] border border-[#FCA5A5] text-xs text-[#991B1B]"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{inboxError}</span>
                </div>
              )}

              {selectedMessage ? (
                <div className="border border-stone-200 rounded-xl bg-[#F4FBF8] p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-0.5 min-w-0">
                      <div className="text-sm font-semibold text-stone-900 break-words">
                        {selectedMessage.subject}
                      </div>
                      <div className="text-[11px] text-stone-600 truncate">
                        From: {selectedMessage.from}
                      </div>
                      {selectedMessage.date && (
                        <div className="text-[11px] font-mono text-stone-400">
                          {selectedMessage.date}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedMessage(null)}
                      className="px-2.5 py-1 text-xs font-medium text-stone-700 bg-white border border-stone-300 rounded-lg shrink-0"
                    >
                      Back
                    </button>
                  </div>
                  <div className="p-3 rounded-lg bg-white border border-stone-200 text-xs text-stone-800 whitespace-pre-wrap leading-relaxed max-h-64 overflow-y-auto">
                    {selectedMessage.plainBody || selectedMessage.snippet || '(Empty message)'}
                  </div>
                </div>
              ) : (
                <div className="divide-y divide-stone-100 border border-stone-200 rounded-xl overflow-hidden bg-white max-h-72 overflow-y-auto">
                  {loadingDetail && (
                    <div className="p-4 text-xs text-stone-500">Opening email...</div>
                  )}
                  {!loadingInbox && messages.length === 0 && !inboxError && (
                    <div className="p-6 text-center text-xs text-stone-500">
                      No Gmail messages matched your query.
                    </div>
                  )}
                  {messages.map((msg) => (
                    <button
                      key={msg.id}
                      type="button"
                      onClick={() => void handleOpenMessage(msg.id)}
                      className={`w-full text-left p-3 hover:bg-[#F4FBF8] transition-colors space-y-1 ${
                        msg.isUnread ? 'bg-[#ECFDF5]/45' : 'bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-semibold text-stone-900 truncate">{msg.from}</span>
                        {msg.isUnread && (
                          <span className="px-1.5 py-0.5 rounded bg-[#064E3B] text-white text-[10px] font-mono shrink-0">
                            Unread
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-medium text-stone-800 truncate">
                        {msg.subject}
                      </div>
                      <div className="text-[11px] text-stone-500 line-clamp-1">{msg.snippet}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'compose' && (
            <form onSubmit={handleRequestSendConfirmation} className="space-y-3">
              {sentNotice && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-xs text-[#065F46]">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <div className="font-semibold">Email sent via Gmail</div>
                    <div>
                      Delivered to <strong>{sentNotice.to}</strong> ({sentNotice.subject})
                    </div>
                  </div>
                </div>
              )}

              {composeError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 p-2.5 rounded-lg bg-[#FEF2F2] border border-[#FCA5A5] text-xs text-[#991B1B]"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{composeError}</span>
                </div>
              )}

              {confirmSendOpen ? (
                <div
                  role="dialog"
                  aria-label="Confirm Gmail send"
                  className="p-4 rounded-xl bg-[#FFFBEB] border border-[#F59E0B]/40 space-y-3"
                >
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#92400E]">
                    <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Confirm Sending Email via Gmail?</span>
                  </div>
                  <div className="text-xs text-stone-700 space-y-1 bg-white p-3 rounded-lg border border-stone-200">
                    <div>
                      <span className="text-stone-500">From:</span>{' '}
                      <strong>{gmailEmail || 'Connected Gmail'}</strong>
                    </div>
                    <div>
                      <span className="text-stone-500">To:</span> <strong>{to.trim()}</strong>
                    </div>
                    <div>
                      <span className="text-stone-500">Subject:</span>{' '}
                      <strong>{subject.trim()}</strong>
                    </div>
                    <div className="pt-1 border-t border-stone-100 whitespace-pre-wrap text-[11px] text-stone-600 max-h-36 overflow-y-auto">
                      {textBody.trim()}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <button
                      type="button"
                      disabled={sending}
                      onClick={() => setConfirmSendOpen(false)}
                      className="px-3.5 py-2 min-h-[40px] text-xs font-medium text-stone-700 bg-white border border-stone-300 rounded-lg hover:bg-stone-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={sending}
                      onClick={() => void handleConfirmSend()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#064E3B] hover:bg-[#04392B] disabled:opacity-60 rounded-lg"
                    >
                      <Send className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{sending ? 'Sending...' : 'Confirm & Send Email'}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div>
                    <label
                      htmlFor="gmail-to"
                      className="block text-xs font-medium text-stone-700 mb-1"
                    >
                      Recipient Email *
                    </label>
                    <input
                      id="gmail-to"
                      type="email"
                      required
                      value={to}
                      onChange={(e) => setTo(e.target.value)}
                      placeholder="patient@gmail.com"
                      className="w-full min-h-[42px] px-3 py-2 text-xs sm:text-sm bg-[#F4FBF8] border border-stone-300 rounded-lg focus:outline-none focus:border-[#064E3B]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="gmail-subject"
                      className="block text-xs font-medium text-stone-700 mb-1"
                    >
                      Subject *
                    </label>
                    <input
                      id="gmail-subject"
                      type="text"
                      required
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="Your Kumars MED Digital Prescription"
                      className="w-full min-h-[42px] px-3 py-2 text-xs sm:text-sm bg-[#F4FBF8] border border-stone-300 rounded-lg focus:outline-none focus:border-[#064E3B]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="gmail-body"
                      className="block text-xs font-medium text-stone-700 mb-1"
                    >
                      Message *
                    </label>
                    <textarea
                      id="gmail-body"
                      rows={5}
                      required
                      value={textBody}
                      onChange={(e) => setTextBody(e.target.value)}
                      className="w-full px-3 py-2 text-xs sm:text-sm bg-[#F4FBF8] border border-stone-300 rounded-lg focus:outline-none focus:border-[#064E3B]"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] text-xs font-semibold text-white bg-[#064E3B] hover:bg-[#04392B] rounded-xl"
                    >
                      <Send className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Review &amp; Send via Gmail</span>
                    </button>
                  </div>
                </>
              )}
            </form>
          )}
        </div>
      )}
    </div>
  );
}

export function GmailWorkspaceModal({
  open,
  onClose,
  initialTab = 'inbox',
  initialDraft,
}: {
  open: boolean;
  onClose: () => void;
  initialTab?: 'inbox' | 'compose';
  initialDraft?: GmailInitialDraft | null;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#111827]/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Gmail Workspace"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
        <GmailWorkspacePanel
          initialTab={initialTab}
          initialDraft={initialDraft}
          onClose={onClose}
        />
      </div>
    </div>
  );
}
