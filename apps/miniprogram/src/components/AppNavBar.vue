<template>
  <view class="nav" :style="{ paddingTop: `${statusBarHeight}px` }">
    <view class="bar">
      <slot name="left">
        <view class="placeholder" />
      </slot>
      <text v-if="title" class="title">{{ title }}</text>
      <slot name="right">
        <view class="placeholder" />
      </slot>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue';

withDefaults(defineProps<{ title?: string }>(), { title: '' });

const statusBarHeight = ref(20);
try {
  const info = uni.getSystemInfoSync();
  statusBarHeight.value = info.statusBarHeight || 20;
} catch {
  statusBarHeight.value = 20;
}
</script>

<style lang="scss" scoped>
.nav {
  width: 100%;
  background: transparent;
}

.bar {
  height: 88rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 $gap-page;
}

.title {
  font-size: 32rpx;
  font-weight: 600;
  color: $c-text;
}

.placeholder {
  width: 44rpx;
  height: 44rpx;
}
</style>
