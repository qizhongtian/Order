<template>
  <view class="page page--tab meals">
    <view class="filters">
      <view
        v-for="item in filters"
        :key="item.value"
        class="chip"
        :class="{ 'chip--active': status === item.value }"
        @tap="pickStatus(item.value)"
      >
        <text class="chip-label">{{ item.label }}</text>
      </view>
    </view>

    <view v-if="loading && !items.length" class="state">
      <AppLoading />
    </view>

    <view v-else-if="!items.length" class="state">
      <AppEmpty
        icon="🍽️"
        title="还没有点菜活动"
        desc="发起一次点菜，家人就能选自己想吃的菜"
        :action-text="canEdit ? '发起点菜' : ''"
        @action="goCreate"
      />
    </view>

    <view v-else class="list">
      <AppMealCard
        v-for="meal in items"
        :key="meal.id"
        :meal="meal"
        @tap="goDetail(meal.id)"
      />
    </view>

    <view v-if="items.length && !hasMore" class="more">
      <text>没有更多啦</text>
    </view>

    <view v-if="canEdit" class="fab" hover-class="fab--hover" @tap="goCreate">
      <text>＋</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { onPullDownRefresh, onReachBottom, onShow } from '@dcloudio/uni-app';
import { listMeals } from '@/api/meal';
import { useFamilyStore } from '@/stores/family';
import type { MealCardItem } from '@/types';

const familyStore = useFamilyStore();

const filters = [
  { label: '全部', value: '' },
  { label: '点菜中', value: 'OPEN' },
  { label: '待确认', value: 'CLOSED' },
  { label: '已确认', value: 'CONFIRMED' },
  { label: '已完成', value: 'COMPLETED,CLOSED' },
];

const status = ref('');
const items = ref<MealCardItem[]>([]);
const page = ref(1);
const hasMore = ref(true);
const loading = ref(false);
const canEdit = computed(() => familyStore.isAdmin);

async function load(pageNum: number) {
  if (!familyStore.currentId) return;
  loading.value = pageNum === 1;
  try {
    const res = await listMeals(familyStore.currentId, {
      status: status.value || undefined,
      page: pageNum,
      pageSize: 10,
    });
    items.value = pageNum === 1 ? res.items : [...items.value, ...res.items];
    hasMore.value = items.value.length < res.total;
    page.value = pageNum;
  } catch (err) {
    console.error(err);
  } finally {
    loading.value = false;
    uni.stopPullDownRefresh();
  }
}

function pickStatus(value: string) {
  status.value = value;
  page.value = 1;
  hasMore.value = true;
  load(1);
}

onShow(async () => {
  await familyStore.ensure();
  page.value = 1;
  hasMore.value = true;
  load(1);
});

onPullDownRefresh(() => {
  page.value = 1;
  hasMore.value = true;
  load(1);
});

onReachBottom(() => {
  if (hasMore.value && !loading.value) load(page.value + 1);
});

const goCreate = () => uni.navigateTo({ url: '/pages/meals/create' });
const goDetail = (id: string) => uni.navigateTo({ url: `/pages/meals/detail?id=${id}` });
</script>

<style lang="scss" scoped>
.meals {
  padding-top: 16rpx;
}

.filters {
  display: flex;
  flex-wrap: nowrap;
  gap: 8rpx;
  padding-bottom: 4rpx;

  .chip {
    flex: 1 1 20%;
    min-width: 0;
    padding: 12rpx 2rpx;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .chip-label {
    display: block;
    white-space: nowrap;
    word-break: keep-all;
    font-size: 23rpx;
    line-height: 1.2;
  }
}

.state {
  margin-top: 40rpx;
}

.list {
  margin-top: 24rpx;
  display: flex;
  flex-direction: column;
  gap: 20rpx;
}

.more {
  padding: 36rpx 0;
  display: flex;
  justify-content: center;
  font-size: 22rpx;
  color: $c-text-light;
}

.fab {
  position: fixed;
  right: 36rpx;
  bottom: calc(env(safe-area-inset-bottom) + 60rpx);
  width: 104rpx;
  height: 104rpx;
  border-radius: 50%;
  background: $c-primary;
  color: #fff;
  font-size: 52rpx;
  font-weight: 300;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: $shadow-float;
  z-index: 60;

  &--hover {
    transform: scale(0.94);
  }
}
</style>
