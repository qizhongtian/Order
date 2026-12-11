<template>
  <view class="page about">
    <view class="logo">
      <text class="logo-emoji">🍲</text>
      <text class="logo-name">个人菜谱</text>
      <text class="logo-version">v1.0.5</text>
    </view>

    <view class="card">
      <text class="block-title">这是什么</text>
      <text class="paragraph">
        今天吃什么是一个个人菜谱与点菜记录工具：维护自己的菜谱、记录想吃的菜，
        并保存每次点菜结果。没有支付、没有外卖，也没有多人协作或公开内容。
      </text>
    </view>

    <view class="card">
      <text class="block-title">我们收集什么信息</text>
      <text class="paragraph">
        · 微信登录标识（openid）：仅用于识别你的个人账号。
      </text>
      <text class="paragraph">
        · 你填写的昵称、头像、菜品图片：仅用于个人页面展示。
      </text>
      <text class="paragraph">
        · 点菜记录、菜单汇总：用于生成个人菜单与历史记录。
      </text>
    </view>

    <view class="card">
      <text class="block-title">数据如何使用</text>
      <text class="paragraph">
        你的菜谱、菜品图片和点菜记录仅保存在个人空间中，仅你本人可以查看和编辑。
        数据不会公开给其他用户，也不会用于广告、画像或提供给任何第三方。
      </text>
    </view>

    <view class="card">
      <text class="block-title">你的权利</text>
      <text class="paragraph">
        你可以随时修改昵称头像，编辑或删除自己的菜品和点菜记录。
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
      <text>记录每一顿想吃的菜</text>
    </view>
  </view>
</template>

<script setup lang="ts">
// ⚠️ 上线前替换为你的真实邮箱（公众平台审核会核对隐私指引里的联系方式）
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
