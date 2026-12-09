<template>
  <view class="page profile">
    <view class="avatar-box">
      <AppAvatar :url="form.avatarUrl" :name="form.nickname" :size="160" :radius="80" />
      <view class="change-avatar" hover-class="change-avatar--hover" @tap="chooseAvatar">
        <text>更换头像</text>
      </view>
    </view>

    <view class="form-card">
      <view class="form-item">
        <text class="form-label">昵称</text>
        <input
          v-model="form.nickname"
          class="form-input"
          placeholder="家人怎么称呼你"
          placeholder-class="form-placeholder"
          maxlength="20"
        />
      </view>
    </view>

    <text class="hint">昵称会显示在点菜记录和成员列表中，只有家人可见。</text>

    <view class="footer-placeholder" />

    <view class="footer-bar">
      <view
        class="btn btn--primary flex1"
        :class="{ 'btn--disabled': !form.nickname.trim() || saving }"
        hover-class="btn--hover"
        @tap="save"
      >
        <text>{{ saving ? '保存中…' : '保存' }}</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import { updateMe } from '@/api/auth';
import { uploadImage } from '@/api/dish';
import { useUserStore } from '@/stores/user';

const userStore = useUserStore();

const form = reactive({ nickname: '', avatarUrl: '' });
const saving = ref(false);

onLoad(async () => {
  await userStore.ensureLogin();
  form.nickname = userStore.profile?.nickname || '';
  form.avatarUrl = userStore.profile?.avatarUrl || '';
});

function chooseAvatar() {
  uni.chooseImage({
    count: 1,
    sizeType: ['compressed'],
    sourceType: ['album', 'camera'],
    success: async (res) => {
      const path = (res.tempFilePaths as string[])[0];
      if (!path) return;
      uni.showLoading({ title: '上传中', mask: true });
      try {
        const result = await uploadImage(path);
        form.avatarUrl = result.url;
      } catch (err: any) {
        uni.showToast({ title: err?.message || '上传失败', icon: 'none' });
      } finally {
        uni.hideLoading();
      }
    },
  });
}

async function save() {
  if (!form.nickname.trim() || saving.value) return;
  saving.value = true;
  try {
    const profile = await updateMe({
      nickname: form.nickname.trim(),
      avatarUrl: form.avatarUrl || undefined,
    });
    userStore.setProfile(profile);
    uni.showToast({ title: '已保存', icon: 'success' });
    setTimeout(() => uni.navigateBack(), 500);
  } catch (err) {
    console.error(err);
  } finally {
    saving.value = false;
  }
}
</script>

<style lang="scss" scoped>
.profile {
  padding-top: 40rpx;
}

.avatar-box {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.change-avatar {
  margin-top: 20rpx;
  padding: 10rpx 28rpx;
  border-radius: $r-pill;
  background: $c-primary-soft;
  color: $c-primary;
  font-size: 24rpx;

  &--hover {
    opacity: 0.75;
  }
}

.form-card {
  margin-top: 40rpx;
}

.hint {
  display: block;
  margin-top: 20rpx;
  padding: 0 8rpx;
  font-size: 22rpx;
  color: $c-text-light;
  line-height: 1.7;
}

.flex1 {
  flex: 1;
}

.btn--disabled {
  opacity: 0.45;
  box-shadow: none;
}
</style>
