import React from 'react';
import { Umbrella } from 'lucide-react';

/**
 * スマホ画面設計PDF 4ページ目「通知を届ける準備をしましょう（iPhone導入案内）」を忠実に再現したモーダル
 */
export default function IosGuideModal({ isOpen, onClose, onAllowNotification }) {
  if (!isOpen) return null;

  const steps = [
    {
      num: 1,
      title: 'Safariでこのページを開く',
      desc: '他のブラウザでは追加できません。'
    },
    {
      num: 2,
      title: '共有ボタンから「ホーム画面に追加」',
      desc: '画面下の共有アイコンをタップします。'
    },
    {
      num: 3,
      title: 'ameyakaを開いて通知を許可する',
      desc: 'ホーム画面のアイコンから起動します。'
    }
  ];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="ios-guide-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="ios-guide-logo">
          <Umbrella size={28} />
        </div>

        <h2 className="ios-guide-title">
          通知を届ける
          <br />
          準備をしましょう
        </h2>

        <p className="ios-guide-desc">
          定刻での自動通知は未実装です。ここではホーム画面への追加と、手動テスト用の通知許可を案内します。
        </p>

        <div className="ios-steps-list">
          {steps.map((s) => (
            <div key={s.num} className="ios-step-card">
              <div className="ios-step-num">{s.num}</div>
              <div className="ios-step-texts">
                <strong>{s.title}</strong>
                <span>{s.desc}</span>
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          className="ios-primary-btn"
          onClick={() => {
            onAllowNotification();
            onClose();
          }}
        >
          通知許可を試す
        </button>

        <button type="button" className="ios-secondary-btn" onClick={onClose}>
          あとで設定する
        </button>
      </div>
    </div>
  );
}
