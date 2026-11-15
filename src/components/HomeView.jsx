import React, { useEffect, useState } from 'react';
import {
  MapPin,
  Umbrella,
  ChevronRight,
  Briefcase,
  Home,
  Bluetooth,
  AlertTriangle,
  RefreshCw,
  Plus,
  Trash2,
  Navigation,
  Bell,
  Clock,
  CheckCircle2
} from 'lucide-react';

// 天気イラストSVG（雨予報・晴れ予報をFigmaデザインに合わせて描画）
function WeatherIllustration({ weatherType }) {
  if (weatherType === 'sunny') {
    return (
      <svg className="weather-svg" viewBox="0 0 140 100" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* 太陽 */}
        <circle cx="88" cy="36" r="20" fill="#FFD97D" fillOpacity="0.9" />
        <circle cx="88" cy="36" r="26" fill="#FFD97D" fillOpacity="0.25" />
        {/* 手前の白い雲 */}
        <path
          d="M36 74H96C105.941 74 114 65.941 114 56C114 46.798 107.095 39.211 98.18 38.132C94.938 27.641 85.165 20 73.6 20C59.462 20 48 31.462 48 45.6C48 46.31 48.029 47.013 48.086 47.708C46.766 47.376 45.384 47.2 43.96 47.2C34.593 47.2 27 54.793 27 64.16C27 69.595 31.029 74 36 74Z"
          fill="white"
          fillOpacity="0.92"
        />
      </svg>
    );
  }

  return (
    <svg className="weather-svg" viewBox="0 0 145 105" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* 奥の半透明な雲 */}
      <circle cx="96" cy="34" r="18" fill="white" fillOpacity="0.32" />
      <circle cx="114" cy="44" r="15" fill="white" fillOpacity="0.25" />
      {/* 手前の白い雲 */}
      <path
        d="M32 72H98C107.941 72 116 63.941 116 54C116 44.798 109.095 37.211 100.18 36.132C96.938 25.641 87.165 18 75.6 18C61.462 18 50 29.462 50 43.6C50 44.31 50.029 45.013 50.086 45.708C48.766 45.376 47.384 45.2 45.96 45.2C36.593 45.2 29 52.793 29 62.16C29 67.595 27.029 72 32 72Z"
        fill="white"
        fillOpacity="0.92"
      />
      {/* 雨粒 */}
      <line x1="52" y1="80" x2="49" y2="89" stroke="white" strokeOpacity="0.8" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="74" y1="83" x2="71" y2="92" stroke="white" strokeOpacity="0.8" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="95" y1="79" x2="92" y2="88" stroke="white" strokeOpacity="0.8" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

// 先頭の0を除いた時刻表記（"08:30" -> "8:30"）に変換する関数
function formatShortTime(timeStr) {
  if (!timeStr) return '';
  return timeStr.replace(/^0/, '');
}

// 30分前の通知時刻を自動算出するヘルパー
function calcThirtyMinBefore(timeStr = '14:00') {
  const parts = timeStr.split(':');
  const h = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return '13:30';
  let total = h * 60 + m - 30;
  if (total < 0) total += 24 * 60;
  const outH = String(Math.floor(total / 60)).padStart(2, '0');
  const outM = String(total % 60).padStart(2, '0');
  return `${outH}:${outM}`;
}

// 時刻文字列（"08:30"）を分（0〜1439）に変換するヘルパー
function timeToMinutes(timeStr) {
  if (!timeStr) return 0;
  const parts = timeStr.split(':');
  const h = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

// 傘の要否×現在の傘の場所を組み合わせたクロス判定アドバイスを返す（未登録時は矛盾が起きないよう案内を表示）
function getUmbrellaCrossAdvice(isUmbrellaNeeded, umbrellaStatus, umbrellaProfile) {
  if (!umbrellaProfile?.isRegistered) {
    return {
      tone: 'neutral',
      text: '💡 マイ傘・スマートタグは未登録です（タップして連携の仕組み・デモ登録を見る）'
    };
  }

  const loc = umbrellaStatus?.location || 'home';
  if (isUmbrellaNeeded) {
    if (loc === 'home') {
      return {
        tone: 'good',
        text: '🏠 [デモ連携] 傘は玄関に待機中（出発時にそのまま持ち出せます）'
      };
    }
    if (loc === 'office') {
      return {
        tone: 'warn',
        text: '🏢 [デモ連携] 注意：傘が会社にあります（自宅出発時は予備の傘を）'
      };
    }
    return {
      tone: 'active',
      text: '✅ [デモ連携] 現在傘を持ち出し中です（今日の雨対策はバッチリ！）'
    };
  }

  if (loc === 'home') {
    return {
      tone: 'neutral',
      text: '🏠 [デモ連携] 傘は玄関で待機中（今日はお留守番で大丈夫です）'
    };
  }
  if (loc === 'office') {
    return {
      tone: 'neutral',
      text: '🏢 [デモ連携] 傘は会社に保管中（今日は雨が降らない見込みです）'
    };
  }
  return {
    tone: 'warn',
    text: '🚶 [デモ連携] 現在傘を持ち出し中（晴れの日の置き忘れにご注意ください）'
  };
}

// 目的地クイック追加用プリセット
const QUICK_DESTINATIONS = [
  { title: '大学・キャンパスへ移動', time: '13:00', notifyTime: '12:30' },
  { title: '買い物・スーパーへ出発', time: '16:00', notifyTime: '15:30' },
  { title: 'ジム・習い事へ出発', time: '19:30', notifyTime: '19:00' }
];

export default function HomeView({
  weather,
  weatherLoading,
  weatherError,
  onRetryWeather,
  settings,
  onAddDestination,
  onRemoveDestination,
  umbrellaStatus,
  umbrellaProfile,
  onNavigate,
  onTriggerScheduleNotification
}) {
  const [today, setToday] = useState(() => new Date());

  useEffect(() => {
    const intervalId = window.setInterval(() => setToday(new Date()), 60_000);
    return () => window.clearInterval(intervalId);
  }, []);

  const dateLabel = `${today.getMonth() + 1}月${today.getDate()}日 ${new Intl.DateTimeFormat(
    'ja-JP',
    { weekday: 'long' }
  ).format(today)}`;
  const hour = today.getHours();
  const greeting =
    hour >= 5 && hour < 11
      ? 'おはようございます'
      : hour >= 11 && hour < 18
      ? 'こんにちは'
      : 'こんばんは';

  // 目的地追加フォームの開閉ステート
  const [showAddForm, setShowAddForm] = useState(false);
  const [newDestTitle, setNewDestTitle] = useState('');
  const [newDestTime, setNewDestTime] = useState('14:00');
  const [newDestNotifyTime, setNewDestNotifyTime] = useState('13:30');

  // 通知がすべてオフになっているか判定
  const allNotificationsOff =
    !settings.enableDeparture && !settings.enableReturn && !settings.enableEnhanced;

  // 傘の要・不要ラベルとタイトルを完全同期（矛盾防止）
  const isUmbrellaNeeded = Boolean(weather.needsUmbrella);
  const isDemoWeather = weather.source === 'demo_rainy' || weather.source === 'demo_sunny';
  const eyebrowText = isUmbrellaNeeded ? '持っていこう' : '置いていこう';
  const mainJudgmentTitle = isUmbrellaNeeded ? '今日は傘が必要です' : '今日は傘は不要です';
  const crossAdvice = getUmbrellaCrossAdvice(isUmbrellaNeeded, umbrellaStatus, umbrellaProfile);
  const hourlySlots = weather.hourlySlots || [];

  const customDestinations = settings.customDestinations || [];

  // 自宅出発・追加の目的地・会社出発を時刻順に並べる
  const scheduleEntries = [
    {
      id: 'base-departure',
      time: settings.departureTime,
      notifyTime: settings.departureNotifyTime,
      title: settings.departureLabel || '自宅を出発',
      subText: settings.enableDeparture
        ? `通知は ${formatShortTime(settings.departureNotifyTime)} に届きます`
        : '出発前通知はオフに設定されています',
      type: 'departure',
      isCustom: false,
      rawDest: null
    },
    ...customDestinations.map((dest) => ({
      id: dest.id,
      time: dest.time,
      notifyTime: dest.notifyTime,
      title: dest.title,
      subText: `通知は ${formatShortTime(dest.notifyTime)} に届きます`,
      type: 'custom',
      isCustom: true,
      rawDest: dest
    })),
    {
      id: 'base-return',
      time: settings.returnTime,
      notifyTime: settings.returnNotifyTime,
      title: settings.returnLabel || '会社を出発',
      subText: settings.enableReturn
        ? `通知は ${formatShortTime(settings.returnNotifyTime)} に届きます`
        : '帰宅前通知はオフに設定されています',
      type: 'return',
      isCustom: false,
      rawDest: null
    }
  ].sort((a, b) => (a.time || '').localeCompare(b.time || ''));

  // 現在時刻から「次の予定（NEXT）」を特定する
  const currentMinutes = today.getHours() * 60 + today.getMinutes();
  const nextEntry =
    scheduleEntries.find((entry) => timeToMinutes(entry.time) >= currentMinutes) ||
    scheduleEntries[0];

  const handleAddSubmit = (e) => {
    e.preventDefault();
    if (!newDestTitle.trim()) return;
    onAddDestination({
      id: `dest-${Date.now()}`,
      title: newDestTitle.trim(),
      time: newDestTime,
      notifyTime: newDestNotifyTime
    });
    setNewDestTitle('');
    setShowAddForm(false);
  };

  const handleQuickPreset = (preset) => {
    setNewDestTitle(preset.title);
    setNewDestTime(preset.time);
    setNewDestNotifyTime(preset.notifyTime);
  };

  return (
    <div className="view-container home-view">
      {/* ヘッダー部分（ログイン不要設計＋スマートな稼働ステータスバッジ） */}
      <header className="home-header">
        <div>
          <p className="date-label">{dateLabel}</p>
          <h1 className="greeting-title">{greeting}</h1>
        </div>
        <div className="home-status-pill" title="設定した通知時刻での定刻自動通知および手動テスト通知が稼働中です">
          <CheckCircle2 size={14} className="status-pill-icon" />
          <span>
            {isDemoWeather
              ? 'デモ天気モード'
              : `${weather.providerLabel || 'Open-Meteo'}連携中`}
          </span>
        </div>
      </header>

      {/* 通知がすべてオフのときの警告表示（仕様書 4.5 対応） */}
      {allNotificationsOff && (
        <div className="warning-banner" onClick={() => onNavigate('settings')}>
          <AlertTriangle size={18} />
          <span>現在すべての通知がオフになっています。タップして通知設定を確認できます。</span>
        </div>
      )}

      {/* 天気取得エラー時の表示（仕様書 4.5 対応） */}
      {weatherError && (
        <div className="error-banner">
          <div className="error-banner-text">
            <AlertTriangle size={18} />
            <span>{weatherError}</span>
          </div>
          <button type="button" className="retry-btn" onClick={onRetryWeather}>
            <RefreshCw size={14} /> 再試行
          </button>
        </div>
      )}

      {/* メイン天気カード */}
      <section className={`weather-card ${weather.weatherType === 'sunny' ? 'weather-card-sunny' : ''}`}>
        <div className="weather-card-bg-circle" />
        <div className="weather-card-top">
          <div className="location-badge">
            <MapPin size={16} className="location-pin-icon" />
            <span>{weather.regionName}</span>
          </div>
          <div className="weather-card-status">
            <span className={`weather-source-label ${isDemoWeather ? 'demo' : 'real'}`}>
              {isDemoWeather ? 'デモ予報' : weather.providerLabel || 'Open-Meteo'}
            </span>
            <span className="updated-time">
              {weatherLoading ? '取得中...' : `${weather.updatedAt} 更新`}
            </span>
            {!isDemoWeather && (
              <button
                type="button"
                className="weather-mini-refresh-btn"
                onClick={onRetryWeather}
                title="最新の天気を再取得"
              >
                <RefreshCw size={12} className={weatherLoading ? 'spin-anim' : ''} />
              </button>
            )}
          </div>
        </div>

        <div className="weather-card-middle">
          <div className="weather-temp-group">
            <div className="temperature-value">{weather.temperature}°</div>
            <div className="weather-summary-text">{weather.summary}</div>
          </div>
          <div className="weather-illustration-wrap">
            <WeatherIllustration weatherType={weather.weatherType} />
          </div>
        </div>

        <div className="weather-card-divider" />

        <div className="weather-card-bottom">
          <div className="rain-prob-header">
            <span className="rain-prob-label">予定時間帯の最大降水確率</span>
            <span className="rain-prob-value">{weather.precipitationProbability}%</span>
          </div>
          <div className="rain-progress-track">
            <div
              className="rain-progress-fill"
              style={{ width: `${Math.min(100, Math.max(0, weather.precipitationProbability))}%` }}
            />
          </div>
          <p className="rain-start-caption">{weather.rainStartText}</p>

          {/* 時間帯別・雨の推移ミニチャート（6時〜21時） */}
          {hourlySlots.length > 0 && (
            <div className="hourly-mini-chart">
              <div className="hourly-chart-header">
                <span>時間帯別の降水確率推移</span>
                <span className="hourly-chart-legend">
                  <i className="legend-dot" /> 外出〜帰宅の予定枠
                </span>
              </div>
              <div className="hourly-slots-grid">
                {hourlySlots.map((slot) => (
                  <div
                    key={slot.hour}
                    className={`hourly-slot-col ${slot.isTargetWindow ? 'in-window' : ''} ${
                      slot.isRainy ? 'is-rainy' : ''
                    }`}
                  >
                    <span className="hourly-slot-prob">{slot.prob}%</span>
                    <div className="hourly-bar-track">
                      <div
                        className="hourly-bar-fill"
                        style={{ height: `${Math.max(12, slot.prob)}%` }}
                      />
                    </div>
                    <span className="hourly-slot-time">{slot.label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 傘の判定カード（現在の傘の場所とクロス判定するスマートアドバイス付き） */}
      <section className="judgment-card judgment-card-static">
        <div className={`judgment-icon-box ${!isUmbrellaNeeded ? 'judgment-icon-sunny' : ''}`}>
          <Umbrella size={24} />
        </div>
        <div className="judgment-content">
          <div className="judgment-top-line">
            <span className={`judgment-eyebrow ${!isUmbrellaNeeded ? 'eyebrow-sunny' : ''}`}>
              {eyebrowText}
            </span>
            <span className="threshold-mini-tag">しきい値 {settings.rainThreshold}%</span>
          </div>
          <strong className="judgment-title">{mainJudgmentTitle}</strong>
          <span className="judgment-reason">{weather.judgmentReason}</span>

          <button
            type="button"
            className={`judgment-umbrella-cross-pill tone-${crossAdvice.tone}`}
            onClick={() => onNavigate('umbrella')}
            title="タップして傘の状態画面を開く"
          >
            <span>{crossAdvice.text}</span>
            <ChevronRight size={14} />
          </button>
        </div>
      </section>

      {/* 今日の予定セクション（個別目的地の追加・削除に対応） */}
      <section className="schedule-section">
        <div className="section-header-row">
          <div>
            <span className="section-en-label">TODAY</span>
            <h2 className="section-jp-title">今日の予定</h2>
          </div>
          <button
            type="button"
            className="text-action-link"
            onClick={() => onNavigate('settings')}
          >
            設定を変更
          </button>
        </div>

        <div className="schedule-card">
          {scheduleEntries.map((entry, idx) => {
            const isLast = idx === scheduleEntries.length - 1;
            const isNext = nextEntry && nextEntry.id === entry.id;
            const dotClass =
              entry.type === 'departure'
                ? 'timeline-dot-teal'
                : entry.type === 'return'
                ? 'timeline-dot-orange'
                : 'timeline-dot-purple';
            const boxClass =
              entry.type === 'departure'
                ? 'icon-box-teal'
                : entry.type === 'return'
                ? 'icon-box-orange'
                : 'icon-box-purple';

            return (
              <div
                key={entry.id}
                className={`schedule-row ${isNext ? 'schedule-row-next' : ''}`}
              >
                <div className="timeline-col">
                  <span className={`timeline-dot ${dotClass}`} />
                  {!isLast && <span className="timeline-line" />}
                </div>
                <div className="schedule-time">{formatShortTime(entry.time)}</div>
                <div className={`schedule-icon-box ${boxClass}`}>
                  {entry.type === 'departure' && <Briefcase size={18} />}
                  {entry.type === 'return' && <Home size={18} />}
                  {entry.type === 'custom' && <Navigation size={18} />}
                </div>
                <div className="schedule-info">
                  <div className="schedule-title-row">
                    <strong className="schedule-item-title">{entry.title}</strong>
                    {isNext && <span className="next-schedule-badge">NEXT</span>}
                  </div>
                  <span className="schedule-item-sub">{entry.subText}</span>
                </div>
                <div className="schedule-row-actions">
                  {onTriggerScheduleNotification && (
                    <button
                      type="button"
                      className="schedule-test-fire-btn"
                      onClick={() => onTriggerScheduleNotification(entry)}
                      title="この予定の通知を今すぐテスト表示します"
                    >
                      <Bell size={12} />
                      <span>試す</span>
                    </button>
                  )}
                  {entry.isCustom && (
                    <button
                      type="button"
                      className="remove-dest-btn"
                      onClick={() => onRemoveDestination(entry.id)}
                      title="この予定を削除"
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}

          {/* カード内の下部から目的地・予定を追加できるスマートなボタン */}
          <div className="schedule-add-footer">
            <button
              type="button"
              className="add-dest-inline-btn"
              onClick={() => setShowAddForm((prev) => !prev)}
            >
              <Plus size={14} />
              <span>{showAddForm ? '入力フォームを閉じる' : '目的地・予定を追加する'}</span>
            </button>
          </div>
        </div>

        {/* 目的地追加フォーム（開閉式） */}
        {showAddForm && (
          <form className="add-destination-card" onSubmit={handleAddSubmit}>
            <div className="add-dest-header">
              <strong>新しい目的地・予定を追加</strong>
              <span>よく行く場所をワンタップ入力、または自由に入力できます</span>
            </div>

            <div className="quick-dest-presets">
              {QUICK_DESTINATIONS.map((p) => (
                <button
                  key={p.title}
                  type="button"
                  className="quick-preset-chip"
                  onClick={() => handleQuickPreset(p)}
                >
                  ＋ {p.title} ({p.time})
                </button>
              ))}
            </div>

            <div className="add-dest-fields">
              <div className="add-dest-field-main">
                <label className="time-field-label">目的地・予定名</label>
                <input
                  type="text"
                  placeholder="例：大学へ出発、買い物、塾のお迎え など"
                  value={newDestTitle}
                  onChange={(e) => setNewDestTitle(e.target.value)}
                  className="dest-text-input"
                  required
                />
              </div>
              <div className="add-dest-field-time">
                <label className="time-field-label">出発・移動時刻</label>
                <input
                  type="time"
                  value={newDestTime}
                  onChange={(e) => {
                    setNewDestTime(e.target.value);
                    setNewDestNotifyTime(calcThirtyMinBefore(e.target.value));
                  }}
                  className="time-input-control"
                />
              </div>
              <div className="add-dest-field-time">
                <label className="time-field-label">通知時刻</label>
                <input
                  type="time"
                  value={newDestNotifyTime}
                  onChange={(e) => setNewDestNotifyTime(e.target.value)}
                  className="time-input-control"
                />
              </div>
            </div>

            <div className="add-dest-actions">
              <button
                type="button"
                className="dest-cancel-btn"
                onClick={() => setShowAddForm(false)}
              >
                キャンセル
              </button>
              <button type="submit" className="dest-submit-btn">
                この予定を追加する
              </button>
            </div>
          </form>
        )}
      </section>

      {/* スマートタグ・傘の状態カード（未登録時とデモ登録時を明確に区別し、勘違いを防止） */}
      <button
        type="button"
        className="smarttag-summary-card"
        onClick={() => onNavigate('umbrella')}
      >
        <div className="smarttag-icon-box">
          <Bluetooth size={18} className="desktop-only-icon" />
          <Umbrella size={18} className="mobile-only-icon" />
        </div>
        <div className="smarttag-summary-info">
          <span className="smarttag-eyebrow">
            {umbrellaProfile?.isRegistered
              ? `マイ傘（デモ登録）：${umbrellaProfile.name}（${umbrellaProfile.shortTagLabel || 'AirTag 併用'}）`
              : 'マイ傘・スマートタグ連携（実機未接続）'}
          </span>
          <strong className="smarttag-status-title">
            {umbrellaProfile?.isRegistered
              ? umbrellaStatus.statusText
              : `マイ傘は未登録です（デモ状態：${umbrellaStatus.statusText}）`}
          </strong>
        </div>
        <div
          className={`smarttag-connection-right ${
            umbrellaProfile?.isRegistered ? '' : 'demo-status-right'
          }`}
        >
          {umbrellaProfile?.isRegistered ? (
            <>
              <span className="status-dot-green" />
              <span>デモ登録中</span>
            </>
          ) : (
            <span>未登録・仕組みを見る</span>
          )}
          <ChevronRight size={16} className="chevron-muted" />
        </div>
      </button>
    </div>
  );
}
