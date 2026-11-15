// 通知ペイロード生成と手動デモ用ブラウザー通知

/**
 * 出発時刻（"08:30"）の10分前（"8:20"）を計算するヘルパー関数
 */
function calcTenMinutesBefore(timeStr = '08:30') {
  const parts = timeStr.split(':');
  const h = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return '8:20';
  let totalMinutes = h * 60 + m - 10;
  if (totalMinutes < 0) totalMinutes += 24 * 60;
  const outH = Math.floor(totalMinutes / 60);
  const outM = totalMinutes % 60;
  return `${outH}:${String(outM).padStart(2, '0')}`;
}

/**
 * 仕様書 5.1 に基づき、通知種別・天気・傘の場所に応じた通知ペイロードを生成する
 */
export function buildNotificationPayload(type, weather, umbrellaStatus, settings) {
  const prob = weather?.precipitationProbability ?? 70;
  const depNotify = (settings?.departureNotifyTime || '08:00').replace(/^0/, '');
  const retNotify = (settings?.returnNotifyTime || '18:00').replace(/^0/, '');
  const enhNotify = calcTenMinutesBefore(settings?.departureTime || '08:30');

  if (type === 'departure') {
    return {
      type: 'departure',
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
    categoryLabel: '強化通知',
    patternNote: '強化通知 ・ 傘がまだ玄関にある日',
    time: enhNotify,
    timeLabel: `今日 ${enhNotify}`,
    title: '傘はまだ玄関にあります',
    message: 'まもなく出発時刻です。傘をお持ちください。'
  };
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
