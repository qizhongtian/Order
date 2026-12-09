<template>
  <view class="meal-card" hover-class="meal-card--hover" :hover-stay-time="80" @tap="$emit('tap')">
    <view class="top">
      <view class="left">
        <text class="title">{{ meal.title }}</text>
        <view class="sub">
          <text>{{ formatDate(meal.mealDate) }} {{ weekdayText(meal.mealDate) }}</text>
          <text v-if="meal.mealTime" class="sep">·</text>
          <text v-if="meal.mealTime">{{ meal.mealTime }}</text>
          <text v-if="meal.location" class="sep">·</text>
          <text v-if="meal.location">{{ meal.location }}</text>
        </view>
      </view>
      <AppTag :text="statusText" :type="statusType" />
    </view>

    <view class="stats">
      <view class="stat">
        <text class="stat-value">{{ meal.participantCount }}</text>
        <text class="stat-label">参与人</text>
      </view>
      <view class="stat">
        <text class="stat-value">{{ meal.dishCount }}</text>
        <text class="stat-label">菜品</text>
      </view>
      <view class="stat">
        <text class="stat-value">{{ meal.myDishCount || 0 }}</text>
        <text class="stat-label">我点了</text>
      </view>
      <view class="deadline">
        <text v-if="meal.status === 'OPEN'" class="deadline-text">{{ deadlineText(meal.deadlineAt) }}</text>
        <text v-else class="deadline-text">{{ meal.creatorName }} 发起</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { MealCardItem } from '@/types';
import {
  MEAL_STATUS_TEXT,
  MEAL_STATUS_TYPE,
  deadlineText,
  formatDate,
  weekdayText,
} from '@/utils/format';

const props = defineProps<{ meal: MealCardItem }>();
defineEmits<{ (e: 'tap'): void }>();

const statusText = computed(() => MEAL_STATUS_TEXT[props.meal.status] || props.meal.status);
const statusType = computed(() => MEAL_STATUS_TYPE[props.meal.status] || 'plain');
</script>

<style lang="scss" scoped>
.meal-card {
  background: $c-card;
  border-radius: $r-md;
  padding: 28rpx;
  box-shadow: $shadow-card;

  &--hover {
    transform: scale(0.99);
    opacity: 0.95;
  }
}

.top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.left {
  flex: 1;
  min-width: 0;
  padding-right: 16rpx;
}

.title {
  font-size: 32rpx;
  font-weight: 600;
  color: $c-text;
  display: block;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.sub {
  margin-top: 10rpx;
  font-size: 24rpx;
  color: $c-text-sub;
}

.sep {
  margin: 0 8rpx;
  color: $c-text-light;
}

.stats {
  margin-top: 24rpx;
  padding-top: 22rpx;
  border-top: 1rpx solid $c-line;
  display: flex;
  align-items: center;
}

.stat {
  display: flex;
  align-items: baseline;
  margin-right: 28rpx;
}

.stat-value {
  font-size: 30rpx;
  font-weight: 700;
  color: $c-text;
}

.stat-label {
  margin-left: 6rpx;
  font-size: 22rpx;
  color: $c-text-sub;
}

.deadline {
  margin-left: auto;
}

.deadline-text {
  font-size: 22rpx;
  color: $c-primary;
}
</style>
