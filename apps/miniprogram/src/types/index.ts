export interface UserProfile {
  id: string;
  nickname: string | null;
  avatarUrl: string | null;
  createdAt?: string;
}

export interface FamilyBrief {
  id: string;
  name: string;
  avatarUrl: string | null;
  announcement?: string | null;
  role: string;
  memberCount: number;
  dishCount: number;
}

export interface FamilyDetail {
  id: string;
  name: string;
  avatarUrl: string | null;
  announcement: string | null;
  ownerUserId: string;
  myRole: string;
  memberCount: number;
  dishCount: number;
  mealCount: number;
}

export interface MemberItem {
  memberId: string;
  userId: string;
  nickname: string;
  avatarUrl: string | null;
  role: string;
  joinedAt: string;
}

export interface Category {
  id: string;
  name: string;
  icon: string | null;
  color: string | null;
  sortOrder: number;
  isDefault: boolean;
  status: string;
  dishCount: number;
}

export interface DishCardItem {
  id: string;
  name: string;
  coverImage: string | null;
  description?: string | null;
  categoryId?: string;
  categoryName: string | null;
  dishType: string;
  spicyLevel: string;
  difficulty?: string;
  cookingMinutes: number;
  suitablePeople?: number;
  orderedTimes?: number;
}

export interface DishDetail extends DishCardItem {
  images: { id: string; imageUrl: string }[];
  ingredients: { id: string; name: string; quantity: string | null; unit: string | null; note: string | null }[];
  steps: { id: string; stepNo: number; description: string; imageUrl: string | null }[];
  canEdit: boolean;
  myRole: string;
}

export interface MealCardItem {
  id: string;
  title: string;
  mealType: string;
  mealDate: string;
  mealTime: string | null;
  location: string | null;
  deadlineAt: string | null;
  status: string;
  creatorName: string;
  creatorAvatar?: string | null;
  participantCount: number;
  selectionCount?: number;
  dishCount: number;
  myDishCount?: number;
  myQuantity?: number;
}

export interface MealDishItem {
  id: string;
  name: string;
  coverImage: string | null;
  description: string | null;
  dishType: string;
  spicyLevel: string;
  cookingMinutes: number;
  categoryId: string;
  categoryName: string;
  totalQuantity: number;
  selectorCount: number;
  selectors: { userId: string; nickname: string; quantity: number; note: string | null }[];
  myQuantity: number;
  myNote: string | null;
}

export interface MealDetail {
  id: string;
  title: string;
  mealType: string;
  mealDate: string;
  mealTime: string | null;
  location: string | null;
  deadlineAt: string | null;
  description: string | null;
  status: string;
  maxPerDish: number;
  maxDishes: number | null;
  showOthers: boolean;
  cancelReason: string | null;
  createdBy: string;
  confirmedAt: string | null;
  myRole: string;
  isAdmin: boolean;
  canSelect: boolean;
  participants: { userId: string; nickname: string; avatarUrl: string | null; status: string }[];
  dishes: MealDishItem[];
  mySummary: { dishCount: number; totalQuantity: number };
  stats: { participantCount: number; dishCount: number; totalQuantity: number };
}

export interface MealSummary {
  meal: {
    id: string;
    title: string;
    status: string;
    mealDate: string;
    mealTime: string | null;
    location: string | null;
    deadlineAt: string | null;
    confirmedAt: string | null;
  };
  isAdmin: boolean;
  stats: { participantCount: number; dishCount: number; totalQuantity: number };
  dishes: {
    dishId: string;
    dishName: string;
    coverImage: string | null;
    categoryName: string;
    finalQuantity: number;
    selectors: { userId: string; nickname: string; quantity: number; note: string | null }[];
    notes: string[];
  }[];
  members: {
    userId: string;
    nickname: string;
    avatarUrl: string | null;
    status: string;
    dishCount: number;
    totalQuantity: number;
    items: { dishId: string; dishName: string; quantity: number; note: string | null }[];
  }[];
}

export interface HomeData {
  family: { id: string; name: string; avatarUrl: string | null; announcement: string | null; myRole: string };
  members: { userId: string; nickname: string; avatarUrl: string | null; role: string }[];
  activeMeals: MealCardItem[];
  recentMeals: { id: string; title: string; mealDate: string; status: string; dishCount: number }[];
  recommendDishes: DishCardItem[];
  recentDishes: DishCardItem[];
}

export interface PageResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}
