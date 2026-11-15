// サーバー側Discord通知プラグイン（Webhook URLをブラウザーに一切露出せずサーバー側のみで安全に管理・送信）
import { loadEnv } from 'vite';

/**
 * Discord Webhook URLが有効な形式か検証する関数
 */
function isValidDiscordWebhookUrl(url) {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  return (
    trimmed.startsWith('https://discord.com/api/webhooks/') ||
    trimmed.startsWith('https://discordapp.com/api/webhooks/')
  );
}

/**
 * リクエストボディ（JSON）を読み取るヘルパー関数
 */
function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 100_000) {
        reject(new Error('リクエストサイズが大きすぎます'));
      }
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('不正なJSON形式です'));
      }
    });
    req.on('error', reject);
  });
}

/**
 * サーバーミドルウェアを生成する関数
 */
function createNotifyMiddleware(getWebhookUrl) {
  return async (req, res, next) => {
    const urlPath = (req.url || '').split('?')[0];

    // 1. サーバー側のDiscord Webhook設定状態確認エンドポイント（URL自体は返さない）
    if (req.method === 'GET' && urlPath === '/api/notify/status') {
      const webhookUrl = getWebhookUrl();
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(
        JSON.stringify({
          configured: isValidDiscordWebhookUrl(webhookUrl)
        })
      );
      return;
    }

    // 2. サーバー側からのDiscord通知送信エンドポイント
    if (req.method === 'POST' && urlPath === '/api/notify') {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      const webhookUrl = getWebhookUrl();

      if (!isValidDiscordWebhookUrl(webhookUrl)) {
        res.statusCode = 200;
        res.end(
          JSON.stringify({
            sent: false,
            reason: 'server_webhook_not_configured'
          })
        );
        return;
      }

      try {
        const body = await readJsonBody(req);
        const payload = body?.payload || {};
        const weather = body?.weather || {};

        const colorMap = {
          departure: 0x2A7282,
          return: 0xC86D3B,
          enhanced: 0x6A52A3
        };

        const discordBody = {
          username: 'ameyaka — 傘を、忘れない。',
          content: `☂️ **【${payload.categoryLabel || '通知'}】${payload.title || ''}**\n${
            payload.message || ''
          }`,
          embeds: [
            {
              title: payload.title || 'ameyaka 通知',
              description: payload.message || '',
              color: colorMap[payload.type] || 0x2A7282,
              fields: [
                {
                  name: '対象地域',
                  value: String(weather.regionName || '渋谷区'),
                  inline: true
                },
                {
                  name: '降水確率',
                  value: `${weather.precipitationProbability ?? 70}%`,
                  inline: true
                },
                {
                  name: '通知時刻',
                  value: String(payload.time || '--:--'),
                  inline: true
                }
              ],
              footer: {
                text: `ameyaka サーバー通知（${payload.patternNote || ''}）`
              }
            }
          ]
        };

        const discordRes = await fetch(webhookUrl.trim(), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(discordBody)
        });

        if (!discordRes.ok) {
          res.statusCode = 502;
          res.end(
            JSON.stringify({
              sent: false,
              reason: `Discord Webhook HTTP ${discordRes.status}`
            })
          );
          return;
        }

        res.statusCode = 200;
        res.end(JSON.stringify({ sent: true }));
      } catch (err) {
        res.statusCode = 500;
        res.end(
          JSON.stringify({
            sent: false,
            reason: err instanceof Error ? err.message : '送信エラー'
          })
        );
      }
      return;
    }

    next();
  };
}

export default function discordNotifyPlugin() {
  let envWebhookUrl = '';

  return {
    name: 'ameyaka-discord-notify-server',
    configResolved(config) {
      // VITE_ プレフィックスなしの環境変数をサーバー側でのみ読み込む（クライアントバンドルには含まれない）
      const env = loadEnv(config.mode, process.cwd(), '');
      envWebhookUrl = process.env.DISCORD_WEBHOOK_URL || env.DISCORD_WEBHOOK_URL || '';
    },
    configureServer(server) {
      server.middlewares.use(
        createNotifyMiddleware(() => process.env.DISCORD_WEBHOOK_URL || envWebhookUrl)
      );
    },
    configurePreviewServer(server) {
      server.middlewares.use(
        createNotifyMiddleware(() => process.env.DISCORD_WEBHOOK_URL || envWebhookUrl)
      );
    }
  };
}
