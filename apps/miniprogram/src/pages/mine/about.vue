<template>
  <view class="page about">
    <view class="logo">
      <text class="logo-emoji">🍲</text>
      <text class="logo-name">今天吃什么</text>
      <text class="logo-version">v1.0.0</text>
    </view>

    <view class="card">
      <text class="block-title">这是什么</text>
      <text class="paragraph">
        今天吃什么是一个只在家人之间使用的小工具：一起维护菜谱、发起点菜、看看每个人想吃什么，
        最后生成一份清单。没有支付、没有外卖，只是让「今天吃什么」这件事简单一点。
      </text>
    </view>

    <view class="card">
      <text class="block-title">我们收集什么信息</text>
      <text class="paragraph">
        · 微信登录标识（openid）：仅用于识别你的账号，不会展示给其他成员。
      </text>
      <text class="paragraph">
        · 你填写的昵称、头像、菜品图片：用于家庭内部的展示。
      </text>
      <text class="paragraph">
        · 点菜记录、菜单汇总：用于生成家庭菜单与历史记录。
      </text>
    </view>

    <view class="card">
      <text class="block-title">数据如何使用</text>
      <text class="paragraph">
        所有数据按家庭隔离，只有同一家庭的成员可以访问。我们不会将数据用于广告、
        画像或提供给任何第三方，也不会在家庭之外分享。
      </text>
    </view>

    <view class="card">
      <text class="block-title">你的权利</text>
      <text class="paragraph">
        你可以随时修改昵称头像、退出家庭；家庭创建者可以删除菜品与活动。
        如需彻底删除账号及数据，可通过下方联系方式告知我们。
      </text>
    </view>

    <view class="card">
      <text class="block-title">联系我们</text>
      <text class="paragraph">邮箱：{{ CONTACT_EMAIL }}</text>
      <text class="paragraph">
        如需删除账号及全部数据，请用注册微信登录的账号发送邮件说明，我们在 7 个工作日内处理。
      </text>
    </view>

    <view class="foot">
      <text>用心做饭，好好吃饭</text>
    </view>
  </view>
</template>

<script setup lang="ts">
// ⚠️ 上线前替换为你的真实邮箱（公众平台审核会核对隐私指引里的联系方式）
const CONTACT_EMAIL = 'your-email@example.com';
</script>

<style lang="scss" scoped>
.about {
  padding-top: 40rpx;
  padding-bottom: 40rpx;
}

.logo {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 40rpx;
}

.logo-emoji {
  font-size: 96rpx;
}

.logo-name {
  margin-top: 16rpx;
  font-size: 34rpx;
  font-weight: 700;
  color: $c-text;
}

.logo-version {
  margin-top: 6rpx;
  font-size: 21rpx;
  color: $c-text-light;
}

.card {
  margin-bottom: 20rpx;
}

.block-title {
  display: block;
  font-size: 28rpx;
  font-weight: 700;
  color: $c-text;
  margin-bottom: 14rpx;
}

.paragraph {
  display: block;
  font-size: 25rpx;
  color: $c-text-sub;
  line-height: 1.85;
  margin-bottom: 8rpx;
}

.foot {
  margin-top: 40rpx;
  display: flex;
  justify-content: center;
  font-size: 21rpx;
  color: $c-text-light;
}
</style>
