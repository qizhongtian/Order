<template>
  <view class="page invite">
    <view class="hero">
      <text class="hero-emoji">💌</text>
      <text class="hero-title">邀请家人一起点菜</text>
      <text class="hero-desc">分享给家人，或发送邀请码，就能加入「{{ familyStore.currentName }}」</text>
    </view>

    <view class="code-card">
      <template v-if="code">
        <view v-if="qrCodeDataUrl" class="qr-block">
          <image
            class="qr-image"
            :src="qrCodeDataUrl"
            mode="aspectFit"
            show-menu-by-longpress
          />
          <text class="qr-tip">微信扫码或长按识别，直接加入家庭</text>
        </view>

        <view v-if="qrCodeDataUrl" class="code-divider">
          <text>或使用邀请码</text>
        </view>

        <text class="code-label">邀请码</text>
        <text class="code-value">{{ code }}</text>
        <text class="code-expire">{{ expireText }}</text>
        <text v-if="!qrCodeDataUrl" class="qr-unavailable">二维码将在小程序完成微信认证后自动启用</text>

        <view class="code-actions">
          <view class="btn btn--soft btn--sm" hover-class="btn--hover" @tap="copyCode">
            <text>复制邀请码</text>
          </view>
          <button class="share-btn" open-type="share">
            <text>分享给家人</text>
          </button>
        </view>
      </template>

      <template v-else>
        <text class="code-empty">还没有生成邀请码</text>
        <text class="code-tip">每次生成都会让旧邀请码失效，48 小时内有效</text>
        <view
          class="btn btn--primary generate"
          :class="{ 'btn--disabled': generating }"
          hover-class="btn--hover"
          @tap="generate"
        >
          <text>{{ generating ? '生成中…' : '生成邀请码' }}</text>
        </view>
      </template>
    </view>

    <view class="steps">
      <text class="steps-title">怎么加入</text>
      <view class="step">
        <text class="step-no">1</text>
        <text class="step-text">把二维码或邀请码发给家人</text>
      </view>
      <view class="step">
        <text class="step-no">2</text>
        <text class="step-text">家人扫码会自动打开加入页；也可手动输入邀请码</text>
      </view>
      <view class="step">
        <text class="step-no">3</text>
        <text class="step-text">确认加入后，就能看到家里的菜谱和点菜</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { onLoad, onShareAppMessage } from '@dcloudio/uni-app';
import { createInvite } from '@/api/family';
import { useFamilyStore } from '@/stores/family';

const familyStore = useFamilyStore();

const code = ref('');
const qrCodeDataUrl = ref('');
const expiresAt = ref('');
const generating = ref(false);

const expireText = computed(() => {
  if (!expiresAt.value) return '';
  const diff = new Date(expiresAt.value).getTime() - Date.now();
  if (diff <= 0) return '已过期';
  const hours = Math.floor(diff / 3600000);
  return `${hours} 小时后失效`;
});

onLoad(async () => {
  await familyStore.ensure();
  if (!familyStore.isAdmin) {
    uni.showToast({ title: '只有管理员可以邀请家人', icon: 'none' });
  }
});

onShareAppMessage(() => ({
  title: `邀请你加入「${familyStore.currentName}」，一起点菜吧`,
  path: code.value
    ? `/pages/auth/setup?code=${code.value}`
    : '/pages/auth/setup',
}));

async function generate() {
  if (generating.value) return;
  generating.value = true;
  try {
    const res = await createInvite(familyStore.currentId);
    code.value = res.code;
    qrCodeDataUrl.value = res.qrCodeDataUrl || '';
    expiresAt.value = res.expiresAt;
  } catch (err) {
    console.error(err);
  } finally {
    generating.value = false;
  }
}

function copyCode() {
  uni.setClipboardData({
    data: code.value,
    success: () => uni.showToast({ title: '已复制', icon: 'success' }),
  });
}
</script>

<style lang="scss" scoped>
.invite {
  padding-top: 32rpx;
}

.hero {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.hero-emoji {
  font-size: 80rpx;
}

.hero-title {
  margin-top: 20rpx;
  font-size: 36rpx;
  font-weight: 700;
  color: $c-text;
}

.hero-desc {
  margin-top: 12rpx;
  font-size: 24rpx;
  color: $c-text-sub;
  text-align: center;
  line-height: 1.7;
  padding: 0 20rpx;
}

.code-card {
  margin-top: 36rpx;
  background: $c-card;
  border-radius: $r-lg;
  padding: 44rpx 32rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  box-shadow: $shadow-card;
}

.qr-block {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
}

.qr-image {
  width: 300rpx;
  height: 300rpx;
  border-radius: 20rpx;
  background: #fff;
}

.qr-tip {
  margin-top: 14rpx;
  font-size: 22rpx;
  color: $c-text-sub;
  text-align: center;
}

.code-divider {
  width: 100%;
  margin-top: 28rpx;
  padding-top: 24rpx;
  border-top: 1rpx solid $c-line;
  text-align: center;
  font-size: 21rpx;
  color: $c-text-light;
}
.code-label {
  font-size: 22rpx;
  color: $c-text-sub;
}

.code-value {
  margin-top: 16rpx;
  font-size: 68rpx;
  font-weight: 700;
  letter-spacing: 10rpx;
  color: $c-primary;
}

.code-expire {
  margin-top: 12rpx;
  font-size: 21rpx;
  color: $c-text-light;
}

.qr-unavailable {
  margin-top: 16rpx;
  font-size: 20rpx;
  color: $c-text-light;
  text-align: center;
}
.code-actions {
  margin-top: 36rpx;
  display: flex;
  gap: 20rpx;
}

.share-btn {
  margin: 0;
  padding: 0 32rpx;
  height: 68rpx;
  line-height: 68rpx;
  border-radius: $r-pill;
  background: $c-primary;
  color: #fff;
  font-size: 26rpx;
  border: none;

  &::after {
    border: none;
  }
}

.code-empty {
  font-size: 28rpx;
  color: $c-text;
  font-weight: 600;
}

.code-tip {
  margin-top: 12rpx;
  font-size: 22rpx;
  color: $c-text-sub;
}

.generate {
  margin-top: 32rpx;
  width: 100%;
}

.btn--disabled {
  opacity: 0.5;
  box-shadow: none;
}

.steps {
  margin-top: 44rpx;
  padding: 0 8rpx;
  display: flex;
  flex-direction: column;
  gap: 18rpx;
}

.steps-title {
  font-size: 24rpx;
  font-weight: 600;
  color: $c-text-sub;
  margin-bottom: 4rpx;
}

.step {
  display: flex;
  align-items: center;
}

.step-no {
  width: 36rpx;
  height: 36rpx;
  border-radius: 50%;
  background: $c-primary-soft;
  color: $c-primary;
  font-size: 20rpx;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 16rpx;
}

.step-text {
  font-size: 23rpx;
  color: $c-text-sub;
}
</style>
