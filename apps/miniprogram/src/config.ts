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
export const API_MODE: 'http' | 'cloudrun' = 'http';

/** HTTP 模式的接口前缀 */
export const API_BASE_URL = 'http://localhost:3000/api/v1';

/** 云托管环境配置 */
export const CLOUD_RUN = {
  env: '',
  service: 'family-menu',
};

/** 图片上传与静态资源域名（云托管模式也必须有） */
export const ASSET_BASE_URL = 'http://localhost:3000';

/** 上传接口完整地址 */
export const UPLOAD_URL = `${ASSET_BASE_URL.replace(/\/$/, '')}/uploads`;

export const STORAGE_KEYS = {
  token: 'fm_token',
  familyId: 'fm_family_id',
  devId: 'fm_dev_id',
  inviteCode: 'fm_pending_invite',
};
