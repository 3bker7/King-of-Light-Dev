import { useState } from 'react';
import { Bell, ChevronLeft, Megaphone, X } from 'lucide-react';
import {
  DEV_NEWS_BODY_MAX,
  DEV_NEWS_TITLE_MAX,
  isNewDevNewsItem,
  type DevNewsItem,
} from '../game/devNews';
import {
  ACTION_TARGET_AR,
  type ActionNotificationItem,
  type ActionTarget,
} from '../game/actionNotifications';
import {
  GRANT_CLAIM_RESULT_AR,
  SYSTEM_NOTICE_CHECK_LABEL_AR,
  isCheckableNotice,
} from '../game/systemNotices';
import type {
  Level2GrantCheckResult,
  SystemNoticeRecord,
} from '../game/types';

const ACTION_KIND_AR: Record<ActionNotificationItem['kind'], string> = {
  fax: 'برقية',
  embassy: 'طلب سفارة',
  claim: 'تحصيل ذهب',
};

interface DevNewsPanelProps {
  items: DevNewsItem[];
  loading: boolean;
  error: boolean;
  /** False in local mode (no Firebase config) or for guests: no fetch ran. */
  isOnline: boolean;
  /** True when the Firebase config itself is absent (pure-local build). */
  isLocalMode: boolean;
  /** True only for the developer account — gates the publish form. */
  isDeveloper: boolean;
  /** Read watermark: items newer than this are badged «جديد». */
  lastReadCreatedAt: number;
  publishing: boolean;
  publishMsg: string | null;
  onPublish: (title: string, body: string) => void;
  onClose: () => void;
  /** Personal actionable notifications (stream b): what awaits the king. */
  actionItems: ActionNotificationItem[];
  actionLoading: boolean;
  /** Opens the exact surface where the item is acted on. */
  onNavigateAction: (target: ActionTarget, itemId: string) => void;
  /** System / update notices (decision 136): records from
      state.systemNotices — e.g. the level-2 materials grant notice with
      «فحص». The section renders only when the list is non-empty; the
      records (and the grant itself) arrive with the grant branch. */
  systemNotices: SystemNoticeRecord[];
  /** Transient result of the last «فحص» claim-check, from
      state.level2GrantCheckResult (undefined = no check run yet). */
  level2GrantCheckResult: Level2GrantCheckResult | undefined;
  /** Runs the notice's action — App dispatches CHECK_LEVEL2_GRANT. */
  onSystemNoticeAction: (id: string) => void;
}

/**
 * Developer News panel («إشعارات», decision 125).
 *
 * The panel is a pure view: it never fetches by itself. The parent (App)
 * fetches exactly once when the panel opens and hands the items down, so
 * the quota rule — one query per open, zero reads while closed — is enforced
 * at the single call site, not hoped for in every render. It hosts TWO
 * streams: the actionable items (what awaits the king — top, most urgent)
 * and the developer news (below) — plus, when present, system/update
 * notices carrying an action button (decision 136), rendered above both.
 */
export function DevNewsPanel({
  items,
  loading,
  error,
  isOnline,
  isLocalMode,
  isDeveloper,
  lastReadCreatedAt,
  publishing,
  publishMsg,
  onPublish,
  onClose,
  actionItems,
  actionLoading,
  onNavigateAction,
  systemNotices,
  level2GrantCheckResult,
  onSystemNoticeAction,
}: DevNewsPanelProps) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');

  const canPublish =
    isDeveloper && title.trim().length > 0 && body.trim().length > 0 && !publishing;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 sm:p-4 max-sm:pb-[64px]"
      onClick={onClose}
    >
      <div
        className="panel-rise w-full sm:max-w-md parchment-panel border-2 border-[#C9962E] rounded-b-none sm:rounded-b-2xl max-h-[82dvh] max-lg:landscape:max-h-[calc(100dvh-152px)] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="إشعارات — أخبار المطوّر"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#E3D3AC] shrink-0 panel-pinned-header">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-[#14524A]" />
            <h2 className="text-base font-extrabold text-[#2B2118]">إشعارات</h2>
            <span className="text-xs font-bold text-[#6F5C43]">
              أخبار المطوّر — تحديثات اللعبة
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-11 h-11 rounded-lg bg-[#F4E7C8] hover:bg-[#EADFC2] text-[#2B2118] flex items-center justify-center transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* System / update notices (decision 136): records from
            state.systemNotices. A CHECKABLE notice carries the «فحص»
            claim-check button (the level-2 materials grant); the button
            calls back to App, which dispatches CHECK_LEVEL2_GRANT. The
            result line («تم الاستلام» / granted / not entitled) reads
            state.level2GrantCheckResult. The check is synchronous in
            the reducer, so there is no busy state. */}
        {systemNotices.length > 0 && (
          <div className="px-4 py-3 border-b border-[#E3D3AC] shrink-0">
            <h3 className="text-sm font-extrabold text-[#2B2118]">
              تحديثات المملكة
            </h3>
            <div className="mt-2 space-y-1.5">
              {systemNotices.map((notice) => (
                <div
                  key={notice.id}
                  className="rounded-xl border border-[#C9962E] bg-[#FBF3DF] px-3 py-2"
                >
                  <span className="text-xs font-extrabold text-[#2B2118] leading-snug">
                    {notice.titleAr}
                  </span>
                  <span className="mt-0.5 block text-xs font-bold text-[#4A3A28] leading-relaxed">
                    {notice.bodyAr}
                  </span>
                  {isCheckableNotice(notice) && (
                    <button
                      type="button"
                      onClick={() => onSystemNoticeAction(notice.id)}
                      className="mt-1.5 min-h-11 rounded-lg bg-[#14524A] px-3.5 py-1.5 text-xs font-extrabold text-white transition-colors hover:bg-[#1B685E]"
                    >
                      {SYSTEM_NOTICE_CHECK_LABEL_AR}
                    </button>
                  )}
                </div>
              ))}
            </div>
            {typeof level2GrantCheckResult === 'string' && (
              <p className="mt-2 text-xs font-bold text-[#14524A]">
                {GRANT_CLAIM_RESULT_AR[level2GrantCheckResult]}
              </p>
            )}
          </div>
        )}

        {/* Stream (b): what awaits the king. Each row is a button that
            lands on the exact surface where he acts (advisor for a fax,
            embassies to accept/reject a proposal, market/embassies to
            collect). A notification clears when he ACTS there — merely
            opening a surface does not clear it. */}
        <div className="px-4 py-3 border-b border-[#E3D3AC] shrink-0">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-extrabold text-[#2B2118]">
              بانتظار ردّك
            </h3>
            {actionItems.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-md bg-[#C9962E] text-[#2B2118] text-xs font-black tabular-nums-latin leading-tight">
                {actionItems.length}
              </span>
            )}
          </div>
          {actionLoading && (
            <p className="mt-1.5 text-xs font-bold text-[#6F5C43]">
              جارٍ جلب ما بانتظارك…
            </p>
          )}
          {!actionLoading && actionItems.length === 0 && (
            <>
              <p role="status" aria-live="polite" className="mt-1.5 text-xs font-bold text-[#6F5C43]">
                لا شيء بانتظار ردّك — كل الطلبات منجزة.
              </p>
              {/* V3.2099 empty-state safe act: nothing
                  awaits, so the ordered waiting-item
                  press cannot exist — «روح للمستشار»
                  opens the fax/remedy place instead,
                  spending nothing. Named «اضغط تنبيه»
                  so the tutorial glow rings it. */}
              <button
                type="button"
                aria-label="اضغط تنبيه: روح للمستشار" data-tutorial-target="panel:alerts-guide:use"
                onClick={() => onNavigateAction('advisor', 'empty-advisor')}
                className="mt-2 min-h-11 rounded-lg bg-[#14524A] px-3.5 py-1.5 text-xs font-extrabold text-white transition-colors hover:bg-[#1B685E]"
              >
                روح للمستشار
              </button>
            </>
          )}
          {!actionLoading && actionItems.length > 0 && (
            <div className="mt-2 space-y-1.5">
              {actionItems.map((action) => (
                <button
                  key={action.id}
                  type="button"
                  aria-label={`اضغط تنبيه: ${action.titleAr}`} data-tutorial-target="panel:alerts-guide:use"
                  onClick={() => onNavigateAction(action.target, action.id)}
                  className="w-full text-start rounded-xl border border-[#E3D3AC] bg-[#FDF8EC] px-3 py-2 hover:border-[#C9962E] transition-colors"
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#2B2118] leading-snug">
                      {action.titleAr}
                    </span>
                    <span className="flex items-center gap-1 shrink-0 text-xs font-black text-[#14524A]">
                      فتح {ACTION_TARGET_AR[action.target]}
                      <ChevronLeft className="w-3 h-3" />
                    </span>
                  </span>
                  <span className="mt-0.5 block text-xs font-bold text-[#4A3A28] leading-relaxed">
                    {action.bodyAr}
                  </span>
                  <span className="mt-1 inline-block rounded-md bg-[#14524A]/10 px-1.5 py-0.5 text-xs font-black text-[#14524A]">
                    {ACTION_KIND_AR[action.kind]}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Developer-only publish form. A non-developer account never sees
            a publish path — the form does not render at all (and the
            client gate in net/devNews.ts refuses the write anyway). */}
        {isDeveloper && (
          <div className="px-4 py-3 border-b border-[#E3D3AC] bg-[#F4E7C8]/60 shrink-0">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#14524A]">
              <Megaphone className="w-3.5 h-3.5" />
              بث خبر جديد لكل اللاعبين
            </div>
            <input
              type="text"
              value={title}
              maxLength={DEV_NEWS_TITLE_MAX}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="عنوان الخبر — مثال: ضفنا سوقًا جديدًا"
              aria-label="عنوان الخبر"
              className="mt-2 min-h-11 w-full rounded-lg border border-[#E3D3AC] bg-white px-2.5 py-1.5 text-xs font-bold text-[#2B2118] placeholder:text-[#9A8B6D] outline-none focus:border-[#C9962E]"
            />
            <textarea
              value={body}
              maxLength={DEV_NEWS_BODY_MAX}
              rows={2}
              onChange={(e) => setBody(e.target.value)}
              placeholder="نص الخبر — مثال: مكان السوق تغيّر إلى الساحة الشرقية."
              aria-label="نص الخبر"
              className="mt-1.5 min-h-11 w-full rounded-lg border border-[#E3D3AC] bg-white px-2.5 py-1.5 text-xs font-bold text-[#2B2118] placeholder:text-[#9A8B6D] outline-none focus:border-[#C9962E] resize-none"
            />
            <div className="mt-2 flex items-center gap-2">
              <button
                type="button"
                disabled={!canPublish}
                onClick={() => {
                  onPublish(title, body);
                  setTitle('');
                  setBody('');
                }}
                className="min-h-11 rounded-lg bg-[#14524A] px-3.5 py-1.5 text-xs font-extrabold text-white transition-colors hover:bg-[#1B685E] disabled:opacity-40"
              >
                {publishing ? 'جارٍ النشر…' : 'نشر الخبر'}
              </button>
              {publishMsg && (
                <span className="text-xs font-bold text-[#6F5C43]">{publishMsg}</span>
              )}
            </div>
          </div>
        )}

        {/* Stream (a): developer news. */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2.5">
          <h3 className="text-sm font-extrabold text-[#2B2118]">أخبار المطوّر</h3>
          {loading && (
            <p className="text-xs font-bold text-[#6F5C43] text-center py-6">
              جارٍ جلب الأخبار…
            </p>
          )}
          {!loading && error && (
            <p role="alert" className="text-xs font-bold text-[#8A3B2E] text-center py-6">
              تعذّر جلب الأخبار — تحقّق من الاتصال ثم أعد فتح اللوحة.
            </p>
          )}
          {!loading && !error && !isOnline && isLocalMode && (
            <p className="text-xs font-bold text-[#6F5C43] text-center py-6 leading-relaxed">
              <span className="block">أخبار المطوّر تصل مع العالم المشترك.</span>
              <span className="block">هذه النسخة على جهازك بس.</span>
              <span className="block">فلا أخبار بعد.</span>
            </p>
          )}
          {!loading && !error && !isOnline && !isLocalMode && (
            <p className="text-xs font-bold text-[#6F5C43] text-center py-6 leading-relaxed">
              سجّل الدخول بحسابك لقراءة أخبار المطوّر.
            </p>
          )}
          {!loading && !error && isOnline && items.length === 0 && (
            <p role="status" aria-live="polite" className="text-xs font-bold text-[#6F5C43] text-center py-6">
              لا توجد أخبار من المطوّر بعد — تابع<br />
              هنا عند كل تحديث.
            </p>
          )}
          {!loading &&
            !error &&
            items.map((news) => {
              const isNew = isNewDevNewsItem(news, lastReadCreatedAt);
              return (
                <article
                  key={news.id}
                  className="rounded-xl border border-[#E3D3AC] bg-[#FDF8EC] px-3 py-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-extrabold text-[#2B2118] leading-snug">
                      {news.title}
                    </h3>
                    {isNew && (
                      <span className="shrink-0 rounded-md bg-[#C9962E] px-1.5 py-0.5 text-xs font-black text-[#2B2118] leading-tight">
                        جديد
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs font-bold text-[#4A3A28] leading-relaxed">
                    {news.body}
                  </p>
                  <p className="mt-1.5 text-xs font-bold text-[#9A8B6D] tabular-nums-latin">
                    {new Date(news.createdAt).toLocaleDateString('ar-EG', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </p>
                </article>
              );
            })}
        </div>
      </div>
    </div>
  );
}
