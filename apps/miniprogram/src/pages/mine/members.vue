<template>
  <view class="page members">
    <view class="list" v-if="members.length">
      <view
        v-for="member in members"
        :key="member.memberId"
        class="row"
        hover-class="row--hover"
        @tap="openActions(member)"
      >
        <AppAvatar :url="member.avatarUrl" :name="member.nickname" :size="84" />
        <view class="row-body">
          <view class="name-row">
            <text class="name">{{ member.nickname }}</text>
            <text v-if="member.userId === userStore.profile?.id" class="me">我</text>
          </view>
          <text class="joined">{{ formatDate(member.joinedAt) }} 加入</text>
        </view>
        <AppTag :text="ROLE_TEXT[member.role] || member.role" :type="roleType(member.role)" />
      </view>
    </view>

    <view v-else class="state">
      <AppLoading />
    </view>

    <view class="tip">
      <text class="tip-title">权限说明</text>
      <text class="tip-line">· 家庭创建者：全部权限，可移交所有权</text>
      <text class="tip-line">· 管理员：管理菜谱、分类、活动与成员</text>
      <text class="tip-line">· 成员：可以点菜、查看汇总</text>
      <text class="tip-line">· 只读成员：只能浏览，不能修改</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import { removeMember, transferOwner, updateMember } from '@/api/family';
import { useFamilyStore } from '@/stores/family';
import { useUserStore } from '@/stores/user';
import type { MemberItem } from '@/types';
import { ROLE_TEXT, formatDate } from '@/utils/format';

const familyStore = useFamilyStore();
const userStore = useUserStore();

const members = computed(() => familyStore.members);

onShow(async () => {
  await familyStore.ensure();
  await familyStore.loadMembers();
});

function roleType(role: string) {
  if (role === 'OWNER') return 'primary';
  if (role === 'ADMIN') return 'warning';
  if (role === 'VIEWER') return 'plain';
  return 'success';
}

function openActions(member: MemberItem) {
  const myRole = familyStore.current?.myRole;
  const isSelf = member.userId === userStore.profile?.id;
  const actions: { label: string; run: () => void }[] = [];

  if (myRole === 'OWNER' && !isSelf && member.role !== 'OWNER') {
    if (member.role !== 'ADMIN') {
      actions.push({
        label: '设为管理员',
        run: () => changeRole(member, 'ADMIN'),
      });
    }
    if (member.role !== 'MEMBER') {
      actions.push({
        label: '设为普通成员',
        run: () => changeRole(member, 'MEMBER'),
      });
    }
    if (member.role !== 'VIEWER') {
      actions.push({
        label: '设为只读成员',
        run: () => changeRole(member, 'VIEWER'),
      });
    }
    actions.push({ label: '移交家庭所有权', run: () => doTransfer(member) });
    actions.push({ label: '移出家庭', run: () => doRemove(member) });
  } else if (myRole === 'ADMIN' && !isSelf && ['MEMBER', 'VIEWER'].includes(member.role)) {
    actions.push({
      label: member.role === 'VIEWER' ? '设为普通成员' : '设为只读成员',
      run: () => changeRole(member, member.role === 'VIEWER' ? 'MEMBER' : 'VIEWER'),
    });
    actions.push({ label: '移出家庭', run: () => doRemove(member) });
  } else if (isSelf && member.role !== 'OWNER') {
    actions.push({ label: '退出家庭', run: () => doRemove(member) });
  }

  if (!actions.length) {
    uni.showToast({ title: '没有可执行的操作', icon: 'none' });
    return;
  }

  uni.showActionSheet({
    itemList: actions.map((a) => a.label),
    success: (res) => {
      actions[res.tapIndex]?.run();
    },
  });
}

async function changeRole(member: MemberItem, role: string) {
  try {
    await updateMember(familyStore.currentId, member.memberId, role);
    uni.showToast({ title: '已更新', icon: 'success' });
    await familyStore.loadMembers();
    await familyStore.loadCurrent();
  } catch (err) {
    console.error(err);
  }
}

function doTransfer(member: MemberItem) {
  uni.showModal({
    title: '移交所有权',
    content: `确认把「${familyStore.currentName}」交给 ${member.nickname} 吗？移交后你将成为管理员。`,
    success: async (res) => {
      if (!res.confirm) return;
      try {
        await transferOwner(familyStore.currentId, member.memberId);
        uni.showToast({ title: '已移交', icon: 'success' });
        await familyStore.loadMembers();
        await familyStore.loadCurrent();
      } catch (err) {
        console.error(err);
      }
    },
  });
}

function doRemove(member: MemberItem) {
  const isSelf = member.userId === userStore.profile?.id;
  uni.showModal({
    title: isSelf ? '退出家庭' : '移出成员',
    content: isSelf
      ? '退出后将看不到这个家庭的菜谱和活动，可以凭邀请码重新加入。'
      : `确认把 ${member.nickname} 移出家庭吗？`,
    confirmColor: '#D95C52',
    success: async (res) => {
      if (!res.confirm) return;
      try {
        await removeMember(familyStore.currentId, member.memberId);
        uni.showToast({ title: isSelf ? '已退出' : '已移出', icon: 'success' });
        if (isSelf) {
          const has = await familyStore.ensure();
          if (!has) uni.reLaunch({ url: '/pages/auth/setup' });
        } else {
          await familyStore.loadMembers();
        }
      } catch (err) {
        console.error(err);
      }
    },
  });
}
</script>

<style lang="scss" scoped>
.members {
  padding-top: 20rpx;
}

.list {
  background: $c-card;
  border-radius: $r-md;
  padding: 0 28rpx;
  box-shadow: $shadow-card;
}

.row {
  display: flex;
  align-items: center;
  padding: 26rpx 0;
  border-bottom: 1rpx solid $c-line;

  &:last-child {
    border-bottom: none;
  }

  &--hover {
    background: #fdfaf7;
  }
}

.row-body {
  flex: 1;
  min-width: 0;
  padding: 0 20rpx;
  display: flex;
  flex-direction: column;
}

.name-row {
  display: flex;
  align-items: center;
}

.name {
  font-size: 29rpx;
  font-weight: 600;
  color: $c-text;
}

.me {
  margin-left: 10rpx;
  padding: 2rpx 10rpx;
  border-radius: $r-pill;
  background: $c-primary-soft;
  color: $c-primary;
  font-size: 18rpx;
}

.joined {
  margin-top: 6rpx;
  font-size: 21rpx;
  color: $c-text-sub;
}

.state {
  padding-top: 40rpx;
}

.tip {
  margin-top: 32rpx;
  padding: 0 8rpx;
  display: flex;
  flex-direction: column;
  gap: 10rpx;
}

.tip-title {
  font-size: 23rpx;
  font-weight: 600;
  color: $c-text-sub;
}

.tip-line {
  font-size: 21rpx;
  color: $c-text-light;
  line-height: 1.6;
}
</style>
