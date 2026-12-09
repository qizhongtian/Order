<template>
  <view class="page cats">
    <view v-if="loading" class="state">
      <AppLoading />
    </view>

    <template v-else>
      <view class="card list">
        <view
          v-for="(cat, index) in categories"
          :key="cat.id"
          class="row"
          :class="{ 'row--last': index === categories.length - 1 }"
        >
          <text class="row-icon">{{ cat.icon || '🍽️' }}</text>
          <view class="row-body">
            <text class="row-name">{{ cat.name }}</text>
            <text class="row-meta">{{ cat.dishCount }} 道菜{{ cat.isDefault ? ' · 默认分类' : '' }}</text>
          </view>
          <view class="row-actions">
            <view class="icon-btn" hover-class="icon-btn--hover" @tap="move(index, -1)">
              <text>↑</text>
            </view>
            <view class="icon-btn" hover-class="icon-btn--hover" @tap="move(index, 1)">
              <text>↓</text>
            </view>
            <view class="icon-btn" hover-class="icon-btn--hover" @tap="edit(cat)">
              <text>✎</text>
            </view>
            <view class="icon-btn" hover-class="icon-btn--hover" @tap="remove(cat)">
              <text>✕</text>
            </view>
          </view>
        </view>
      </view>

      <view class="btn btn--soft add" hover-class="btn--hover" @tap="openAdd">
        <text>＋ 新增分类</text>
      </view>

      <text class="hint">
        分类用于给菜谱归类，删除分类前需要先移走该分类下的菜品。默认分类不能删除，但可以改名。
      </text>
    </template>

    <AppSheet v-model="sheetVisible" :title="editingId ? '编辑分类' : '新增分类'">
      <view class="sheet-form">
        <view class="form-item">
          <text class="form-label">名称</text>
          <input
            v-model="sheetForm.name"
            class="form-input"
            placeholder="例如：家常热菜"
            placeholder-class="form-placeholder"
            maxlength="10"
          />
        </view>
        <view class="form-item">
          <text class="form-label">图标</text>
          <input
            v-model="sheetForm.icon"
            class="form-input"
            placeholder="一个 emoji，例如 🍳"
            placeholder-class="form-placeholder"
            maxlength="4"
          />
        </view>
      </view>
      <template #footer>
        <view class="sheet-actions">
          <view class="btn btn--ghost flex1" hover-class="btn--hover" @tap="sheetVisible = false">
            <text>取消</text>
          </view>
          <view
            class="btn btn--primary flex1"
            :class="{ 'btn--disabled': !sheetForm.name.trim() || saving }"
            hover-class="btn--hover"
            @tap="submitSheet"
          >
            <text>{{ saving ? '保存中…' : '保存' }}</text>
          </view>
        </view>
      </template>
    </AppSheet>
  </view>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import {
  createCategory,
  deleteCategory,
  listCategories,
  sortCategories,
  updateCategory,
} from '@/api/dish';
import { useFamilyStore } from '@/stores/family';
import type { Category } from '@/types';

const familyStore = useFamilyStore();

const categories = ref<Category[]>([]);
const loading = ref(true);
const sheetVisible = ref(false);
const editingId = ref('');
const saving = ref(false);
const sheetForm = reactive({ name: '', icon: '' });

onLoad(async () => {
  await familyStore.ensure();
  await load();
});

async function load() {
  loading.value = true;
  try {
    categories.value = await listCategories(familyStore.currentId);
  } finally {
    loading.value = false;
  }
}

function openAdd() {
  editingId.value = '';
  sheetForm.name = '';
  sheetForm.icon = '';
  sheetVisible.value = true;
}

function edit(cat: Category) {
  editingId.value = cat.id;
  sheetForm.name = cat.name;
  sheetForm.icon = cat.icon || '';
  sheetVisible.value = true;
}

async function submitSheet() {
  if (!sheetForm.name.trim() || saving.value) return;
  saving.value = true;
  try {
    if (editingId.value) {
      await updateCategory(editingId.value, {
        name: sheetForm.name.trim(),
        icon: sheetForm.icon || undefined,
      });
    } else {
      await createCategory(familyStore.currentId, {
        name: sheetForm.name.trim(),
        icon: sheetForm.icon || undefined,
      });
    }
    sheetVisible.value = false;
    await load();
  } catch (err) {
    console.error(err);
  } finally {
    saving.value = false;
  }
}

function remove(cat: Category) {
  uni.showModal({
    title: '删除分类',
    content: `确定删除「${cat.name}」吗？`,
    confirmColor: '#D95C52',
    success: async (res) => {
      if (!res.confirm) return;
      try {
        await deleteCategory(cat.id);
        await load();
      } catch (err) {
        console.error(err);
      }
    },
  });
}

async function move(index: number, delta: number) {
  const target = index + delta;
  if (target < 0 || target >= categories.value.length) return;
  const list = [...categories.value];
  const [item] = list.splice(index, 1);
  list.splice(target, 0, item);
  categories.value = list;

  try {
    await sortCategories(
      familyStore.currentId,
      list.map((c) => c.id),
    );
  } catch (err) {
    console.error(err);
  }
}
</script>

<style lang="scss" scoped>
.cats {
  padding-top: 24rpx;
}

.state {
  padding-top: 40rpx;
}

.list {
  padding: 0 28rpx;
}

.row {
  display: flex;
  align-items: center;
  padding: 26rpx 0;
  border-bottom: 1rpx solid $c-line;

  &--last {
    border-bottom: none;
  }
}

.row-icon {
  font-size: 36rpx;
  width: 56rpx;
}

.row-body {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.row-name {
  font-size: 28rpx;
  color: $c-text;
  font-weight: 500;
}

.row-meta {
  margin-top: 6rpx;
  font-size: 21rpx;
  color: $c-text-sub;
}

.row-actions {
  display: flex;
  gap: 12rpx;
}

.icon-btn {
  width: 52rpx;
  height: 52rpx;
  border-radius: 50%;
  background: #f7f2ec;
  color: $c-text-sub;
  font-size: 24rpx;
  display: flex;
  align-items: center;
  justify-content: center;

  &--hover {
    opacity: 0.7;
  }
}

.add {
  margin-top: 24rpx;
}

.hint {
  display: block;
  margin-top: 20rpx;
  padding: 0 8rpx;
  font-size: 21rpx;
  color: $c-text-light;
  line-height: 1.7;
}

.sheet-form {
  padding-bottom: 12rpx;
}

.sheet-actions {
  display: flex;
  gap: 20rpx;
}

.flex1 {
  flex: 1;
}

.btn--disabled {
  opacity: 0.45;
  box-shadow: none;
}
</style>
