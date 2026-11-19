// 天気取得サービス（Open-Meteo API ＋ 気象庁JMAデータのハイブリッド取得・15分スマートキャッシュ対応）

import { getRegionById } from '../data/regions';

const WEATHER_CACHE_STORAGE_KEY = 'ameyaka_weather_cache_v1';
const CACHE_TTL_MS = 15 * 60 * 1000; // 15分間キャッシュ有効
const memoryCache = new Map();

/**
 * 時刻文字列（"08:30"など）から時間（0〜23）を取得する
 */
function parseHour(timeStr, fallbackHour) {
  if (!timeStr || typeof timeStr !== 'string') return fallbackHour;
  const parts = timeStr.split(':');
  const h = parseInt(parts[0], 10);
  return Number.isNaN(h) ? fallbackHour : h;
}

/**
 * タイムアウト付きfetchヘルパー
 */
async function fetchWithTimeout(url, timeoutMs = 4500) {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return await response.json();
  } finally {
    window.clearTimeout(timeoutId);
  }
}

/**
 * キャッシュから生天気データを取得する（有効期限内ならそのまま返す）
 */
function getCachedRawWeather(regionId, allowExpired = false) {
  const now = Date.now();
  const mem = memoryCache.get(regionId);
  if (mem && (allowExpired || now - mem.fetchedAt < CACHE_TTL_MS)) {
    return mem;
  }

  try {
    const raw = localStorage.getItem(WEATHER_CACHE_STORAGE_KEY);
    if (!raw) return null;
    const allCache = JSON.parse(raw);
    const entry = allCache?.[regionId];
    if (entry && (allowExpired || now - entry.fetchedAt < CACHE_TTL_MS)) {
      memoryCache.set(regionId, entry);
      return entry;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

/**
 * 取得した生天気データをメモリとLocalStorageにキャッシュする
 */
function saveRawWeatherCache(regionId, rawData) {
  const entry = {
    ...rawData,
    fetchedAt: Date.now()
  };
  memoryCache.set(regionId, entry);
  try {
    const existingRaw = localStorage.getItem(WEATHER_CACHE_STORAGE_KEY);
    const existing = existingRaw ? JSON.parse(existingRaw) : {};
    existing[regionId] = entry;
    localStorage.setItem(WEATHER_CACHE_STORAGE_KEY, JSON.stringify(existing));
  } catch {
    // ignore storage errors
  }
  return entry;
}

/**
 * 1. Open-Meteo APIから生天気データを取得する
 */
async function fetchFromOpenMeteo(region) {
  const url =
    `https://api.open-meteo.com/v1/forecast` +
    `?latitude=${region.latitude}&longitude=${region.longitude}` +
    `&current=temperature_2m,weather_code` +
    `&hourly=precipitation_probability,weather_code` +
    `&timezone=Asia%2FTokyo&forecast_days=1`;

  const data = await fetchWithTimeout(url, 4500);
  const currentTemp = Math.round(data?.current?.temperature_2m ?? 20);
  const probs = (data?.hourly?.precipitation_probability || []).slice(0, 24);
  const codes = (data?.hourly?.weather_code || []).slice(0, 24);

  const now = new Date();
  const updatedAt = `${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`;

  return {
    provider: 'open-meteo',
    providerLabel: 'Open-Meteo',
    currentTemp,
    probs,
    codes,
    updatedAt
  };
}

/**
 * 2. 気象庁（JMA）公式防災JSONから生天気データを取得する（国内CDN・超高速フォールバック）
 */
async function fetchFromJma(region) {
  const officeCode = region.jmaOfficeCode || '130000';
  const url = `https://www.jma.go.jp/bosai/forecast/data/forecast/${officeCode}.json`;

  const json = await fetchWithTimeout(url, 4500);
  const report = Array.isArray(json) ? json[0] : null;
  const timeSeries = report?.timeSeries || [];

  // 降水確率（timeSeries[1]：6時間ごとの区分 00-06, 06-12, 12-18, 18-24）
  const popSeries = timeSeries[1];
  const popDefines = popSeries?.timeDefines || [];
  const popValues = popSeries?.areas?.[0]?.pops || [];

  // 24時間分の降水確率配列（デフォルト20%）を作成し、気象庁の6時間区分データを当てはめる
  const probs = new Array(24).fill(20);
  popDefines.forEach((isoTime, idx) => {
    const val = parseInt(popValues[idx], 10);
    if (!Number.isNaN(val)) {
      const slotDate = new Date(isoTime);
      const slotHour = slotDate.getHours();
      for (let h = slotHour; h < Math.min(24, slotHour + 6); h++) {
        probs[h] = val;
      }
    }
  });

  // 気温（timeSeries[2]）の取得
  const tempSeries = timeSeries[2];
  const tempValues = (tempSeries?.areas?.[0]?.temps || [])
    .map((t) => parseInt(t, 10))
    .filter((n) => !Number.isNaN(n));
  const currentTemp = tempValues.length > 0 ? Math.max(...tempValues) : 21;

  // 天気コード判定用（降水確率50%以上の時間帯を雨コード61として扱う）
  const codes = probs.map((p) => (p >= 50 ? 61 : p >= 30 ? 3 : 1));

  const now = new Date();
  const updatedAt = `${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`;

  return {
    provider: 'jma',
    providerLabel: '気象庁データ',
    currentTemp,
    probs,
    codes,
    updatedAt
  };
}

/**
 * 生天気データ（24時間分の降水確率・気温）とユーザー設定から、画面表示用の傘判定オブジェクトを生成する
 */
function evaluateWeatherWithSettings(rawWeather, region, settings = {}) {
  const outHour = parseHour(settings.departureTime, 8);
  const returnHour = parseHour(settings.returnTime, 18);
  const threshold = settings.rainThreshold ?? 40;

  // 追加の目的地がある場合はその時間帯も含めて判定範囲を広げる
  const extraHours = (settings.customDestinations || [])
    .map((d) => parseHour(d.time, null))
    .filter((h) => h !== null);

  const allHours = [outHour, returnHour, ...extraHours];
  const startH = Math.min(...allHours);
  const endH = Math.max(...allHours);

  const probs = rawWeather.probs || [];
  const codes = rawWeather.codes || [];

  let maxProb = 0;
  let firstRainHour = null;
  let morningRain = false;
  let afternoonRain = false;

  for (let h = startH; h <= endH && h < probs.length; h++) {
    const p = probs[h] ?? 0;
    if (p > maxProb) {
      maxProb = p;
    }
    const isRainCode = (codes[h] ?? 0) >= 51;
    if ((p >= threshold || isRainCode) && firstRainHour === null) {
      firstRainHour = h;
    }
    if (p >= threshold) {
      if (h < 12) morningRain = true;
      else afternoonRain = true;
    }
  }

  // 3時間ごとの降水確率ミニチャート用データ（6時〜21時：22時以降の夜間予定でも21時枠をハイライト表示）
  const slotHours = [6, 9, 12, 15, 18, 21];
  const windowStartHour = Math.min(startH, 21);
  const hourlySlots = slotHours.map((h) => {
    const prob = probs[h] ?? 0;
    return {
      hour: h,
      label: `${h}時`,
      prob,
      isTargetWindow: h >= windowStartHour && h <= endH,
      isRainy: prob >= threshold
    };
  });

  const needsUmbrella = maxProb >= threshold;

  // 天気概要テキストの生成
  let summary = '晴れ時々くもり';
  let shortSummary = '晴れ';
  let weatherType = 'sunny';

  if (maxProb >= 50 || firstRainHour !== null) {
    shortSummary = '雨';
    weatherType = 'rainy';
    if (morningRain && afternoonRain) {
      summary = '一日を通して雨';
    } else if (morningRain) {
      summary = '午前を中心に雨';
    } else {
      summary = '午後から雨';
    }
  } else if (maxProb >= 30) {
    summary = 'くもり（にわか雨注意）';
    shortSummary = 'くもり';
    weatherType = 'cloudy';
  }

  // 降り始めの目安テキスト
  let rainStartText = '外出時間帯に強い雨の予報はありません';
  if (firstRainHour !== null) {
    rainStartText = `${firstRainHour}時ごろから降り始める予報です`;
  } else if (maxProb >= 30) {
    rainStartText = `最大降水確率は${maxProb}%です（念のため空模様にご注意ください）`;
  }

  // 傘判定の理由テキスト（矛盾が起きないよう needsUmbrella に完全連動）
  let judgmentReason = `予定時間帯（${startH}:00〜${endH}:00）は雨が予想されていません`;
  if (needsUmbrella) {
    if (!morningRain && afternoonRain) {
      judgmentReason = '帰宅・午後の予定時間帯に雨が予想されています';
    } else if (morningRain && !afternoonRain) {
      judgmentReason = '午前の出発時間帯に雨が予想されています';
    } else {
      judgmentReason = `対象時間帯の降水確率が${maxProb}%（しきい値${threshold}%以上）です`;
    }
  }

  return {
    regionId: region.id,
    regionName: region.name,
    temperature: rawWeather.currentTemp,
    summary,
    shortSummary,
    updatedAt: rawWeather.updatedAt,
    precipitationProbability: maxProb,
    hourlySlots,
    rainStartText,
    needsUmbrella,
    judgmentLabel: needsUmbrella ? '持っていこう' : '置いていこう',
    judgmentTitle: needsUmbrella ? '今日は傘が必要です' : '今日は傘は不要です',
    judgmentReason,
    weatherType,
    source: 'real_api',
    provider: rawWeather.provider,
    providerLabel: rawWeather.providerLabel || 'Open-Meteo',
    error: null
  };
}

/**
 * 発表会・デモ用の「雨予報データ」（Figmaデザインの70%・15時ごろ降り始めを忠実再現）
 */
export function getRainyDemoWeather(regionId = 'shibuya', threshold = 40, settings = {}) {
  const region = getRegionById(regionId);
  const rainProb = 70;
  const needsUmbrella = rainProb >= threshold;
  const outHour = parseHour(settings.departureTime, 8);
  const returnHour = parseHour(settings.returnTime, 18);

  const demoProbs = { 6: 10, 9: 20, 12: 30, 15: 70, 18: 70, 21: 50 };
  const hourlySlots = [6, 9, 12, 15, 18, 21].map((h) => ({
    hour: h,
    label: `${h}時`,
    prob: demoProbs[h],
    isTargetWindow: h >= outHour && h <= returnHour,
    isRainy: demoProbs[h] >= threshold
  }));

  return {
    regionId: region.id,
    regionName: region.name,
    temperature: 24,
    summary: '午後から雨',
    shortSummary: '雨',
    updatedAt: '7:00',
    precipitationProbability: rainProb,
    hourlySlots,
    rainStartText: '15時ごろから降り始める予報です',
    needsUmbrella,
    judgmentLabel: needsUmbrella ? '持っていこう' : '置いていこう',
    judgmentTitle: needsUmbrella ? '今日は傘が必要です' : '今日は傘は不要です',
    judgmentReason: needsUmbrella
      ? '帰宅時間に雨が予想されています'
      : `降水確率（${rainProb}%）が設定しきい値（${threshold}%）未満のため傘は不要です`,
    weatherType: 'rainy',
    source: 'demo_rainy',
    provider: 'demo',
    providerLabel: 'デモ予報',
    error: null
  };
}

/**
 * 発表会・デモ用の「晴れ予報データ」（傘不要日の動作確認用）
 */
export function getSunnyDemoWeather(regionId = 'shibuya', threshold = 40, settings = {}) {
  const region = getRegionById(regionId);
  const rainProb = 10;
  const needsUmbrella = rainProb >= threshold;
  const outHour = parseHour(settings.departureTime, 8);
  const returnHour = parseHour(settings.returnTime, 18);

  const demoProbs = { 6: 0, 9: 10, 12: 10, 15: 10, 18: 0, 21: 0 };
  const hourlySlots = [6, 9, 12, 15, 18, 21].map((h) => ({
    hour: h,
    label: `${h}時`,
    prob: demoProbs[h],
    isTargetWindow: h >= outHour && h <= returnHour,
    isRainy: demoProbs[h] >= threshold
  }));

  return {
    regionId: region.id,
    regionName: region.name,
    temperature: 22,
    summary: '一日を通して晴れ',
    shortSummary: '晴れ',
    updatedAt: '7:00',
    precipitationProbability: rainProb,
    hourlySlots,
    rainStartText: '今日は終日雨の心配はありません',
    needsUmbrella,
    judgmentLabel: needsUmbrella ? '持っていこう' : '置いていこう',
    judgmentTitle: needsUmbrella ? '今日は傘が必要です' : '今日は傘は不要です',
    judgmentReason: needsUmbrella
      ? `降水確率（${rainProb}%）が設定しきい値（${threshold}%）以上です`
      : '外出から帰宅まで晴れの見込みです',
    weatherType: 'sunny',
    source: 'demo_sunny',
    provider: 'demo',
    providerLabel: 'デモ予報',
    error: null
  };
}

/**
 * 実際の天気予報を取得する（15分キャッシュ優先 → Open-Meteo → 気象庁JMA自動フォールバック）
 */
export async function fetchRealWeather(regionId = 'shibuya', settings = {}, forceRefresh = false) {
  const region = getRegionById(regionId);

  // 1. 有効期限内のキャッシュがあれば通信ゼロ（0秒）で即座に再計算して返す
  if (!forceRefresh) {
    const cached = getCachedRawWeather(region.id, false);
    if (cached) {
      return evaluateWeatherWithSettings(cached, region, settings);
    }
  }

  // 2. Open-Meteo（4.5秒タイムアウト）を試行し、遅延・失敗時は即座に気象庁（JMA）へ自動切り替え
  let rawWeather = null;
  try {
    rawWeather = await fetchFromOpenMeteo(region);
  } catch {
    try {
      rawWeather = await fetchFromJma(region);
    } catch {
      // 3. 万が一両方とも通信失敗した場合でも、過去のキャッシュがあればエラーを出さずに復元
      const expiredCache = getCachedRawWeather(region.id, true);
      if (expiredCache) {
        return evaluateWeatherWithSettings(expiredCache, region, settings);
      }
      throw new Error(
        '天気データ（Open-Meteoおよび気象庁）の取得に失敗しました。ネットワーク接続を確認して再試行してください。'
      );
    }
  }

  // 4. 取得成功した生データをキャッシュに保存して判定結果を返す
  const saved = saveRawWeatherCache(region.id, rawWeather);
  return evaluateWeatherWithSettings(saved, region, settings);
}
