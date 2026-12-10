<script setup lang="ts">
import { onLaunch } from '@dcloudio/uni-app';
import { API_MODE, CLOUD_RUN } from '@/config';

onLaunch(() => {
  // 云托管模式需要先初始化 cloud，callContainer 才能使用
  if (API_MODE === 'cloudrun') {
    const cloud = (uni as any).cloud;
    if (cloud && cloud.init && CLOUD_RUN.env) {
      cloud.init({ env: CLOUD_RUN.env, traceUser: true });
    }
  }
  // 静默登录放在首页 onLoad 中执行，保证页面已就绪再跳转
});
</script>

<style lang="scss">
page {
  background: $c-bg;
  color: $c-text;
  font-size: 28rpx;
  font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Helvetica Neue', Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
}

view,
text,
input,
textarea,
button,
scroll-view {
  box-sizing: border-box;
}

.page {
  min-height: 100vh;
  padding: 0 $gap-page;
}

.page--tab {
  padding-bottom: 60rpx;
}

.card {
  background: $c-card;
  border-radius: $r-md;
  padding: 28rpx;
  box-shadow: $shadow-card;
}

.section {
  margin-top: $gap-block;
}

.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20rpx;
}

.section-title {
  font-size: 32rpx;
  font-weight: 700;
  color: $c-text;
}

.section-more {
  font-size: 24rpx;
  color: $c-text-sub;
}

.section-actions {
  display: flex;
  align-items: center;
  gap: 28rpx;
}

.btn {
  height: 92rpx;
  border-radius: $r-md;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 30rpx;
  font-weight: 600;
  transition: opacity 0.15s;

  &--primary {
    background: $c-primary;
    color: #fff;
    box-shadow: $shadow-float;
  }

  &--soft {
    background: $c-primary-soft;
    color: $c-primary;
  }

  &--ghost {
    background: #f7f2ec;
    color: $c-text;
  }

  &--danger {
    background: $c-danger-soft;
    color: $c-danger;
  }

  &--hover {
    opacity: 0.86;
  }

  &--sm {
    height: 68rpx;
    font-size: 26rpx;
    padding: 0 28rpx;
    border-radius: $r-pill;
  }
}

.row {
  display: flex;
  align-items: center;
}

.row-between {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.ellipsis {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.muted {
  color: $c-text-sub;
}

.safe-bottom {
  height: calc(env(safe-area-inset-bottom) + 24rpx);
}

/* 表单 */
.form-card {
  background: $c-card;
  border-radius: $r-md;
  padding: 0 28rpx;
  box-shadow: $shadow-card;
}

.form-item {
  padding: 26rpx 0;
  border-bottom: 1rpx solid $c-line;
  display: flex;
  align-items: center;

  &:last-child {
    border-bottom: none;
  }
}

.form-label {
  width: 180rpx;
  font-size: 28rpx;
  color: $c-text;
  flex-shrink: 0;
}

.form-label--required::after {
  content: '*';
  color: $c-danger;
  margin-left: 4rpx;
}

.form-input {
  flex: 1;
  font-size: 28rpx;
  color: $c-text;
  text-align: right;
}

.form-value {
  flex: 1;
  font-size: 28rpx;
  color: $c-text;
  text-align: right;
}

.form-placeholder {
  color: $c-text-light;
}

.form-arrow {
  margin-left: 12rpx;
  color: $c-text-light;
  font-size: 24rpx;
}

/* 选择胶囊 */
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
}

.chip {
  padding: 12rpx 28rpx;
  border-radius: $r-pill;
  background: #f7f2ec;
  color: $c-text-sub;
  font-size: 26rpx;

  &--active {
    background: $c-primary;
    color: #fff;
    font-weight: 600;
  }
}

/* 底部固定操作栏 */
.footer-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(255, 255, 255, 0.96);
  padding: 16rpx $gap-page calc(env(safe-area-inset-bottom) + 16rpx);
  box-shadow: 0 -8rpx 24rpx rgba(45, 41, 38, 0.05);
  display: flex;
  align-items: center;
  gap: 20rpx;
  z-index: 50;
}

.footer-placeholder {
  height: calc(env(safe-area-inset-bottom) + 140rpx);
}
</style>
