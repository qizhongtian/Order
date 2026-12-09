<template>
  <view class="page family">
    <view class="card head">
      <view class="head-row">
        <AppAvatar :url="family.avatarUrl" :name="family.name" :size="96" :radius="24" />
        <view class="head-info">
          <text class="head-name">{{ family.name }}</text>
          <text class="head-meta">
            {{ family.memberCount }} 位家人 · {{ family.dishCount }} 道菜 · {{ family.mealCount }} 次点菜
          </text>
        </view>
      </view>
    </view>

    <view class="section">
      <view class="section-head">
        <text class="section-title">家庭资料</text>
      </view>
      <view class="form-card">
        <view class="form-item">
          <text class="form-label">家庭名称</text>
          <input
            v-model="form.name"
            class="form-input"
            :disabled="!canEdit"
            placeholder="家庭名称"
            placeholder-class="form-placeholder"
            maxlength="20"
          />
        </view>
        <view class="form-item form-item--column">
          <text class="form-label">家庭公告</text>
          <textarea
            v-model="form.announcement"
            class="textarea"
            :disabled="!canEdit"
            placeholder="写一句给家人的话，会显示在首页"
            placeholder-class="form-placeholder"
            maxlength="100"
          />
        </view>
      </view>
      <text v-if="!canEdit" class="hint">只有家庭创建者和管理员可以修改家庭资料。</text>
    </view>

    <view v-if="canEdit" class="section">
      <view
        class="btn btn--primary"
        :class="{ 'btn--disabled': saving }"
        hover-class="btn--hover"
        @tap="save"
      >
        <text>{{ saving ? '保存中…' : '保存资料' }}</text>
      </view>
    </view>

    <view class="section">
      <view class="section-head">
        <text class="section-title">家庭管理</text>
      </view>
      <view class="menu">
        <view class="menu-item" hover-class="menu-item--hover" @tap="goMembers">
          <text class="menu-text">家庭成员</text>
          <text class="menu-extra">{{ family.memberCount }} 人</text>
          <text class="arrow">›</text>
        </view>
        <view class="menu-item" hover-class="menu-item--hover" @tap="goInvite">
          <text class="menu-text">邀请家人</text>
          <text class="arrow">›</text>
        </view>
        <view v-if="canEdit" class="menu-item" hover-class="menu-item--hover" @tap="goCategories">
          <text class="menu-text">分类管理</text>
          <text class="arrow">›</text>
        </view>
      </view>
    </view>

    <view v-if="!isOwner" class="section">
      <view class="btn btn--danger" hover-class="btn--hover" @tap="leaveFamily">
        <text>退出这个家庭</text>
      </view>
      <text class="hint">退出后可以凭邀请码重新加入。</text>
    </view>

    <view v-if="isOwner" class="section">
      <view class="owner-tip">
        <text class="owner-tip-title">你是家庭创建者</text>
        <text class="owner-tip-text">
          如需退出家庭，请先在「家庭成员」中把所有权移交给其他家人。
        </text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import { removeMember, updateFamily } from '@/api/family';
import { useFamilyStore } from '@/stores/family';
import { useUserStore } from '@/stores/user';

const familyStore = useFamilyStore();
const userStore = useUserStore();

const saving = ref(false);
const form = reactive({ name: '', announcement: '' });

const family = computed(() => familyStore.current || { name: '', avatarUrl: null, memberCount: 0, dishCount: 0, mealCount: 0 } as any);
const canEdit = computed(() => familyStore.isAdmin);
const isOwner = computed(() => familyStore.isOwner);

onLoad(async () => {
  await familyStore.ensure();
  await familyStore.loadCurrent();
  form.name = familyStore.current?.name || '';
  form.announcement = familyStore.current?.announcement || '';
});

async function save() {
  if (!form.name.trim() || saving.value) return;
  saving.value = true;
  try {
    await updateFamily(familyStore.currentId, {
      name: form.name.trim(),
      announcement: form.announcement.trim(),
    });
    await familyStore.loadCurrent();
    uni.showToast({ title: '已保存', icon: 'success' });
  } catch (err) {
    console.error(err);
  } finally {
    saving.value = false;
  }
}

function goMembers() {
  uni.navigateTo({ url: '/pages/mine/members' });
}
function goInvite() {
  uni.navigateTo({ url: '/pages/mine/invite' });
}
function goCategories() {
  uni.navigateTo({ url: '/pages/categories/index' });
}

function leaveFamily() {
  const me = familyStore.members.find((m) => m.userId === userStore.profile?.id);
  if (!me) return;
  uni.showModal({
    title: '退出家庭',
    content: `确定退出「${familyStore.currentName}」吗？`,
    confirmColor: '#D95C52',
    success: async (res) => {
      if (!res.confirm) return;
      await removeMember(familyStore.currentId, me.memberId);
      const has = await familyStore.ensure();
      if (!has) uni.reLaunch({ url: '/pages/auth/setup' });
      else uni.reLaunch({ url: '/pages/home/index' });
    },
  });
}
</script>

<style lang="scss" scoped>
.family {
  padding-top: 24rpx;
}

.head {
  padding: 30rpx;
}

.head-row {
  display: flex;
  align-items: center;
}

.head-info {
  margin-left: 24rpx;
  display: flex;
  flex-direction: column;
}

.head-name {
  font-size: 34rpx;
  font-weight: 700;
  color: $c-text;
}

.head-meta {
  margin-top: 8rpx;
  font-size: 22rpx;
  color: $c-text-sub;
}

.form-item--column {
  flex-direction: column;
  align-items: flex-start;
}

.textarea {
  width: 100%;
  min-height: 120rpx;
  margin-top: 16rpx;
  font-size: 27rpx;
  color: $c-text;
  line-height: 1.7;
}

.hint {
  display: block;
  margin-top: 16rpx;
  padding: 0 8rpx;
  font-size: 21rpx;
  color: $c-text-light;
  line-height: 1.7;
}

.menu {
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

.arrow {
  color: $c-text-light;
  font-size: 26rpx;
}

.owner-tip {
  background: $c-warning-soft;
  border-radius: $r-md;
  padding: 26rpx;
  display: flex;
  flex-direction: column;
}

.owner-tip-title {
  font-size: 25rpx;
  font-weight: 600;
  color: #a8730f;
}

.owner-tip-text {
  margin-top: 8rpx;
  font-size: 22rpx;
  color: #a8730f;
  line-height: 1.7;
}

.btn--disabled {
  opacity: 0.45;
  box-shadow: none;
}
</style>
