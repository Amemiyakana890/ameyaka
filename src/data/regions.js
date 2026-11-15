// プリセット地域データ（個人情報保護のためGPS位置情報は使用せず、主要都市から選択する方式）
export const PRESET_REGIONS = [
  { id: 'shibuya', name: '渋谷区', pref: '東京都', latitude: 35.6618, longitude: 139.7041 },
  { id: 'tokyo', name: '東京', pref: '東京都', latitude: 35.6895, longitude: 139.6917 },
  { id: 'osaka', name: '大阪', pref: '大阪府', latitude: 34.6937, longitude: 135.5023 },
  { id: 'fukuoka', name: '福岡', pref: '福岡県', latitude: 33.5902, longitude: 130.4017 },
  { id: 'nagoya', name: '名古屋', pref: '愛知県', latitude: 35.1815, longitude: 136.9066 },
  { id: 'yokohama', name: '横浜', pref: '神奈川県', latitude: 35.4437, longitude: 139.6380 },
  { id: 'sapporo', name: '札幌', pref: '北海道', latitude: 43.0618, longitude: 141.3545 },
  { id: 'sendai', name: '仙台', pref: '宮城県', latitude: 38.2682, longitude: 140.8694 },
  { id: 'hiroshima', name: '広島', pref: '広島県', latitude: 34.3853, longitude: 132.4553 },
  { id: 'naha', name: '那覇', pref: '沖縄県', latitude: 26.2124, longitude: 127.6809 }
];

// 地域IDから地域オブジェクトを取得するヘルパー関数
export function getRegionById(regionId) {
  return PRESET_REGIONS.find((r) => r.id === regionId) || PRESET_REGIONS[0];
}
