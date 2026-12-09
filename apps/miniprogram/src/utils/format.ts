export const MEAL_STATUS_TEXT: Record<string, string> = {
  DRAFT: '草稿',
  OPEN: '点菜中',
  CLOSED: '待确认',
  CONFIRMED: '已确认',
  COMPLETED: '已完成',
  CANCELLED: '已取消',
};

export const MEAL_STATUS_TYPE: Record<string, string> = {
  DRAFT: 'plain',
  OPEN: 'primary',
  CLOSED: 'warning',
  CONFIRMED: 'success',
  COMPLETED: 'plain',
  CANCELLED: 'danger',
};

export const MEAL_TYPE_TEXT: Record<string, string> = {
  BREAKFAST: '早餐',
  LUNCH: '午餐',
  DINNER: '晚餐',
  PARTY: '聚餐',
  CUSTOM: '自定义',
};

export const DISH_TYPE_TEXT: Record<string, string> = {
  MEAT: '荤菜',
  VEGETABLE: '素菜',
  SOUP: '汤',
  STAPLE: '主食',
  DESSERT: '甜品',
  DRINK: '饮品',
  OTHER: '其他',
};

export const DISH_TYPE_EMOJI: Record<string, string> = {
  MEAT: '🍖',
  VEGETABLE: '🥬',
  SOUP: '🍲',
  STAPLE: '🍚',
  DESSERT: '🍮',
  DRINK: '🥤',
  OTHER: '🍽️',
};

export const SPICY_TEXT: Record<string, string> = {
  NONE: '不辣',
  MILD: '微辣',
  MEDIUM: '中辣',
  HOT: '重辣',
};

export const DIFFICULTY_TEXT: Record<string, string> = {
  EASY: '简单',
  MEDIUM: '普通',
  HARD: '复杂',
};

export const ROLE_TEXT: Record<string, string> = {
  OWNER: '家庭创建者',
  ADMIN: '管理员',
  MEMBER: '成员',
  VIEWER: '只读成员',
};

/** 2026-12-13T00:00:00.000Z -> 12月13日 */
export function formatDate(value?: string | null): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getMonth() + 1}月${date.getDate()}日`;
}

/** 完整日期：2026年12月13日 */
export function formatFullDate(value?: string | null): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
}

export function weekdayText(value?: string | null): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][date.getDay()];
}

/** 距离截止时间的中文描述 */
export function deadlineText(value?: string | null): string {
  if (!value) return '不限时';
  const diff = new Date(value).getTime() - Date.now();
  if (Number.isNaN(diff)) return '';
  if (diff <= 0) return '已截止';
  const minutes = Math.floor(diff / 60000);
  if (minutes < 60) return `${minutes} 分钟后截止`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} 小时后截止`;
  return `${Math.floor(hours / 24)} 天后截止`;
}

/** 用于头像/图片兜底的柔和渐变色 */
export function gradientByName(name: string): string {
  const palettes = [
    ['#FFE3D0', '#FFC9A8'],
    ['#E4F2E7', '#C7E4CF'],
    ['#FFF1D6', '#F8DCA8'],
    ['#FBE3E0', '#F3C4BE'],
    ['#E8E4F4', '#CFC7E8'],
    ['#E1EFF7', '#C2DFF0'],
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) hash = (hash * 31 + name.charCodeAt(i)) % 9973;
  const pair = palettes[hash % palettes.length];
  return `linear-gradient(135deg, ${pair[0]}, ${pair[1]})`;
}

export function initialOf(name?: string | null): string {
  if (!name) return '家';
  return name.trim().slice(0, 1);
}
