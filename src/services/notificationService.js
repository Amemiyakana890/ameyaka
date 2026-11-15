// 通知ペイロード生成・定刻自動配信判定・重複抑制（通知の最適化）・サーバー側外部通知API連携

const SENT_LOG_STORAGE_KEY = 'ameyaka_sent_log';

/**
 * 出発時刻（"08:30"）の10分前を計算するヘルパー関数
 * @param {string} timeStr - "HH:MM" 形式の時刻
 * @param {boolean} padHour - trueの場合は "08:20"、falseの場合は "8:20" を返す
 */
export function calcTenMinutesBefore(timeStr = '08:30', padHour = false) {
  const parts = (timeStr || '08:30').split(':');
  const h = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return padHour ? '08:20' : '8:20';
  let totalMinutes = h * 60 + m - 10;
  if (totalMinutes < 0) totalMinutes += 24 * 60;
  const outH = Math.floor(totalMinutes / 60);
  const outM = totalMinutes % 60;
  const hourStr = padHour ? String(outH).padStart(2, '0') : String(outH);
  return `${hourStr}:${String(outM).padStart(2, '0')}`;
}

/**
 * 本日の日付キー（"YYYY-MM-DD"）を取得する
 */
export function getTodayDateKey(now = new Date()) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * 現在時刻を "HH:MM" 形式で取得する
 */
export function getCurrentTimeHHMM(now = new Date()) {
  const h = String(now.getHours()).padStart(2, '0');
  const m = String(now.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

/**
 * 仕様書 5.3「通知の重複防止（通知の最適化）」：本日すでに同じ種類の通知を送信済みか判定する
 */
export function hasNotificationBeenSentToday(dedupKey, now = new Date()) {
  try {
    const raw = localStorage.getItem(SENT_LOG_STORAGE_KEY);
    if (!raw) return false;
    const log = JSON.parse(raw);
    const todayKey = getTodayDateKey(now);
    return Boolean(log?.[todayKey]?.[dedupKey]);
  } catch {
    return false;
  }
}

/**
 * 本日送信済みの通知種類を記録する
 */
export function markNotificationSentToday(dedupKey, now = new Date()) {
  try {
    const raw = localStorage.getItem(SENT_LOG_STORAGE_KEY);
    const prev = raw ? JSON.parse(raw) : {};
    const todayKey = getTodayDateKey(now);
    const todayLog = prev[todayKey] || {};
    const updated = {
      [todayKey]: {
        ...todayLog,
        [dedupKey]: new Date().toISOString()
      }
    };
    localStorage.setItem(SENT_LOG_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // LocalStorage制限時は無視
  }
}

/**
 * 本日の重複防止ログをリセットする（デモや履歴初期化時用）
 */
export function clearTodaySentLog() {
  try {
    localStorage.removeItem(SENT_LOG_STORAGE_KEY);
  } catch {
    // ignore
  }
}

/**
 * 仕様書 5.1 に基づき、通知種別・天気・傘の場所に応じた通知ペイロードを生成する
 */
export function buildNotificationPayload(
  type,
  weather,
  umbrellaStatus,
  settings,
  customDest = null
) {
  const prob = weather?.precipitationProbability ?? 70;
  const depNotify = (settings?.departureNotifyTime || '08:00').replace(/^0/, '');
  const retNotify = (settings?.returnNotifyTime || '18:00').replace(/^0/, '');
  const enhNotify = calcTenMinutesBefore(settings?.departureTime || '08:30', false);

  if (customDest) {
    const destNotify = (customDest.notifyTime || customDest.time || '13:30').replace(/^0/, '');
    return {
      type: 'departure',
      dedupKey: `dest_${customDest.id}`,
      categoryLabel: `予定前通知（${customDest.title}）`,
      patternNote: `${customDest.title}（${customDest.time}）の事前お知らせ`,
      time: destNotify,
      timeLabel: `今日 ${destNotify}`,
      title: `まもなく「${customDest.title}」の時刻です`,
      message: `降水確率は${prob}%。傘を忘れずにお持ちください。`
    };
  }

  if (type === 'departure') {
    return {
      type: 'departure',
      dedupKey: 'departure',
      categoryLabel: '出発前通知',
      patternNote: '外出〜帰宅の降水確率がしきい値以上の日',
      time: depNotify,
      timeLabel: `今日 ${depNotify}`,
      title: '午後から雨が降る予報です',
      message: `降水確率は${prob}%。傘を忘れずにお持ちください。`
    };
  }

  if (type === 'return') {
    // 仕様書 5.1：傘の場所（location）が 'office' のときのみパターンA、それ以外はパターンB
    const isAtOffice = umbrellaStatus?.location === 'office';
    if (isAtOffice) {
      return {
        type: 'return',
        dedupKey: 'return_a',
        categoryLabel: '帰宅前通知（パターンA）',
        patternNote: '帰宅前通知 ・ 傘が会社にあるとわかる日',
        time: retNotify,
        timeLabel: `今日 ${retNotify}`,
        title: '帰宅時間に雨の予報です',
        message: '会社に置いてある傘をお忘れなく。'
      };
    }
    return {
      type: 'return',
      dedupKey: 'return_b',
      categoryLabel: '帰宅前通知（パターンB）',
      patternNote: '帰宅前通知 ・ 傘の場所がわからない日',
      time: retNotify,
      timeLabel: `今日 ${retNotify}`,
      title: '帰宅時間に雨の予報です',
      message: `降水確率は${prob}%。傘はお持ちですか？`
    };
  }

  // 強化通知（enhanced）
  return {
    type: 'enhanced',
    dedupKey: 'enhanced',
    categoryLabel: '強化通知',
    patternNote: '強化通知 ・ 傘がまだ玄関にある日',
    time: enhNotify,
    timeLabel: `今日 ${enhNotify}`,
    title: '傘はまだ玄関にあります',
    message: 'まもなく出発時刻です。傘をお持ちください。'
  };
}

/**
 * サーバー側のDiscord Webhook設定状態（環境変数 DISCORD_WEBHOOK_URL の有無）を確認する
 * ※Webhook URL自体はブラウザーへ返されない安全なエンドポイント
 */
export async function fetchServerNotifyStatus() {
  try {
    const res = await fetch('/api/notify/status');
    if (!res.ok) return { configured: false };
    const data = await res.json();
    return { configured: Boolean(data?.configured) };
  } catch {
    return { configured: false };
  }
}

/**
 * サーバー側API（/api/notify）経由で外部通知（Discord等）を送信する
 * ※Webhook URLはサーバー環境変数で管理され、ブラウザーには一切保存・露出しない
 */
export async function sendExternalNotificationViaServer(payload, weather) {
  try {
    const res = await fetch('/api/notify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ payload, weather })
    });
    if (!res.ok) {
      return { sent: false, reason: `HTTP ${res.status}` };
    }
    const data = await res.json();
    return {
      sent: Boolean(data?.sent),
      reason: data?.reason || null
    };
  } catch {
    return { sent: false, reason: 'network_error' };
  }
}

/**
 * ブラウザ標準のWeb Notification（許可されている場合）を発火する
 */
export function triggerBrowserNotification(payload) {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission === 'granted') {
    try {
      new Notification(`ameyaka — ${payload.title}`, {
        body: payload.message
      });
      return true;
    } catch {
      return false;
    }
  }
  return false;
}
