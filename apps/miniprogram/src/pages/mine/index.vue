<template>
  <view class="page page--tab mine">
    <view class="profile">
      <AppAvatar :url="userStore.avatar" :name="userStore.nickname" :size="120" :radius="60" />
      <view class="profile-info">
        <text class="nickname">{{ userStore.nickname }}</text>
        <text class="role">个人菜谱工具</text>
      </view>
      <view class="edit" hover-class="edit--hover" @tap="goProfile">
        <text>编辑</text>
      </view>
    </view>

    <view class="personal-card" @tap="goDishes">
      <view class="personal-left">
        <text class="personal-label">我的菜谱</text>
        <text class="personal-name">私密个人空间</text>
        <text class="personal-meta">{{ familyStore.current?.dishCount || 0 }} 道菜 · {{ stats.created }} 次点菜记录</text>
      </view>
      <text class="arrow">›</text>
    </view>

    <view class="quick-stats">
      <view class="qs-item" @tap="goMeals">
        <text class="qs-value">{{ stats.created }}</text>
        <text class="qs-label">点菜记录</text>
      </view>
      <view class="qs-divider" />
      <view class="qs-item" @tap="goDishes">
        <text class="qs-value">{{ familyStore.current?.dishCount || 0 }}</text>
        <text class="qs-label">我的菜品</text>
      </view>
    </view>

    <view class="menu">
      <view class="menu-item" hover-class="menu-item--hover" @tap="goCategories">
        <text class="menu-icon">🗂️</text>
        <text class="menu-text">分类管理</text>
        <text class="arrow">›</text>
      </view>
      <view class="menu-item" hover-class="menu-item--hover" @tap="goAbout">
        <text class="menu-icon">🛡️</text>
        <text class="menu-text">关于与隐私</text>
        <text class="arrow">›</text>
      </view>
      <view class="menu-item" hover-class="menu-item--hover" @tap="handleLogout">
        <text class="menu-icon">🚪</text>
        <text class="menu-text">退出登录</text>
        <text class="arrow">›</text>
      </view>
    </view>

    <view class="version">
      <text>今天吃什么 v1.0.5</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import { myMeals } from '@/api/meal';
import { useFamilyStore } from '@/stores/family';
import { useUserStore } from '@/stores/user';

const userStore = useUserStore();
const familyStore = useFamilyStore();
const stats = ref({ created: 0 });

onShow(async () => {
  await userStore.ensureLogin();
  await familyStore.ensure();
  try {
    const created = await myMeals('created', { pageSize: 1 });
    stats.value = { created: created.total };
  } catch {
    /* 忽略统计失败 */
  }
});

function goProfile() {
  uni.navigateTo({ url: '/pages/mine/profile' });
}
function goCategories() {
  uni.navigateTo({ url: '/pages/categories/index' });
}
function goAbout() {
  uni.navigateTo({ url: '/pages/mine/about' });
}
function goMeals() {
  uni.switchTab({ url: '/pages/meals/index' });
}
function goDishes() {
  uni.switchTab({ url: '/pages/dishes/index' });
}

function handleLogout() {
  uni.showModal({
    title: '退出登录',
    content: '退出后需要重新登录，个人菜谱数据不会丢失。',
    confirmColor: '#D95C52',
    success: (res) => {
      if (!res.confirm) return;
      userStore.logout();
      familyStore.reset();
      uni.reLaunch({ url: '/pages/home/index' });
    },
  });
}
</script>

<style lang="scss" scoped>
.mine {
  padding-top: 24rpx;
}

.profile {
  display: flex;
  align-items: center;
  background: $c-card;
  border-radius: $r-lg;
  padding: 32rpx;
  box-shadow: $shadow-card;
}

.profile-info {
  flex: 1;
  margin-left: 24rpx;
  display: flex;
  flex-direction: column;
}

.nickname {
  font-size: 36rpx;
  font-weight: 700;
  color: $c-text;
}

.role {
  margin-top: 8rpx;
  font-size: 23rpx;
  color: $c-text-sub;
}

.edit {
  padding: 10rpx 26rpx;
  border-radius: $r-pill;
  background: #f7f2ec;
  font-size: 23rpx;
  color: $c-text-sub;

  &--hover {
    opacity: 0.7;
  }
}

.personal-card {
  margin-top: 24rpx;
  background: linear-gradient(135deg, #fff4ea 0%, #ffe7d6 100%);
  border-radius: $r-md;
  padding: 30rpx;
  display: flex;
  align-items: center;
}

.personal-left {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.personal-label {
  font-size: 21rpx;
  color: #a98570;
}

.personal-name {
  margin-top: 8rpx;
  font-size: 34rpx;
  font-weight: 700;
  color: $c-text;
}

.personal-meta {
  margin-top: 8rpx;
  font-size: 22rpx;
  color: #a98570;
}

.family-right {
  display: flex;
  align-items: center;
}

.family-switch {
  font-size: 23rpx;
  color: $c-primary;
}

.arrow {
  margin-left: 8rpx;
  color: $c-text-light;
  font-size: 26rpx;
}

.quick-stats {
  margin-top: 24rpx;
  background: $c-card;
  border-radius: $r-md;
  padding: 28rpx 0;
  display: flex;
  align-items: center;
  box-shadow: $shadow-card;
}

.qs-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.qs-value {
  font-size: 36rpx;
  font-weight: 700;
  color: $c-text;
}

.qs-label {
  margin-top: 4rpx;
  font-size: 21rpx;
  color: $c-text-sub;
}

.qs-divider {
  width: 1rpx;
  height: 44rpx;
  background: $c-line;
}

.menu {
  margin-top: 24rpx;
  background: $c-card;
  border-radius: $r-md;
  padding: 0 28rpx;
  box-shadow: $shadow-card;
}

.menu-item {
  display: flex;
  align-items: center;
  padding: 30rpx 0;
  border-bottom: 1rpx solid $c-line;

  &:last-child {
    border-bottom: none;
  }

  &--hover {
    background: #fdfaf7;
  }
}

.menu-icon {
  font-size: 32rpx;
  margin-right: 20rpx;
}

.menu-text {
  flex: 1;
  font-size: 28rpx;
  color: $c-text;
}

.menu-extra {
  font-size: 23rpx;
  color: $c-text-sub;
  margin-right: 8rpx;
}

.version {
  margin-top: 40rpx;
  padding-bottom: 20rpx;
  display: flex;
  justify-content: center;
  font-size: 21rpx;
  color: $c-text-light;
}
</style>
