<template>
  <view v-if="visible" class="sheet-root">
    <view class="mask" @tap="close" />
    <view class="panel" @tap.stop>
      <view class="handle" />
      <view v-if="title" class="header">
        <text class="title">{{ title }}</text>
        <view class="close" hover-class="close--hover" @tap="close">
          <text>✕</text>
        </view>
      </view>
      <scroll-view scroll-y class="content">
        <slot />
      </scroll-view>
      <view v-if="$slots.footer" class="footer">
        <slot name="footer" />
      </view>
      <view class="safe-bottom" />
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = withDefaults(defineProps<{ modelValue: boolean; title?: string }>(), {
  title: '',
});

const emit = defineEmits<{ (e: 'update:modelValue', value: boolean): void }>();

const visible = computed(() => props.modelValue);

function close() {
  emit('update:modelValue', false);
}
</script>

<style lang="scss" scoped>
.sheet-root {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 900;
}

.mask {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(45, 41, 38, 0.45);
  animation: fade-in 0.2s ease;
}

.panel {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  max-height: 82vh;
  background: $c-card;
  border-radius: $r-lg $r-lg 0 0;
  padding: 0 $gap-page;
  animation: slide-up 0.24s ease;
  display: flex;
  flex-direction: column;
}

.handle {
  width: 72rpx;
  height: 8rpx;
  border-radius: 4rpx;
  background: $c-line;
  margin: 16rpx auto 8rpx;
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16rpx 0 8rpx;
}

.title {
  font-size: 32rpx;
  font-weight: 600;
  color: $c-text;
}

.close {
  width: 56rpx;
  height: 56rpx;
  border-radius: 50%;
  background: #f7f2ec;
  display: flex;
  align-items: center;
  justify-content: center;
  color: $c-text-sub;
  font-size: 24rpx;

  &--hover {
    opacity: 0.7;
  }
}

.content {
  max-height: 56vh;
  padding: 8rpx 0;
}

.footer {
  padding: 16rpx 0 8rpx;
  border-top: 1rpx solid $c-line;
}

.safe-bottom {
  height: env(safe-area-inset-bottom);
}

@keyframes fade-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@keyframes slide-up {
  from {
    transform: translateY(100%);
  }
  to {
    transform: translateY(0);
  }
}
</style>
