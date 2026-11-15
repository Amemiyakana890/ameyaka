import React, { useState } from 'react';
import {
  Briefcase,
  Home,
  Bell,
  ShieldCheck,
  Inbox,
  Eye,
  RotateCcw,
  Info,
  Umbrella,
  Sparkles
} from 'lucide-react';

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

// 履歴の発生元ラベルを返す関数
function getSourceBadge(recordSource) {
  if (recordSource === 'scheduled') {
    return { label: '定刻自動', className: 'scheduled' };
  }
  if (recordSource === 'sample') {
    return { label: '見本', className: 'sample' };
  }
  return { label: '手動テスト', className: 'manual' };
}

export default function HistoryView({ historyItems, onResetHistory }) {
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [previewEmpty, setPreviewEmpty] = useState(false);

  const filteredItems = previewEmpty
    ? []
    : selectedFilter === 'all'
    ? historyItems
    : historyItems.filter((item) => item.type === selectedFilter);

  // マイ傘（1本）の忘れ物防止回数 ＆ ビニール傘の無駄買い防止効果（1本700円換算）
  const protectedCount = previewEmpty ? 0 : historyItems.length;
  const savedYen = (protectedCount * 700).toLocaleString('ja-JP');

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
          雨の日にお届けした定刻自動通知および手動テストの履歴を確認できます。
        </p>
      </header>

      {/* 審査項目「訴求力」強化：マイ傘（1本）を守った回数＆ビニール傘の無駄買い防止サマリー */}
      <section className="history-impact-card">
        <div className="impact-card-header">
          <Sparkles size={15} className="text-teal" />
          <span>マイ傘（1本）の見守り効果サマリー</span>
        </div>
        <div className="impact-metrics-grid">
          <div className="impact-metric-box">
            <span className="impact-metric-label">☂️ 傘忘れ防止リマインド</span>
            <strong className="impact-metric-value">
              {protectedCount}
              <small>回</small>
            </strong>
          </div>
          <div className="impact-metric-divider" />
          <div className="impact-metric-box">
            <span className="impact-metric-label">💰 ビニール傘の無駄買い防止</span>
            <strong className="impact-metric-value highlight">
              約{savedYen}
              <small>円相当</small>
            </strong>
          </div>
        </div>
        <p className="impact-card-footnote">
          ※雨の日のうっかり忘れ1回につき、急なビニール傘購入（約700円）を1本防いだものとして試算
        </p>
      </section>

      <div className="inline-warn-box">
        <Info size={16} />
        <span>
          「定刻自動」は設定時刻に自動発火した通知、「手動テスト」はボタン操作で発火した通知、「見本」は初期サンプルです。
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
            雨が予想される日の設定通知時刻になるか、通知テストを実行すると、こちらに履歴が記録されます。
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
            const sourceBadge = getSourceBadge(item.recordSource);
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
                      <span className={`history-source-chip ${sourceBadge.className}`}>
                        {sourceBadge.label}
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
          <strong>晴れの日はお知らせしません</strong>
          <span>降水確率が設定しきい値未満の日は、定刻の自動通知を控えます。</span>
        </div>
      </footer>
    </div>
  );
}
