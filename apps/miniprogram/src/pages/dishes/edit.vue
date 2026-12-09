<template>
  <view class="page edit">
    <view class="cover-box" @tap="chooseCover">
      <image v-if="form.coverImage" class="cover-img" :src="form.coverImage" mode="aspectFill" />
      <view v-else class="cover-empty">
        <text class="cover-icon">📷</text>
        <text class="cover-text">添加封面图</text>
      </view>
      <view v-if="form.coverImage" class="cover-change"><text>更换</text></view>
    </view>

    <view class="form-card">
      <view class="form-item">
        <text class="form-label form-label--required">菜名</text>
        <input
          v-model="form.name"
          class="form-input"
          placeholder="例如：红烧排骨"
          placeholder-class="form-placeholder"
          maxlength="20"
        />
      </view>

      <view class="form-item">
        <text class="form-label form-label--required">分类</text>
        <picker
          mode="selector"
          :range="categoryNames"
          :value="categoryIndex"
          @change="onCategoryChange"
        >
          <view class="picker">
            <text class="form-value" :class="{ 'form-placeholder': !form.categoryId }">
              {{ form.categoryId ? categoryNames[categoryIndex] : '请选择' }}
            </text>
            <text class="form-arrow">›</text>
          </view>
        </picker>
      </view>

      <view class="form-item">
        <text class="form-label">类型</text>
        <view class="chips chips--right">
          <view
            v-for="item in dishTypeOptions"
            :key="item.value"
            class="chip chip--sm"
            :class="{ 'chip--active': form.dishType === item.value }"
            @tap="form.dishType = item.value"
          >
            {{ item.label }}
          </view>
        </view>
      </view>

      <view class="form-item">
        <text class="form-label">辣度</text>
        <view class="chips chips--right">
          <view
            v-for="item in spicyOptions"
            :key="item.value"
            class="chip chip--sm"
            :class="{ 'chip--active': form.spicyLevel === item.value }"
            @tap="form.spicyLevel = item.value"
          >
            {{ item.label }}
          </view>
        </view>
      </view>

      <view class="form-item">
        <text class="form-label">难度</text>
        <view class="chips chips--right">
          <view
            v-for="item in difficultyOptions"
            :key="item.value"
            class="chip chip--sm"
            :class="{ 'chip--active': form.difficulty === item.value }"
            @tap="form.difficulty = item.value"
          >
            {{ item.label }}
          </view>
        </view>
      </view>

      <view class="form-item">
        <text class="form-label">制作时间</text>
        <input
          v-model="form.cookingMinutes"
          class="form-input"
          type="number"
          placeholder="20"
          placeholder-class="form-placeholder"
        />
        <text class="unit">分钟</text>
      </view>

      <view class="form-item">
        <text class="form-label">适合人数</text>
        <input
          v-model="form.suitablePeople"
          class="form-input"
          type="number"
          placeholder="2"
          placeholder-class="form-placeholder"
        />
        <text class="unit">人</text>
      </view>
    </view>

    <view class="section">
      <view class="section-head">
        <text class="section-title">简介</text>
      </view>
      <view class="form-card">
        <textarea
          v-model="form.description"
          class="textarea"
          placeholder="一句话描述这道菜，例如：软糯脱骨，浓油赤酱"
          placeholder-class="form-placeholder"
          maxlength="200"
        />
      </view>
    </view>

    <view class="section">
      <view class="section-head">
        <text class="section-title">食材清单</text>
        <text class="add" @tap="addIngredient">＋ 添加</text>
      </view>
      <view class="form-card">
        <view v-if="!form.ingredients.length" class="empty-line">
          <text>还没有食材，点击右上角添加</text>
        </view>
        <view
          v-for="(item, index) in form.ingredients"
          :key="index"
          class="ing-row"
        >
          <input
            v-model="item.name"
            class="ing-name"
            placeholder="食材"
            placeholder-class="form-placeholder"
            maxlength="20"
          />
          <input
            v-model="item.quantity"
            class="ing-qty"
            placeholder="用量"
            placeholder-class="form-placeholder"
            maxlength="10"
          />
          <input
            v-model="item.unit"
            class="ing-unit"
            placeholder="单位"
            placeholder-class="form-placeholder"
            maxlength="6"
          />
          <text class="row-del" @tap="removeIngredient(index)">✕</text>
        </view>
      </view>
    </view>

    <view class="section">
      <view class="section-head">
        <text class="section-title">做法步骤</text>
        <text class="add" @tap="addStep">＋ 添加</text>
      </view>
      <view class="form-card">
        <view v-if="!form.steps.length" class="empty-line">
          <text>还没有步骤，点击右上角添加</text>
        </view>
        <view v-for="(item, index) in form.steps" :key="index" class="step-row">
          <text class="step-index">{{ index + 1 }}</text>
          <textarea
            v-model="item.description"
            class="step-input"
            placeholder="这一步怎么做"
            placeholder-class="form-placeholder"
            maxlength="200"
            auto-height
          />
          <text class="row-del" @tap="removeStep(index)">✕</text>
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
        :class="{ 'btn--disabled': !canSave || saving }"
        hover-class="btn--hover"
        @tap="save"
      >
        <text>{{ saving ? '保存中…' : '保存' }}</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import { createDish, getDish, listCategories, updateDish, uploadImage } from '@/api/dish';
import { useFamilyStore } from '@/stores/family';
import type { Category } from '@/types';
import { DIFFICULTY_TEXT, DISH_TYPE_TEXT, SPICY_TEXT } from '@/utils/format';

const familyStore = useFamilyStore();

const dishTypeOptions = Object.entries(DISH_TYPE_TEXT).map(([value, label]) => ({ value, label }));
const spicyOptions = Object.entries(SPICY_TEXT).map(([value, label]) => ({ value, label }));
const difficultyOptions = Object.entries(DIFFICULTY_TEXT).map(([value, label]) => ({
  value,
  label,
}));

const categories = ref<Category[]>([]);
const dishId = ref('');
const saving = ref(false);
const uploading = ref(false);

const form = reactive({
  name: '',
  categoryId: '',
  coverImage: '',
  description: '',
  dishType: 'MEAT',
  spicyLevel: 'NONE',
  difficulty: 'EASY',
  cookingMinutes: '20',
  suitablePeople: '2',
  ingredients: [] as { name: string; quantity: string; unit: string }[],
  steps: [] as { description: string }[],
});

const categoryNames = computed(() => categories.value.map((c) => c.name));
const categoryIndex = computed(() => {
  const idx = categories.value.findIndex((c) => c.id === form.categoryId);
  return idx >= 0 ? idx : 0;
});
const canSave = computed(() => !!form.name.trim() && !!form.categoryId);

onLoad(async (options) => {
  dishId.value = (options?.id as string) || '';
  if (dishId.value) {
    uni.setNavigationBarTitle({ title: '编辑菜品' });
  } else {
    uni.setNavigationBarTitle({ title: '添加菜品' });
  }

  await familyStore.ensure();
  categories.value = await listCategories(familyStore.currentId);
  if (!form.categoryId && categories.value.length) {
    form.categoryId = categories.value[0].id;
  }

  if (dishId.value) {
    await loadDish();
  }
});

async function loadDish() {
  const dish = await getDish(dishId.value);
  form.name = dish.name;
  form.categoryId = dish.categoryId || '';
  form.coverImage = dish.coverImage || '';
  form.description = dish.description || '';
  form.dishType = dish.dishType;
  form.spicyLevel = dish.spicyLevel;
  form.difficulty = dish.difficulty || 'EASY';
  form.cookingMinutes = String(dish.cookingMinutes);
  form.suitablePeople = String(dish.suitablePeople || 2);
  form.ingredients = dish.ingredients.map((i) => ({
    name: i.name,
    quantity: i.quantity || '',
    unit: i.unit || '',
  }));
  form.steps = dish.steps.map((s) => ({ description: s.description }));
}

function onCategoryChange(e: any) {
  const idx = Number(e.detail.value);
  const cat = categories.value[idx];
  if (cat) form.categoryId = cat.id;
}

function addIngredient() {
  form.ingredients.push({ name: '', quantity: '', unit: '' });
}

function removeIngredient(index: number) {
  form.ingredients.splice(index, 1);
}

function addStep() {
  form.steps.push({ description: '' });
}

function removeStep(index: number) {
  form.steps.splice(index, 1);
}

async function chooseCover() {
  if (uploading.value) return;
  uni.chooseImage({
    count: 1,
    sizeType: ['compressed'],
    sourceType: ['album', 'camera'],
    success: async (res) => {
      const path = (res.tempFilePaths as string[])[0];
      if (!path) return;
      uploading.value = true;
      uni.showLoading({ title: '上传中', mask: true });
      try {
        const result = await uploadImage(path);
        form.coverImage = result.url;
      } catch (err: any) {
        uni.showToast({ title: err?.message || '上传失败', icon: 'none' });
      } finally {
        uploading.value = false;
        uni.hideLoading();
      }
    },
  });
}

async function save() {
  if (!canSave.value || saving.value) return;
  saving.value = true;
  try {
    const payload = {
      name: form.name.trim(),
      categoryId: form.categoryId,
      coverImage: form.coverImage || undefined,
      images: form.coverImage ? [form.coverImage] : [],
      description: form.description.trim() || undefined,
      dishType: form.dishType,
      spicyLevel: form.spicyLevel,
      difficulty: form.difficulty,
      cookingMinutes: Number(form.cookingMinutes) || 20,
      suitablePeople: Number(form.suitablePeople) || 2,
      ingredients: form.ingredients
        .filter((i) => i.name.trim())
        .map((i) => ({
          name: i.name.trim(),
          quantity: i.quantity.trim() || undefined,
          unit: i.unit.trim() || undefined,
        })),
      steps: form.steps
        .filter((s) => s.description.trim())
        .map((s) => ({ description: s.description.trim() })),
    };

    if (dishId.value) {
      await updateDish(dishId.value, payload);
    } else {
      await createDish(familyStore.currentId, payload);
    }
    uni.showToast({ title: '已保存', icon: 'success' });
    setTimeout(() => uni.navigateBack(), 600);
  } catch (err) {
    console.error(err);
  } finally {
    saving.value = false;
  }
}

function goBack() {
  uni.navigateBack();
}
</script>

<style lang="scss" scoped>
.edit {
  padding-top: 24rpx;
}

.cover-box {
  position: relative;
  width: 100%;
  height: 340rpx;
  border-radius: $r-lg;
  overflow: hidden;
  background: #fff;
  box-shadow: $shadow-card;
}

.cover-img {
  width: 100%;
  height: 100%;
}

.cover-empty {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: #faf6f1;
}

.cover-icon {
  font-size: 56rpx;
}

.cover-text {
  margin-top: 12rpx;
  font-size: 24rpx;
  color: $c-text-sub;
}

.cover-change {
  position: absolute;
  right: 20rpx;
  bottom: 20rpx;
  padding: 8rpx 24rpx;
  border-radius: $r-pill;
  background: rgba(45, 41, 38, 0.55);
  color: #fff;
  font-size: 22rpx;
}

.form-card {
  margin-top: 24rpx;
}

.chips--right {
  flex: 1;
  justify-content: flex-end;
}

.chip--sm {
  padding: 8rpx 22rpx;
  font-size: 24rpx;
}

.picker {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: flex-end;
}

.unit {
  margin-left: 12rpx;
  font-size: 26rpx;
  color: $c-text-sub;
}

.textarea {
  width: 100%;
  min-height: 140rpx;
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

.ing-row {
  display: flex;
  align-items: center;
  padding: 20rpx 0;
  border-bottom: 1rpx solid $c-line;

  &:last-child {
    border-bottom: none;
  }
}

.ing-name {
  flex: 2;
  font-size: 27rpx;
  color: $c-text;
}

.ing-qty {
  flex: 1;
  font-size: 27rpx;
  color: $c-text;
  text-align: center;
}

.ing-unit {
  flex: 1;
  font-size: 27rpx;
  color: $c-text;
  text-align: center;
}

.row-del {
  padding: 0 8rpx 0 16rpx;
  font-size: 24rpx;
  color: $c-text-light;
}

.step-row {
  display: flex;
  align-items: flex-start;
  padding: 22rpx 0;
  border-bottom: 1rpx solid $c-line;

  &:last-child {
    border-bottom: none;
  }
}

.step-index {
  width: 44rpx;
  height: 44rpx;
  border-radius: 50%;
  background: $c-primary-soft;
  color: $c-primary;
  font-size: 22rpx;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 16rpx;
  flex-shrink: 0;
}

.step-input {
  flex: 1;
  font-size: 27rpx;
  color: $c-text;
  line-height: 1.6;
  min-height: 44rpx;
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
