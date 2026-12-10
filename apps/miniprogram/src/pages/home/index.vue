<template>
  <view class="home">
    <AppNavBar>
      <template #left>
        <view class="brand">
          <text class="brand-mark">🍲</text>
          <text class="brand-text">今天吃什么</text>
        </view>
      </template>
      <template #right>
        <view @tap="goMine">
          <AppAvatar :url="userStore.avatar" :name="userStore.nickname" :size="64" />
        </view>
      </template>
    </AppNavBar>

    <view v-if="loading" class="state">
      <AppLoading text="正在准备今天的餐桌…" />
    </view>

    <view v-else-if="!home" class="state">
      <AppEmpty
        icon="🥣"
        title="还没有家庭数据"
        desc="创建一个家庭，或输入邀请码加入家人的家庭"
        action-text="去创建 / 加入"
        @action="goSetup"
      />
    </view>

    <view v-else class="content">
      <!-- 家庭卡片 -->
      <view class="hero">
        <view class="hero-head">
          <view class="hero-title-wrap">
            <text class="hero-title">{{ home.family.name }}</text>
            <text class="hero-role">{{ roleText }}</text>
          </view>
          <view v-if="familyStore.families.length > 1" class="switch" @tap="chooseFamily">
            <text>切换</text>
          </view>
        </view>

        <text v-if="home.family.announcement" class="announce">
          “{{ home.family.announcement }}”
        </text>

        <view class="hero-foot">
          <view class="avatars">
            <view
              v-for="(m, i) in home.members.slice(0, 5)"
              :key="m.userId"
              class="avatar-item"
              :style="{ zIndex: 10 - i }"
            >
              <AppAvatar :url="m.avatarUrl" :name="m.nickname" :size="56" />
            </view>
          </view>
          <text class="member-count">{{ home.members.length }} 位家人一起吃饭</text>
        </view>
      </view>

      <!-- 快捷入口 -->
      <view class="quick">
        <view class="quick-item" hover-class="quick-item--hover" @tap="goCreate">
          <view class="quick-icon quick-icon--primary"><text>＋</text></view>
          <text class="quick-text">发起点菜</text>
        </view>
        <view class="quick-item" hover-class="quick-item--hover" @tap="goDishes">
          <view class="quick-icon"><text>📖</text></view>
          <text class="quick-text">家庭菜谱</text>
        </view>
        <view class="quick-item" hover-class="quick-item--hover" @tap="goInvite">
          <view class="quick-icon"><text>💌</text></view>
          <text class="quick-text">邀请家人</text>
        </view>
        <view class="quick-item" hover-class="quick-item--hover" @tap="goMembers">
          <view class="quick-icon"><text>👨‍👩‍👧</text></view>
          <text class="quick-text">家庭成员</text>
        </view>
      </view>

      <!-- 正在点菜 -->
      <view class="section">
        <view class="section-head">
          <text class="section-title">正在点菜</text>
          <text class="section-more" @tap="goMeals">全部 ›</text>
        </view>

        <view v-if="home.activeMeals.length" class="meal-list">
          <AppMealCard
            v-for="meal in home.activeMeals"
            :key="meal.id"
            :meal="meal"
            @tap="goMeal(meal.id)"
          />
        </view>

        <view v-else class="empty-block">
          <text class="empty-emoji">🍽️</text>
          <text class="empty-title">还没有进行中的点菜</text>
          <text class="empty-desc">发起一次，让家人选想吃的菜</text>
          <view class="btn btn--primary btn--sm empty-btn" hover-class="btn--hover" @tap="goCreate">
            发起点菜
          </view>
        </view>
      </view>

      <!-- 今日推荐 -->
      <view v-if="home.recommendDishes.length" class="section">
        <view class="section-head">
          <text class="section-title">今天吃点啥</text>
          <text class="section-more" @tap="goDishes">去菜谱挑 ›</text>
        </view>
        <scroll-view scroll-x class="hscroll" :show-scrollbar="false">
          <view class="hlist">
            <view
              v-for="dish in home.recommendDishes"
              :key="dish.id"
              class="hitem"
              @tap="goDish(dish.id)"
            >
              <AppDishCard :dish="dish" />
            </view>
          </view>
        </scroll-view>
      </view>

      <!-- 最近点过 -->
      <view v-if="home.recentDishes.length" class="section">
        <view class="section-head">
          <text class="section-title">最近点过</text>
        </view>
        <view class="grid">
          <view
            v-for="dish in home.recentDishes"
            :key="dish.id"
            class="grid-item"
            @tap="goDish(dish.id)"
          >
            <AppDishCard :dish="dish" />
          </view>
        </view>
      </view>

      <!-- 历史菜单 -->
      <view v-if="home.recentMeals.length" class="section">
        <view class="section-head">
          <text class="section-title">往期菜单</text>
        </view>
        <view class="history card">
          <view
            v-for="(meal, index) in home.recentMeals"
            :key="meal.id"
            class="history-item"
            :class="{ 'history-item--last': index === home.recentMeals.length - 1 }"
            @tap="goMeal(meal.id)"
          >
            <view class="history-left">
              <text class="history-title">{{ meal.title }}</text>
              <text class="history-date">{{ formatDate(meal.mealDate) }}</text>
            </view>
            <text class="history-count">{{ meal.dishCount }} 道菜 ›</text>
          </view>
        </view>
      </view>

      <view class="safe-bottom" />
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { onLoad, onShow } from '@dcloudio/uni-app';
import { getHome } from '@/api/family';
import { joinFamily } from '@/api/family';
import { useFamilyStore } from '@/stores/family';
import { useUserStore } from '@/stores/user';
import type { HomeData } from '@/types';
import { ROLE_TEXT, formatDate } from '@/utils/format';
import { STORAGE_KEYS } from '@/config';

const userStore = useUserStore();
const familyStore = useFamilyStore();

const loading = ref(true);
const home = ref<HomeData | null>(null);
const roleText = computed(() => ROLE_TEXT[home.value?.family.myRole || ''] || '成员');

async function bootstrap() {
  loading.value = true;
  try {
    await userStore.ensureLogin();
    await handlePendingInvite();
    const hasFamily = await familyStore.ensure();
    if (!hasFamily) {
      uni.reLaunch({ url: '/pages/auth/setup' });
      return;
    }
    home.value = await getHome(familyStore.currentId);
  } catch (err) {
    console.error(err);
  } finally {
    loading.value = false;
  }
}

/** 处理通过分享 / 邀请码进入的场景 */
async function handlePendingInvite() {
  const code = uni.getStorageSync(STORAGE_KEYS.inviteCode);
  if (!code) return;
  try {
    await joinFamily(code);
    uni.removeStorageSync(STORAGE_KEYS.inviteCode);
    uni.showToast({ title: '已加入家庭', icon: 'success' });
  } catch {
    uni.removeStorageSync(STORAGE_KEYS.inviteCode);
  }
}

onLoad(() => {
  bootstrap();
});

onShow(() => {
  if (familyStore.loaded && familyStore.currentId) {
    getHome(familyStore.currentId)
      .then((data) => {
        home.value = data;
      })
      .catch(() => undefined);
  }
});

function chooseFamily() {
  uni.showActionSheet({
    itemList: familyStore.families.map((f) => f.name),
    success: async (res) => {
      const target = familyStore.families[res.tapIndex];
      if (!target || target.id === familyStore.currentId) return;
      await familyStore.switchTo(target.id);
      home.value = await getHome(target.id);
    },
  });
}

const goMine = () => uni.switchTab({ url: '/pages/mine/index' });
const goDishes = () => uni.switchTab({ url: '/pages/dishes/index' });
const goMeals = () => uni.switchTab({ url: '/pages/meals/index' });
const goCreate = () => uni.navigateTo({ url: '/pages/meals/create' });
const goSetup = () => uni.reLaunch({ url: '/pages/auth/setup' });
const goInvite = () => uni.navigateTo({ url: '/pages/mine/invite' });
const goMembers = () => uni.navigateTo({ url: '/pages/mine/members' });
const goDish = (id: string) => uni.navigateTo({ url: `/pages/dishes/detail?id=${id}` });
const goMeal = (id: string) => uni.navigateTo({ url: `/pages/meals/detail?id=${id}` });
</script>

<style lang="scss" scoped>
.home {
  min-height: 100vh;
  padding-bottom: 40rpx;
}

.brand {
  display: flex;
  align-items: center;
}

.brand-mark {
  font-size: 36rpx;
  margin-right: 10rpx;
}

.brand-text {
  font-size: 30rpx;
  font-weight: 700;
  color: $c-text;
  letter-spacing: 1rpx;
}

.content {
  padding: 0 $gap-page;
}

.state {
  padding: 0 $gap-page;
}

.hero {
  margin-top: 8rpx;
  background: linear-gradient(135deg, #ffb27a 0%, #f27a45 58%, #e0653a 100%);
  border-radius: $r-lg;
  padding: 36rpx 32rpx;
  box-shadow: 0 16rpx 44rpx rgba(242, 122, 69, 0.28);
}

.hero-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
}

.hero-title-wrap {
  display: flex;
  flex-direction: column;
}

.hero-title {
  font-size: 44rpx;
  font-weight: 700;
  color: #fff;
  letter-spacing: 1rpx;
}

.hero-role {
  margin-top: 8rpx;
  font-size: 22rpx;
  color: rgba(255, 255, 255, 0.82);
}

.switch {
  padding: 8rpx 22rpx;
  border-radius: $r-pill;
  background: rgba(255, 255, 255, 0.22);
  color: #fff;
  font-size: 22rpx;
}

.announce {
  display: block;
  margin-top: 20rpx;
  font-size: 26rpx;
  color: rgba(255, 255, 255, 0.92);
  line-height: 1.6;
}

.hero-foot {
  margin-top: 28rpx;
  display: flex;
  align-items: center;
}

.avatars {
  display: flex;
}

.avatar-item {
  margin-right: -14rpx;
  border: 3rpx solid rgba(255, 255, 255, 0.9);
  border-radius: 50%;
}

.member-count {
  margin-left: 24rpx;
  font-size: 22rpx;
  color: rgba(255, 255, 255, 0.88);
}

.quick {
  margin-top: 28rpx;
  background: $c-card;
  border-radius: $r-md;
  padding: 24rpx 8rpx;
  display: flex;
  box-shadow: $shadow-card;
}

.quick-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;

  &--hover {
    opacity: 0.7;
  }
}

.quick-icon {
  width: 84rpx;
  height: 84rpx;
  border-radius: 28rpx;
  background: #fdf4ee;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 38rpx;

  &--primary {
    background: $c-primary;
    color: #fff;
    font-size: 40rpx;
    font-weight: 300;
  }
}

.quick-text {
  margin-top: 12rpx;
  font-size: 22rpx;
  color: $c-text-sub;
}

.meal-list {
  display: flex;
  flex-direction: column;
  gap: 20rpx;
}

.empty-block {
  background: $c-card;
  border-radius: $r-md;
  padding: 44rpx 32rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  box-shadow: $shadow-card;
}

.empty-emoji {
  font-size: 56rpx;
}

.empty-title {
  margin-top: 16rpx;
  font-size: 28rpx;
  font-weight: 600;
  color: $c-text;
}

.empty-desc {
  margin-top: 8rpx;
  font-size: 24rpx;
  color: $c-text-sub;
}

.empty-btn {
  margin-top: 24rpx;
}

.hscroll {
  white-space: nowrap;
  width: 100%;
}

.hlist {
  display: flex;
  gap: 20rpx;
  padding-bottom: 8rpx;
}

.hitem {
  width: 260rpx;
  flex-shrink: 0;
}

.grid {
  display: flex;
  flex-wrap: wrap;
  gap: 20rpx;
}

.grid-item {
  width: calc((100% - 20rpx) / 2);
}

.history {
  padding: 0 28rpx;
}

.history-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 26rpx 0;
  border-bottom: 1rpx solid $c-line;

  &--last {
    border-bottom: none;
  }
}

.history-left {
  display: flex;
  flex-direction: column;
}

.history-title {
  font-size: 28rpx;
  color: $c-text;
  font-weight: 500;
}

.history-date {
  margin-top: 6rpx;
  font-size: 22rpx;
  color: $c-text-sub;
}

.history-count {
  font-size: 24rpx;
  color: $c-text-sub;
}
</style>
