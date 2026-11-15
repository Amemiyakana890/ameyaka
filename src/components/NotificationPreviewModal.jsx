import React from 'react';
import { Umbrella, X, Send, Info } from 'lucide-react';

/**
 * スマホ画面設計PDF 3ページ目「通知の文面（ロック画面通知3種）」を再現するモーダル＆ライブ通知バナー
 */
export function LiveLockScreenToast({ activeToast, onClose, onNavigate }) {
  if (!activeToast) return null;

  return (
    <div className="live-lockscreen-toast-overlay">
      <div
        className="lockscreen-notif-card live-toast-anim"
        onClick={() => {
          onNavigate('history');
          onClose();
        }}
      >
        <div className="lockscreen-app-icon">
          <Umbrella size={22} />
        </div>
        <div className="lockscreen-notif-body">
          <div className="lockscreen-notif-top">
            <span className="lockscreen-app-name">ameyaka</span>
            <span className="lockscreen-notif-time">{activeToast.time}</span>
          </div>
          <strong className="lockscreen-notif-title">{activeToast.title}</strong>
          <p className="lockscreen-notif-text">{activeToast.message}</p>
          {activeToast.demoStatus && (
            <span className="lockscreen-demo-badge">
              <Info size={12} /> {activeToast.demoStatus}
            </span>
          )}
        </div>
        <button
          type="button"
          className="lockscreen-toast-close"
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          title="閉じる"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}

export default function NotificationPreviewModal({
  isOpen,
  onClose,
  weather,
  onTriggerNotification
}) {
  if (!isOpen) return null;

  const prob = weather?.precipitationProbability ?? 70;

  const previewPatterns = [
    {
      id: 'return_a',
      caption: '帰宅前通知 ・ 傘が会社にあるとわかる日',
      time: '18:00',
      title: '帰宅時間に雨の予報です',
      message: '会社に置いてある傘をお忘れなく。',
      actionType: 'return',
      forceLocation: 'office'
    },
    {
      id: 'return_b',
      caption: '帰宅前通知 ・ 傘の場所がわからない日',
      time: '18:00',
      title: '帰宅時間に雨の予報です',
      message: `降水確率は${prob}%。傘はお持ちですか？`,
      actionType: 'return',
      forceLocation: 'unknown'
    },
    {
      id: 'enhanced',
      caption: '強化通知 ・ 傘がまだ玄関にある日',
      time: '8:20',
      title: '傘はまだ玄関にあります',
      message: 'まもなく出発時刻です。傘をお持ちください。',
      actionType: 'enhanced',
      forceLocation: 'home'
    },
    {
      id: 'departure',
      caption: '出発前通知 ・ 外出時間帯に雨が予想される日',
      time: '8:00',
      title: '午後から雨が降る予報です',
      message: `降水確率は${prob}%。傘を忘れずにお持ちください。`,
      actionType: 'departure',
      forceLocation: null
    }
  ];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="notif-preview-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="notif-sheet-header">
          <div>
            <h2 className="notif-sheet-title">通知の文面（デモプレビュー＆テスト発火）</h2>
            <p className="notif-sheet-sub">
              帰宅前通知は傘の場所で出し分けます。各カードを押すとテスト通知を発火し、履歴記録およびサーバー側Discord連携（設定時）を行います。
            </p>
          </div>
          <button type="button" className="notif-sheet-close-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="notif-preview-list">
          {previewPatterns.map((pat) => (
            <div key={pat.id} className="notif-preview-block">
              <div className="notif-preview-caption-row">
                <span className="notif-preview-caption">{pat.caption}</span>
                <button
                  type="button"
                  className="fire-notif-mini-btn"
                  onClick={() => {
                    onTriggerNotification(pat.actionType, pat.forceLocation);
                    onClose();
                  }}
                >
                  <Send size={12} /> この通知を手動テスト
                </button>
              </div>

              <div
                className="lockscreen-notif-card clickable"
                onClick={() => {
                  onTriggerNotification(pat.actionType, pat.forceLocation);
                  onClose();
                }}
              >
                <div className="lockscreen-app-icon">
                  <Umbrella size={22} />
                </div>
                <div className="lockscreen-notif-body">
                  <div className="lockscreen-notif-top">
                    <span className="lockscreen-app-name">ameyaka</span>
                    <span className="lockscreen-notif-time">{pat.time}</span>
                  </div>
                  <strong className="lockscreen-notif-title">{pat.title}</strong>
                  <p className="lockscreen-notif-text">{pat.message}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
