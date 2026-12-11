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
 */
export const API_MODE: 'http' | 'cloudrun' = 'cloudrun';

/** HTTP 模式的接口前缀 */
export const API_BASE_URL = 'http://localhost:3000/api/v1';

/** 云托管环境配置 */
export const CLOUD_RUN = {
  env: 'prod-d0gyxvl976c733850',
  service: 'family-menu-personal',
};


export const STORAGE_KEYS = {
  token: 'fm_token',
  familyId: 'fm_family_id',
  devId: 'fm_dev_id',
};

/**
 * 本地演示账号（仅开发期使用）
 *
 * 对应服务端 `prisma/seed.ts` 里的种子数据：
 *   demo1 / demo2 / demo3 为本地开发演示账号


 * 留空则隐藏「体验演示数据」入口。
 *
 * ⚠️ 正式上线前必须置为空字符串。
 */
export const DEMO_DEV_ID = '';
