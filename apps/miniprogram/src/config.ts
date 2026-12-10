/**
 * 接口地址与调用方式配置
 *
 * 模式一（本地开发 / 自建服务器）：API_MODE = 'http'
 *   微信开发者工具需勾选「不校验合法域名」才能访问 localhost。
 *   上线到自建服务器时，把 API_BASE_URL 改成 https://api.你的域名.com/api/v1，
 *   并在公众平台配置 request 合法域名。
 *
 * 模式二（微信云托管）：API_MODE = 'cloudrun'
 *   通过 wx.cloud.callContainer 走微信内网，不需要域名、不需要域名备案。
 *   只需填写 CLOUD_RUN.env（环境 ID）与 CLOUD_RUN.service（服务名）。
 *   图片上传仍需要一个可访问域名，填在 ASSET_BASE_URL。
 */
export const API_MODE: 'http' | 'cloudrun' = 'cloudrun';

/** HTTP 模式的接口前缀 */
export const API_BASE_URL = 'http://localhost:3000/api/v1';

/** 云托管环境配置 */
export const CLOUD_RUN = {
  env: 'prod-d0gyxvl976c733850',
  service: 'family-menu',
};

/** 图片上传与静态资源域名（云托管模式也必须有） */
export const ASSET_BASE_URL = 'https://family-menu-363113-6-1556265402.sh.run.tcloudbase.com';

/**
 * 上传接口完整地址
 * - http 模式：走 API_BASE_URL 同源，即 /api/v1/uploads
 * - cloudrun 模式：走 ASSET_BASE_URL（必须是对外可访问的 https 域名，
 *   见 docs/deployment.md 3.7，容器默认公网域名仅适合测试）
 */
export const UPLOAD_URL =
  API_MODE === 'cloudrun'
    ? `${ASSET_BASE_URL.replace(/\/$/, '')}/api/v1/uploads`
    : `${API_BASE_URL.replace(/\/$/, '')}/uploads`;

export const STORAGE_KEYS = {
  token: 'fm_token',
  familyId: 'fm_family_id',
  devId: 'fm_dev_id',
  inviteCode: 'fm_pending_invite',
};

/**
 * 本地演示账号（仅开发期使用）
 *
 * 对应服务端 `prisma/seed.ts` 里的种子数据：
 *   demo1 = 爸爸（家庭创建者）
 *   demo2 = 妈妈
 *   demo3 = 小雨
 * 留空则隐藏「体验演示数据」入口。
 *
 * ⚠️ 正式上线前必须置为空字符串。
 */
export const DEMO_DEV_ID = '';
