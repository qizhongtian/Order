import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const BASE = (process.env.PUBLIC_BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
const img = (n: number) => `${BASE}/static/seed/dish-${n}.png`;

const CATEGORIES = [
  { name: '家常热菜', icon: '🍳', color: '#F27A45' },
  { name: '凉菜', icon: '🥗', color: '#4D9B72' },
  { name: '汤羹', icon: '🍲', color: '#E5A13A' },
  { name: '主食', icon: '🍚', color: '#C9A227' },
  { name: '早餐', icon: '🥣', color: '#D9885B' },
  { name: '甜品', icon: '🍮', color: '#D95C52' },
  { name: '饮品', icon: '🥤', color: '#5B9BD5' },
  { name: '其他', icon: '🍽️', color: '#8C8179' },
];

const DISHES = [
  {
    name: '番茄炒蛋',
    category: '家常热菜',
    dishType: 'MEAT',
    spicyLevel: 'NONE',
    cookingMinutes: 15,
    suitablePeople: 2,
    description: '酸甜下饭的国民家常菜，配米饭最好。',
    ingredients: [
      { name: '番茄', quantity: '2', unit: '个' },
      { name: '鸡蛋', quantity: '3', unit: '个' },
      { name: '小葱', quantity: '1', unit: '根' },
    ],
    steps: ['鸡蛋打散加少许盐，热锅滑炒至凝固盛出。', '番茄切块下锅炒出汁，加少许糖。', '倒回鸡蛋翻炒均匀，撒葱花出锅。'],
  },
  {
    name: '红烧排骨',
    category: '家常热菜',
    dishType: 'MEAT',
    spicyLevel: 'NONE',
    cookingMinutes: 60,
    suitablePeople: 3,
    description: '软糯脱骨，浓油赤酱。',
    ingredients: [
      { name: '猪肋排', quantity: '600', unit: 'g' },
      { name: '冰糖', quantity: '20', unit: 'g' },
      { name: '生抽', quantity: '2', unit: '勺' },
    ],
    steps: ['排骨冷水下锅焯水去血沫。', '冰糖小火炒糖色，下排骨上色。', '加生抽、姜片和热水，小火焖 40 分钟收汁。'],
  },
  {
    name: '清蒸鲈鱼',
    category: '家常热菜',
    dishType: 'MEAT',
    spicyLevel: 'NONE',
    cookingMinutes: 25,
    suitablePeople: 3,
    description: '鲜嫩清甜，老人小孩都爱吃。',
    ingredients: [
      { name: '鲈鱼', quantity: '1', unit: '条' },
      { name: '蒸鱼豉油', quantity: '3', unit: '勺' },
      { name: '姜', quantity: '1', unit: '块' },
    ],
    steps: ['鱼身划刀，抹盐和料酒腌 10 分钟。', '水开后大火蒸 8 分钟。', '淋豉油，浇热油，撒葱丝。'],
  },
  {
    name: '手撕包菜',
    category: '家常热菜',
    dishType: 'VEGETABLE',
    spicyLevel: 'MILD',
    cookingMinutes: 10,
    suitablePeople: 2,
    description: '干香微辣，脆爽下饭。',
    ingredients: [
      { name: '包菜', quantity: '半', unit: '个' },
      { name: '干辣椒', quantity: '4', unit: '个' },
      { name: '蒜', quantity: '3', unit: '瓣' },
    ],
    steps: ['包菜手撕成片洗净沥干。', '热油爆香蒜和干辣椒。', '大火快炒包菜，加盐和少许醋出锅。'],
  },
  {
    name: '凉拌黄瓜',
    category: '凉菜',
    dishType: 'VEGETABLE',
    spicyLevel: 'MILD',
    cookingMinutes: 8,
    suitablePeople: 2,
    description: '清爽解腻，三分钟上桌。',
    ingredients: [
      { name: '黄瓜', quantity: '2', unit: '根' },
      { name: '蒜', quantity: '3', unit: '瓣' },
      { name: '香醋', quantity: '2', unit: '勺' },
    ],
    steps: ['黄瓜拍碎切段。', '加蒜末、盐、醋、香油拌匀。', '冷藏 10 分钟更爽口。'],
  },
  {
    name: '玉米排骨汤',
    category: '汤羹',
    dishType: 'SOUP',
    spicyLevel: 'NONE',
    cookingMinutes: 70,
    suitablePeople: 4,
    description: '清甜滋补，全家都适合。',
    ingredients: [
      { name: '排骨', quantity: '500', unit: 'g' },
      { name: '甜玉米', quantity: '2', unit: '根' },
      { name: '胡萝卜', quantity: '1', unit: '根' },
    ],
    steps: ['排骨焯水后洗净。', '加玉米、胡萝卜和姜片，小火炖 1 小时。', '出锅前加盐调味。'],
  },
  {
    name: '番茄鸡蛋面',
    category: '主食',
    dishType: 'STAPLE',
    spicyLevel: 'NONE',
    cookingMinutes: 15,
    suitablePeople: 1,
    description: '一个人吃饭的温柔选择。',
    ingredients: [
      { name: '面条', quantity: '150', unit: 'g' },
      { name: '番茄', quantity: '1', unit: '个' },
      { name: '鸡蛋', quantity: '1', unit: '个' },
    ],
    steps: ['番茄炒软加水煮开。', '下面条煮熟。', '打入蛋花，加盐和葱花。'],
  },
  {
    name: '葱油拌面',
    category: '主食',
    dishType: 'STAPLE',
    spicyLevel: 'NONE',
    cookingMinutes: 12,
    suitablePeople: 1,
    description: '葱香浓郁，五分钟搞定。',
    ingredients: [
      { name: '面条', quantity: '150', unit: 'g' },
      { name: '小葱', quantity: '1', unit: '把' },
      { name: '生抽', quantity: '2', unit: '勺' },
    ],
    steps: ['小葱切段小火炸至焦香。', '加生抽和糖调成葱油汁。', '面条煮熟拌入葱油。'],
  },
  {
    name: '南瓜小米粥',
    category: '早餐',
    dishType: 'STAPLE',
    spicyLevel: 'NONE',
    cookingMinutes: 30,
    suitablePeople: 3,
    description: '暖胃养人，适合早晨。',
    ingredients: [
      { name: '小米', quantity: '80', unit: 'g' },
      { name: '南瓜', quantity: '200', unit: 'g' },
    ],
    steps: ['小米淘洗后浸泡 10 分钟。', '南瓜切小块同煮 25 分钟。', '搅拌至浓稠即可。'],
  },
  {
    name: '红豆双皮奶',
    category: '甜品',
    dishType: 'DESSERT',
    spicyLevel: 'NONE',
    cookingMinutes: 40,
    suitablePeople: 3,
    description: '奶香细腻，孩子最爱。',
    ingredients: [
      { name: '牛奶', quantity: '400', unit: 'ml' },
      { name: '蛋清', quantity: '2', unit: '个' },
      { name: '蜜红豆', quantity: '50', unit: 'g' },
    ],
    steps: ['牛奶加热后放凉结奶皮。', '蛋清加糖打散，与牛奶混合过筛。', '蒸 12 分钟，铺上蜜红豆。'],
  },
];

async function main() {
  console.log('清理旧数据...');
  await prisma.auditLog.deleteMany();
  await prisma.mealDishSnapshot.deleteMany();
  await prisma.mealSelection.deleteMany();
  await prisma.mealParticipant.deleteMany();
  await prisma.mealDish.deleteMany();
  await prisma.meal.deleteMany();
  await prisma.dishIngredient.deleteMany();
  await prisma.dishStep.deleteMany();
  await prisma.dishImage.deleteMany();
  await prisma.dish.deleteMany();
  await prisma.dishCategory.deleteMany();
  await prisma.familyInvite.deleteMany();
  await prisma.familyMember.deleteMany();
  await prisma.family.deleteMany();
  await prisma.user.deleteMany();

  console.log('创建演示用户...');
  const [papa, mama, kid] = await Promise.all([
    prisma.user.create({
      data: { openid: 'dev_demo1', nickname: '爸爸', avatarUrl: null },
    }),
    prisma.user.create({
      data: { openid: 'dev_demo2', nickname: '妈妈', avatarUrl: null },
    }),
    prisma.user.create({
      data: { openid: 'dev_demo3', nickname: '小雨', avatarUrl: null },
    }),
  ]);

  console.log('创建家庭与分类...');
  const family = await prisma.family.create({
    data: {
      name: '温暖小家',
      announcement: '今天也要好好吃饭呀',
      ownerUserId: papa.id,
      members: {
        create: [
          { userId: papa.id, role: 'OWNER' },
          { userId: mama.id, role: 'MEMBER' },
          { userId: kid.id, role: 'MEMBER' },
        ],
      },
      categories: {
        create: CATEGORIES.map((c, i) => ({
          name: c.name,
          icon: c.icon,
          color: c.color,
          sortOrder: i,
          isDefault: true,
        })),
      },
    },
    include: { categories: true },
  });

  const categoryMap = new Map(family.categories.map((c) => [c.name, c.id]));

  console.log('创建菜品...');
  const dishes: { id: string; name: string }[] = [];
  for (let i = 0; i < DISHES.length; i += 1) {
    const item = DISHES[i];
    const dish = await prisma.dish.create({
      data: {
        familyId: family.id,
        categoryId: categoryMap.get(item.category)!,
        name: item.name,
        coverImage: img(i + 1),
        description: item.description,
        dishType: item.dishType,
        difficulty: item.cookingMinutes > 40 ? 'MEDIUM' : 'EASY',
        cookingMinutes: item.cookingMinutes,
        suitablePeople: item.suitablePeople,
        spicyLevel: item.spicyLevel,
        createdBy: papa.id,
        images: { create: [{ familyId: family.id, imageUrl: img(i + 1), sortOrder: 0 }] },
        ingredients: {
          create: item.ingredients.map((ing, index) => ({
            name: ing.name,
            quantity: ing.quantity,
            unit: ing.unit,
            sortOrder: index,
          })),
        },
        steps: {
          create: item.steps.map((step, index) => ({
            stepNo: index + 1,
            description: step,
          })),
        },
      },
    });
    dishes.push({ id: dish.id, name: dish.name });
  }

  const now = Date.now();
  const day = 24 * 3600 * 1000;
  const dateOnly = (d: Date) => new Date(d.toISOString().slice(0, 10) + 'T00:00:00.000Z');

  console.log('创建进行中的点菜活动...');
  const openMeal = await prisma.meal.create({
    data: {
      familyId: family.id,
      title: '周日晚餐',
      mealType: 'DINNER',
      mealDate: dateOnly(new Date(now + 4 * day)),
      mealTime: '18:30',
      location: '家里餐桌',
      // 演示数据保持「点菜中」三天，避免种子跑完几小时后就变成已截止
      deadlineAt: new Date(now + 3 * day),
      description: '天气转凉，想吃点热乎的',
      status: 'OPEN',
      maxPerDish: 20,
      showOthers: true,
      createdBy: papa.id,
      participants: {
        create: [
          { userId: papa.id, familyId: family.id },
          { userId: mama.id, familyId: family.id },
          { userId: kid.id, familyId: family.id },
        ],
      },
      mealDishes: {
        create: dishes.slice(0, 6).map((d, index) => ({
          familyId: family.id,
          dishId: d.id,
          sortOrder: index,
        })),
      },
    },
  });

  await prisma.mealSelection.createMany({
    data: [
      { mealId: openMeal.id, familyId: family.id, userId: mama.id, dishId: dishes[0].id, quantity: 1, note: '少放糖', createdBy: mama.id },
      { mealId: openMeal.id, familyId: family.id, userId: mama.id, dishId: dishes[5].id, quantity: 1, createdBy: mama.id },
      { mealId: openMeal.id, familyId: family.id, userId: kid.id, dishId: dishes[1].id, quantity: 2, note: '多加汤汁', createdBy: kid.id },
      { mealId: openMeal.id, familyId: family.id, userId: papa.id, dishId: dishes[3].id, quantity: 1, createdBy: papa.id },
    ],
  });

  console.log('创建历史已确认菜单...');
  const confirmedMeal = await prisma.meal.create({
    data: {
      familyId: family.id,
      title: '上周家庭聚餐',
      mealType: 'PARTY',
      mealDate: dateOnly(new Date(now - 4 * day)),
      mealTime: '12:00',
      location: '家里',
      deadlineAt: new Date(now - 5 * day),
      status: 'CONFIRMED',
      createdBy: papa.id,
      confirmedBy: papa.id,
      confirmedAt: new Date(now - 4 * day),
      participants: {
        create: [
          { userId: papa.id, familyId: family.id },
          { userId: mama.id, familyId: family.id },
          { userId: kid.id, familyId: family.id },
        ],
      },
      snapshots: {
        create: [
          { dishId: dishes[1].id, dishName: dishes[1].name, coverImage: img(2), categoryName: '家常热菜', finalQuantity: 2, noteSummary: '炖久一点' },
          { dishId: dishes[4].id, dishName: dishes[4].name, coverImage: img(5), categoryName: '凉菜', finalQuantity: 1 },
          { dishId: dishes[5].id, dishName: dishes[5].name, coverImage: img(6), categoryName: '汤羹', finalQuantity: 1 },
        ],
      },
    },
  });

  await prisma.mealSelection.createMany({
    data: [
      { mealId: confirmedMeal.id, familyId: family.id, userId: mama.id, dishId: dishes[1].id, quantity: 1, note: '炖久一点', createdBy: mama.id },
      { mealId: confirmedMeal.id, familyId: family.id, userId: papa.id, dishId: dishes[1].id, quantity: 1, createdBy: papa.id },
      { mealId: confirmedMeal.id, familyId: family.id, userId: kid.id, dishId: dishes[4].id, quantity: 1, createdBy: kid.id },
      { mealId: confirmedMeal.id, familyId: family.id, userId: mama.id, dishId: dishes[5].id, quantity: 1, createdBy: mama.id },
    ],
  });

  console.log('创建历史已完成菜单...');
  const completedMeal = await prisma.meal.create({
    data: {
      familyId: family.id,
      title: '周末家常饭',
      mealType: 'DINNER',
      mealDate: dateOnly(new Date(now - 9 * day)),
      mealTime: '18:00',
      status: 'COMPLETED',
      createdBy: mama.id,
      confirmedBy: mama.id,
      confirmedAt: new Date(now - 9 * day),
      completedAt: new Date(now - 9 * day + 2 * 3600 * 1000),
      participants: {
        create: [
          { userId: papa.id, familyId: family.id },
          { userId: mama.id, familyId: family.id },
          { userId: kid.id, familyId: family.id },
        ],
      },
      snapshots: {
        create: [
          { dishId: dishes[0].id, dishName: dishes[0].name, coverImage: img(1), categoryName: '家常热菜', finalQuantity: 1 },
          { dishId: dishes[6].id, dishName: dishes[6].name, coverImage: img(7), categoryName: '主食', finalQuantity: 2 },
        ],
      },
    },
  });

  await prisma.mealSelection.createMany({
    data: [
      { mealId: completedMeal.id, familyId: family.id, userId: kid.id, dishId: dishes[0].id, quantity: 1, createdBy: kid.id },
      { mealId: completedMeal.id, familyId: family.id, userId: papa.id, dishId: dishes[6].id, quantity: 1, createdBy: papa.id },
      { mealId: completedMeal.id, familyId: family.id, userId: mama.id, dishId: dishes[6].id, quantity: 1, createdBy: mama.id },
    ],
  });

  console.log('\n✅ 演示数据完成');
  console.log(`家庭：${family.name}（${family.id}）`);
  console.log('演示账号（本地调试登录）：dev_demo1 爸爸 / dev_demo2 妈妈 / dev_demo3 小雨');
  console.log(`进行中活动：${openMeal.title}（${openMeal.id}）`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
