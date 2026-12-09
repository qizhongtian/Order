<template>
  <view class="summary">
    <view v-if="loading" class="page">
      <AppLoading />
    </view>

    <template v-else-if="data">
      <view class="page body">
        <view class="head-card">
          <view class="head-top">
            <text class="title">{{ data.meal.title }}</text>
            <AppTag :text="statusText" :type="statusType" />
          </view>
          <text class="sub">
            {{ formatFullDate(data.meal.mealDate) }}
            <text v-if="data.meal.mealTime"> · {{ data.meal.mealTime }}</text>
            <text v-if="data.meal.location"> · {{ data.meal.location }}</text>
          </text>

          <view class="stats">
            <view class="stat">
              <text class="stat-value">{{ data.stats.dishCount }}</text>
              <text class="stat-label">道菜</text>
            </view>
            <view class="stat">
              <text class="stat-value">{{ data.stats.totalQuantity }}</text>
              <text class="stat-label">总份数</text>
            </view>
            <view class="stat">
              <text class="stat-value">{{ data.stats.participantCount }}</text>
              <text class="stat-label">点菜人数</text>
            </view>
          </view>
        </view>

        <view class="tabs">
          <view class="tab" :class="{ 'tab--active': tab === 'dish' }" @tap="tab = 'dish'">
            <text>按菜品</text>
          </view>
          <view class="tab" :class="{ 'tab--active': tab === 'member' }" @tap="tab = 'member'">
            <text>按成员</text>
          </view>
        </view>

        <!-- 按菜品 -->
        <view v-if="tab === 'dish'">
          <view v-if="!data.dishes.length" class="card">
            <AppEmpty icon="🥢" title="还没有人点菜" desc="等家人选好菜再来看吧" />
          </view>

          <view v-for="dish in data.dishes" :key="dish.dishId" class="card dish-card">
            <view class="dish-head">
              <view class="thumb">
                <image
                  v-if="dish.coverImage"
                  class="thumb-img"
                  :src="dish.coverImage"
                  mode="aspectFill"
                />
                <view v-else class="thumb-fallback" :style="{ background: gradientByName(dish.dishName) }">
                  <text>🍽️</text>
                </view>
              </view>
              <view class="dish-info">
                <text class="dish-name">{{ dish.dishName }}</text>
                <text class="dish-cat">{{ dish.categoryName }}</text>
              </view>
              <view v-if="editable" class="qty-edit">
                <AppStepper
                  :model-value="adjust[dish.dishId] ?? dish.finalQuantity"
                  :min="0"
                  :max="99"
                  @update:model-value="(v: number) => (adjust[dish.dishId] = v)"
                />
              </view>
              <view v-else class="qty">
                <text class="qty-num">{{ dish.finalQuantity }}</text>
                <text class="qty-unit">份</text>
              </view>
            </view>

            <view v-if="dish.selectors.length" class="selectors">
              <text v-for="s in dish.selectors" :key="s.userId" class="selector">
                {{ s.nickname }} ×{{ s.quantity }}
              </text>
            </view>
            <view v-if="dish.notes.length" class="notes">
              <text v-for="(note, i) in dish.notes" :key="i" class="note">· {{ note }}</text>
            </view>
          </view>
        </view>

        <!-- 按成员 -->
        <view v-else>
          <view v-if="!data.members.length" class="card">
            <AppEmpty icon="👨‍👩‍👧" title="还没有成员参与" />
          </view>
          <view v-for="member in data.members" :key="member.userId" class="card member-card">
            <view class="member-head">
              <AppAvatar :url="member.avatarUrl" :name="member.nickname" :size="64" />
              <view class="member-info">
                <text class="member-name">{{ member.nickname }}</text>
                <text class="member-sub">
                  {{ member.dishCount ? `${member.dishCount} 道 · ${member.totalQuantity} 份` : '还没点菜' }}
                </text>
              </view>
            </view>
            <view v-if="member.items.length" class="member-items">
              <view v-for="item in member.items" :key="item.dishId" class="member-item">
                <text class="item-name">{{ item.dishName }}</text>
                <text class="item-qty">×{{ item.quantity }}</text>
              </view>
              <text v-for="(item, i) in member.items.filter((x) => x.note)" :key="`n${i}`" class="note">
                · {{ item.dishName }}：{{ item.note }}
              </text>
            </view>
          </view>
        </view>

        <view class="footer-placeholder" />
      </view>

      <view v-if="showFooter" class="footer-bar">
        <template v-if="editable">
          <view class="btn btn--ghost flex1" hover-class="btn--hover" @tap="resetAdjust">
            <text>还原</text>
          </view>
          <view class="btn btn--primary flex2" hover-class="btn--hover" @tap="confirmMenu">
            <text>确认最终菜单</text>
          </view>
        </template>
        <template v-else-if="data.meal.status === 'CONFIRMED' && data.isAdmin">
          <view class="btn btn--primary flex1" hover-class="btn--hover" @tap="finish">
            <text>标记用餐完成</text>
          </view>
        </template>
        <template v-else>
          <view class="btn btn--ghost flex1" hover-class="btn--hover" @tap="copyMenu">
            <text>复制这次菜单</text>
          </view>
        </template>
      </view>
    </template>
  </view>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import { completeMeal, confirmMeal, copyMeal, getSummary } from '@/api/meal';
import { useFamilyStore } from '@/stores/family';
import type { MealSummary } from '@/types';
import {
  MEAL_STATUS_TEXT,
  MEAL_STATUS_TYPE,
  formatFullDate,
  gradientByName,
} from '@/utils/format';

const familyStore = useFamilyStore();

const data = ref<MealSummary | null>(null);
const loading = ref(true);
const mealId = ref('');
const tab = ref<'dish' | 'member'>('dish');
const adjust = reactive<Record<string, number>>({});

const statusText = computed(() => MEAL_STATUS_TEXT[data.value?.meal.status || ''] || '');
const statusType = computed(() => MEAL_STATUS_TYPE[data.value?.meal.status || ''] || 'plain');

const editable = computed(
  () =>
    !!data.value?.isAdmin && ['OPEN', 'CLOSED'].includes(data.value?.meal.status || ''),
);

const showFooter = computed(() => !!data.value && data.value.meal.status !== 'CANCELLED');

onLoad((options) => {
  mealId.value = (options?.id as string) || '';
  load();
});

async function load() {
  loading.value = true;
  try {
    data.value = await getSummary(mealId.value);
    Object.keys(adjust).forEach((k) => delete adjust[k]);
  } catch (err) {
    console.error(err);
  } finally {
    loading.value = false;
  }
}

function resetAdjust() {
  Object.keys(adjust).forEach((k) => delete adjust[k]);
}

async function confirmMenu() {
  if (!data.value) return;
  const adjustments = Object.entries(adjust).map(([dishId, finalQuantity]) => ({
    dishId,
    finalQuantity,
  }));

  uni.showModal({
    title: '确认最终菜单',
    content: adjustments.length
      ? '将按你调整后的份数生成菜单快照。'
      : '将按当前汇总份数生成菜单快照。',
    confirmText: '确认',
    success: async (res) => {
      if (!res.confirm) return;
      try {
        await confirmMeal(mealId.value, {
          adjustments,
          force: data.value?.meal.status === 'OPEN',
        });
        uni.showToast({ title: '已确认', icon: 'success' });
        await load();
      } catch (err) {
        console.error(err);
      }
    },
  });
}

async function finish() {
  await completeMeal(mealId.value);
  uni.showToast({ title: '已标记完成', icon: 'success' });
  await load();
}

async function copyMenu() {
  const created = await copyMeal(familyStore.currentId, mealId.value);
  uni.showToast({ title: '已复制为草稿', icon: 'success' });
  setTimeout(() => {
    uni.redirectTo({ url: `/pages/meals/detail?id=${created.id}` });
  }, 600);
}
</script>

<style lang="scss" scoped>
.summary {
  min-height: 100vh;
}

.body {
  padding-top: 16rpx;
}

.head-card {
  background: linear-gradient(135deg, #fff4ea 0%, #ffe7d6 100%);
  border-radius: $r-lg;
  padding: 32rpx;
}

.head-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
}

.title {
  flex: 1;
  font-size: 38rpx;
  font-weight: 700;
  color: $c-text;
  padding-right: 16rpx;
}

.sub {
  display: block;
  margin-top: 12rpx;
  font-size: 24rpx;
  color: #8a6a55;
}

.stats {
  margin-top: 28rpx;
  display: flex;
}

.stat {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.stat-value {
  font-size: 40rpx;
  font-weight: 700;
  color: $c-primary;
}

.stat-label {
  margin-top: 4rpx;
  font-size: 22rpx;
  color: #8a6a55;
}

.tabs {
  margin-top: 28rpx;
  display: flex;
  background: #f7f2ec;
  border-radius: $r-pill;
  padding: 8rpx;
}

.tab {
  flex: 1;
  height: 72rpx;
  border-radius: $r-pill;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 27rpx;
  color: $c-text-sub;

  &--active {
    background: #fff;
    color: $c-text;
    font-weight: 600;
    box-shadow: 0 4rpx 16rpx rgba(45, 41, 38, 0.08);
  }
}

.dish-card {
  margin-top: 20rpx;
}

.dish-head {
  display: flex;
  align-items: center;
}

.thumb {
  width: 96rpx;
  height: 96rpx;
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
  font-size: 38rpx;
}

.dish-info {
  flex: 1;
  min-width: 0;
  padding: 0 18rpx;
  display: flex;
  flex-direction: column;
}

.dish-name {
  font-size: 29rpx;
  font-weight: 600;
  color: $c-text;
}

.dish-cat {
  margin-top: 6rpx;
  font-size: 21rpx;
  color: $c-text-sub;
}

.qty {
  display: flex;
  align-items: baseline;
}

.qty-num {
  font-size: 40rpx;
  font-weight: 700;
  color: $c-primary;
}

.qty-unit {
  margin-left: 4rpx;
  font-size: 22rpx;
  color: $c-text-sub;
}

.selectors {
  margin-top: 18rpx;
  padding-top: 16rpx;
  border-top: 1rpx dashed $c-line;
  display: flex;
  flex-wrap: wrap;
  gap: 10rpx;
}

.selector {
  font-size: 21rpx;
  color: $c-text-sub;
  background: #f7f2ec;
  border-radius: $r-pill;
  padding: 4rpx 14rpx;
}

.notes {
  margin-top: 12rpx;
  display: flex;
  flex-direction: column;
  gap: 6rpx;
}

.note {
  font-size: 21rpx;
  color: $c-warning;
  line-height: 1.6;
}

.member-card {
  margin-top: 20rpx;
}

.member-head {
  display: flex;
  align-items: center;
}

.member-info {
  margin-left: 18rpx;
  display: flex;
  flex-direction: column;
}

.member-name {
  font-size: 29rpx;
  font-weight: 600;
  color: $c-text;
}

.member-sub {
  margin-top: 6rpx;
  font-size: 21rpx;
  color: $c-text-sub;
}

.member-items {
  margin-top: 18rpx;
  padding-top: 16rpx;
  border-top: 1rpx solid $c-line;
  display: flex;
  flex-wrap: wrap;
  gap: 10rpx;
}

.member-item {
  display: flex;
  align-items: center;
  background: $c-primary-soft;
  border-radius: $r-pill;
  padding: 6rpx 16rpx;
}

.item-name {
  font-size: 22rpx;
  color: $c-primary;
}

.item-qty {
  margin-left: 8rpx;
  font-size: 22rpx;
  color: $c-primary;
  font-weight: 600;
}

.flex1 {
  flex: 1;
}

.flex2 {
  flex: 2;
}
</style>
