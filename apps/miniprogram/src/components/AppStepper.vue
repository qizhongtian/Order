<template>
  <view class="stepper">
    <view
      class="btn"
      :class="{ 'btn--disabled': modelValue <= min }"
      hover-class="btn--hover"
      @tap.stop="change(-1)"
    >
      <text class="symbol">−</text>
    </view>
    <text class="value">{{ modelValue }}</text>
    <view
      class="btn btn--plus"
      :class="{ 'btn--disabled': modelValue >= max }"
      hover-class="btn--hover"
      @tap.stop="change(1)"
    >
      <text class="symbol">+</text>
    </view>
  </view>
</template>

<script setup lang="ts">
const props = withDefaults(
  defineProps<{ modelValue: number; min?: number; max?: number }>(),
  { min: 1, max: 20 },
);

const emit = defineEmits<{ (e: 'update:modelValue', value: number): void }>();

function change(delta: number) {
  const next = props.modelValue + delta;
  if (next < props.min || next > props.max) return;
  emit('update:modelValue', next);
}
</script>

<style lang="scss" scoped>
.stepper {
  display: flex;
  align-items: center;
}

.btn {
  width: 56rpx;
  height: 56rpx;
  border-radius: 50%;
  background: #f7f2ec;
  display: flex;
  align-items: center;
  justify-content: center;

  &--plus {
    background: $c-primary-soft;
  }

  &--hover {
    opacity: 0.7;
  }

  &--disabled {
    opacity: 0.35;
  }
}

.symbol {
  font-size: 32rpx;
  color: $c-text;
  line-height: 1;
}

.value {
  min-width: 60rpx;
  text-align: center;
  font-size: 28rpx;
  font-weight: 600;
  color: $c-text;
}
</style>
