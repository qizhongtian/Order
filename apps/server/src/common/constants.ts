export const ROLES = ['OWNER', 'ADMIN', 'MEMBER', 'VIEWER'] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LEVEL: Record<Role, number> = {
  VIEWER: 1,
  MEMBER: 2,
  ADMIN: 3,
  OWNER: 4,
};

export const MEAL_STATUSES = [
  'DRAFT',
  'OPEN',
  'CLOSED',
  'CONFIRMED',
  'COMPLETED',
  'CANCELLED',
] as const;
export type MealStatus = (typeof MEAL_STATUSES)[number];

export const DISH_TYPES = [
  'MEAT',
  'VEGETABLE',
  'SOUP',
  'STAPLE',
  'DESSERT',
  'DRINK',
  'OTHER',
] as const;

export const DIFFICULTIES = ['EASY', 'MEDIUM', 'HARD'] as const;
export const SPICY_LEVELS = ['NONE', 'MILD', 'MEDIUM', 'HOT'] as const;
export const MEAL_TYPES = ['BREAKFAST', 'LUNCH', 'DINNER', 'PARTY', 'CUSTOM'] as const;

/** 新家庭初始化时写入的默认分类 */
export const DEFAULT_CATEGORIES = [
  { name: '家常热菜', icon: '🍳', color: '#F27A45' },
  { name: '凉菜', icon: '🥗', color: '#4D9B72' },
  { name: '汤羹', icon: '🍲', color: '#E5A13A' },
  { name: '主食', icon: '🍚', color: '#C9A227' },
  { name: '早餐', icon: '🥣', color: '#D9885B' },
  { name: '甜品', icon: '🍮', color: '#D95C52' },
  { name: '饮品', icon: '🥤', color: '#5B9BD5' },
  { name: '其他', icon: '🍽️', color: '#8C8179' },
];
