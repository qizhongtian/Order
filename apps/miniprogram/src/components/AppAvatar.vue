<template>
  <view
    class="avatar"
    :style="{ width: `${size}rpx`, height: `${size}rpx`, borderRadius: `${radius}rpx` }"
  >
    <image v-if="showImage" class="img" :src="url!" mode="aspectFill" @error="failed = true" />
    <view v-else class="fallback" :style="{ background: gradientByName(name) }">
      <text class="initial" :style="{ fontSize: `${Math.round(size * 0.4)}rpx` }">
        {{ initialOf(name) }}
      </text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { gradientByName, initialOf } from '@/utils/format';

const props = withDefaults(
  defineProps<{ url?: string | null; name?: string | null; size?: number; radius?: number }>(),
  { url: '', name: '家人', size: 64, radius: 32 },
);

const failed = ref(false);
watch(
  () => props.url,
  () => {
    failed.value = false;
  },
);
const showImage = computed(() => !!props.url && !failed.value);
</script>

<style lang="scss" scoped>
.avatar {
  overflow: hidden;
  flex-shrink: 0;
  background: #f7f2ec;
}

.img {
  width: 100%;
  height: 100%;
  display: block;
}

.fallback {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.initial {
  color: #fff;
  font-weight: 600;
  text-shadow: 0 1rpx 2rpx rgba(0, 0, 0, 0.08);
}
</style>
