import React, { useState } from 'react';
import {
  RefreshCw,
  Check,
  Bluetooth,
  BatteryCharging,
  MapPin,
  Umbrella,
  Send
} from 'lucide-react';

// Figmaの「傘＋スマートタグ」イラストを忠実に再現したSVGコンポーネント
function UmbrellaTagIllustration({ isPresent }) {
  return (
    <svg
      className="umbrella-hero-svg"
      viewBox="0 0 220 180"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* 傘の影 */}
      <ellipse cx="115" cy="162" rx="44" ry="7" fill="#152930" fillOpacity="0.06" />

      <g transform="rotate(-8 110 90)">
        {/* 傘の柄（シャフトとJ字ハンドル） */}
        <line
          x1="110"
          y1="68"
          x2="110"
          y2="142"
          stroke="#3E545C"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M110 142V148C110 153.523 114.477 158 120 158C125.523 158 130 153.523 130 148V140"
          stroke="#3E545C"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        {/* 傘の先端（石突） */}
        <line
          x1="110"
          y1="22"
          x2="110"
          y2="30"
          stroke="#2A7282"
          strokeWidth="4"
          strokeLinecap="round"
        />

        {/* 傘の内側（白い布地部分） */}
        <path
          d="M42 78C62 69 158 69 178 78C162 52 138 36 110 36C82 36 58 52 42 78Z"
          fill="#FFFFFF"
          fillOpacity="0.88"
        />

        {/* 傘の外側キャノピー（ティールブルー） */}
        <path
          d="M40 76C40 46 71.34 26 110 26C148.66 26 180 46 180 76C158 67 135 67 110 68C85 67 62 67 40 76Z"
          fill="#2D7484"
        />
        {/* 傘の折り目ハイライト */}
        <path
          d="M110 26C92 40 82 55 80 70"
          stroke="#5696A4"
          strokeWidth="1.5"
          strokeOpacity="0.6"
        />
        <path
          d="M110 26C128 40 138 55 140 70"
          stroke="#5696A4"
          strokeWidth="1.5"
          strokeOpacity="0.6"
        />

        {/* オレンジ色のスマートタグ（白い縁取り付き） */}
        <g transform="translate(132, 68) rotate(12)">
          <rect
            x="0"
            y="0"
            width="28"
            height="38"
            rx="10"
            fill="#DC8B58"
            stroke="#FFFFFF"
            strokeWidth="3.5"
          />
          <circle cx="14" cy="11" r="3" fill="#FFFFFF" fillOpacity="0.9" />
        </g>

        {/* 電波マーク（パルスアニメーション対応） */}
        {isPresent && (
          <g className="tag-radio-waves" stroke="#2A7282" strokeWidth="2.2" strokeLinecap="round">
            <path className="wave-inner" d="M168 58C173 62 175 68 173 74" />
            <path className="wave-outer" d="M174 52C182 58 184 68 181 78" />
          </g>
        )}
      </g>
    </svg>
  );
}

export default function UmbrellaStatusView({ umbrellaStatus, onCycleUmbrellaState, onSetUmbrellaLocation }) {
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 500);
  };

  return (
    <div className="view-container umbrella-view">
      {/* ヘッダー */}
      <header className="page-header-with-badge">
        <div>
          <span className="section-en-label">SENSOR DEMO</span>
          <h1 className="page-main-title">傘の状態</h1>
          <p className="page-subtitle">
            センサー連携は未実装です。表示中の位置・接続・電池残量はデモ値です。
          </p>
        </div>
        <button
          type="button"
          className={`circle-icon-btn ${refreshing ? 'spinning' : ''}`}
          onClick={handleRefresh}
          title="デモ状態の表示を更新"
        >
          <RefreshCw size={18} />
        </button>
      </header>

      {/* メイン状態カード */}
      <section className="umbrella-hero-card">
        <div className="hero-top-row">
          <span className="tag-demo-pill">
            {umbrellaStatus.badgeText}
          </span>
        </div>

        <div className="hero-illustration-area">
          <UmbrellaTagIllustration isPresent={umbrellaStatus.umbrellaPresent} />
        </div>

        <p className="last-checked-text">
          デモ状態：{refreshing ? '更新中...' : umbrellaStatus.lastChecked}
        </p>
        <h2 className="umbrella-main-status-title">{umbrellaStatus.statusText}</h2>

        <div className="detection-method-chip">
          <Check size={14} />
          <span>{umbrellaStatus.detectionChip}</span>
        </div>
      </section>

      {/* 3列ステータス詳細カード */}
      <section className="umbrella-metrics-card">
        <div className="metric-col">
          <Bluetooth size={18} className="metric-icon" />
          <span className="metric-label">接続</span>
          <strong className="metric-value">{umbrellaStatus.connectionLabel}</strong>
        </div>
        <div className="metric-divider" />
        <div className="metric-col">
          <BatteryCharging size={18} className="metric-icon" />
          <span className="metric-label">バッテリー</span>
          <strong className="metric-value">{umbrellaStatus.batteryPercent}%</strong>
          <div className="battery-mini-bar">
            <div
              className="battery-mini-fill"
              style={{ width: `${ umbrellaStatus.batteryPercent }%` }}
            />
          </div>
        </div>
        <div className="metric-divider" />
        <div className="metric-col">
          <MapPin size={18} className="metric-icon" />
          <span className="metric-label">登録場所</span>
          <strong className="metric-value">{umbrellaStatus.locationLabel}</strong>
        </div>
      </section>

      {/* 登録中のタグ */}
      <section className="device-section">
        <span className="section-en-label">DEVICE DEMO</span>
        <h3 className="section-jp-title">デモ用デバイス</h3>

        <div className="device-item-card">
          <div className="schedule-icon-box icon-box-teal">
            <Umbrella size={18} />
          </div>
          <div className="device-info">
            <strong className="device-name">デモ用センサー</strong>
            <span className="device-model">実機・スマートタグ未接続</span>
          </div>
          <div className="device-status-demo">
            未接続
          </div>
        </div>
      </section>

      {/* デモ状態を切り替えるボタン（Figma再現 ＋ 状態インジケータ） */}
      <button
        type="button"
        className="demo-toggle-full-btn"
        onClick={onCycleUmbrellaState}
      >
        <Send size={16} />
        <span>デモ状態を切り替える</span>
      </button>

      {/* 発表時に特定の状態へ1タップで切り替えられるサブセレクタ */}
      <div className="demo-quick-state-pills">
        <button
          type="button"
          className={`quick-state-pill ${umbrellaStatus.location === 'home' ? 'active' : ''}`}
          onClick={() => onSetUmbrellaLocation('home')}
        >
          🏠 玄関にあり（強化通知デモ）
        </button>
        <button
          type="button"
          className={`quick-state-pill ${umbrellaStatus.location === 'office' ? 'active' : ''}`}
          onClick={() => onSetUmbrellaLocation('office')}
        >
          🏢 会社にあり（帰宅前通知Aのデモ）
        </button>
        <button
          type="button"
          className={`quick-state-pill ${umbrellaStatus.location === 'unknown' ? 'active' : ''}`}
          onClick={() => onSetUmbrellaLocation('unknown')}
        >
          🚶 持ち出し中・場所不明（帰宅前通知Bのデモ）
        </button>
      </div>

      <p className="umbrella-footnote">
        現在は実機からデータを取得していません。上のボタンで切り替えたデモ状態を表示しています。
      </p>
    </div>
  );
}
