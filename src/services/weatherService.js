// 天気取得サービス（Open-Meteo API：完全無料・APIキー不要）およびデモ用天気データ生成

import { getRegionById } from '../data/regions';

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
 * 発表会・デモ用の「雨予報データ」（Figmaデザインの70%・15時ごろ降り始めを忠実再現）
 */
export function getRainyDemoWeather(regionId = 'shibuya', threshold = 40) {
  const region = getRegionById(regionId);
  const rainProb = 70;
  const needsUmbrella = rainProb >= threshold;

  return {
    regionId: region.id,
    regionName: region.name,
    temperature: 24,
    summary: '午後から雨',
    shortSummary: '雨',
    updatedAt: '7:00',
    precipitationProbability: rainProb,
    rainStartText: '15時ごろから降り始める予報です',
    needsUmbrella,
    judgmentLabel: needsUmbrella ? '持っていこう' : '置いていこう',
    judgmentTitle: needsUmbrella ? '今日は傘が必要です' : '今日は傘は不要です',
    judgmentReason: needsUmbrella
      ? '帰宅時間に雨が予想されています'
      : `降水確率（${rainProb}%）が設定しきい値（${threshold}%）未満のため傘は不要です`,
    weatherType: 'rainy',
    source: 'demo_rainy',
    error: null
  };
}

/**
 * 発表会・デモ用の「晴れ予報データ」（傘不要日の動作確認用）
 */
export function getSunnyDemoWeather(regionId = 'shibuya', threshold = 40) {
  const region = getRegionById(regionId);
  const rainProb = 10;
  const needsUmbrella = rainProb >= threshold;

  return {
    regionId: region.id,
    regionName: region.name,
    temperature: 22,
    summary: '一日を通して晴れ',
    shortSummary: '晴れ',
    updatedAt: '7:00',
    precipitationProbability: rainProb,
    rainStartText: '今日は終日雨の心配はありません',
    needsUmbrella,
    judgmentLabel: needsUmbrella ? '持っていこう' : '置いていこう',
    judgmentTitle: needsUmbrella ? '今日は傘が必要です' : '今日は傘は不要です',
    judgmentReason: needsUmbrella
      ? `降水確率（${rainProb}%）が設定しきい値（${threshold}%）以上です`
      : '外出から帰宅まで晴れの見込みです',
    weatherType: 'sunny',
    source: 'demo_sunny',
    error: null
  };
}

/**
 * Open-Meteo APIから実際の天気予報を取得し、外出時刻〜帰宅時刻の降水確率を判定する
 */
export async function fetchRealWeather(regionId = 'shibuya', settings = {}) {
  const region = getRegionById(regionId);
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

  const url =
    `https://api.open-meteo.com/v1/forecast` +
    `?latitude=${region.latitude}&longitude=${region.longitude}` +
    `&current=temperature_2m,weather_code` +
    `&hourly=precipitation_probability,weather_code` +
    `&timezone=Asia%2FTokyo&forecast_days=1`;

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 12000);
  let response;
  try {
    response = await fetch(url, { signal: controller.signal });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error(
        '天気APIの応答が12秒以内にありませんでした。ネット接続またはAPIの状態を確認して再試行してください。'
      );
    }
    throw new Error(
      `天気APIに接続できませんでした。インターネット接続を確認してください。${
        error instanceof Error ? ` (${error.message})` : ''
      }`
    );
  } finally {
    window.clearTimeout(timeoutId);
  }

  if (!response.ok) {
    throw new Error(`天気データの取得に失敗しました（ステータス: ${response.status}）`);
  }

  const data = await response.json();
  const currentTemp = Math.round(data?.current?.temperature_2m ?? 20);
  const probs = data?.hourly?.precipitation_probability || [];
  const codes = data?.hourly?.weather_code || [];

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

  const now = new Date();
  const updatedAt = `${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`;

  return {
    regionId: region.id,
    regionName: region.name,
    temperature: currentTemp,
    summary,
    shortSummary,
    updatedAt,
    precipitationProbability: maxProb,
    rainStartText,
    needsUmbrella,
    judgmentLabel: needsUmbrella ? '持っていこう' : '置いていこう',
    judgmentTitle: needsUmbrella ? '今日は傘が必要です' : '今日は傘は不要です',
    judgmentReason,
    weatherType,
    source: 'real_api',
    error: null
  };
}
