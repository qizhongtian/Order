<template>
  <view class="dish-card" hover-class="dish-card--hover" :hover-stay-time="80" @tap="$emit('tap')">
    <view class="cover">
      <image
        v-if="showImage"
        class="img"
        :src="dish.coverImage!"
        mode="aspectFill"
        @error="failed = true"
      />
      <view v-else class="fallback" :style="{ background: gradientByName(dish.name) }">
        <text class="emoji">{{ emoji }}</text>
      </view>
      <view v-if="showBadge && dish.totalQuantity" class="badge">
        已选 {{ dish.totalQuantity }} 份
      </view>
      <view v-if="dish.myQuantity" class="mine">我 {{ dish.myQuantity }}</view>
    </view>
    <view class="body">
      <text class="name">{{ dish.name }}</text>
      <view class="meta">
        <text class="cat">{{ dish.categoryName || '未分类' }}</text>
        <text class="dot">·</text>
        <text class="time">{{ dish.cookingMinutes }} 分钟</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { DishCardItem } from '@/types';
import { DISH_TYPE_EMOJI, gradientByName } from '@/utils/format';

const props = withDefaults(
  defineProps<{
    dish: DishCardItem & { totalQuantity?: number; myQuantity?: number };
    showBadge?: boolean;
  }>(),
  { showBadge: false },
);

defineEmits<{ (e: 'tap'): void }>();

const failed = ref(false);
watch(
  () => props.dish.coverImage,
  () => {
    failed.value = false;
  },
);
const showImage = computed(() => !!props.dish.coverImage && !failed.value);
const emoji = computed(() => DISH_TYPE_EMOJI[props.dish.dishType] || '🍽️');
</script>

<style lang="scss" scoped>
.dish-card {
  background: $c-card;
  border-radius: $r-md;
  overflow: hidden;
  box-shadow: $shadow-card;

  &--hover {
    transform: scale(0.98);
    opacity: 0.94;
  }
}

.cover {
  position: relative;
  width: 100%;
  padding-top: 75%;
}

.img,
.fallback {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
}

.fallback {
  display: flex;
  align-items: center;
  justify-content: center;
}

.emoji {
  font-size: 64rpx;
  opacity: 0.9;
}

.badge {
  position: absolute;
  left: 12rpx;
  bottom: 12rpx;
  padding: 4rpx 14rpx;
  border-radius: $r-pill;
  background: rgba(45, 41, 38, 0.62);
  color: #fff;
  font-size: 20rpx;
}

.mine {
  position: absolute;
  right: 12rpx;
  top: 12rpx;
  width: 44rpx;
  height: 44rpx;
  border-radius: 50%;
  background: $c-primary;
  color: #fff;
  font-size: 20rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4rpx 12rpx rgba(242, 122, 69, 0.4);
}

.body {
  padding: 16rpx 20rpx 20rpx;
}

.name {
  font-size: 28rpx;
  font-weight: 600;
  color: $c-text;
  display: block;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.meta {
  margin-top: 8rpx;
  display: flex;
  align-items: center;
  font-size: 22rpx;
  color: $c-text-sub;
}

.dot {
  margin: 0 8rpx;
  color: $c-text-light;
}
</style>
