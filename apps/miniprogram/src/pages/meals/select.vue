<template>
  <view class="page select">
    <view class="search">
      <text class="search-icon">🔍</text>
      <input
        v-model="keyword"
        class="search-input"
        placeholder="搜索菜名"
        placeholder-class="form-placeholder"
      />
    </view>

    <scroll-view scroll-x class="cats" :show-scrollbar="false">
      <view class="cats-inner">
        <view class="chip" :class="{ 'chip--active': !categoryId }" @tap="categoryId = ''">
          全部
        </view>
        <view
          v-for="cat in categories"
          :key="cat.id"
          class="chip"
          :class="{ 'chip--active': categoryId === cat.id }"
          @tap="categoryId = cat.id"
        >
          {{ cat.name }}
        </view>
      </view>
    </scroll-view>

    <view v-if="loading" class="state">
      <AppLoading />
    </view>

    <view v-else-if="!filtered.length" class="state">
      <AppEmpty icon="🍳" title="没有找到菜品" desc="换个关键词或分类试试" />
    </view>

    <view v-else class="list">
      <view
        v-for="dish in filtered"
        :key="dish.id"
        class="row"
        hover-class="row--hover"
        @tap="toggle(dish.id)"
      >
        <view class="thumb">
          <image
            v-if="dish.coverImage"
            class="thumb-img"
            :src="dish.coverImage"
            mode="aspectFill"
          />
          <view v-else class="thumb-fallback" :style="{ background: gradientByName(dish.name) }">
            <text>{{ emojiOf(dish.dishType) }}</text>
          </view>
        </view>
        <view class="row-body">
          <text class="row-name">{{ dish.name }}</text>
          <text class="row-meta">{{ dish.categoryName }} · {{ dish.cookingMinutes }} 分钟</text>
        </view>
        <view class="check" :class="{ 'check--on': selected.has(dish.id) }">
          <text v-if="selected.has(dish.id)">✓</text>
        </view>
      </view>
    </view>

    <view class="footer-placeholder" />

    <view class="footer-bar">
      <view class="selected-count">
        <text class="count-num">{{ selected.size }}</text>
        <text class="count-label">道已选</text>
      </view>
      <view
        class="btn btn--primary flex1"
        :class="{ 'btn--disabled': !selected.size || submitting }"
        hover-class="btn--hover"
        @tap="confirm"
      >
        <text>{{ submitting ? '处理中…' : '确定' }}</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import { listCategories, listDishes } from '@/api/dish';
import { addMealDishes } from '@/api/meal';
import { useFamilyStore } from '@/stores/family';
import type { Category, DishCardItem } from '@/types';
import { DISH_TYPE_EMOJI, gradientByName } from '@/utils/format';

const PICK_KEY = 'fm_picked_dishes';
const CONTEXT_KEY = 'fm_pick_context';

const familyStore = useFamilyStore();

const categories = ref<Category[]>([]);
const dishes = ref<DishCardItem[]>([]);
const keyword = ref('');
const categoryId = ref('');
const selected = ref(new Set<string>());
const loading = ref(true);
const submitting = ref(false);
const mode = ref<'pick' | 'add'>('pick');
const mealId = ref('');

const filtered = computed(() => {
  const kw = keyword.value.trim();
  return dishes.value.filter((d) => {
    if (categoryId.value && d.categoryId !== categoryId.value) return false;
    if (kw && !d.name.includes(kw)) return false;
    return true;
  });
});

const emojiOf = (type: string) => DISH_TYPE_EMOJI[type] || '🍽️';

onLoad(async (options) => {
  const ctxRaw = uni.getStorageSync(CONTEXT_KEY);
  if (ctxRaw) {
    try {
      const ctx = JSON.parse(ctxRaw);
      mode.value = ctx.mode === 'add' ? 'add' : 'pick';
      mealId.value = ctx.mealId || '';
      (ctx.selected || []).forEach((id: string) => selected.value.add(id));
    } catch {
      /* ignore */
    }
    uni.removeStorageSync(CONTEXT_KEY);
  }
  if (options?.mode === 'add') {
    mode.value = 'add';
    mealId.value = (options.mealId as string) || '';
  }
  uni.setNavigationBarTitle({
    title: mode.value === 'add' ? '添加菜品到活动' : '选择候选菜品',
  });

  await familyStore.ensure();
  try {
    const [cats, res] = await Promise.all([
      listCategories(familyStore.currentId),
      listDishes(familyStore.currentId, { pageSize: 100, sort: 'recent' }),
    ]);
    categories.value = cats;
    dishes.value = res.items;
  } finally {
    loading.value = false;
  }
});

function toggle(id: string) {
  const next = new Set(selected.value);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  selected.value = next;
}

async function confirm() {
  if (!selected.value.size || submitting.value) return;
  submitting.value = true;
  try {
    if (mode.value === 'add' && mealId.value) {
      await addMealDishes(mealId.value, Array.from(selected.value));
      uni.showToast({ title: '已添加', icon: 'success' });
      setTimeout(() => uni.navigateBack(), 500);
    } else {
      const picked = dishes.value
        .filter((d) => selected.value.has(d.id))
        .map((d) => ({ id: d.id, name: d.name }));
      uni.setStorageSync(PICK_KEY, picked);
      uni.navigateBack();
    }
  } catch (err) {
    console.error(err);
  } finally {
    submitting.value = false;
  }
}
</script>

<style lang="scss" scoped>
.select {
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

.cats {
  margin-top: 20rpx;
  white-space: nowrap;
  width: 100%;
}

.cats-inner {
  display: flex;
  gap: 14rpx;
  padding: 4rpx 0;
}

.state {
  margin-top: 40rpx;
}

.list {
  margin-top: 20rpx;
  background: $c-card;
  border-radius: $r-md;
  overflow: hidden;
  box-shadow: $shadow-card;
}

.row {
  display: flex;
  align-items: center;
  padding: 20rpx 24rpx;
  border-bottom: 1rpx solid $c-line;

  &:last-child {
    border-bottom: none;
  }

  &--hover {
    background: #fdfaf7;
  }
}

.thumb {
  width: 96rpx;
  height: 96rpx;
  border-radius: $r-sm;
  overflow: hidden;
  flex-shrink: 0;
}

.thumb-img,
.thumb-fallback {
  width: 100%;
  height: 100%;
}

.thumb-fallback {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 40rpx;
}

.row-body {
  flex: 1;
  min-width: 0;
  padding: 0 20rpx;
  display: flex;
  flex-direction: column;
}

.row-name {
  font-size: 28rpx;
  font-weight: 500;
  color: $c-text;
}

.row-meta {
  margin-top: 6rpx;
  font-size: 22rpx;
  color: $c-text-sub;
}

.check {
  width: 48rpx;
  height: 48rpx;
  border-radius: 50%;
  border: 2rpx solid $c-line;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 24rpx;

  &--on {
    background: $c-primary;
    border-color: $c-primary;
  }
}

.selected-count {
  display: flex;
  align-items: baseline;
  padding-right: 20rpx;
}

.count-num {
  font-size: 40rpx;
  font-weight: 700;
  color: $c-primary;
}

.count-label {
  margin-left: 6rpx;
  font-size: 22rpx;
  color: $c-text-sub;
}

.flex1 {
  flex: 1;
}

.btn--disabled {
  opacity: 0.45;
  box-shadow: none;
}
</style>
