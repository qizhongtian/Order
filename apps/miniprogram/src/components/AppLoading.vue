<template>
  <view class="loading">
    <view class="spinner" />
    <text v-if="text" class="text">{{ text }}</text>
  </view>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ text?: string }>(), { text: '加载中…' });
</script>

<style lang="scss" scoped>
.loading {
  padding: 60rpx 0;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.spinner {
  width: 48rpx;
  height: 48rpx;
  border-radius: 50%;
  border: 5rpx solid $c-primary-soft;
  border-top-color: $c-primary;
  animation: spin 0.8s linear infinite;
}

.text {
  margin-top: 20rpx;
  font-size: 24rpx;
  color: $c-text-sub;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
