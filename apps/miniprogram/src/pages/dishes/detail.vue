<template>
  <view class="detail">
    <view v-if="loading" class="page">
      <AppLoading />
    </view>

    <template v-else-if="dish">
      <view class="cover">
        <image
          v-if="showImage"
          class="cover-img"
          :src="dish.coverImage!"
          mode="aspectFill"
          @error="imgFailed = true"
        />
        <view v-else class="cover-fallback" :style="{ background: gradientByName(dish.name) }">
          <text class="cover-emoji">{{ emoji }}</text>
        </view>
      </view>

      <view class="page body">
        <view class="head-card">
          <text class="name">{{ dish.name }}</text>
          <view class="tags">
            <AppTag :text="dish.categoryName || '未分类'" type="primary" />
            <AppTag :text="DISH_TYPE_TEXT[dish.dishType] || '其他'" />
            <AppTag v-if="dish.spicyLevel !== 'NONE'" :text="SPICY_TEXT[dish.spicyLevel]" type="danger" />
            <AppTag :text="`${DIFFICULTY_TEXT[dish.difficulty || 'EASY']} · ${dish.cookingMinutes} 分钟`" />
          </view>
          <text v-if="dish.description" class="desc">{{ dish.description }}</text>

          <view class="meta-row">
            <view class="meta">
              <text class="meta-value">{{ dish.cookingMinutes }}</text>
              <text class="meta-label">分钟</text>
            </view>
            <view class="meta">
              <text class="meta-value">{{ dish.suitablePeople || 2 }}</text>
              <text class="meta-label">人份</text>
            </view>
            <view class="meta">
              <text class="meta-value">{{ dish.ingredients.length }}</text>
              <text class="meta-label">种食材</text>
            </view>
          </view>
        </view>

        <view v-if="dish.ingredients.length" class="section">
          <view class="section-head">
            <text class="section-title">食材清单</text>
          </view>
          <view class="card ingredient-card">
            <view
              v-for="(item, index) in dish.ingredients"
              :key="item.id"
              class="ingredient"
              :class="{ 'ingredient--last': index === dish.ingredients.length - 1 }"
            >
              <text class="ingredient-name">{{ item.name }}</text>
              <text class="ingredient-qty">
                {{ [item.quantity, item.unit].filter(Boolean).join(' ') || '适量' }}
              </text>
            </view>
          </view>
        </view>

        <view v-if="dish.steps.length" class="section">
          <view class="section-head">
            <text class="section-title">做法步骤</text>
          </view>
          <view class="steps">
            <view v-for="step in dish.steps" :key="step.id" class="step">
              <view class="step-no"><text>{{ step.stepNo }}</text></view>
              <view class="step-body">
                <text class="step-text">{{ step.description }}</text>
                <image
                  v-if="step.imageUrl"
                  class="step-img"
                  :src="step.imageUrl"
                  mode="widthFix"
                />
              </view>
            </view>
          </view>
        </view>

        <view class="footer-placeholder" />
      </view>

      <view v-if="dish.canEdit" class="footer-bar">
        <view class="btn btn--ghost flex1" hover-class="btn--hover" @tap="goEdit">
          <text>编辑菜品</text>
        </view>
        <view class="btn btn--danger flex1" hover-class="btn--hover" @tap="handleDelete">
          <text>删除</text>
        </view>
      </view>
    </template>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import { deleteDish, getDish } from '@/api/dish';
import type { DishDetail } from '@/types';
import {
  DIFFICULTY_TEXT,
  DISH_TYPE_EMOJI,
  DISH_TYPE_TEXT,
  SPICY_TEXT,
  gradientByName,
} from '@/utils/format';

const dish = ref<DishDetail | null>(null);
const loading = ref(true);
const imgFailed = ref(false);
const dishId = ref('');

const showImage = computed(() => !!dish.value?.coverImage && !imgFailed.value);
const emoji = computed(() => DISH_TYPE_EMOJI[dish.value?.dishType || 'OTHER'] || '🍽️');

onLoad((options) => {
  dishId.value = (options?.id as string) || '';
  load();
});

async function load() {
  loading.value = true;
  try {
    dish.value = await getDish(dishId.value);
  } catch (err) {
    console.error(err);
  } finally {
    loading.value = false;
  }
}

function goEdit() {
  uni.navigateTo({ url: `/pages/dishes/edit?id=${dishId.value}` });
}

function handleDelete() {
  uni.showModal({
    title: '删除菜品',
    content: `确定删除「${dish.value?.name}」吗？历史菜单不受影响。`,
    confirmColor: '#D95C52',
    success: async (res) => {
      if (!res.confirm) return;
      await deleteDish(dishId.value);
      uni.showToast({ title: '已删除', icon: 'success' });
      setTimeout(() => uni.navigateBack(), 600);
    },
  });
}
</script>

<style lang="scss" scoped>
.detail {
  min-height: 100vh;
}

.cover {
  width: 100%;
  height: 480rpx;
  position: relative;
  background: #f7f2ec;
}

.cover-img,
.cover-fallback {
  width: 100%;
  height: 100%;
}

.cover-fallback {
  display: flex;
  align-items: center;
  justify-content: center;
}

.cover-emoji {
  font-size: 140rpx;
  opacity: 0.85;
}

.body {
  margin-top: -48rpx;
  position: relative;
  padding-bottom: 20rpx;
}

.head-card {
  background: $c-card;
  border-radius: $r-lg;
  padding: 32rpx;
  box-shadow: $shadow-card;
}

.name {
  font-size: 42rpx;
  font-weight: 700;
  color: $c-text;
}

.tags {
  margin-top: 16rpx;
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
}

.desc {
  display: block;
  margin-top: 20rpx;
  font-size: 26rpx;
  color: $c-text-sub;
  line-height: 1.7;
}

.meta-row {
  margin-top: 28rpx;
  padding-top: 24rpx;
  border-top: 1rpx solid $c-line;
  display: flex;
}

.meta {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.meta-value {
  font-size: 34rpx;
  font-weight: 700;
  color: $c-text;
}

.meta-label {
  margin-top: 4rpx;
  font-size: 22rpx;
  color: $c-text-sub;
}

.ingredient-card {
  padding: 0 28rpx;
}

.ingredient {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24rpx 0;
  border-bottom: 1rpx solid $c-line;

  &--last {
    border-bottom: none;
  }
}

.ingredient-name {
  font-size: 28rpx;
  color: $c-text;
}

.ingredient-qty {
  font-size: 26rpx;
  color: $c-text-sub;
}

.steps {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}

.step {
  display: flex;
}

.step-no {
  width: 48rpx;
  height: 48rpx;
  border-radius: 50%;
  background: $c-primary-soft;
  color: $c-primary;
  font-size: 24rpx;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin-right: 20rpx;
}

.step-body {
  flex: 1;
  background: $c-card;
  border-radius: $r-md;
  padding: 24rpx;
  box-shadow: $shadow-card;
}

.step-text {
  font-size: 27rpx;
  color: $c-text;
  line-height: 1.75;
}

.step-img {
  margin-top: 16rpx;
  width: 100%;
  border-radius: $r-sm;
}

.flex1 {
  flex: 1;
}
</style>
