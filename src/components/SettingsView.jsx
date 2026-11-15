import React, { useState } from 'react';
import {
  Briefcase,
  Home,
  Bell,
  Clock,
  CloudRain,
  Info,
  ShieldCheck,
  Check,
  Settings,
  MapPin,
  AlertTriangle,
  Send
} from 'lucide-react';
import { PRESET_REGIONS } from '../data/regions';

export default function SettingsView({
  settings,
  weatherSource,
  onSaveSettings,
  onTriggerNotification
}) {
  // 編集中のローカルステート
  const [draft, setDraft] = useState({ ...settings });
  const [savedToast, setSavedToast] = useState(false);

  // 有効な通知件数をカウント
  const enabledCount =
    (draft.enableDeparture ? 1 : 0) +
    (draft.enableReturn ? 1 : 0) +
    (draft.enableEnhanced ? 1 : 0);

  const handleToggle = (key) => {
    setDraft((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleChange = (key, value) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSaveSettings(draft);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2800);
  };

  // テスト通知発火前に現在の入力内容も反映する
  const handleTestFire = (type, forceLocation = null) => {
    onSaveSettings(draft);
    onTriggerNotification(type, forceLocation, draft);
  };

  return (
    <form className="view-container settings-view" onSubmit={handleSubmit}>
      {/* ヘッダー */}
      <header className="page-header">
        <span className="section-en-label">NOTIFICATION</span>
        <h1 className="page-main-title">通知設定</h1>
        <p className="page-subtitle">
          通知条件の設定と手動テストができます。設定時刻での自動通知は未実装です。
        </p>
      </header>

      {/* 1. 通知タイミングカード */}
      <section className="settings-card">
        <div className="card-header-split">
          <div>
            <span className="section-en-label">TIMING</span>
            <h2 className="card-section-title">通知タイミング</h2>
          </div>
          <span className={`badge-pill ${enabledCount === 0 ? 'badge-pill-warn' : 'badge-pill-teal'}`}>
            {enabledCount}件 有効
          </span>
        </div>

        {enabledCount === 0 && (
          <div className="inline-warn-box">
            <AlertTriangle size={16} />
            <span>通知がすべてオフです。傘の持ち忘れを防ぐため1つ以上オンにすることをおすすめします。</span>
          </div>
        )}

        <div className="timing-list">
          {/* 出発前通知 */}
          <div className="timing-row">
            <div className="schedule-icon-box icon-box-teal">
              <Briefcase size={18} />
            </div>
            <div className="timing-info">
              <strong className="timing-title">出発前通知</strong>
              <span className="timing-sub">{draft.departureNotifyTime} ・ 外出前のお知らせ</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={draft.enableDeparture}
              className={`toggle-switch ${draft.enableDeparture ? 'active' : ''}`}
              onClick={() => handleToggle('enableDeparture')}
            >
              <span className="toggle-knob" />
            </button>
          </div>

          {/* 帰宅前通知 */}
          <div className="timing-row">
            <div className="schedule-icon-box icon-box-orange">
              <Home size={18} />
            </div>
            <div className="timing-info">
              <strong className="timing-title">帰宅前通知</strong>
              <span className="timing-sub">{draft.returnNotifyTime} ・ 帰宅前のお知らせ</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={draft.enableReturn}
              className={`toggle-switch ${draft.enableReturn ? 'active' : ''}`}
              onClick={() => handleToggle('enableReturn')}
            >
              <span className="toggle-knob" />
            </button>
          </div>

          {/* 強化通知 */}
          <div className="timing-row">
            <div className="schedule-icon-box icon-box-purple">
              <Bell size={18} />
            </div>
            <div className="timing-info">
              <strong className="timing-title">強化通知</strong>
              <span className="timing-sub">雨予報で傘が玄関にあるとき</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={draft.enableEnhanced}
              className={`toggle-switch ${draft.enableEnhanced ? 'active' : ''}`}
              onClick={() => handleToggle('enableEnhanced')}
            >
              <span className="toggle-knob" />
            </button>
          </div>
        </div>
      </section>

      {/* 2. 時刻と対象時間帯・地域設定カード */}
      <section className="settings-card">
        <div className="card-header-split">
          <div>
            <span className="section-en-label">SCHEDULE</span>
            <h2 className="card-section-title">時刻と対象時間帯</h2>
            <p className="card-desc-text">
              外出から次の帰宅までを対象に、雨が降るか判定します。
            </p>
          </div>
          <span className={`badge-pill ${weatherSource === 'real_api' ? 'badge-pill-teal' : 'badge-pill-warn'}`}>
            {weatherSource === 'real_api' ? 'Open-Meteo取得' : '天気デモ値'}
          </span>
        </div>

        {/* 対象地域の選択（GPS不使用・主要地域プリセット） */}
        <div className="region-selector-block">
          <div className="region-label-row">
            <MapPin size={15} className="text-teal" />
            <span className="region-label-title">天気を取得する地域</span>
            <span className="privacy-note-badge">現在地（GPS）不使用・プライバシー保護</span>
          </div>
          <div className="region-pills-wrap">
            {PRESET_REGIONS.map((reg) => (
              <button
                key={reg.id}
                type="button"
                className={`region-pill-btn ${draft.regionId === reg.id ? 'active' : ''}`}
                onClick={() => handleChange('regionId', reg.id)}
              >
                {reg.name}
              </button>
            ))}
          </div>
        </div>

        <div className="schedule-inputs-container">
          {/* 外出時刻 & 通知時刻 */}
          <div className="time-pair-row">
            <div className="schedule-icon-box icon-box-teal">
              <Briefcase size={18} />
            </div>
            <div className="time-input-group">
              <label className="time-field-label">外出時刻</label>
              <div className="time-input-wrapper">
                <input
                  type="time"
                  value={draft.departureTime}
                  onChange={(e) => handleChange('departureTime', e.target.value)}
                  className="time-input-control"
                />
                <Clock size={15} className="time-input-icon" />
              </div>
            </div>
            <div className="time-arrow">→</div>
            <div className="time-input-group">
              <label className="time-field-label">通知時刻</label>
              <div className="time-input-wrapper">
                <input
                  type="time"
                  value={draft.departureNotifyTime}
                  onChange={(e) => handleChange('departureNotifyTime', e.target.value)}
                  className="time-input-control"
                />
                <Clock size={15} className="time-input-icon" />
              </div>
            </div>
          </div>

          {/* 帰宅時刻 & 通知時刻 */}
          <div className="time-pair-row">
            <div className="schedule-icon-box icon-box-orange">
              <Home size={18} />
            </div>
            <div className="time-input-group">
              <label className="time-field-label">帰宅時刻</label>
              <div className="time-input-wrapper">
                <input
                  type="time"
                  value={draft.returnTime}
                  onChange={(e) => handleChange('returnTime', e.target.value)}
                  className="time-input-control"
                />
                <Clock size={15} className="time-input-icon" />
              </div>
            </div>
            <div className="time-arrow">→</div>
            <div className="time-input-group">
              <label className="time-field-label">通知時刻</label>
              <div className="time-input-wrapper">
                <input
                  type="time"
                  value={draft.returnNotifyTime}
                  onChange={(e) => handleChange('returnNotifyTime', e.target.value)}
                  className="time-input-control"
                />
                <Clock size={15} className="time-input-icon" />
              </div>
            </div>
          </div>
        </div>

        {/* 天気の判定対象バー */}
        <div className="target-window-bar">
          <div className="target-window-left">
            <CloudRain size={16} />
            <span>天気の判定対象</span>
          </div>
          <strong className="target-window-value">
            {draft.departureTime}〜{draft.returnTime}
          </strong>
        </div>
      </section>

      {/* 3. 通知する降水確率カード */}
      <section className="settings-card">
        <div className="card-header-split">
          <div>
            <span className="section-en-label">RAIN CHANCE</span>
            <h2 className="card-section-title">通知する降水確率</h2>
          </div>
          <strong className="threshold-display-value">{draft.rainThreshold}% 以上</strong>
        </div>

        <div className="slider-container">
          <input
            type="range"
            min="10"
            max="90"
            step="10"
            value={draft.rainThreshold}
            onChange={(e) => handleChange('rainThreshold', Number(e.target.value))}
            className="rain-slider"
            style={{
              background: `linear-gradient(to right, #2A7282 0%, #2A7282 ${
                ((draft.rainThreshold - 10) / 80) * 100
              }%, #DCE5E7 ${((draft.rainThreshold - 10) / 80) * 100}%, #DCE5E7 100%)`
            }}
          />
          <div className="slider-ticks">
            <span>10%</span>
            <span>50%</span>
            <span>90%</span>
          </div>
        </div>

        <div className="threshold-info-box">
          <Info size={15} />
          <span>降水確率が{draft.rainThreshold}%未満の日は通知しません。</span>
        </div>
      </section>

      {/* 4. 手動デモ通知カード */}
      <section className="settings-card">
        <div className="card-header-split">
          <div>
            <span className="section-en-label">DEMO TEST</span>
            <h2 className="card-section-title">通知テスト（手動デモ）</h2>
            <p className="card-desc-text">
              ボタンを押したときだけ、画面内通知と履歴への記録を行います。設定時刻での自動配信やDiscordなどへの外部送信は行いません。Webhook URLをこの画面やブラウザーに入力しないでください。
            </p>
          </div>
          <span className="badge-pill badge-pill-warn">自動配信なし</span>
        </div>

        <div className="test-fire-buttons-grid">
          <button
            type="button"
            className="test-fire-btn"
            onClick={() => handleTestFire('departure')}
          >
            <Send size={14} /> 出発前通知をテスト
          </button>
          <button
            type="button"
            className="test-fire-btn"
            onClick={() => handleTestFire('return', 'office')}
          >
            <Send size={14} /> 帰宅前A（会社に傘あり）
          </button>
          <button
            type="button"
            className="test-fire-btn"
            onClick={() => handleTestFire('return', 'unknown')}
          >
            <Send size={14} /> 帰宅前B（場所不明）
          </button>
          <button
            type="button"
            className="test-fire-btn"
            onClick={() => handleTestFire('enhanced', 'home')}
          >
            <Send size={14} /> 強化通知（玄関に傘あり）
          </button>
        </div>
      </section>

      {/* 5. 通知の最適化カード */}
      <section
        className="settings-card optimization-card"
        onClick={() => handleToggle('optimizeDuplicate')}
      >
        <div className="schedule-icon-box icon-box-teal">
          <ShieldCheck size={18} />
        </div>
        <div className="timing-info">
          <strong className="timing-title">通知の最適化（設定表示のみ）</strong>
          <span className="timing-sub">重複通知の自動抑制は未実装です</span>
        </div>
        <div className={`check-icon-wrap ${draft.optimizeDuplicate ? 'active' : ''}`}>
          <Check size={18} />
        </div>
      </section>

      {/* 保存ボタン */}
      <button type="submit" className="primary-save-btn">
        <Settings size={17} />
        <span>この内容で保存</span>
      </button>

      {/* 保存完了トースト */}
      {savedToast && (
        <div className="saved-toast">
          <Check size={16} />
          <span>設定を保存し、ホーム画面と天気判定に反映しました！</span>
        </div>
      )}
    </form>
  );
}
