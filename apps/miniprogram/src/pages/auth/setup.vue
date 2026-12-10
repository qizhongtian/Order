<template>
  <view class="setup">
    <view class="head">
      <text class="emoji">🍲</text>
      <text class="title">一起决定今天吃什么</text>
      <text class="subtitle">先创建一个家庭，或加入家人的家庭</text>
    </view>

    <view class="tabs">
      <view
        class="tab"
        :class="{ 'tab--active': mode === 'create' }"
        @tap="mode = 'create'"
      >
        <text>创建家庭</text>
      </view>
      <view class="tab" :class="{ 'tab--active': mode === 'join' }" @tap="mode = 'join'">
        <text>加入家庭</text>
      </view>
    </view>

    <view v-if="mode === 'create'" class="panel">
      <text class="panel-title">给你的家庭起个名字</text>
      <input
        v-model="familyName"
        class="input"
        placeholder="例如：温暖小家"
        placeholder-class="input-placeholder"
        maxlength="20"
        confirm-type="done"
      />
      <text class="hint">创建后你将成为家庭创建者，可以邀请家人加入。</text>
      <view
        class="btn btn--primary submit"
        :class="{ 'btn--disabled': !familyName.trim() || submitting }"
        hover-class="btn--hover"
        @tap="handleCreate"
      >
        <text>{{ submitting ? '创建中…' : '创建并进入' }}</text>
      </view>
    </view>

    <view v-else class="panel">
      <text class="panel-title">输入家人给你的邀请码</text>
      <input
        v-model="inviteCode"
        class="input input--code"
        placeholder="8 位邀请码"
        placeholder-class="input-placeholder"
        maxlength="8"
        confirm-type="done"
      />
      <text class="hint">邀请码由家庭管理员在「我的 - 邀请家人」中生成，48 小时内有效。</text>
      <view
        class="btn btn--primary submit"
        :class="{ 'btn--disabled': inviteCode.trim().length < 4 || submitting }"
        hover-class="btn--hover"
        @tap="handleJoin"
      >
        <text>{{ submitting ? '加入中…' : '加入家庭' }}</text>
      </view>
    </view>

    <view v-if="demoAvailable" class="demo" hover-class="demo--hover" @tap="useDemo">
      <text class="demo-text">{{ demoLoading ? '正在进入…' : '先看看演示数据 →' }}</text>
    </view>

    <view class="foot">
      <text class="foot-text">家庭数据只有家人可见，不会公开分享</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import { createFamily, joinFamily } from '@/api/family';
import { DEMO_DEV_ID, STORAGE_KEYS } from '@/config';
import { useFamilyStore } from '@/stores/family';
import { useUserStore } from '@/stores/user';

const userStore = useUserStore();
const familyStore = useFamilyStore();

const mode = ref<'create' | 'join'>('create');
const familyName = ref('');
const inviteCode = ref('');
const submitting = ref(false);

const demoAvailable = !!DEMO_DEV_ID;
const demoLoading = ref(false);

async function useDemo() {
  if (demoLoading.value || !DEMO_DEV_ID) return;
  demoLoading.value = true;
  try {
    uni.setStorageSync(STORAGE_KEYS.devId, DEMO_DEV_ID);
    userStore.logout();
    await userStore.login();
    await familyStore.ensure();
    uni.reLaunch({ url: '/pages/home/index' });
  } catch (err) {
    console.error(err);
    uni.showToast({ title: '进入演示失败，请检查服务端', icon: 'none' });
  } finally {
    demoLoading.value = false;
  }
}

onLoad(async (options) => {
  // 分享卡片使用 code 参数；小程序码使用 scene 参数
  const scene = decodeURIComponent(((options?.scene as string) || '').trim());
  const sceneCode = scene.startsWith('code=') ? scene.slice(5) : scene;
  const sharedCode = ((options?.code as string) || sceneCode).trim();
  if (sharedCode) {
    mode.value = 'join';
    inviteCode.value = sharedCode.toUpperCase();
  }

  try {
    await userStore.ensureLogin();
  } catch {
    uni.showToast({ title: '登录失败，请重试', icon: 'none' });
  }
});

async function handleCreate() {
  const name = familyName.value.trim();
  if (!name || submitting.value) return;
  submitting.value = true;
  try {
    await createFamily({ name });
    await familyStore.ensure();
    uni.reLaunch({ url: '/pages/home/index' });
  } catch (err) {
    console.error(err);
  } finally {
    submitting.value = false;
  }
}

async function handleJoin() {
  const code = inviteCode.value.trim().toUpperCase();
  if (code.length < 4 || submitting.value) return;
  submitting.value = true;
  try {
    await joinFamily(code);
    await familyStore.ensure();
    uni.reLaunch({ url: '/pages/home/index' });
  } catch (err) {
    console.error(err);
  } finally {
    submitting.value = false;
  }
}
</script>

<style lang="scss" scoped>
.setup {
  min-height: 100vh;
  padding: 80rpx $gap-page 40rpx;
}

.head {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.emoji {
  font-size: 96rpx;
}

.title {
  margin-top: 24rpx;
  font-size: 40rpx;
  font-weight: 700;
  color: $c-text;
}

.subtitle {
  margin-top: 12rpx;
  font-size: 26rpx;
  color: $c-text-sub;
}

.tabs {
  margin-top: 56rpx;
  display: flex;
  background: #f7f2ec;
  border-radius: $r-pill;
  padding: 8rpx;
}

.tab {
  flex: 1;
  height: 76rpx;
  border-radius: $r-pill;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28rpx;
  color: $c-text-sub;

  &--active {
    background: #fff;
    color: $c-text;
    font-weight: 600;
    box-shadow: 0 4rpx 16rpx rgba(45, 41, 38, 0.08);
  }
}

.panel {
  margin-top: 32rpx;
  background: $c-card;
  border-radius: $r-lg;
  padding: 36rpx 32rpx;
  box-shadow: $shadow-card;
}

.panel-title {
  font-size: 28rpx;
  color: $c-text;
  font-weight: 600;
}

.input {
  margin-top: 24rpx;
  height: 96rpx;
  border-radius: $r-md;
  background: #faf6f1;
  padding: 0 28rpx;
  font-size: 30rpx;
  color: $c-text;

  &--code {
    letter-spacing: 6rpx;
    font-weight: 600;
  }
}

.input-placeholder {
  color: $c-text-light;
  letter-spacing: 0;
  font-weight: 400;
}

.hint {
  display: block;
  margin-top: 20rpx;
  font-size: 22rpx;
  color: $c-text-sub;
  line-height: 1.7;
}

.submit {
  margin-top: 36rpx;

  &--disabled {
    opacity: 0.45;
    box-shadow: none;
  }
}

.btn--disabled {
  opacity: 0.45;
  box-shadow: none;
}

.demo {
  margin-top: 48rpx;
  display: flex;
  justify-content: center;

  &--hover {
    opacity: 0.7;
  }
}

.demo-text {
  font-size: 26rpx;
  color: $c-primary;
  padding: 18rpx 36rpx;
  border-radius: $r-pill;
  background: rgba(242, 122, 69, 0.1);
}

.foot {
  margin-top: 60rpx;
  display: flex;
  justify-content: center;
}

.foot-text {
  font-size: 22rpx;
  color: $c-text-light;
}
</style>
