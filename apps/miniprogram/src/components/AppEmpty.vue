<template>
  <view class="empty">
    <view class="icon-wrap">
      <text class="icon">{{ icon }}</text>
    </view>
    <text class="title">{{ title }}</text>
    <text v-if="desc" class="desc">{{ desc }}</text>
    <view v-if="actionText" class="action" hover-class="action--hover" @tap="$emit('action')">
      <text>{{ actionText }}</text>
    </view>
  </view>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    icon?: string;
    title?: string;
    desc?: string;
    actionText?: string;
  }>(),
  { icon: '🍽️', title: '这里还空着', desc: '', actionText: '' },
);

defineEmits<{ (e: 'action'): void }>();
</script>

<style lang="scss" scoped>
.empty {
  padding: 80rpx 40rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.icon-wrap {
  width: 136rpx;
  height: 136rpx;
  border-radius: 50%;
  background: $c-primary-soft;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 24rpx;
}

.icon {
  font-size: 64rpx;
}

.title {
  font-size: 30rpx;
  color: $c-text;
  font-weight: 600;
}

.desc {
  margin-top: 12rpx;
  font-size: 24rpx;
  color: $c-text-sub;
  text-align: center;
  line-height: 1.6;
}

.action {
  margin-top: 32rpx;
  padding: 16rpx 44rpx;
  border-radius: $r-pill;
  background: $c-primary;
  color: #fff;
  font-size: 26rpx;

  &--hover {
    opacity: 0.85;
  }
}
</style>
