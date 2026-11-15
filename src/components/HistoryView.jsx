import React, { useState } from 'react';
import { Briefcase, Home, Bell, ShieldCheck, Inbox, Eye, RotateCcw, Info } from 'lucide-react';

// フィルタ定義
const FILTERS = [
  { id: 'all', label: 'すべて' },
  { id: 'departure', label: '出発前' },
  { id: 'return', label: '帰宅前' },
  { id: 'enhanced', label: '強化通知' }
];

// 通知種別ごとのアイコン・スタイル設定
function getTypeConfig(type) {
  switch (type) {
    case 'departure':
      return {
        label: '出発前',
        icon: Briefcase,
        boxClass: 'icon-box-teal',
        tagClass: 'tag-chip-teal'
      };
    case 'return':
      return {
        label: '帰宅前',
        icon: Home,
        boxClass: 'icon-box-orange',
        tagClass: 'tag-chip-orange'
      };
    case 'enhanced':
      return {
        label: '強化通知',
        icon: Bell,
        boxClass: 'icon-box-purple',
        tagClass: 'tag-chip-purple'
      };
    default:
      return {
        label: 'お知らせ',
        icon: Bell,
        boxClass: 'icon-box-teal',
        tagClass: 'tag-chip-teal'
      };
  }
}

export default function HistoryView({ historyItems, onResetHistory }) {
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [previewEmpty, setPreviewEmpty] = useState(false);

  const filteredItems = previewEmpty
    ? []
    : selectedFilter === 'all'
    ? historyItems
    : historyItems.filter((item) => item.type === selectedFilter);

  return (
    <div className="view-container history-view">
      {/* ヘッダー（スマホ設計PDF 2ページ目と同じくタイトル横に件数バッジを配置し、説明文は全幅表示） */}
      <header className="page-header">
        <span className="section-en-label">ACTIVITY</span>
        <div className="title-with-badge-row">
          <h1 className="page-main-title">通知履歴</h1>
          <span className="count-circle-badge">{filteredItems.length}件</span>
        </div>
        <p className="page-subtitle">
          この端末に保存されたサンプルと手動テストの履歴です。
        </p>
      </header>

      <div className="inline-warn-box">
        <Info size={16} />
        <span>
          「見本」は初期サンプル、「手動テスト」はボタン操作で追加した記録です。定刻に自動配信された通知の履歴ではありません。
        </span>
      </div>

      {/* フィルタボタン群（4つのフィルタがスマホ幅でも1行に美しく収まる構成） */}
      <div className="filter-pills-row">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            className={`filter-pill-btn ${
              !previewEmpty && selectedFilter === f.id ? 'active' : ''
            }`}
            onClick={() => {
              setPreviewEmpty(false);
              setSelectedFilter(f.id);
            }}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* セクション見出し ＆ デモ用0件プレビュー切り替え */}
      <div className="recent-divider-row">
        <span className="recent-label">最近</span>
        <div className="recent-line" />
        {historyItems.length > 5 && (
          <button
            type="button"
            className="reset-history-link"
            onClick={onResetHistory}
          >
            <RotateCcw size={12} /> 初期履歴に戻す
          </button>
        )}
        <button
          type="button"
          className={`empty-preview-toggle-link ${previewEmpty ? 'active' : ''}`}
          onClick={() => setPreviewEmpty((prev) => !prev)}
          title="仕様書4.3：0件のときの空の状態をデモ表示"
        >
          <Eye size={12} />
          <span>{previewEmpty ? '一覧に戻す' : '0件時プレビュー'}</span>
        </button>
      </div>

      {/* 履歴リスト または 0件の空状態（仕様書 4.3 / 4.5 対応） */}
      {filteredItems.length === 0 ? (
        <div className="history-empty-card">
          <div className="empty-icon-circle">
            <Inbox size={28} />
          </div>
          <strong className="empty-title">通知履歴はまだありません</strong>
          <p className="empty-desc">
            通知テストを手動で実行すると、この端末に履歴が追加されます。
          </p>
          {previewEmpty && (
            <button
              type="button"
              className="demo-chip-btn active"
              style={{ marginTop: 8 }}
              onClick={() => setPreviewEmpty(false)}
            >
              一覧表示に戻る
            </button>
          )}
        </div>
      ) : (
        <section className="history-list-card">
          {filteredItems.map((item) => {
            const cfg = getTypeConfig(item.type);
            const IconComponent = cfg.icon;
            return (
              <article key={item.id} className="history-item-row">
                <div className={`schedule-icon-box ${cfg.boxClass}`}>
                  <IconComponent size={18} />
                </div>
                <div className="history-item-body">
                  <div className="history-item-top">
                    <div className="history-item-tags">
                      <span className={`history-tag-chip ${cfg.tagClass}`}>
                        {cfg.label}
                      </span>
                      <span className={`history-source-chip ${item.recordSource === 'sample' ? 'sample' : 'manual'}`}>
                        {item.recordSource === 'sample' ? '見本' : '手動テスト'}
                      </span>
                    </div>
                    <time className="history-time-text">{item.timeLabel}</time>
                  </div>
                  <h3 className="history-item-title">{item.title}</h3>
                  <p className="history-item-message">{item.message}</p>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* フッター説明 */}
      <footer className="history-footer-note">
        <div className="footer-shield-icon">
          <ShieldCheck size={18} />
        </div>
        <div className="footer-note-texts">
          <strong>自動通知は未実装です</strong>
          <span>現在はテスト操作で履歴を追加できます。</span>
        </div>
      </footer>
    </div>
  );
}
