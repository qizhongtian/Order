<template>
  <view class="page page--tab dishes">
    <view class="search">
      <text class="search-icon">🔍</text>
      <input
        v-model="keyword"
        class="search-input"
        placeholder="搜索菜名"
        placeholder-class="form-placeholder"
        confirm-type="search"
        @confirm="reload"
      />
      <text v-if="keyword" class="search-clear" @tap="clearKeyword">✕</text>
    </view>

    <scroll-view scroll-x class="cats" :show-scrollbar="false">
      <view class="cats-inner">
        <view class="chip" :class="{ 'chip--active': !categoryId }" @tap="pickCategory('')">
          全部
        </view>
        <view
          v-for="cat in categories"
          :key="cat.id"
          class="chip"
          :class="{ 'chip--active': categoryId === cat.id }"
          @tap="pickCategory(cat.id)"
        >
          {{ cat.name }}
        </view>
      </view>
    </scroll-view>

    <view class="toolbar">
      <text class="count">{{ total }} 道菜</text>
      <view class="sort" @tap="toggleSort">
        <text>{{ sort === 'recent' ? '最近更新' : '按名称' }}</text>
        <text class="sort-icon">⇅</text>
      </view>
    </view>

    <view v-if="loading && !items.length" class="state">
      <AppLoading />
    </view>

    <view v-else-if="!items.length" class="state">
      <AppEmpty
        icon="📖"
        title="还没有菜品"
        desc="把家里的拿手菜加进来，点菜时就能直接选"
        :action-text="canEdit ? '添加第一道菜' : ''"
        @action="goCreate"
      />
    </view>

    <view v-else class="grid">
      <view v-for="dish in items" :key="dish.id" class="grid-item">
        <AppDishCard :dish="dish" @tap="goDetail(dish.id)" />
      </view>
    </view>

    <view v-if="items.length && loadingMore" class="more">
      <text>加载中…</text>
    </view>
    <view v-if="items.length && !hasMore && !loadingMore" class="more">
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
import { listCategories, listDishes } from '@/api/dish';
import { useFamilyStore } from '@/stores/family';
import type { Category, DishCardItem } from '@/types';

const familyStore = useFamilyStore();

const categories = ref<Category[]>([]);
const items = ref<DishCardItem[]>([]);
const keyword = ref('');
const categoryId = ref('');
const sort = ref<'recent' | 'name'>('recent');
const page = ref(1);
const total = ref(0);
const hasMore = ref(true);
const loading = ref(false);
const loadingMore = ref(false);

const canEdit = computed(() => familyStore.isAdmin);

async function loadCategories() {
  if (!familyStore.currentId) return;
  categories.value = await listCategories(familyStore.currentId);
}

async function load(pageNum: number) {
  if (!familyStore.currentId) return;
  if (pageNum === 1) loading.value = true;
  else loadingMore.value = true;
  try {
    const res = await listDishes(familyStore.currentId, {
      page: pageNum,
      pageSize: 12,
      keyword: keyword.value.trim() || undefined,
      categoryId: categoryId.value || undefined,
      sort: sort.value,
    });
    items.value = pageNum === 1 ? res.items : [...items.value, ...res.items];
    total.value = res.total;
    hasMore.value = items.value.length < res.total;
    page.value = pageNum;
  } catch (err) {
    console.error(err);
  } finally {
    loading.value = false;
    loadingMore.value = false;
    uni.stopPullDownRefresh();
  }
}

function reload() {
  page.value = 1;
  hasMore.value = true;
  load(1);
}

function clearKeyword() {
  keyword.value = '';
  reload();
}

function pickCategory(id: string) {
  categoryId.value = id;
  reload();
}

function toggleSort() {
  sort.value = sort.value === 'recent' ? 'name' : 'recent';
  reload();
}

onShow(async () => {
  await familyStore.ensure();
  await loadCategories();
  reload();
});

onPullDownRefresh(() => {
  loadCategories();
  reload();
});

onReachBottom(() => {
  if (hasMore.value && !loadingMore.value && !loading.value) {
    load(page.value + 1);
  }
});

const goDetail = (id: string) => uni.navigateTo({ url: `/pages/dishes/detail?id=${id}` });
const goCreate = () => uni.navigateTo({ url: '/pages/dishes/edit' });
</script>

<style lang="scss" scoped>
.dishes {
  padding-top: 16rpx;
}

.search {
  display: flex;
  align-items: center;
  height: 84rpx;
  background: #fff;
  border-radius: $r-pill;
  padding: 0 28rpx;
  box-shadow: $shadow-card;
}

.search-icon {
  font-size: 26rpx;
  margin-right: 12rpx;
}

.search-input {
  flex: 1;
  font-size: 28rpx;
  color: $c-text;
}

.search-clear {
  padding: 8rpx;
  color: $c-text-light;
  font-size: 24rpx;
}

.cats {
  margin-top: 24rpx;
  white-space: nowrap;
  width: 100%;
}

.cats-inner {
  display: flex;
  gap: 16rpx;
  padding: 4rpx 0;
}

.toolbar {
  margin-top: 24rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.count {
  font-size: 24rpx;
  color: $c-text-sub;
}

.sort {
  display: flex;
  align-items: center;
  font-size: 24rpx;
  color: $c-text-sub;
}

.sort-icon {
  margin-left: 8rpx;
  font-size: 22rpx;
}

.state {
  margin-top: 40rpx;
}

.grid {
  margin-top: 20rpx;
  display: flex;
  flex-wrap: wrap;
  gap: 20rpx;
}

.grid-item {
  width: calc((100% - 20rpx) / 2);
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
