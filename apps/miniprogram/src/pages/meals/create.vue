<template>
  <view class="page create">
    <view class="card intro">
      <text class="intro-title">新建点菜记录</text>
      <text class="intro-desc">使用内置菜谱，只记录菜品和份数，不生成自由文本或图片内容。</text>
    </view>

    <view class="form-card">
      <view class="form-item">
        <text class="form-label">用餐类型</text>
        <view class="chips chips--right">
          <view
            v-for="item in mealTypeOptions"
            :key="item.value"
            class="chip chip--sm"
            :class="{ 'chip--active': form.mealType === item.value }"
            @tap="form.mealType = item.value"
          >
            {{ item.label }}
          </view>
        </view>
      </view>

      <view class="form-item">
        <text class="form-label form-label--required">用餐日期</text>
        <picker mode="date" :value="form.mealDate" @change="onDateChange">
          <view class="picker">
            <text class="form-value">{{ form.mealDate }} {{ weekdayText(form.mealDate) }}</text>
            <text class="form-arrow">›</text>
          </view>
        </picker>
      </view>

      <view class="form-item">
        <text class="form-label">用餐时间</text>
        <picker mode="time" :value="form.mealTime" @change="onTimeChange">
          <view class="picker">
            <text class="form-value">{{ form.mealTime }}</text>
            <text class="form-arrow">›</text>
          </view>
        </picker>
      </view>

      <view class="form-item">
        <text class="form-label">点菜截止</text>
        <picker mode="date" :value="form.deadlineDate" @change="onDeadlineDateChange">
          <view class="picker picker--inline">
            <text class="form-value">{{ form.deadlineDate }}</text>
          </view>
        </picker>
        <picker mode="time" :value="form.deadlineTime" @change="onDeadlineTimeChange">
          <view class="picker picker--inline">
            <text class="form-value">{{ form.deadlineTime }}</text>
            <text class="form-arrow">›</text>
          </view>
        </picker>
      </view>
    </view>

    <view class="section">
      <view class="section-head">
        <text class="section-title">记录内容</text>
      </view>
      <view class="form-card info-card">
        <text class="info-title">全部内置菜谱可选</text>
        <text class="info-desc">你只需要选择菜品和份数，记录会自动保存。</text>
      </view>
    </view>

    <view class="footer-placeholder" />

    <view class="footer-bar">
      <view class="btn btn--ghost flex1" hover-class="btn--hover" @tap="goBack">
        <text>取消</text>
      </view>
      <view
        class="btn btn--primary flex2"
        :class="{ 'btn--disabled': submitting }"
        hover-class="btn--hover"
        @tap="submit"
      >
        <text>{{ submitting ? '创建中…' : '创建并发布' }}</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import { createMeal, publishMeal } from '@/api/meal';
import { useFamilyStore } from '@/stores/family';
import { MEAL_TYPE_TEXT, weekdayText } from '@/utils/format';

const familyStore = useFamilyStore();
const mealTypeOptions = Object.entries(MEAL_TYPE_TEXT).map(([value, label]) => ({ value, label }));
const submitting = ref(false);

function pad(n: number) {
  return String(n).padStart(2, '0');
}

function dateStr(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const tomorrow = new Date(Date.now() + 24 * 3600 * 1000);
const today = new Date();

const form = reactive({
  mealType: 'DINNER',
  mealDate: dateStr(tomorrow),
  mealTime: '18:30',
  deadlineDate: dateStr(today),
  deadlineTime: '21:00',
});

onShow(async () => {
  await familyStore.ensure();
});

function onDateChange(e: any) {
  form.mealDate = e.detail.value;
}
function onTimeChange(e: any) {
  form.mealTime = e.detail.value;
}
function onDeadlineDateChange(e: any) {
  form.deadlineDate = e.detail.value;
}
function onDeadlineTimeChange(e: any) {
  form.deadlineTime = e.detail.value;
}


async function submit() {
  if (submitting.value) return;
  const deadline = new Date(`${form.deadlineDate}T${form.deadlineTime}:00`);
  if (deadline.getTime() < Date.now()) {
    uni.showToast({ title: '截止时间不能早于现在', icon: 'none' });
    return;
  }

  submitting.value = true;
  try {
    const meal = await createMeal(familyStore.currentId, {
      mealType: form.mealType,
      mealDate: form.mealDate,
      mealTime: form.mealTime,
      deadlineAt: deadline.toISOString(),
      maxPerDish: 20,
      dishIds: [],
    });
    await publishMeal(meal.id);
    uni.showToast({ title: '已发布', icon: 'success' });
    setTimeout(() => {
      uni.redirectTo({ url: `/pages/meals/detail?id=${meal.id}` });
    }, 500);
  } catch (err) {
    console.error(err);
  } finally {
    submitting.value = false;
  }
}

function goBack() {
  uni.navigateBack();
}
</script>

<style lang="scss" scoped>
.create {
  padding-top: 24rpx;
}

.intro {
  margin-bottom: 20rpx;
}

.intro-title {
  display: block;
  color: $c-text;
  font-size: 32rpx;
  font-weight: 700;
}

.intro-desc {
  display: block;
  margin-top: 10rpx;
  color: $c-text-sub;
  font-size: 23rpx;
  line-height: 1.7;
}

.chips--right {
  flex: 1;
  justify-content: flex-end;
}

.chip--sm {
  padding: 8rpx 20rpx;
  font-size: 24rpx;
}

.info-card {
  display: flex;
  flex-direction: column;
  gap: 8rpx;
}

.info-title {
  color: $c-text;
  font-size: 27rpx;
  font-weight: 600;
}

.info-desc {
  color: $c-text-sub;
  font-size: 22rpx;
}

.flex1 {
  flex: 1;
}

.flex2 {
  flex: 2;
}

.btn--disabled {
  opacity: 0.45;
  box-shadow: none;
}
</style>