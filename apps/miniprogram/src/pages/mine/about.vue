<template>
  <view class="page about">
    <view class="logo">
      <text class="logo-emoji">🍲</text>
      <text class="logo-name">点菜清单</text>
      <text class="logo-version">v1.1.0</text>
    </view>

    <view class="card">
      <text class="block-title">这是什么</text>
      <text class="paragraph">
        点菜清单是一个内置菜谱与结构化点菜记录工具。你可以浏览固定菜谱、选择菜品和份数，
        并查看历史点菜记录。没有自定义文本、图片上传、公开内容或多人协作功能。
      </text>
    </view>

    <view class="card">
      <text class="block-title">我们处理什么信息</text>
      <text class="paragraph">
        · 微信登录标识（openid）：仅用于识别你的个人账号。
      </text>
      <text class="paragraph">
        · 点菜记录：包括用餐类型、日期、时间和所选菜品份数，用于生成个人历史记录。
      </text>
      <text class="paragraph">
        · 本工具不提供昵称、头像、自由文本或图片编辑功能。
      </text>
    </view>

    <view class="card">
      <text class="block-title">数据如何使用</text>
      <text class="paragraph">
        记录仅保存在你的个人空间中，仅你本人可以查看。数据不会公开给其他用户，
        也不会用于广告、画像或提供给任何第三方。
      </text>
    </view>

    <view class="card">
      <text class="block-title">你的权利</text>
      <text class="paragraph">
        你可以删除自己的点菜记录。如需彻底删除账号及数据，可通过下方联系方式告知我们。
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
      <text>只记录选择，不生成内容</text>
    </view>
  </view>
</template>

<script setup lang="ts">
const CONTACT_EMAIL = 'tqz1913252656@163.com';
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