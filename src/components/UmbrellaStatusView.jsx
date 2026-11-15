import React, { useState, useEffect } from 'react';
import {
  RefreshCw,
  Check,
  Bluetooth,
  BatteryCharging,
  MapPin,
  Umbrella,
  Send,
  Edit3,
  Radio,
  ShieldCheck,
  Sparkles
} from 'lucide-react';

// 傘のカラーパレット定義（イラストのキャノピー色と完全連動）
const UMBRELLA_COLORS = [
  {
    id: 'teal',
    name: 'ティールブルー',
    canopy: '#2D7484',
    fold: '#5696A4',
    tip: '#2A7282'
  },
  {
    id: 'navy',
    name: 'クラシックネイビー',
    canopy: '#284268',
    fold: '#4E6D9A',
    tip: '#1D314F'
  },
  {
    id: 'coral',
    name: 'テラコッタレッド',
    canopy: '#B85242',
    fold: '#D87A6B',
    tip: '#943D2F'
  },
  {
    id: 'olive',
    name: 'モスグリーン',
    canopy: '#3B6E56',
    fold: '#62987F',
    tip: '#2A523F'
  },
  {
    id: 'lavender',
    name: 'ミスティパープル',
    canopy: '#64548C',
    fold: '#8C7BB5',
    tip: '#4C3F6E'
  }
];

// スマートタグ＆センサー連携方式の選択肢（仕様書 第7章・第8章準拠）
const TAG_TYPE_OPTIONS = [
  {
    id: 'airtag_sensor',
    label: 'Apple AirTag ＋ 傘立てセンサー',
    shortTagLabel: 'AirTag 併用',
    desc: '玄関・会社の在否は傘立てセンサー（ESP32）で検知し、外出先での置き忘れ通知はiPhone標準の「探す」アプリで補完する構成です。'
  },
  {
    id: 'tile_sensor',
    label: 'Tile / SmartTrack ＋ 傘立てセンサー',
    shortTagLabel: 'Tile 併用',
    desc: 'iPhone・Androidの両端末に対応。自宅・会社の傘立て検知と、外出先でのスマートタグ通知を組み合わせたハイブリッド構成です。'
  },
  {
    id: 'ble_beacon',
    label: 'BLEスマートタグ直接検知（ESP32）',
    shortTagLabel: 'BLEビーコン検知',
    desc: '傘に取り付けたBLEビーコンタグの電波強度（RSSI）を、玄関・会社のESP32センサーが直接読み取って自動判定する構成です。'
  }
];

// 傘のニックネーム1タップ候補
const UMBRELLA_NAME_PRESETS = [
  'いつもの傘',
  'お気に入りの長傘',
  '通勤用の折りたたみ傘',
  'ビニール傘（玄関用）'
];

// Figmaの「傘＋スマートタグ」イラストを忠実に再現＋登録カラー連動したSVGコンポーネント
function UmbrellaTagIllustration({ isPresent, colorId = 'teal' }) {
  const palette =
    UMBRELLA_COLORS.find((c) => c.id === colorId) || UMBRELLA_COLORS[0];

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
          stroke={palette.tip}
          strokeWidth="4"
          strokeLinecap="round"
        />

        {/* 傘の内側（白い布地部分） */}
        <path
          d="M42 78C62 69 158 69 178 78C162 52 138 36 110 36C82 36 58 52 42 78Z"
          fill="#FFFFFF"
          fillOpacity="0.88"
        />

        {/* 傘の外側キャノピー（登録した傘カラーに連動） */}
        <path
          d="M40 76C40 46 71.34 26 110 26C148.66 26 180 46 180 76C158 67 135 67 110 68C85 67 62 67 40 76Z"
          fill={palette.canopy}
          style={{ transition: 'fill 0.25s ease' }}
        />
        {/* 傘の折り目ハイライト */}
        <path
          d="M110 26C92 40 82 55 80 70"
          stroke={palette.fold}
          strokeWidth="1.5"
          strokeOpacity="0.6"
        />
        <path
          d="M110 26C128 40 138 55 140 70"
          stroke={palette.fold}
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
          <g className="tag-radio-waves" stroke={palette.canopy} strokeWidth="2.2" strokeLinecap="round">
            <path className="wave-inner" d="M168 58C173 62 175 68 173 74" />
            <path className="wave-outer" d="M174 52C182 58 184 68 181 78" />
          </g>
        )}
      </g>
    </svg>
  );
}

export default function UmbrellaStatusView({
  umbrellaStatus,
  umbrellaProfile,
  onSaveUmbrellaProfile,
  onUnregisterUmbrellaProfile,
  onCycleUmbrellaState,
  onSetUmbrellaLocation
}) {
  const [refreshing, setRefreshing] = useState(false);
  const isRegistered = Boolean(umbrellaProfile?.isRegistered);

  // マイ傘（1本限定）の編集フォーム開閉・入力ステート
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [draftName, setDraftName] = useState(umbrellaProfile?.name || 'いつもの傘');
  const [draftTagType, setDraftTagType] = useState(
    umbrellaProfile?.tagType || 'airtag_sensor'
  );
  const [draftPairingId, setDraftPairingId] = useState(
    umbrellaProfile?.pairingId || 'umbrella_stand_01'
  );
  const [draftColorId, setDraftColorId] = useState(
    umbrellaProfile?.colorId || 'teal'
  );

  // ペアリング検索シミュレーション用ステート
  const [pairingScanning, setPairingScanning] = useState(false);
  const [pairingMessage, setPairingMessage] = useState('');
  const [savedBanner, setSavedBanner] = useState('');

  useEffect(() => {
    if (umbrellaProfile) {
      setDraftName(umbrellaProfile.name || 'いつもの傘');
      setDraftTagType(umbrellaProfile.tagType || 'airtag_sensor');
      setDraftPairingId(umbrellaProfile.pairingId || 'umbrella_stand_01');
      setDraftColorId(umbrellaProfile.colorId || 'teal');
    }
  }, [umbrellaProfile]);

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 500);
  };

  // ペアリング検索テスト演出（実機なしでのシミュレーション説明用）
  const handleSimulatePairing = () => {
    setPairingScanning(true);
    setPairingMessage('周辺のスマートタグ・傘立てセンサーを検索中（デモ演出）...');
    setTimeout(() => {
      setPairingScanning(false);
      const code = draftPairingId.trim() || 'umbrella_stand_01';
      setDraftPairingId(code);
      setPairingMessage(`✅ デモシミュレーション：ID「${code}」との紐付けを確認しました！`);
    }, 800);
  };

  // マイ傘（1本）のデモ登録保存処理
  const handleSaveProfileSubmit = (e) => {
    e.preventDefault();
    const selectedTag =
      TAG_TYPE_OPTIONS.find((t) => t.id === draftTagType) || TAG_TYPE_OPTIONS[0];
    const now = new Date();
    const timeStr = `${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')} デモ登録`;

    if (onSaveUmbrellaProfile) {
      onSaveUmbrellaProfile({
        isRegistered: true,
        name: draftName.trim() || 'いつもの傘',
        tagType: selectedTag.id,
        tagLabel: selectedTag.label,
        shortTagLabel: selectedTag.shortTagLabel,
        pairingId: draftPairingId.trim() || 'umbrella_stand_01',
        colorId: draftColorId,
        updatedAt: timeStr
      });
    }
    setIsEditingProfile(false);
    setPairingMessage('');
    setSavedBanner('マイ傘（1本）をデモ登録しました！ホーム画面の表示も連動して切り替わります。');
    setTimeout(() => setSavedBanner(''), 3200);
  };

  // 未登録状態へリセットする処理
  const handleResetToUnregistered = () => {
    if (onUnregisterUmbrellaProfile) {
      onUnregisterUmbrellaProfile();
    }
    setIsEditingProfile(false);
    setPairingMessage('');
    setSavedBanner('マイ傘の登録を解除し、初期状態（未登録・実機未接続）に戻しました。');
    setTimeout(() => setSavedBanner(''), 3000);
  };

  const activeColorId = isEditingProfile
    ? draftColorId
    : umbrellaProfile?.colorId || 'teal';
  const activeColorObj =
    UMBRELLA_COLORS.find((c) => c.id === activeColorId) || UMBRELLA_COLORS[0];

  return (
    <div className="view-container umbrella-view">
      {/* ヘッダー */}
      <header className="page-header-with-badge">
        <div>
          <span className="section-en-label">MY UMBRELLA &amp; TAG</span>
          <h1 className="page-main-title">傘の状態</h1>
          <p className="page-subtitle">
            ログイン不要であなたのマイ傘（1本）とスマートタグ・傘立てセンサーを紐付けて見守ります。
          </p>
        </div>
        <button
          type="button"
          className={`circle-icon-btn ${refreshing ? 'spinning' : ''}`}
          onClick={handleRefresh}
          title="状態の表示を更新"
        >
          <RefreshCw size={18} />
        </button>
      </header>

      {/* メイン状態カード */}
      <section className="umbrella-hero-card">
        <div className="hero-top-row">
          <span className="tag-demo-pill">
            {isRegistered ? 'デモ登録中（シミュレーション）' : '未登録（デモ表示中）'}
          </span>
          <span className="hero-umbrella-name-pill">
            {isEditingProfile
              ? `☂️ プレビュー：${draftName || 'いつもの傘'}`
              : isRegistered
              ? `☂️ マイ傘：${umbrellaProfile.name}`
              : '☂️ マイ傘：未登録（実機未接続）'}
          </span>
        </div>

        <div className="hero-illustration-area">
          <UmbrellaTagIllustration
            isPresent={umbrellaStatus.umbrellaPresent}
            colorId={activeColorId}
          />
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
              style={{ width: `${umbrellaStatus.batteryPercent}%` }}
            />
          </div>
        </div>
        <div className="metric-divider" />
        <div className="metric-col">
          <MapPin size={18} className="metric-icon" />
          <span className="metric-label">検知場所</span>
          <strong className="metric-value">{umbrellaStatus.locationLabel}</strong>
        </div>
      </section>

      {/* 登録中のマイ傘（1本のみ登録可能・初期状態は「未登録」で矛盾を防止） */}
      <section className="device-section">
        <div className="section-header-row">
          <div>
            <span className="section-en-label">MY UMBRELLA REGISTRATION (MAX 1)</span>
            <h3 className="section-jp-title">マイ傘の登録（1本のみ）</h3>
          </div>
          <div className="device-header-actions">
            {isRegistered && (
              <button
                type="button"
                className="unregister-reset-btn"
                onClick={handleResetToUnregistered}
                title="未登録（初期状態）に戻します"
              >
                未登録に戻す
              </button>
            )}
            <button
              type="button"
              className="text-action-link"
              onClick={() => setIsEditingProfile((prev) => !prev)}
            >
              <Edit3 size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
              {isEditingProfile
                ? 'フォームを閉じる'
                : isRegistered
                ? '登録内容を変更'
                : '＋ デモ登録を試す'}
            </button>
          </div>
        </div>

        {/* 現在の登録状態カード（未登録時とデモ登録時を明確に出し分け） */}
        {isRegistered ? (
          <div className="device-item-card">
            <div
              className="schedule-icon-box"
              style={{
                backgroundColor: `${activeColorObj.canopy}1A`,
                color: activeColorObj.canopy
              }}
            >
              <Umbrella size={19} />
            </div>
            <div className="device-info">
              <div className="device-name-row">
                <strong className="device-name">{umbrellaProfile.name}</strong>
                <span className="device-id-code">
                  ID: {umbrellaProfile.pairingId || 'umbrella_stand_01'}
                </span>
              </div>
              <span className="device-model">
                {umbrellaProfile.tagLabel}（傘カラー：{activeColorObj.name}）
              </span>
            </div>
            <div className="device-status-right">
              <span className="status-dot-green" />
              <span>デモ登録中</span>
            </div>
          </div>
        ) : (
          <div className="device-item-card device-unregistered-card">
            <div className="schedule-icon-box icon-box-teal">
              <Umbrella size={19} />
            </div>
            <div className="device-info">
              <strong className="device-name">マイ傘は未登録です</strong>
              <span className="device-model">
                実機・スマートタグは未接続です。「＋ デモ登録を試す」から1本の傘の登録フローを体験できます。
              </span>
            </div>
            <div className="device-status-demo">未登録</div>
          </div>
        )}

        {/* 保存・リセット完了トースト */}
        {savedBanner && (
          <div className="saved-toast">
            <Check size={16} />
            <span>{savedBanner}</span>
          </div>
        )}

        {/* マイ傘＆スマートタグ登録・ペアリング編集フォーム（開閉式） */}
        {isEditingProfile && (
          <form className="umbrella-register-card" onSubmit={handleSaveProfileSubmit}>
            <div className="register-card-header">
              <div className="register-title-row">
                <Sparkles size={16} className="text-teal" />
                <strong>マイ傘（1本）とスマートタグの登録・紐付け</strong>
              </div>
              <p>
                ログイン機能を使わずに、端末内のペアリングID（合言葉）であなたの1本の傘とセンサーを1対1で紐付けます。
              </p>
            </div>

            {/* Step 1: 傘のニックネーム */}
            <div className="register-field-block">
              <label className="register-field-label">1. 傘のニックネーム（1本のみ登録）</label>
              <div className="quick-dest-presets">
                {UMBRELLA_NAME_PRESETS.map((presetName) => (
                  <button
                    key={presetName}
                    type="button"
                    className={`quick-preset-chip ${
                      draftName === presetName ? 'active-chip' : ''
                    }`}
                    onClick={() => setDraftName(presetName)}
                  >
                    ☂️ {presetName}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                placeholder="例：いつもの青い傘、お気に入りの長傘"
                className="dest-text-input"
                maxLength={28}
                required
              />
            </div>

            {/* Step 2: 傘のカラー（上のイラストにリアルタイム反映） */}
            <div className="register-field-block">
              <label className="register-field-label">
                2. 傘のカラー（上の傘イラストに連動します）
              </label>
              <div className="umbrella-color-picker">
                {UMBRELLA_COLORS.map((col) => (
                  <button
                    key={col.id}
                    type="button"
                    className={`color-swatch-btn ${
                      draftColorId === col.id ? 'selected' : ''
                    }`}
                    onClick={() => setDraftColorId(col.id)}
                  >
                    <span
                      className="swatch-circle"
                      style={{ backgroundColor: col.canopy }}
                    />
                    <span className="swatch-label">{col.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Step 3: スマートタグ・センサー連携方式 */}
            <div className="register-field-block">
              <label className="register-field-label">
                3. 連携するスマートタグ・検知方式
              </label>
              <div className="tag-type-options-list">
                {TAG_TYPE_OPTIONS.map((opt) => (
                  <label
                    key={opt.id}
                    className={`tag-type-option-card ${
                      draftTagType === opt.id ? 'selected' : ''
                    }`}
                    onClick={() => setDraftTagType(opt.id)}
                  >
                    <input
                      type="radio"
                      name="tagType"
                      value={opt.id}
                      checked={draftTagType === opt.id}
                      onChange={() => setDraftTagType(opt.id)}
                    />
                    <div className="tag-type-option-body">
                      <strong>{opt.label}</strong>
                      <span>{opt.desc}</span>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {/* Step 4: ペアリングID（デバイスID）と検索テスト */}
            <div className="register-field-block">
              <label className="register-field-label">
                4. ペアリングID（傘立てセンサー／タグ識別コード）
              </label>
              <div className="pairing-input-row">
                <input
                  type="text"
                  value={draftPairingId}
                  onChange={(e) => setDraftPairingId(e.target.value)}
                  placeholder="例：umbrella_stand_01"
                  className="dest-text-input"
                  required
                />
                <button
                  type="button"
                  className="pairing-scan-btn"
                  onClick={handleSimulatePairing}
                  disabled={pairingScanning}
                >
                  <Radio size={14} className={pairingScanning ? 'spin-anim' : ''} />
                  <span>{pairingScanning ? '検索中...' : '通信テスト'}</span>
                </button>
              </div>
              {pairingMessage && (
                <p className="pairing-feedback-text">{pairingMessage}</p>
              )}
            </div>

            {/* 置き忘れ防止の役割分担ガイド（仕様書 第8章準拠） */}
            <div className="smarttag-role-guide">
              <ShieldCheck size={16} className="text-teal" />
              <div>
                <strong>スマートタグ併用の役割分担について</strong>
                <p>
                  玄関・会社の在否判定と出発・帰宅リマインドは本アプリ（ameyaka）が行い、外出先（コンビニや電車内）での置き忘れ通知はスマートタグ側アプリ（「探す」や「Tile」）が担うことで、ログイン不要かつ電池消費を抑えて傘を守ります。
                </p>
              </div>
            </div>

            <div className="add-dest-actions">
              <button
                type="button"
                className="dest-cancel-btn"
                onClick={() => setIsEditingProfile(false)}
              >
                キャンセル
              </button>
              <button type="submit" className="dest-submit-btn">
                この内容でデモ登録する（1本のみ）
              </button>
            </div>
          </form>
        )}
      </section>

      {/* 発表会・プレゼン説明用：実機スマートタグがなくても流れを視覚的に説明できる3ステップ図解 */}
      <section className="smarttag-flow-explain-card">
        <div className="flow-explain-header">
          <span className="section-en-label">HOW IT WORKS</span>
          <h3 className="flow-explain-title">スマートタグ＆傘立てセンサー連携の流れ（構想・仕様）</h3>
          <p className="flow-explain-sub">
            ログイン機能を使わず、1人1本の傘を以下の3ステップで見守る設計です。
          </p>
        </div>

        <div className="flow-steps-grid">
          <div className="flow-step-item">
            <span className="flow-step-badge">STEP 1</span>
            <strong>傘1本にタグを付けID登録</strong>
            <p>
              手持ちの傘（1本）にスマートタグを取り付け、アプリに傘の名前とペアリングIDを登録します（アカウント登録は不要）。
            </p>
          </div>
          <div className="flow-step-item">
            <span className="flow-step-badge">STEP 2</span>
            <strong>玄関・会社と外出先で分担検知</strong>
            <p>
              自宅・会社の傘立てにあるかはセンサーで検知し、コンビニ等の外出先での置き忘れはタグ標準アプリ（「探す」等）で通知します。
            </p>
          </div>
          <div className="flow-step-item">
            <span className="flow-step-badge">STEP 3</span>
            <strong>雨の日だけ状況に合わせて通知</strong>
            <p>
              雨予報の日の出発10分前に「まだ傘が玄関にあるときだけ」強化通知を出し、帰りは「会社に置き傘があるか」で文面を出し分けます。
            </p>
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
        登録したマイ傘情報はお使いのブラウザー（LocalStorage）に保存されます。現在位置ステータスは上のボタンでデモ切り替えが可能です。
      </p>
    </div>
  );
}
