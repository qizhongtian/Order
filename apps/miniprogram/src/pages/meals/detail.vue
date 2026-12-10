<template>
  <view class="detail">
    <view v-if="loading" class="page">
      <AppLoading />
    </view>

    <template v-else-if="meal">
      <view class="page body">
        <view class="hero">
          <view class="hero-top">
            <text class="title">{{ meal.title }}</text>
            <AppTag :text="statusText" :type="statusType" />
          </view>
          <view class="hero-meta">
            <text>{{ formatFullDate(meal.mealDate) }} {{ weekdayText(meal.mealDate) }}</text>
            <text v-if="meal.mealTime"> · {{ meal.mealTime }}</text>
            <text v-if="meal.location"> · {{ meal.location }}</text>
          </view>
          <text v-if="meal.description" class="hero-desc">{{ meal.description }}</text>

          <view class="hero-foot">
            <view class="avatars">
              <view
                v-for="(p, i) in meal.participants.slice(0, 6)"
                :key="p.userId"
                class="avatar-item"
                :style="{ zIndex: 10 - i }"
              >
                <AppAvatar :url="p.avatarUrl" :name="p.nickname" :size="52" />
              </view>
            </view>
            <text class="participant-text">{{ meal.stats.participantCount }} 人参与</text>
          </view>

          <view v-if="meal.status === 'OPEN'" class="countdown">
            <text class="countdown-dot" />
            <text class="countdown-text">{{ deadlineText(meal.deadlineAt) }}</text>
          </view>
          <view v-if="meal.status === 'CANCELLED' && meal.cancelReason" class="countdown">
            <text class="countdown-text">取消原因：{{ meal.cancelReason }}</text>
          </view>
        </view>

        <view class="stats-card">
          <view class="stat">
            <text class="stat-value">{{ meal.stats.dishCount }}</text>
            <text class="stat-label">道菜</text>
          </view>
          <view class="stat-divider" />
          <view class="stat">
            <text class="stat-value">{{ meal.stats.totalQuantity }}</text>
            <text class="stat-label">总份数</text>
          </view>
          <view class="stat-divider" />
          <view class="stat">
            <text class="stat-value">{{ meal.mySummary.dishCount }}</text>
            <text class="stat-label">我点了</text>
          </view>
        </view>

        <view class="section">
          <view class="section-head">
            <text class="section-title">菜品</text>
            <view class="section-actions">
              <text class="section-more" @tap="goSummary">汇总 ›</text>
              <text
                v-if="canEditDishes"
                class="section-more"
                @tap="addDishes"
              >
                添加菜品 ›
              </text>
            </view>
          </view>

          <view v-if="!groups.length" class="card">
            <AppEmpty icon="🍳" title="还没有可选菜品" desc="先往家庭菜谱里添加菜品吧" />
          </view>

          <view v-for="group in groups" :key="group.name" class="cat-block">
            <view class="cat-head">
              <text class="cat-name">{{ group.name }}</text>
              <text class="cat-count">{{ group.items.length }}</text>
            </view>

            <view class="card dish-card">
              <view
                v-for="(dish, index) in group.items"
                :key="dish.id"
                class="dish-row"
                :class="{ 'dish-row--last': index === group.items.length - 1 }"
              >
                <view class="thumb" @tap="openDish(dish.id)">
                  <image
                    v-if="dish.coverImage"
                    class="thumb-img"
                    :src="dish.coverImage"
                    mode="aspectFill"
                  />
                  <view
                    v-else
                    class="thumb-fallback"
                    :style="{ background: gradientByName(dish.name) }"
                  >
                    <text>{{ emojiOf(dish.dishType) }}</text>
                  </view>
                </view>

                <view class="dish-main" @tap="onDishTap(dish)">
                  <view class="dish-name-row">
                    <text class="dish-name">{{ dish.name }}</text>
                    <text v-if="dish.spicyLevel !== 'NONE'" class="spicy">辣</text>
                  </view>
                  <view v-if="dish.selectors.length" class="selectors">
                    <text
                      v-for="s in dish.selectors"
                      :key="s.userId"
                      class="selector"
                    >
                      {{ s.nickname }}{{ s.quantity > 1 ? `×${s.quantity}` : '' }}{{ s.note ? `（${s.note}）` : '' }}
                    </text>
                  </view>
                  <text v-else class="dish-sub">
                    {{ dish.totalQuantity ? `共 ${dish.totalQuantity} 份` : '还没人点' }}
                  </text>
                </view>

                <view v-if="meal.canSelect" class="dish-action">
                  <AppStepper
                    v-if="(quantities[dish.id] || 0) > 0"
                    :model-value="quantities[dish.id] || 0"
                    :min="0"
                    :max="meal.maxPerDish"
                    @update:model-value="(v: number) => setQuantity(dish.id, v)"
                  />
                  <view v-else class="add-btn" hover-class="add-btn--hover" @tap="setQuantity(dish.id, 1)">
                    <text>＋</text>
                  </view>
                </view>
                <view v-else class="my-badge" :class="{ 'my-badge--empty': !dish.myQuantity }">
                  <text>{{ dish.myQuantity || '—' }}</text>
                </view>
              </view>
            </view>
          </view>
        </view>

        <view v-if="meal.isAdmin" class="section">
          <view class="card action-card">
            <view class="action-row" @tap="openAdminMenu">
              <text>活动管理</text>
              <text class="action-arrow">›</text>
            </view>
          </view>
        </view>

        <view class="footer-placeholder" />
      </view>

      <view class="footer-bar">
        <template v-if="meal.canSelect">
          <view class="footer-info">
            <text class="footer-num">{{ myDishCount }}</text>
            <text class="footer-label">道 · {{ myTotalQuantity }} 份</text>
          </view>
          <view
            class="btn btn--primary flex1"
            :class="{ 'btn--disabled': !dirty || submitting }"
            hover-class="btn--hover"
            @tap="submitSelections"
          >
            <text>{{ submitting ? '提交中…' : dirty ? '保存我的点菜' : '已是最新' }}</text>
          </view>
        </template>

        <template v-else-if="meal.status === 'CONFIRMED' || meal.status === 'COMPLETED'">
          <view class="btn btn--primary flex1" hover-class="btn--hover" @tap="goSummary">
            <text>查看菜单汇总</text>
          </view>
        </template>

        <template v-else-if="meal.isAdmin && meal.status === 'CLOSED'">
          <view class="btn btn--ghost flex1" hover-class="btn--hover" @tap="goSummary">
            <text>查看汇总</text>
          </view>
          <view class="btn btn--primary flex1" hover-class="btn--hover" @tap="confirmMenu">
            <text>确认菜单</text>
          </view>
        </template>

        <template v-else>
          <view class="btn btn--ghost flex1" hover-class="btn--hover" @tap="goSummary">
            <text>查看汇总</text>
          </view>
        </template>
      </view>
    </template>
  </view>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import {
  cancelMeal,
  closeMeal,
  completeMeal,
  confirmMeal,
  copyMeal,
  getMeal,
  publishMeal,
  putSelections,
} from '@/api/meal';
import { useFamilyStore } from '@/stores/family';
import type { MealDetail, MealDishItem } from '@/types';
import {
  DISH_TYPE_EMOJI,
  MEAL_STATUS_TEXT,
  MEAL_STATUS_TYPE,
  deadlineText,
  formatFullDate,
  gradientByName,
  weekdayText,
} from '@/utils/format';

const familyStore = useFamilyStore();

const meal = ref<MealDetail | null>(null);
const loading = ref(true);
const submitting = ref(false);
const mealId = ref('');
const quantities = reactive<Record<string, number>>({});
const initial = ref<Record<string, number>>({});

const statusText = computed(() => MEAL_STATUS_TEXT[meal.value?.status || ''] || '');
const statusType = computed(() => MEAL_STATUS_TYPE[meal.value?.status || ''] || 'plain');

const groups = computed(() => {
  if (!meal.value) return [];
  const map = new Map<string, MealDishItem[]>();
  meal.value.dishes.forEach((dish) => {
    const key = dish.categoryName || '其他';
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(dish);
  });
  return Array.from(map.entries()).map(([name, items]) => ({ name, items }));
});

const myDishCount = computed(
  () => Object.values(quantities).filter((q) => q > 0).length,
);
const myTotalQuantity = computed(() =>
  Object.values(quantities).reduce((sum, q) => sum + (q > 0 ? q : 0), 0),
);

const dirty = computed(() => {
  const keys = new Set([...Object.keys(quantities), ...Object.keys(initial.value)]);
  for (const key of keys) {
    if ((quantities[key] || 0) !== (initial.value[key] || 0)) return true;
  }
  return false;
});

const canEditDishes = computed(
  () => !!meal.value?.isAdmin && ['DRAFT', 'OPEN'].includes(meal.value?.status || ''),
);

const emojiOf = (type: string) => DISH_TYPE_EMOJI[type] || '🍽️';

onLoad((options) => {
  mealId.value = (options?.id as string) || '';
  load();
});

async function load() {
  loading.value = true;
  try {
    const data = await getMeal(mealId.value);
    meal.value = data;
    resetQuantities(data);
  } catch (err) {
    console.error(err);
  } finally {
    loading.value = false;
  }
}

function resetQuantities(data: MealDetail) {
  Object.keys(quantities).forEach((k) => delete quantities[k]);
  const init: Record<string, number> = {};
  data.dishes.forEach((dish) => {
    quantities[dish.id] = dish.myQuantity;
    init[dish.id] = dish.myQuantity;
  });
  initial.value = init;
}

function setQuantity(dishId: string, value: number) {
  quantities[dishId] = value;
}

function onDishTap(dish: MealDishItem) {
  if (!meal.value?.canSelect) {
    openDish(dish.id);
    return;
  }
  if ((quantities[dish.id] || 0) === 0) return;
  uni.showModal({
    title: dish.name,
    editable: true,
    placeholderText: '添加备注，例如：少辣、多加汤汁',
    content: dish.myNote || '',
    confirmText: '保存备注',
    success: (res) => {
      if (res.confirm) {
        notes.value[dish.id] = (res.content || '').trim();
      }
    },
  });
}

const notes = ref<Record<string, string>>({});

function openDish(dishId: string) {
  uni.navigateTo({ url: `/pages/dishes/detail?id=${dishId}` });
}

async function submitSelections() {
  if (!meal.value || submitting.value) return;
  submitting.value = true;
  try {
    const items = Object.entries(quantities)
      .filter(([, q]) => q > 0)
      .map(([dishId, quantity]) => ({
        dishId,
        quantity,
        note: notes.value[dishId] || undefined,
      }));
    await putSelections(meal.value.id, items);
    uni.showToast({ title: '点菜已保存', icon: 'success' });
    await load();
  } catch (err) {
    console.error(err);
  } finally {
    submitting.value = false;
  }
}

function addDishes() {
  uni.setStorageSync(
    'fm_pick_context',
    JSON.stringify({ mode: 'add', mealId: mealId.value }),
  );
  uni.navigateTo({ url: '/pages/meals/select' });
}

function goSummary() {
  uni.navigateTo({ url: `/pages/meals/summary?id=${mealId.value}` });
}

async function confirmMenu() {
  uni.showModal({
    title: '确认菜单',
    content: '确认后将生成菜单快照，成员不能再修改点菜。',
    confirmText: '确认',
    success: async (res) => {
      if (!res.confirm) return;
      try {
        await confirmMeal(mealId.value, {});
        uni.showToast({ title: '菜单已确认', icon: 'success' });
        await load();
      } catch (err) {
        console.error(err);
      }
    },
  });
}

function openAdminMenu() {
  if (!meal.value) return;
  const actions: { label: string; run: () => void }[] = [];

  if (meal.value.status === 'DRAFT') {
    actions.push({
      label: '发布活动',
      run: async () => {
        await publishMeal(mealId.value);
        uni.showToast({ title: '已发布', icon: 'success' });
        load();
      },
    });
  }
  if (meal.value.status === 'OPEN') {
    actions.push({
      label: '截止点菜',
      run: async () => {
        await closeMeal(mealId.value);
        uni.showToast({ title: '已截止', icon: 'success' });
        load();
      },
    });
  }
  if (['OPEN', 'CLOSED'].includes(meal.value.status)) {
    actions.push({
      label: '确认菜单',
      run: confirmMenu,
    });
  }
  if (meal.value.status === 'CONFIRMED') {
    actions.push({
      label: '标记用餐完成',
      run: async () => {
        await completeMeal(mealId.value);
        uni.showToast({ title: '已完成', icon: 'success' });
        load();
      },
    });
  }
  actions.push({
    label: '复制这次菜单',
    run: async () => {
      const created = await copyMeal(familyStore.currentId, mealId.value);
      uni.showToast({ title: '已复制为草稿', icon: 'success' });
      setTimeout(() => {
        uni.redirectTo({ url: `/pages/meals/detail?id=${created.id}` });
      }, 600);
    },
  });
  if (['DRAFT', 'OPEN', 'CLOSED'].includes(meal.value.status)) {
    actions.push({
      label: '取消活动',
      run: () => {
        uni.showModal({
          title: '取消活动',
          content: '确定取消这次点菜吗？取消后成员将无法继续点菜。',
          confirmColor: '#D95C52',
          success: async (res) => {
            if (!res.confirm) return;
            await cancelMeal(mealId.value);
            uni.showToast({ title: '已取消', icon: 'none' });
            load();
          },
        });
      },
    });
  }

  uni.showActionSheet({
    itemList: actions.map((a) => a.label),
    success: (res) => {
      const action = actions[res.tapIndex];
      if (action) {
        Promise.resolve(action.run()).catch((err) => console.error(err));
      }
    },
  });
}
</script>

<style lang="scss" scoped>
.detail {
  min-height: 100vh;
}

.body {
  padding-top: 16rpx;
}

.hero {
  background: linear-gradient(135deg, #fff4ea 0%, #ffe7d6 100%);
  border-radius: $r-lg;
  padding: 32rpx;
}

.hero-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
}

.title {
  flex: 1;
  font-size: 40rpx;
  font-weight: 700;
  color: $c-text;
  padding-right: 16rpx;
}

.hero-meta {
  margin-top: 14rpx;
  font-size: 25rpx;
  color: #8a6a55;
}

.hero-desc {
  display: block;
  margin-top: 16rpx;
  font-size: 26rpx;
  color: #8a6a55;
  line-height: 1.7;
}

.hero-foot {
  margin-top: 26rpx;
  display: flex;
  align-items: center;
}

.avatars {
  display: flex;
}

.avatar-item {
  margin-right: -12rpx;
  border: 3rpx solid #fff;
  border-radius: 50%;
}

.participant-text {
  margin-left: 22rpx;
  font-size: 22rpx;
  color: #8a6a55;
}

.countdown {
  margin-top: 20rpx;
  display: flex;
  align-items: center;
}

.countdown-dot {
  width: 10rpx;
  height: 10rpx;
  border-radius: 50%;
  background: $c-primary;
  margin-right: 10rpx;
}

.countdown-text {
  font-size: 23rpx;
  color: $c-primary;
}

.stats-card {
  margin-top: 24rpx;
  background: $c-card;
  border-radius: $r-md;
  padding: 28rpx 0;
  display: flex;
  align-items: center;
  box-shadow: $shadow-card;
}

.stat {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.stat-value {
  font-size: 38rpx;
  font-weight: 700;
  color: $c-text;
}

.stat-label {
  margin-top: 4rpx;
  font-size: 22rpx;
  color: $c-text-sub;
}

.stat-divider {
  width: 1rpx;
  height: 48rpx;
  background: $c-line;
}

.cat-block {
  margin-bottom: 24rpx;
}

.cat-head {
  display: flex;
  align-items: center;
  margin-bottom: 12rpx;
  padding-left: 4rpx;
}

.cat-name {
  font-size: 25rpx;
  font-weight: 600;
  color: $c-text-sub;
}

.cat-count {
  margin-left: 10rpx;
  font-size: 21rpx;
  color: $c-text-light;
}

.dish-card {
  padding: 0 24rpx;
}

.dish-row {
  display: flex;
  align-items: center;
  padding: 22rpx 0;
  border-bottom: 1rpx solid $c-line;

  &--last {
    border-bottom: none;
  }
}

.thumb {
  width: 108rpx;
  height: 108rpx;
  border-radius: $r-sm;
  overflow: hidden;
  flex-shrink: 0;
}

.thumb-img,
.thumb-fallback {
  width: 100%;
  height: 100%;
}

.thumb-fallback {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 44rpx;
}

.dish-main {
  flex: 1;
  min-width: 0;
  padding: 0 18rpx;
}

.dish-name-row {
  display: flex;
  align-items: center;
}

.dish-name {
  font-size: 29rpx;
  font-weight: 600;
  color: $c-text;
}

.spicy {
  margin-left: 10rpx;
  padding: 2rpx 10rpx;
  border-radius: $r-pill;
  background: $c-danger-soft;
  color: $c-danger;
  font-size: 18rpx;
}

.selectors {
  margin-top: 8rpx;
  display: flex;
  flex-wrap: wrap;
  gap: 8rpx;
}

.selector {
  font-size: 21rpx;
  color: $c-primary;
  background: $c-primary-soft;
  border-radius: $r-pill;
  padding: 2rpx 12rpx;
}

.dish-sub {
  margin-top: 8rpx;
  font-size: 21rpx;
  color: $c-text-light;
}

.dish-action {
  flex-shrink: 0;
}

.add-btn {
  width: 56rpx;
  height: 56rpx;
  border-radius: 50%;
  background: $c-primary-soft;
  color: $c-primary;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 32rpx;

  &--hover {
    opacity: 0.7;
  }
}

.my-badge {
  width: 56rpx;
  height: 56rpx;
  border-radius: 50%;
  background: $c-primary;
  color: #fff;
  font-size: 24rpx;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;

  &--empty {
    background: #f7f2ec;
    color: $c-text-light;
    font-weight: 400;
  }
}

.action-card {
  padding: 0 28rpx;
}

.action-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 30rpx 0;
  font-size: 28rpx;
  color: $c-text;
}

.action-arrow {
  color: $c-text-light;
}

.footer-info {
  display: flex;
  align-items: baseline;
  padding-right: 16rpx;
}

.footer-num {
  font-size: 40rpx;
  font-weight: 700;
  color: $c-primary;
}

.footer-label {
  margin-left: 6rpx;
  font-size: 22rpx;
  color: $c-text-sub;
}

.flex1 {
  flex: 1;
}

.btn--disabled {
  opacity: 0.45;
  box-shadow: none;
}
</style>
