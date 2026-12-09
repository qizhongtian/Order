<template>
  <view class="page create">
    <view class="form-card">
      <view class="form-item">
        <text class="form-label form-label--required">活动标题</text>
        <input
          v-model="form.title"
          class="form-input"
          placeholder="例如：周日晚餐"
          placeholder-class="form-placeholder"
          maxlength="30"
        />
      </view>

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

      <view class="form-item">
        <text class="form-label">用餐地点</text>
        <input
          v-model="form.location"
          class="form-input"
          placeholder="例如：家里餐桌（选填）"
          placeholder-class="form-placeholder"
          maxlength="30"
        />
      </view>

      <view class="form-item">
        <text class="form-label">每道菜上限</text>
        <input
          v-model="form.maxPerDish"
          class="form-input"
          type="number"
          placeholder="20"
          placeholder-class="form-placeholder"
        />
        <text class="unit">份</text>
      </view>

      <view class="form-item">
        <text class="form-label">展示他人选择</text>
        <view class="switch-wrap">
          <switch
            :checked="form.showOthers"
            color="#F27A45"
            style="transform: scale(0.8)"
            @change="onShowOthersChange"
          />
        </view>
      </view>
    </view>

    <view class="section">
      <view class="section-head">
        <text class="section-title">备注</text>
      </view>
      <view class="form-card">
        <textarea
          v-model="form.description"
          class="textarea"
          placeholder="想说的话，例如：天气转凉，想吃点热乎的"
          placeholder-class="form-placeholder"
          maxlength="200"
        />
      </view>
    </view>

    <view class="section">
      <view class="section-head">
        <text class="section-title">候选菜品</text>
        <text class="add" @tap="pickDishes">
          {{ pickedDishes.length ? '重新选择' : '去选择' }}
        </text>
      </view>
      <view class="form-card">
        <view v-if="!pickedDishes.length" class="empty-line">
          <text>不选也可以，默认全家菜谱都可点</text>
        </view>
        <view v-else class="picked">
          <view v-for="dish in pickedDishes" :key="dish.id" class="picked-chip">
            <text>{{ dish.name }}</text>
            <text class="picked-del" @tap="removePicked(dish.id)">✕</text>
          </view>
        </view>
      </view>
    </view>

    <view class="footer-placeholder" />

    <view class="footer-bar">
      <view class="btn btn--ghost flex1" hover-class="btn--hover" @tap="goBack">
        <text>取消</text>
      </view>
      <view
        class="btn btn--primary flex2"
        :class="{ 'btn--disabled': !form.title.trim() || submitting }"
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

const PICK_KEY = 'fm_picked_dishes';

const familyStore = useFamilyStore();

const mealTypeOptions = Object.entries(MEAL_TYPE_TEXT).map(([value, label]) => ({ value, label }));

function pad(n: number) {
  return String(n).padStart(2, '0');
}

function dateStr(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const tomorrow = new Date(Date.now() + 24 * 3600 * 1000);
const today = new Date();

const form = reactive({
  title: '',
  mealType: 'DINNER',
  mealDate: dateStr(tomorrow),
  mealTime: '18:30',
  deadlineDate: dateStr(today),
  deadlineTime: '21:00',
  location: '',
  description: '',
  maxPerDish: '20',
  showOthers: true,
});

const pickedDishes = ref<{ id: string; name: string }[]>([]);
const submitting = ref(false);

onShow(async () => {
  await familyStore.ensure();
  const raw = uni.getStorageSync(PICK_KEY);
  if (Array.isArray(raw)) {
    pickedDishes.value = raw;
    uni.removeStorageSync(PICK_KEY);
  }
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
function onShowOthersChange(e: any) {
  form.showOthers = e.detail.value;
}

function pickDishes() {
  uni.setStorageSync(
    'fm_pick_context',
    JSON.stringify({ mode: 'pick', selected: pickedDishes.value.map((d) => d.id) }),
  );
  uni.navigateTo({ url: '/pages/meals/select' });
}

function removePicked(id: string) {
  pickedDishes.value = pickedDishes.value.filter((d) => d.id !== id);
}

async function submit() {
  if (!form.title.trim() || submitting.value) return;

  const deadline = new Date(`${form.deadlineDate}T${form.deadlineTime}:00`);
  if (deadline.getTime() < Date.now()) {
    uni.showToast({ title: '截止时间不能早于现在', icon: 'none' });
    return;
  }

  submitting.value = true;
  try {
    const meal = await createMeal(familyStore.currentId, {
      title: form.title.trim(),
      mealType: form.mealType,
      mealDate: form.mealDate,
      mealTime: form.mealTime,
      location: form.location.trim() || undefined,
      deadlineAt: deadline.toISOString(),
      description: form.description.trim() || undefined,
      maxPerDish: Number(form.maxPerDish) || 20,
      showOthers: form.showOthers,
      dishIds: pickedDishes.value.map((d) => d.id),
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

.chips--right {
  flex: 1;
  justify-content: flex-end;
}

.chip--sm {
  padding: 8rpx 20rpx;
  font-size: 24rpx;
}

.picker {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: flex-end;

  &--inline {
    flex: none;
  }
}

.unit {
  margin-left: 12rpx;
  font-size: 26rpx;
  color: $c-text-sub;
}

.switch-wrap {
  flex: 1;
  display: flex;
  justify-content: flex-end;
}

.textarea {
  width: 100%;
  min-height: 130rpx;
  padding: 24rpx 0;
  font-size: 28rpx;
  color: $c-text;
  line-height: 1.7;
}

.empty-line {
  padding: 32rpx 0;
  font-size: 24rpx;
  color: $c-text-light;
  text-align: center;
}

.picked {
  display: flex;
  flex-wrap: wrap;
  gap: 14rpx;
  padding: 24rpx 0;
}

.picked-chip {
  display: flex;
  align-items: center;
  padding: 10rpx 20rpx;
  border-radius: $r-pill;
  background: $c-primary-soft;
  color: $c-primary;
  font-size: 24rpx;
}

.picked-del {
  margin-left: 10rpx;
  font-size: 20rpx;
  opacity: 0.7;
}

.add {
  font-size: 24rpx;
  color: $c-primary;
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
