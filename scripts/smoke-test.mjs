/**
 * 接口冒烟测试：跑通「登录 → 家庭 → 菜谱 → 发起点菜 → 成员点菜 → 截止 → 确认菜单 → 汇总」闭环，
 * 并校验越权、状态机等负向场景。
 * 用法：先启动服务（node dist/main.js），再执行 node scripts/smoke-test.mjs
 */
const BASE = process.env.API_BASE || 'http://localhost:3000/api/v1';

let pass = 0;
let fail = 0;

function ok(name, extra = '') {
  pass += 1;
  console.log(`  ✅ ${name}${extra ? `  ${extra}` : ''}`);
}

function bad(name, detail) {
  fail += 1;
  console.log(`  ❌ ${name}  ${detail}`);
}

function assert(cond, name, detail = '') {
  if (cond) ok(name, detail);
  else bad(name, detail);
}

async function api(path, { method = 'GET', body, token } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json();
  return { status: res.status, ...json };
}

async function login(devId) {
  const res = await api('/auth/wechat-login', {
    method: 'POST',
    body: { code: 'smoke', devId },
  });
  if (res.code !== 'SUCCESS') throw new Error(`登录失败 ${devId}: ${res.message}`);
  return res.data;
}

async function main() {
  console.log('\n=== 1. 登录 ===');
  const papa = await login('demo1');
  const mama = await login('demo2');
  const kid = await login('demo3');
  const guest = await login('guest' + Date.now().toString(36));
  assert(!!papa.token && !!mama.token, '三个演示账号登录成功');

  console.log('\n=== 2. 家庭 ===');
  const families = await api('/families', { token: papa.token });
  assert(families.code === 'SUCCESS' && families.data.length > 0, '家庭列表');
  const familyId = families.data[0].id;

  const home = await api(`/families/${familyId}/home`, { token: papa.token });
  assert(home.code === 'SUCCESS' && home.data.members.length >= 3, '首页聚合数据');
  assert(home.data.activeMeals.length >= 1, '首页含进行中的活动');

  const guestHome = await api(`/families/${familyId}/home`, { token: guest.token });
  assert(guestHome.status === 403, '非成员访问家庭数据被拒绝', `HTTP ${guestHome.status}`);

  console.log('\n=== 3. 分类与菜谱 ===');
  const cats = await api(`/families/${familyId}/categories`, { token: papa.token });
  assert(cats.code === 'SUCCESS' && cats.data.length >= 8, '默认分类已初始化', `${cats.data.length} 个`);

  const dishes = await api(`/families/${familyId}/dishes?pageSize=100`, { token: mama.token });
  assert(dishes.code === 'SUCCESS' && dishes.data.total >= 10, '菜品列表', `${dishes.data.total} 道`);

  const search = await api(`/families/${familyId}/dishes?keyword=排骨`, { token: mama.token });
  assert(search.data.total >= 1, '菜名搜索');

  const memberCreateDish = await api(`/families/${familyId}/dishes`, {
    method: 'POST',
    token: mama.token,
    body: { name: '测试菜', categoryId: cats.data[0].id },
  });
  assert(memberCreateDish.status === 403, '普通成员不能新增菜品', `HTTP ${memberCreateDish.status}`);

  const newDish = await api(`/families/${familyId}/dishes`, {
    method: 'POST',
    token: papa.token,
    body: {
      name: '冒烟测试菜',
      categoryId: cats.data[0].id,
      dishType: 'VEGETABLE',
      cookingMinutes: 10,
      ingredients: [{ name: '盐', quantity: '2', unit: 'g' }],
      steps: [{ description: '随便炒一下' }],
    },
  });
  assert(newDish.code === 'SUCCESS', '管理员新增菜品');
  const newDishId = newDish.data.id;

  console.log('\n=== 4. 发起点菜 ===');
  const tomorrow = new Date(Date.now() + 24 * 3600 * 1000).toISOString().slice(0, 10);
  const created = await api(`/families/${familyId}/meals`, {
    method: 'POST',
    token: papa.token,
    body: {
      title: '冒烟测试晚餐',
      mealType: 'DINNER',
      mealDate: tomorrow,
      mealTime: '18:30',
      deadlineAt: new Date(Date.now() + 3600 * 1000).toISOString(),
      dishIds: [newDishId, dishes.data.items[0].id],
    },
  });
  assert(created.code === 'SUCCESS' && created.data.status === 'DRAFT', '创建活动为草稿');
  const mealId = created.data.id;

  const publish = await api(`/meals/${mealId}/publish`, { method: 'POST', token: papa.token });
  assert(publish.data.status === 'OPEN', '发布活动');

  console.log('\n=== 5. 成员点菜 ===');
  const put = await api(`/meals/${mealId}/selections`, {
    method: 'PUT',
    token: mama.token,
    body: {
      items: [
        { dishId: newDishId, quantity: 2, note: '少盐' },
        { dishId: dishes.data.items[0].id, quantity: 1 },
      ],
    },
  });
  assert(put.code === 'SUCCESS', '妈妈提交点菜');

  const detailForMama = await api(`/meals/${mealId}`, { token: mama.token });
  assert(detailForMama.data.mySummary.dishCount === 2, '我的点菜统计正确');
  assert(detailForMama.data.canSelect === true, '点菜中可继续选择');

  const overLimit = await api(`/meals/${mealId}/selections`, {
    method: 'PUT',
    token: kid.token,
    body: { items: [{ dishId: newDishId, quantity: 99 }] },
  });
  assert(overLimit.status === 400, '超过每道菜份数上限被拒绝', overLimit.message);

  const notCandidate = await api(`/meals/${mealId}/selections`, {
    method: 'PUT',
    token: kid.token,
    body: { items: [{ dishId: dishes.data.items[5].id, quantity: 1 }] },
  });
  assert(notCandidate.status === 400, '不在候选范围的点菜被拒绝');

  await api(`/meals/${mealId}/selections`, {
    method: 'PUT',
    token: kid.token,
    body: { items: [{ dishId: newDishId, quantity: 1, note: '多放辣椒' }] },
  });

  const guestSelect = await api(`/meals/${mealId}/selections`, {
    method: 'PUT',
    token: guest.token,
    body: { items: [] },
  });
  assert(guestSelect.status === 403, '非成员不能点菜');

  console.log('\n=== 6. 截止与确认 ===');
  const close = await api(`/meals/${mealId}/close`, { method: 'POST', token: papa.token });
  assert(close.data.status === 'CLOSED', '截止点菜');

  const afterClose = await api(`/meals/${mealId}/selections`, {
    method: 'PUT',
    token: mama.token,
    body: { items: [{ dishId: newDishId, quantity: 5 }] },
  });
  assert(afterClose.status === 400, '截止后不能再点菜', afterClose.message);

  const memberConfirm = await api(`/meals/${mealId}/confirm`, {
    method: 'POST',
    token: mama.token,
    body: {},
  });
  assert(memberConfirm.status === 403, '普通成员不能确认菜单');

  const summaryBefore = await api(`/meals/${mealId}/summary`, { token: papa.token });
  assert(summaryBefore.data.dishes.length === 2, '汇总菜品数正确');
  const totalQty = summaryBefore.data.stats.totalQuantity;
  assert(totalQty === 4, '汇总份数正确', `共 ${totalQty} 份`);

  const confirm = await api(`/meals/${mealId}/confirm`, {
    method: 'POST',
    token: papa.token,
    body: { adjustments: [{ dishId: newDishId, finalQuantity: 3 }] },
  });
  assert(confirm.code === 'SUCCESS' && confirm.data.meal.status === 'CONFIRMED', '确认菜单并生成快照');

  const snapshotDish = confirm.data.dishes.find((d) => d.dishId === newDishId);
  assert(snapshotDish && snapshotDish.finalQuantity === 3, '管理员调整份数已生效');

  const snapshots = await api(`/meals/${mealId}/snapshots`, { token: mama.token });
  assert(snapshots.data.items.length === 2, '快照记录已写入');

  const complete = await api(`/meals/${mealId}/complete`, { method: 'POST', token: papa.token });
  assert(complete.data.status === 'COMPLETED', '标记用餐完成');

  console.log('\n=== 7. 邀请与加入 ===');
  const invite = await api(`/families/${familyId}/invites`, { method: 'POST', token: papa.token });
  assert(invite.code === 'SUCCESS' && invite.data.code.length === 8, '生成邀请码', invite.data.code);

  const join = await api('/families/join', {
    method: 'POST',
    token: guest.token,
    body: { code: invite.data.code },
  });
  assert(join.code === 'SUCCESS' && join.data.familyId === familyId, '新用户凭邀请码加入');

  const guestHomeAfter = await api(`/families/${familyId}/home`, { token: guest.token });
  assert(guestHomeAfter.code === 'SUCCESS', '加入后可以访问家庭数据');

  const members = await api(`/families/${familyId}/members`, { token: papa.token });
  const papaMember = members.data.find((m) => m.userId === papa.user.id);
  const memberLeaveOwner = await api(`/families/${familyId}/members/${papaMember.memberId}`, {
    method: 'DELETE',
    token: papa.token,
  });
  assert(memberLeaveOwner.status === 400, '所有者不能直接退出家庭', memberLeaveOwner.message);

  console.log('\n=== 8. 历史与复制 ===');
  const myMeals = await api('/me/meals?type=joined', { token: mama.token });
  assert(myMeals.code === 'SUCCESS' && myMeals.data.total >= 1, '我的点菜记录');

  const copy = await api(`/families/${familyId}/meals/from/${mealId}`, {
    method: 'POST',
    token: papa.token,
  });
  assert(copy.code === 'SUCCESS' && copy.data.status === 'DRAFT', '复制历史菜单');

  // 清理：删除测试菜品与复制出的草稿
  await api(`/meals/${copy.data.id}/cancel`, { method: 'POST', token: papa.token, body: {} });
  await api(`/dishes/${newDishId}`, { method: 'DELETE', token: papa.token });

  console.log(`\n=== 结果：${pass} 通过 / ${fail} 失败 ===\n`);
  process.exit(fail === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error('冒烟测试异常：', err);
  process.exit(1);
});
