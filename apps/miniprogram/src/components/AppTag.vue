<template>
  <text class="tag" :class="`tag--${type}`">{{ text }}</text>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ text: string; type?: string }>(), { type: 'plain' });
</script>

<style lang="scss" scoped>
.tag {
  display: inline-block;
  padding: 4rpx 16rpx;
  border-radius: $r-pill;
  font-size: 22rpx;
  line-height: 1.6;
  white-space: nowrap;

  &--primary {
    color: $c-primary;
    background: $c-primary-soft;
  }

  &--success {
    color: $c-success;
    background: $c-success-soft;
  }

  &--warning {
    color: $c-warning;
    background: $c-warning-soft;
  }

  &--danger {
    color: $c-danger;
    background: $c-danger-soft;
  }

  &--plain {
    color: $c-text-sub;
    background: #f7f2ec;
  }
}
</style>
