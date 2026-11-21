import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Umbrella,
  Home,
  Settings,
  Bell,
  CloudRain,
  Sun,
  SlidersHorizontal,
  Smartphone,
  Monitor,
  Send,
  Maximize,
  Play,
  Square,
  ChevronUp,
  ChevronDown,
  EyeOff
} from 'lucide-react';
import HomeView from './components/HomeView';
import SettingsView from './components/SettingsView';
import HistoryView from './components/HistoryView';
import UmbrellaStatusView from './components/UmbrellaStatusView';
import NotificationPreviewModal, {
  LiveLockScreenToast
} from './components/NotificationPreviewModal';
import IosGuideModal from './components/IosGuideModal';
import {
  getRainyDemoWeather,
  getSunnyDemoWeather,
  fetchRealWeather
} from './services/weatherService';
import {
  buildNotificationPayload,
  calcTenMinutesBefore,
  getCurrentTimeHHMM,
  getTodayDateKey,
  hasNotificationBeenSentToday,
  markNotificationSentToday,
  clearTodaySentLog,
  fetchServerNotifyStatus,
  sendExternalNotificationViaServer,
  triggerBrowserNotification
} from './services/notificationService';
import { PRESET_REGIONS, getRegionById } from './data/regions';

// 初期設定値（仕様書 4.2 に準拠：東京・Open-Meteo実天気連携・朝08:30出発／夕方18:30帰宅の標準スケジュール）
const SETTINGS_STORAGE_KEY = 'ameyaka_settings_v3';
const DEFAULT_SETTINGS = {
  regionId: 'tokyo',
  enableDeparture: true,
  enableReturn: true,
  enableEnhanced: true,
  departureTime: '08:30',
  departureNotifyTime: '08:00',
  returnTime: '18:30',
  returnNotifyTime: '18:00',
  rainThreshold: 40,
  optimizeDuplicate: true,
  customDestinations: []
};

// 初期通知履歴（Figmaデザインおよびスマホ設計PDFの履歴例を網羅）
const INITIAL_HISTORY = [
  {
    id: 'hist-1',
    recordSource: 'sample',
    type: 'departure',
    timeLabel: '見本 8:00',
    title: '午後から雨が降る予報です',
    message: '降水確率は70%。傘を忘れずにお持ちください。'
  },
  {
    id: 'hist-2',
    recordSource: 'sample',
    type: 'enhanced',
    timeLabel: '見本 8:20',
    title: '傘はまだ玄関にあります',
    message: 'まもなく出発時刻です。傘をお持ちください。'
  },
  {
    id: 'hist-3',
    recordSource: 'sample',
    type: 'return',
    timeLabel: '見本 18:00',
    title: '帰宅時間に雨の予報です',
    message: '会社に置いてある傘をお忘れなく。'
  },
  {
    id: 'hist-4',
    recordSource: 'sample',
    type: 'return',
    timeLabel: '見本 18:00',
    title: '帰宅時間に雨の予報です',
    message: '降水確率は60%。傘はお持ちですか？'
  },
  {
    id: 'hist-5',
    recordSource: 'sample',
    type: 'departure',
    timeLabel: '見本 8:00',
    title: '夕方から雨が降る予報です',
    message: '降水確率は60%。折りたたみ傘がおすすめです。'
  }
];

// ログイン不要・1本限定のマイ傘＆市販スマートタグ初期設定（初期状態は「未登録（isRegistered: false）」として矛盾を防ぐ）
const UMBRELLA_PROFILE_STORAGE_KEY = 'ameyaka_umbrella_profile_v2';
const DEFAULT_UMBRELLA_PROFILE = {
  isRegistered: false,
  name: 'いつもの傘',
  tagType: 'airtag_sensor',
  tagLabel: 'Apple AirTag（市販スマートタグ）',
  shortTagLabel: 'AirTag 連携',
  pairingId: 'smart_tag_01',
  colorId: 'teal',
  updatedAt: '未登録'
};

// 傘のデモ状態プリセット（プレゼンスライド3「市販スマートタグ連携」に準拠）
const UMBRELLA_STATES = {
  home: {
    device_id: 'smart_tag_01',
    umbrellaPresent: true,
    batteryPercent: 82,
    connection: 'good',
    connectionLabel: '良好',
    location: 'home',
    locationLabel: '自宅',
    badgeText: 'デモ状態',
    statusText: '傘は玄関にあります',
    detectionChip: 'スマートタグで検知（デモ）',
    lastChecked: 'たった今'
  },
  office: {
    device_id: 'smart_tag_01',
    umbrellaPresent: true,
    batteryPercent: 79,
    connection: 'good',
    connectionLabel: '良好',
    location: 'office',
    locationLabel: '会社',
    badgeText: 'デモ状態',
    statusText: '傘は会社にあります',
    detectionChip: 'オフィスでタグ検知（デモ）',
    lastChecked: 'たった今'
  },
  unknown: {
    device_id: 'smart_tag_01',
    umbrellaPresent: false,
    batteryPercent: 80,
    connection: 'good',
    connectionLabel: '良好',
    location: 'unknown',
    locationLabel: '外出中',
    badgeText: 'デモ状態',
    statusText: '傘を持ち出し中です',
    detectionChip: '持ち出し中（デモ）',
    lastChecked: 'たった今'
  }
};

export default function App() {
  // ナビゲーション状態（'home' | 'settings' | 'history' | 'umbrella'）
  const [activeTab, setActiveTab] = useState('home');

  // 発表会用の画面表示モード（'pc'：PCワイド表示 | 'mobile_frame'：スマホ画面プレビュー）
  const [displayMode, setDisplayMode] = useState('pc');
  const [isPresentationMode, setIsPresentationMode] = useState(false);
  const [presentationError, setPresentationError] = useState('');

  // サーバー側Discord Webhook環境変数の設定状態（URL自体はブラウザーに保持しない）
  const [serverDiscordConfigured, setServerDiscordConfigured] = useState(false);

  // 同一分内の定刻通知二重発火を防ぐためのメモリキャッシュ
  const firedMinuteKeysRef = useRef(new Set());

  useEffect(() => {
    fetchServerNotifyStatus().then((status) => {
      setServerDiscordConfigured(status.configured);
    });
  }, []);

  useEffect(() => {
    const handleFullscreenChange = () => {
      const isFullscreen = Boolean(document.fullscreenElement);
      setIsPresentationMode(isFullscreen);
      if (isFullscreen) setPresentationError('');
    };
    const handlePresentationKeyDown = (event) => {
      if (event.key === 'Escape' && document.fullscreenElement) {
        document.exitFullscreen().catch((error) => {
          setPresentationError(`全画面表示を終了できませんでした: ${error.message}`);
        });
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('keydown', handlePresentationKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('keydown', handlePresentationKeyDown);
    };
  }, []);

  // 設定の読み込み（LocalStorage対応・Webhook URLはブラウザーに一切保存しない）
  const [settings, setSettings] = useState(() => {
    try {
      const saved = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (!saved) return DEFAULT_SETTINGS;

      const savedSettings = JSON.parse(saved);
      if (
        savedSettings &&
        typeof savedSettings === 'object' &&
        Object.prototype.hasOwnProperty.call(savedSettings, 'discordWebhookUrl')
      ) {
        delete savedSettings.discordWebhookUrl;
        try {
          localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(savedSettings));
        } catch {
          localStorage.removeItem(SETTINGS_STORAGE_KEY);
        }
      }
      return { ...DEFAULT_SETTINGS, ...savedSettings };
    } catch {
      return DEFAULT_SETTINGS;
    }
  });

  // 天気モード（'demo_rainy' | 'demo_sunny' | 'real_api'：初期状態は東京・Open-Meteo実天気API）
  const [weatherMode, setWeatherMode] = useState('real_api');
  const [weather, setWeather] = useState(() =>
    getRainyDemoWeather(settings.regionId, settings.rainThreshold, settings)
  );
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState(null);

  // スマホ画面プレビュー用のリアルタイム時計表示
  const [liveTimeLabel, setLiveTimeLabel] = useState(() => getCurrentTimeHHMM(new Date()).replace(/^0/, ''));
  useEffect(() => {
    const id = window.setInterval(() => {
      setLiveTimeLabel(getCurrentTimeHHMM(new Date()).replace(/^0/, ''));
    }, 30_000);
    return () => window.clearInterval(id);
  }, []);

  // 傘の状態（'home' | 'office' | 'unknown'）
  const [umbrellaLocation, setUmbrellaLocation] = useState('home');
  const umbrellaStatus = UMBRELLA_STATES[umbrellaLocation] || UMBRELLA_STATES.home;

  // 登録中のマイ傘（1本限定・初期値は未登録・LocalStorage保存）
  const [umbrellaProfile, setUmbrellaProfile] = useState(() => {
    try {
      const saved = localStorage.getItem(UMBRELLA_PROFILE_STORAGE_KEY);
      if (!saved) return DEFAULT_UMBRELLA_PROFILE;
      return { ...DEFAULT_UMBRELLA_PROFILE, ...JSON.parse(saved) };
    } catch {
      return DEFAULT_UMBRELLA_PROFILE;
    }
  });

  const handleSaveUmbrellaProfile = (newProfile) => {
    const updated = {
      ...DEFAULT_UMBRELLA_PROFILE,
      ...newProfile,
      isRegistered: true
    };
    setUmbrellaProfile(updated);
    try {
      localStorage.setItem(UMBRELLA_PROFILE_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // ignore storage errors
    }
  };

  const handleUnregisterUmbrellaProfile = () => {
    setUmbrellaProfile(DEFAULT_UMBRELLA_PROFILE);
    try {
      localStorage.removeItem(UMBRELLA_PROFILE_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  };

  // 通知履歴（LocalStorage対応）
  const [historyItems, setHistoryItems] = useState(() => {
    try {
      const saved = localStorage.getItem('ameyaka_history');
      if (!saved) return INITIAL_HISTORY;

      return JSON.parse(saved).map((item) => ({
        ...item,
        recordSource:
          item.recordSource ||
          (['hist-1', 'hist-2', 'hist-3', 'hist-4', 'hist-5'].includes(item.id)
            ? 'sample'
            : 'manual_test')
      }));
    } catch {
      return INITIAL_HISTORY;
    }
  });

  // モーダル・ライブ通知トースト・未読履歴ドット状態
  const [isNotifModalOpen, setIsNotifModalOpen] = useState(false);
  const [isIosGuideOpen, setIsIosGuideOpen] = useState(false);
  const [activeToast, setActiveToast] = useState(null);
  const [unreadHistoryCount, setUnreadHistoryCount] = useState(0);

  // デモ動画撮影用：自動実演ツアー（全体55秒：冒頭3秒の編集余白＋本編52秒）＆ミニリモコン状態
  const AUTO_TOUR_TOTAL_SEC = 55;
  const [isAutoTourRunning, setIsAutoTourRunning] = useState(false);
  const [autoTourStepLabel, setAutoTourStepLabel] = useState('');
  const [autoTourElapsedSec, setAutoTourElapsedSec] = useState(0);
  const [isRemoteOpen, setIsRemoteOpen] = useState(false);
  const [isRemoteHidden, setIsRemoteHidden] = useState(false);
  const autoTourTimersRef = useRef([]);
  const autoTourIntervalRef = useRef(null);
  const phoneScrollRef = useRef(null);

  // 天気データの更新処理（forceRefresh=true時は15分キャッシュをバイパスして再取得）
  const loadWeather = useCallback(
    async (forceRefresh = false) => {
      setWeatherError(null);
      if (weatherMode === 'demo_rainy') {
        setWeather(getRainyDemoWeather(settings.regionId, settings.rainThreshold, settings));
        return;
      }
      if (weatherMode === 'demo_sunny') {
        setWeather(getSunnyDemoWeather(settings.regionId, settings.rainThreshold, settings));
        return;
      }

      // 実際の天気APIから取得（15分キャッシュ＋Open-Meteo→気象庁フォールバック対応）
      setWeatherLoading(true);
      try {
        const realData = await fetchRealWeather(
          settings.regionId,
          settings,
          Boolean(forceRefresh)
        );
        setWeather(realData);
      } catch (err) {
        setWeatherError(
          err.message || '天気APIからの取得に失敗しました。デモデータ表示に切り替えることができます。'
        );
        const reg = getRegionById(settings.regionId);
        setWeather((prev) => ({ ...prev, regionName: reg.name }));
      } finally {
        setWeatherLoading(false);
      }
    },
    [weatherMode, settings]
  );

  useEffect(() => {
    loadWeather();
  }, [loadWeather]);

  // 設定保存ハンドラ（Webhook URLをブラウザーに保存しない安全設計）
  const handleSaveSettings = (newSettings) => {
    const safeSettings = { ...newSettings };
    delete safeSettings.discordWebhookUrl;
    setSettings(safeSettings);
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(safeSettings));
    } catch {
      // ストレージ制限時はメモリ上で保持
    }
  };

  // 個別の目的地を追加するハンドラ
  const handleAddDestination = (destItem) => {
    const currentList = settings.customDestinations || [];
    const updated = {
      ...settings,
      customDestinations: [...currentList, destItem]
    };
    handleSaveSettings(updated);
  };

  // 個別の目的地を削除するハンドラ
  const handleRemoveDestination = (destId) => {
    const currentList = settings.customDestinations || [];
    const updated = {
      ...settings,
      customDestinations: currentList.filter((d) => d.id !== destId)
    };
    handleSaveSettings(updated);
  };

  // デモ用の地域クイック変更ハンドラ
  const handleQuickRegionChange = (e) => {
    const newRegionId = e.target.value;
    const updated = { ...settings, regionId: newRegionId };
    handleSaveSettings(updated);
  };

  const handleStartPresentationMode = async () => {
    setPresentationError('');
    if (!document.fullscreenEnabled || !document.documentElement.requestFullscreen) {
      setPresentationError('このブラウザーでは全画面表示を利用できません。');
      return;
    }

    try {
      await document.documentElement.requestFullscreen();
    } catch (error) {
      setPresentationError(`全画面表示を開始できませんでした: ${error.message}`);
    }
  };

  // 傘の状態を順番に切り替えるハンドラ
  const handleCycleUmbrellaState = () => {
    setUmbrellaLocation((prev) => {
      if (prev === 'home') return 'office';
      if (prev === 'office') return 'unknown';
      return 'home';
    });
  };

  // 通知実行の共通関数（手動テスト ＆ 定刻自動配信の両対応）
  const dispatchNotification = useCallback(
    async ({
      type,
      forceLocation = null,
      overrideSettings = null,
      customDest = null,
      source = 'manual_test'
    }) => {
      const activeSettings = overrideSettings || settings;
      const targetLocation = forceLocation || umbrellaLocation;
      if (forceLocation && forceLocation !== umbrellaLocation) {
        setUmbrellaLocation(forceLocation);
      }
      const targetUmbrella = UMBRELLA_STATES[targetLocation] || umbrellaStatus;

      // 仕様書 5.3：強化通知は傘が玄関（home）にあるときのみ有効。玄関から取り出されていたら送らない
      if (
        type === 'enhanced' &&
        source === 'scheduled' &&
        (!targetUmbrella.umbrellaPresent || targetUmbrella.location !== 'home')
      ) {
        return;
      }

      const payload = buildNotificationPayload(
        type,
        weather,
        targetUmbrella,
        activeSettings,
        customDest
      );

      // 仕様書 5.3「通知の最適化（重複防止）」：同じ種類の通知は1日1回まで
      const alreadySentToday = hasNotificationBeenSentToday(payload.dedupKey);
      if (activeSettings.optimizeDuplicate && alreadySentToday) {
        if (source === 'scheduled') {
          // 定刻自動配信時は重複送信を完全にスキップ
          return;
        }
        // 手動テスト時は重複抑制が働いたことをトーストで分かりやすく案内
        setActiveToast({
          ...payload,
          demoStatus: '通知の最適化：本日は同種の通知が送信済みのため重複記録を抑制しました'
        });
        return;
      }

      // 本日送信済みとして記録
      markNotificationSentToday(payload.dedupKey);

      // 1. 通知履歴の先頭に追加
      const newItem = {
        id: `${source}-${Date.now()}`,
        recordSource: source,
        type: payload.type,
        timeLabel: payload.timeLabel,
        title: payload.title,
        message: payload.message
      };

      setHistoryItems((prev) => {
        const updatedHistory = [newItem, ...prev];
        try {
          localStorage.setItem('ameyaka_history', JSON.stringify(updatedHistory));
        } catch {
          // ストレージ制限時はメモリ保持
        }
        return updatedHistory;
      });
      setUnreadHistoryCount((prev) => prev + 1);

      // 2. ブラウザ通知（許可されている場合）
      triggerBrowserNotification(payload);

      // 3. サーバー側API経由でのDiscord外部通知（Webhook URLはサーバー環境変数で管理）
      const serverResult = await sendExternalNotificationViaServer(payload, weather);
      const sourceLabel = source === 'scheduled' ? '定刻自動通知' : '手動テスト通知';
      const externalLabel = serverResult.sent
        ? '＋ サーバーからDiscord送信済み'
        : '（画面内＆ブラウザー通知）';

      // 4. 画面上部にロック画面風のトーストを表示
      setActiveToast({
        ...payload,
        demoStatus: `${sourceLabel} ${externalLabel}`
      });
    },
    [settings, umbrellaLocation, umbrellaStatus, weather]
  );

  // 手動テスト発火ハンドラ
  const handleTriggerNotification = (
    type,
    forceLocation = null,
    overrideSettings = null
  ) => {
    dispatchNotification({
      type,
      forceLocation,
      overrideSettings,
      source: 'manual_test'
    });
  };

  // ホーム画面「今日の予定」の各行から1クリックで通知をテスト発火するハンドラ
  const handleTriggerScheduleNotification = (scheduleEntry) => {
    if (!scheduleEntry) return;
    if (scheduleEntry.isCustom && scheduleEntry.rawDest) {
      dispatchNotification({
        type: 'departure',
        customDest: scheduleEntry.rawDest,
        source: 'manual_test'
      });
      return;
    }
    dispatchNotification({
      type: scheduleEntry.type === 'return' ? 'return' : 'departure',
      source: 'manual_test'
    });
  };

  // 定刻での自動通知スケジューラー（15秒ごとに現在時刻と設定通知時刻を照合）
  useEffect(() => {
    const checkScheduledNotifications = () => {
      // 仕様書 5.1：雨が予想されない日（降水確率がしきい値未満）は通知しない
      if (!weather?.needsUmbrella) return;

      const now = new Date();
      const currentHHMM = getCurrentTimeHHMM(now);
      const todayKey = getTodayDateKey(now);

      const tryFireScheduled = (slotId, fireParams) => {
        const minuteGuardKey = `${todayKey}_${currentHHMM}_${slotId}`;
        if (firedMinuteKeysRef.current.has(minuteGuardKey)) return;
        firedMinuteKeysRef.current.add(minuteGuardKey);
        dispatchNotification({
          ...fireParams,
          source: 'scheduled'
        });
      };

      // 1. 出発前通知の定刻判定
      if (settings.enableDeparture && currentHHMM === settings.departureNotifyTime) {
        tryFireScheduled('departure', { type: 'departure' });
      }

      // 2. 強化通知の定刻判定（出発時刻の10分前 ＆ 傘が玄関にあるときのみ）
      const enhancedTimeHHMM = calcTenMinutesBefore(settings.departureTime, true);
      if (
        settings.enableEnhanced &&
        currentHHMM === enhancedTimeHHMM &&
        umbrellaStatus.umbrellaPresent &&
        umbrellaStatus.location === 'home'
      ) {
        tryFireScheduled('enhanced', { type: 'enhanced' });
      }

      // 3. 帰宅前通知の定刻判定（傘が会社にあればパターンA、それ以外はパターンB）
      if (settings.enableReturn && currentHHMM === settings.returnNotifyTime) {
        tryFireScheduled('return', { type: 'return' });
      }

      // 4. 追加目的地の通知時刻判定
      const customList = settings.customDestinations || [];
      customList.forEach((dest) => {
        if (dest.notifyTime && currentHHMM === dest.notifyTime) {
          tryFireScheduled(`dest_${dest.id}`, {
            type: 'departure',
            customDest: dest
          });
        }
      });
    };

    checkScheduledNotifications();
    const timerId = window.setInterval(checkScheduledNotifications, 15_000);
    return () => window.clearInterval(timerId);
  }, [weather, settings, umbrellaStatus, dispatchNotification]);

  // 通知履歴および本日の重複防止ログを初期状態に戻すハンドラ
  const handleResetHistory = () => {
    clearTodaySentLog();
    firedMinuteKeysRef.current.clear();
    setHistoryItems(INITIAL_HISTORY);
    try {
      localStorage.setItem('ameyaka_history', JSON.stringify(INITIAL_HISTORY));
    } catch {
      // ignore
    }
  };

  // 本日の重複防止ログのみをリセットするハンドラ
  const handleResetDedupLog = () => {
    clearTodaySentLog();
    firedMinuteKeysRef.current.clear();
  };

  // スマホ画面上部 Dynamic Island（黒いノッチ）タップ時の通知発火ショートカット（動画撮影用）
  const handleDynamicIslandTap = () => {
    clearTodaySentLog();
    firedMinuteKeysRef.current.clear();
    if (umbrellaLocation === 'home' && settings.enableEnhanced) {
      handleTriggerNotification('enhanced', 'home');
      return;
    }
    if (umbrellaLocation === 'office') {
      handleTriggerNotification('return', 'office');
      return;
    }
    handleTriggerNotification('departure');
  };

  // スマホ画面（またはPC画面）を指定位置へスムーズに縦スクロールするヘルパー関数
  const scrollDemoScreenTo = useCallback((topPx) => {
    if (phoneScrollRef.current) {
      phoneScrollRef.current.scrollTo({ top: topPx, behavior: 'smooth' });
    }
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: topPx, behavior: 'smooth' });
    }
  }, []);

  // 1タップ自動実演ツアー（スマホデモ動画撮影用シナリオ再生）の停止処理
  const stopAutoDemoTour = useCallback(() => {
    autoTourTimersRef.current.forEach((id) => window.clearTimeout(id));
    autoTourTimersRef.current = [];
    if (autoTourIntervalRef.current) {
      window.clearInterval(autoTourIntervalRef.current);
      autoTourIntervalRef.current = null;
    }
    setIsAutoTourRunning(false);
    setAutoTourStepLabel('');
    setAutoTourElapsedSec(0);
  }, []);

  // タブ切り替え時に画面のスクロール位置を常に一番上へリセットし、通知履歴を開いた時は未読ドットを消す
  useEffect(() => {
    if (phoneScrollRef.current) {
      phoneScrollRef.current.scrollTo({ top: 0, behavior: 'auto' });
    }
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    if (activeTab === 'history') {
      setUnreadHistoryCount(0);
    }
  }, [activeTab]);

  // 1タップ自動実演ツアーの開始処理（全体55秒：スライド4の「見どころ1〜4」に完全シンクロ）
  const startAutoDemoTour = () => {
    if (isAutoTourRunning) {
      stopAutoDemoTour();
      return;
    }

    // 事前準備：マイ傘が未登録の場合は自動でデモ登録状態にし、スマートタグ連携の賢さを1秒目からフル表示する
    if (!umbrellaProfile?.isRegistered) {
      handleSaveUmbrellaProfile({
        isRegistered: true,
        name: umbrellaProfile?.name || 'いつもの傘',
        tagType: 'airtag_sensor',
        tagLabel: 'Apple AirTag（市販スマートタグ）',
        shortTagLabel: 'AirTag 連携',
        pairingId: 'smart_tag_01',
        colorId: umbrellaProfile?.colorId || 'teal',
        updatedAt: 'デモ登録中'
      });
    }

    // 標準スケジュール条件（地域＝東京、予定時刻＝08:00通知／08:30出発・18:00通知／18:30帰宅）をセット
    const standardTokyoSettings = {
      ...settings,
      regionId: 'tokyo',
      departureTime: '08:30',
      departureNotifyTime: '08:00',
      returnTime: '18:30',
      returnNotifyTime: '18:00'
    };
    handleSaveSettings(standardTokyoSettings);

    // 重複抑制ログをクリアし、撮影リモコンを自動で最小化、Open-Meteo実天気API＆傘＝自宅（玄関）のホーム画面からスタート
    clearTodaySentLog();
    firedMinuteKeysRef.current.clear();
    setActiveToast(null);
    setIsNotifModalOpen(false);
    setIsIosGuideOpen(false);
    setIsRemoteOpen(false);
    setWeatherMode('real_api');
    setUmbrellaLocation('home');
    setActiveTab('home');
    setIsAutoTourRunning(true);
    setAutoTourElapsedSec(0);
    setAutoTourStepLabel('見どころ1 [00-11s] ホームで天気予報を確認（東京・Open-Meteo）');
    window.setTimeout(() => scrollDemoScreenTo(0), 60);

    // 1秒ごとの経過秒数カウンター
    if (autoTourIntervalRef.current) {
      window.clearInterval(autoTourIntervalRef.current);
    }
    autoTourIntervalRef.current = window.setInterval(() => {
      setAutoTourElapsedSec((prev) => (prev < AUTO_TOUR_TOTAL_SEC ? prev + 1 : prev));
    }, 1000);

    const scheduleStep = (delayMs, fn) => {
      const id = window.setTimeout(fn, delayMs);
      autoTourTimersRef.current.push(id);
    };

    // 【見どころ1】05.5秒（冒頭余白のあと）：ホーム画面を下へスクロールして時間帯別降水確率＆今日の予定を表示
    scheduleStep(5500, () => {
      setAutoTourStepLabel('見どころ1 [05-11s] 時間帯別降水確率＆今日の予定');
      scrollDemoScreenTo(250);
    });

    // 【見どころ2】11.5秒：ホーム画面トップへ戻り、「出発前通知（08:00）」を発火
    scheduleStep(11500, () => {
      scrollDemoScreenTo(0);
      clearTodaySentLog();
      setAutoTourStepLabel('見どころ2 [11-17s] 出発前通知（08:00）');
      dispatchNotification({
        type: 'departure',
        forceLocation: 'home',
        overrideSettings: standardTokyoSettings,
        source: 'manual_test'
      });
    });

    // 17.0秒：1つ目の通知バナーを一旦閉じる
    scheduleStep(17000, () => {
      setActiveToast(null);
    });

    // 【見どころ2】17.8秒：傘がまだ自宅（玄関）に残っているため、出発10分前の「強化通知（08:20）」を発火
    scheduleStep(17800, () => {
      clearTodaySentLog();
      setAutoTourStepLabel('見どころ2 [18-25s] 傘が玄関なら出発10分前に強化通知（08:20）');
      dispatchNotification({
        type: 'enhanced',
        forceLocation: 'home',
        overrideSettings: standardTokyoSettings,
        source: 'manual_test'
      });
    });

    // 【見どころ3】25.0秒：通知を閉じ、「傘の状態」タブへ遷移（自宅の傘＆市販スマートタグ検知）
    scheduleStep(25000, () => {
      setActiveToast(null);
      setActiveTab('umbrella');
      setAutoTourStepLabel('見どころ3 [25-31s] 傘の状態（自宅・スマートタグ検知）');
      window.setTimeout(() => scrollDemoScreenTo(0), 60);
    });

    // 28.5秒：「傘の状態」画面を下へスクロール（マイ傘登録＆なぜスマートタグ？3ステップ図解を表示）
    scheduleStep(28500, () => {
      setAutoTourStepLabel('見どころ3 [28-34s] 市販スマートタグで見守る仕組み');
      scrollDemoScreenTo(340);
    });

    // 【見どころ3】34.0秒：上へスクロールして戻り、傘の検知場所を「🏠 自宅（玄関）」→「🏢 会社」へ切り替え（会社を見守る）
    scheduleStep(34000, () => {
      scrollDemoScreenTo(0);
      setUmbrellaLocation('office');
      setAutoTourStepLabel('見どころ3 [34-39s] 傘の状態：会社を見守る');
    });

    // 【見どころ4へ接続】39.2秒：傘が会社にあるとき、「帰宅前通知（18:00・会社の置き傘）」を発火
    scheduleStep(39200, () => {
      clearTodaySentLog();
      setAutoTourStepLabel('見どころ4 [39-45s] 傘が会社にある時は帰宅前に通知（18:00）');
      dispatchNotification({
        type: 'return',
        forceLocation: 'office',
        overrideSettings: standardTokyoSettings,
        source: 'manual_test'
      });
    });

    // 【見どころ4】45.2秒：通知を閉じ、「通知履歴」画面へ遷移（帰宅前通知・強化通知・無駄買い防止効果を確認）
    scheduleStep(45200, () => {
      setActiveToast(null);
      setActiveTab('history');
      setAutoTourStepLabel('見どころ4 [45-52s] 通知履歴でリマインド実績を確認');
      window.setTimeout(() => scrollDemoScreenTo(0), 60);
    });

    // 49.0秒：「通知履歴」画面を少し下へスクロールして届いた通知一覧を見せる
    scheduleStep(49000, () => {
      scrollDemoScreenTo(220);
    });

    // 52.5秒：最後に傘の位置を「🏠 自宅（玄関）」に戻してホーム画面でエンディング
    scheduleStep(52500, () => {
      setUmbrellaLocation('home');
      setActiveTab('home');
      setAutoTourStepLabel('🎬 フィナーレ（ホーム画面・自宅）');
      window.setTimeout(() => scrollDemoScreenTo(0), 60);
    });

    // 55.0秒：自動実演ツアー完了
    scheduleStep(55000, () => {
      stopAutoDemoTour();
    });
  };

  useEffect(() => {
    return () => {
      autoTourTimersRef.current.forEach((id) => window.clearTimeout(id));
      if (autoTourIntervalRef.current) {
        window.clearInterval(autoTourIntervalRef.current);
      }
    };
  }, []);

  // iPhone導入案内モーダルからのブラウザ通知許可リクエスト
  const handleAllowNotification = () => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      Notification.requestPermission();
    }
  };

  const navItems = [
    { id: 'home', label: 'ホーム', icon: Home },
    { id: 'settings', label: '設定', icon: Settings },
    { id: 'history', label: '通知履歴', icon: Bell },
    { id: 'umbrella', label: '傘の状態', icon: Umbrella }
  ];

  // 各画面の描画関数
  const renderActiveView = () => {
    if (activeTab === 'home') {
      return (
        <HomeView
          weather={weather}
          weatherLoading={weatherLoading}
          weatherError={weatherError}
          onRetryWeather={() => loadWeather(true)}
          settings={settings}
          onAddDestination={handleAddDestination}
          onRemoveDestination={handleRemoveDestination}
          umbrellaStatus={umbrellaStatus}
          umbrellaProfile={umbrellaProfile}
          onNavigate={setActiveTab}
          onTriggerScheduleNotification={handleTriggerScheduleNotification}
        />
      );
    }
    if (activeTab === 'settings') {
      return (
        <SettingsView
          settings={settings}
          weatherSource={weather.source}
          weatherProviderLabel={weather.providerLabel}
          serverDiscordConfigured={serverDiscordConfigured}
          onSaveSettings={handleSaveSettings}
          onTriggerNotification={handleTriggerNotification}
          onResetDedupLog={handleResetDedupLog}
        />
      );
    }
    if (activeTab === 'history') {
      return (
        <HistoryView
          historyItems={historyItems}
          onResetHistory={handleResetHistory}
        />
      );
    }
    return (
      <UmbrellaStatusView
        umbrellaStatus={umbrellaStatus}
        umbrellaProfile={umbrellaProfile}
        onSaveUmbrellaProfile={handleSaveUmbrellaProfile}
        onUnregisterUmbrellaProfile={handleUnregisterUmbrellaProfile}
        onCycleUmbrellaState={handleCycleUmbrellaState}
        onSetUmbrellaLocation={setUmbrellaLocation}
      />
    );
  };

  return (
    <div
      className={`app-root-wrapper ${displayMode === 'mobile_frame' ? 'mobile-preview-mode' : ''} ${
        isPresentationMode ? 'presentation-mode' : ''
      }`}
    >
      {/* 発表会・デモ操作バー（画面最上部に常時固定：表示モード・天気・地域・テスト通知を1クリック切り替え） */}
      <div className="demo-control-bar">
        <div className="demo-bar-label">
          <SlidersHorizontal size={14} />
          <span>デモ操作：</span>
        </div>

        {/* PCワイド表示 ／ スマホ画面プレビュー切り替え */}
        <div className="demo-display-toggle">
          <button
            type="button"
            className={`demo-chip-btn ${displayMode === 'pc' ? 'active' : ''}`}
            onClick={() => setDisplayMode('pc')}
            title="Webサイトとして見やすいPCワイド表示"
          >
            <Monitor size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
            PCワイド表示
          </button>
          <button
            type="button"
            className={`demo-chip-btn ${displayMode === 'mobile_frame' ? 'active' : ''}`}
            onClick={() => setDisplayMode('mobile_frame')}
            title="スマホ画面サイズのプレビュー（390×844px）"
          >
            <Smartphone size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
            スマホ画面プレビュー
          </button>
        </div>

        <div className="demo-bar-sep" />

        {/* 天気モード切り替え */}
        <div className="demo-mode-group">
          <button
            type="button"
            className={`demo-chip-btn ${weatherMode === 'demo_rainy' ? 'active' : ''}`}
            onClick={() => setWeatherMode('demo_rainy')}
          >
            🌧️ 雨予報 (70%)
          </button>
          <button
            type="button"
            className={`demo-chip-btn ${weatherMode === 'demo_sunny' ? 'active' : ''}`}
            onClick={() => setWeatherMode('demo_sunny')}
          >
            ☀️ 晴れ (10%)
          </button>
          <button
            type="button"
            className={`demo-chip-btn ${weatherMode === 'real_api' ? 'active' : ''}`}
            onClick={() => setWeatherMode('real_api')}
          >
            🌐 実天気API
          </button>
        </div>

        {/* 地域選択 */}
        <div className="demo-select-group">
          <label className="demo-select-label">
            地域：
            <select
              value={settings.regionId}
              onChange={handleQuickRegionChange}
              className="demo-region-select"
            >
              {PRESET_REGIONS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* 通知テスト・自動実演＆iPhone案内 */}
        <div className="demo-extra-actions">
          <button
            type="button"
            className={`demo-action-btn ${isAutoTourRunning ? 'tour-running' : ''}`}
            onClick={startAutoDemoTour}
            title="スマホ動画撮影用：3分プレゼンに合わせて約52秒で全画面＆自動縦スクロール実演します"
          >
            {isAutoTourRunning ? (
              <>
                <Square size={12} /> 停止 ({autoTourElapsedSec}s/{AUTO_TOUR_TOTAL_SEC}s)
              </>
            ) : (
              <>
                <Play size={12} /> 🎬 自動実演（55秒）
              </>
            )}
          </button>
          <button
            type="button"
            className="demo-action-btn"
            onClick={handleStartPresentationMode}
            title="全画面を終了するにはEscキーを押してください"
          >
            <Maximize size={12} /> 撮影モード（全画面）
          </button>
          <button
            type="button"
            className="demo-action-btn"
            onClick={() => setIsNotifModalOpen(true)}
          >
            <Send size={12} /> 通知文面・テスト発火
          </button>
          <button
            type="button"
            className="demo-action-btn"
            onClick={() => setIsIosGuideOpen(true)}
          >
            <Smartphone size={12} /> iPhone導入案内
          </button>
        </div>
      </div>

      {presentationError && (
        <div className="presentation-error" role="alert">
          {presentationError}
        </div>
      )}

      {/* PCワイド表示時のライブ通知トースト（スマホ画面プレビュー時はスマホ枠内に描画） */}
      {displayMode !== 'mobile_frame' && (
        <LiveLockScreenToast
          activeToast={activeToast}
          onClose={() => setActiveToast(null)}
          onNavigate={setActiveTab}
        />
      )}

      {/* スマホ設計PDF 3ページ目：通知の文面（ロック画面通知3種）モーダル */}
      <NotificationPreviewModal
        isOpen={isNotifModalOpen}
        onClose={() => setIsNotifModalOpen(false)}
        weather={weather}
        onTriggerNotification={handleTriggerNotification}
      />

      {/* スマホ設計PDF 4ページ目：iPhoneホーム画面への追加・通知許可案内モーダル */}
      <IosGuideModal
        isOpen={isIosGuideOpen}
        onClose={() => setIsIosGuideOpen(false)}
        onAllowNotification={handleAllowNotification}
      />

      {/* 表示モードに応じたレンダリング（PCワイド表示 or スマホ画面プレビュー） */}
      {displayMode === 'mobile_frame' ? (
        <div className="phone-stage-background">
          <div className="phone-device-bezel">
            <div className="phone-notch-bar">
              <span className="phone-status-time">{liveTimeLabel || '9:41'}</span>
              <button
                type="button"
                className="phone-dynamic-island"
                onClick={handleDynamicIslandTap}
                title="タップでロック画面通知（デモ）を鳴らす"
                aria-label="タップでロック画面通知（デモ）を鳴らす"
              >
                <span className="dynamic-island-camera-dot" />
              </button>
              <span className="phone-status-Right">5G 100%</span>
            </div>

            {/* スマホ画面枠内にピタッと収まるロック画面通知トースト */}
            <LiveLockScreenToast
              activeToast={activeToast}
              onClose={() => setActiveToast(null)}
              onNavigate={setActiveTab}
            />

            <div className="phone-screen-scroll" ref={phoneScrollRef}>
              {renderActiveView()}
            </div>

            <nav className="phone-bottom-tabbar">
              {navItems.map((item) => {
                const IconComponent = item.icon;
                const showUnread = item.id === 'history' && unreadHistoryCount > 0;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`mobile-tab-btn ${activeTab === item.id ? 'active' : ''}`}
                    onClick={() => setActiveTab(item.id)}
                  >
                    <span className="nav-icon-wrap">
                      <IconComponent size={20} />
                      {showUnread && <span className="nav-unread-dot" />}
                    </span>
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      ) : (
        <div className="app-shell">
          {/* PC幅：左サイドバー（仕様書 3 共通仕様に準拠） */}
          <aside className="pc-sidebar">
            <div className="sidebar-top">
              <div className="brand-header" onClick={() => setActiveTab('home')}>
                <div className="brand-logo-box">
                  <Umbrella size={22} />
                </div>
                <div className="brand-texts">
                  <span className="brand-name">ameyaka</span>
                  <span className="brand-catch">傘を、忘れない。</span>
                </div>
              </div>

              <nav className="sidebar-nav">
                {navItems.map((item) => {
                  const IconComponent = item.icon;
                  const showUnread = item.id === 'history' && unreadHistoryCount > 0;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`sidebar-nav-btn ${activeTab === item.id ? 'active' : ''}`}
                      onClick={() => setActiveTab(item.id)}
                    >
                      <span className="nav-icon-wrap">
                        <IconComponent size={19} />
                        {showUnread && <span className="nav-unread-dot" />}
                      </span>
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* 左下のミニ天気表示（仕様書 3：今日の（地域名）天気・降水確率） */}
            <div className="sidebar-mini-weather" onClick={() => setActiveTab('home')}>
              <div className="mini-weather-icon">
                {weather.weatherType === 'sunny' ? (
                  <Sun size={20} />
                ) : (
                  <CloudRain size={20} />
                )}
              </div>
              <div className="mini-weather-info">
                <span className="mini-weather-region">今日の{weather.regionName}</span>
                <strong className="mini-weather-summary">
                  {weather.shortSummary}・{weather.precipitationProbability}%
                </strong>
              </div>
            </div>
          </aside>

          {/* メインエリア */}
          <div className="main-area">
            <main className="main-content-scroll">
              <div className="main-scroll-inner">
                {renderActiveView()}

                {/* 公開審査・運営提出用フッター（GitHub各資料への相互リンク ＆ 個人情報保護・著作権表記） */}
                <footer className="public-docs-footer">
                  <div className="public-privacy-note">
                    🛡️ プライバシー保護設計：ログイン不要・GPS（現在地）不使用・個人情報の外部送信なし
                  </div>
                  <div className="public-docs-links">
                    <a
                      href="https://github.com/Amemiyakana890/ameyaka"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      GitHubトップ (README)
                    </a>
                    <span>・</span>
                    <a
                      href="https://github.com/Amemiyakana890/ameyaka/blob/main/docs/spec.md"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      仕様書 (spec.md)
                    </a>
                    <span>・</span>
                    <a
                      href="https://github.com/Amemiyakana890/ameyaka/blob/main/docs/technology.md"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      技術構成表
                    </a>
                    <span>・</span>
                    <a
                      href="https://github.com/Amemiyakana890/ameyaka/blob/main/docs/privacy-terms.md"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      プライバシー・著作権規約
                    </a>
                  </div>
                  <div className="public-copyright-note">
                    © 2026 ameyaka Project — All Rights Reserved.（無断複製・転載・流用禁止）
                  </div>
                </footer>
              </div>
            </main>
          </div>

          {/* スマホ幅ブラウザ用：画面下のタブバー */}
          <nav className="mobile-tabbar">
            {navItems.map((item) => {
              const IconComponent = item.icon;
              const showUnread = item.id === 'history' && unreadHistoryCount > 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`mobile-tab-btn ${activeTab === item.id ? 'active' : ''}`}
                  onClick={() => setActiveTab(item.id)}
                >
                  <span className="nav-icon-wrap">
                    <IconComponent size={20} />
                    {showUnread && <span className="nav-unread-dot" />}
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      )}

      {/* スマホデモ動画撮影用・フローティングミニリモコン（全画面モードやスマホ枠の横で手元操作可能） */}
      {isRemoteHidden ? (
        <button
          type="button"
          className="demo-remote-restore-dot"
          onClick={() => setIsRemoteHidden(false)}
          title="撮影ミニリモコンを再表示"
        >
          🎬
        </button>
      ) : (
        <div className={`demo-floating-remote ${isRemoteOpen ? 'open' : 'collapsed'}`}>
          <div className="demo-remote-header">
            <button
              type="button"
              className="demo-remote-toggle-btn"
              onClick={() => setIsRemoteOpen((prev) => !prev)}
            >
              <span>🎬 撮影リモコン</span>
              {isAutoTourRunning && <span className="remote-live-dot" />}
              {isRemoteOpen ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
            </button>
            <button
              type="button"
              className="demo-remote-hide-btn"
              onClick={() => setIsRemoteHidden(true)}
              title="リモコンを画面隅に隠す"
            >
              <EyeOff size={12} />
            </button>
          </div>

          {isAutoTourRunning && autoTourStepLabel && (
            <div className="demo-remote-tour-status">
              <div className="tour-status-top">
                <span>{autoTourStepLabel}</span>
                <strong>
                  {autoTourElapsedSec}秒 / {AUTO_TOUR_TOTAL_SEC}秒
                </strong>
              </div>
              <div className="tour-progress-bar">
                <div
                  className="tour-progress-fill"
                  style={{
                    width: `${Math.min(100, Math.round((autoTourElapsedSec / AUTO_TOUR_TOTAL_SEC) * 100))}%`
                  }}
                />
              </div>
            </div>
          )}

          {isRemoteOpen && (
            <div className="demo-remote-body">
              <button
                type="button"
                className={`remote-tour-main-btn ${isAutoTourRunning ? 'running' : ''}`}
                onClick={startAutoDemoTour}
              >
                {isAutoTourRunning ? (
                  <>
                    <Square size={12} /> 自動実演を停止（{autoTourElapsedSec}s/{AUTO_TOUR_TOTAL_SEC}s）
                  </>
                ) : (
                  <>
                    <Play size={12} /> 1タップ自動実演（約55秒）
                  </>
                )}
              </button>

              <div className="remote-row-group">
                <span className="remote-group-label">天気切替</span>
                <div className="remote-mini-pills">
                  <button
                    type="button"
                    className={`remote-mini-btn ${weatherMode === 'real_api' ? 'active' : ''}`}
                    onClick={() => setWeatherMode('real_api')}
                  >
                    🌐 実天気
                  </button>
                  <button
                    type="button"
                    className={`remote-mini-btn ${weatherMode === 'demo_rainy' ? 'active' : ''}`}
                    onClick={() => setWeatherMode('demo_rainy')}
                  >
                    🌧️ 雨 70%
                  </button>
                  <button
                    type="button"
                    className={`remote-mini-btn ${weatherMode === 'demo_sunny' ? 'active' : ''}`}
                    onClick={() => setWeatherMode('demo_sunny')}
                  >
                    ☀️ 晴 10%
                  </button>
                </div>
              </div>

              <div className="remote-row-group">
                <span className="remote-group-label">傘の位置</span>
                <div className="remote-mini-pills">
                  <button
                    type="button"
                    className={`remote-mini-btn ${umbrellaLocation === 'home' ? 'active' : ''}`}
                    onClick={() => setUmbrellaLocation('home')}
                  >
                    🏠 玄関
                  </button>
                  <button
                    type="button"
                    className={`remote-mini-btn ${umbrellaLocation === 'office' ? 'active' : ''}`}
                    onClick={() => setUmbrellaLocation('office')}
                  >
                    🏢 会社
                  </button>
                  <button
                    type="button"
                    className={`remote-mini-btn ${umbrellaLocation === 'unknown' ? 'active' : ''}`}
                    onClick={() => setUmbrellaLocation('unknown')}
                  >
                    🚶 外出
                  </button>
                </div>
              </div>

              <div className="remote-row-group">
                <span className="remote-group-label">通知発火（スマホ枠内バナー）</span>
                <div className="remote-mini-pills">
                  <button
                    type="button"
                    className="remote-mini-btn fire"
                    onClick={() => {
                      clearTodaySentLog();
                      handleTriggerNotification('departure');
                    }}
                  >
                    🔔 出発前
                  </button>
                  <button
                    type="button"
                    className="remote-mini-btn fire"
                    onClick={() => {
                      clearTodaySentLog();
                      handleTriggerNotification('enhanced', 'home');
                    }}
                  >
                    🔔 強化(玄関)
                  </button>
                  <button
                    type="button"
                    className="remote-mini-btn fire"
                    onClick={() => {
                      clearTodaySentLog();
                      handleTriggerNotification('return', 'office');
                    }}
                  >
                    🔔 帰宅(会社)
                  </button>
                </div>
              </div>
              <p className="remote-tip-note">
                💡 スマホ画面上部の黒いノッチ（Dynamic Island）をタップしても通知が鳴ります
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
