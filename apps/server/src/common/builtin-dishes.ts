export interface BuiltinDish {
  name: string;
  categoryName: string;
  image: string;
  description: string;
  dishType: string;
  spicyLevel: string;
  cookingMinutes: number;
  suitablePeople: number;
  ingredients: { name: string; quantity?: string; unit?: string }[];
  steps: string[];
}

/** 个人版固定内置菜谱，客户端只能浏览和选择，不能新增或编辑。 */
export const BUILTIN_DISHES: BuiltinDish[] = [
  {
    name: '番茄炒蛋',
    categoryName: '家常热菜',
    image: 'dish-1.png',
    description: '酸甜下饭的家常菜。',
    dishType: 'MEAT',
    spicyLevel: 'NONE',
    cookingMinutes: 15,
    suitablePeople: 2,
    ingredients: [
      { name: '番茄', quantity: '2', unit: '个' },
      { name: '鸡蛋', quantity: '3', unit: '个' },
      { name: '小葱', quantity: '1', unit: '根' },
    ],
    steps: ['鸡蛋炒至凝固盛出。', '番茄炒出汁后倒回鸡蛋。', '翻炒均匀，撒葱花出锅。'],
  },
  {
    name: '红烧排骨',
    categoryName: '家常热菜',
    image: 'dish-2.png',
    description: '软糯入味的经典热菜。',
    dishType: 'MEAT',
    spicyLevel: 'NONE',
    cookingMinutes: 60,
    suitablePeople: 3,
    ingredients: [
      { name: '猪肋排', quantity: '600', unit: 'g' },
      { name: '冰糖', quantity: '20', unit: 'g' },
      { name: '生抽', quantity: '2', unit: '勺' },
    ],
    steps: ['排骨焯水去血沫。', '炒糖色后下排骨上色。', '加调料和热水焖煮收汁。'],
  },
  {
    name: '清蒸鲈鱼',
    categoryName: '家常热菜',
    image: 'dish-3.png',
    description: '鲜嫩清甜的蒸菜。',
    dishType: 'MEAT',
    spicyLevel: 'NONE',
    cookingMinutes: 25,
    suitablePeople: 3,
    ingredients: [
      { name: '鲈鱼', quantity: '1', unit: '条' },
      { name: '蒸鱼豉油', quantity: '3', unit: '勺' },
      { name: '姜', quantity: '1', unit: '块' },
    ],
    steps: ['鱼身划刀并腌制。', '水开后大火蒸熟。', '淋豉油、热油和葱丝。'],
  },
  {
    name: '手撕包菜',
    categoryName: '家常热菜',
    image: 'dish-4.png',
    description: '脆爽微辣的快手菜。',
    dishType: 'VEGETABLE',
    spicyLevel: 'MILD',
    cookingMinutes: 10,
    suitablePeople: 2,
    ingredients: [
      { name: '包菜', quantity: '半', unit: '个' },
      { name: '干辣椒', quantity: '4', unit: '个' },
      { name: '蒜', quantity: '3', unit: '瓣' },
    ],
    steps: ['包菜手撕成片。', '热油爆香蒜和干辣椒。', '大火快炒后调味出锅。'],
  },
  {
    name: '凉拌黄瓜',
    categoryName: '凉菜',
    image: 'dish-5.png',
    description: '清爽解腻的凉菜。',
    dishType: 'VEGETABLE',
    spicyLevel: 'MILD',
    cookingMinutes: 8,
    suitablePeople: 2,
    ingredients: [
      { name: '黄瓜', quantity: '2', unit: '根' },
      { name: '蒜', quantity: '3', unit: '瓣' },
      { name: '香醋', quantity: '2', unit: '勺' },
    ],
    steps: ['黄瓜拍碎切段。', '加入调味料拌匀。', '冷藏十分钟后食用。'],
  },
  {
    name: '玉米排骨汤',
    categoryName: '汤羹',
    image: 'dish-6.png',
    description: '清甜温和的家常汤。',
    dishType: 'SOUP',
    spicyLevel: 'NONE',
    cookingMinutes: 70,
    suitablePeople: 4,
    ingredients: [
      { name: '排骨', quantity: '500', unit: 'g' },
      { name: '甜玉米', quantity: '2', unit: '根' },
      { name: '胡萝卜', quantity: '1', unit: '根' },
    ],
    steps: ['排骨焯水后洗净。', '加入玉米和胡萝卜小火炖煮。', '出锅前加盐调味。'],
  },
  {
    name: '番茄鸡蛋面',
    categoryName: '主食',
    image: 'dish-7.png',
    description: '简单温暖的一碗面。',
    dishType: 'STAPLE',
    spicyLevel: 'NONE',
    cookingMinutes: 15,
    suitablePeople: 1,
    ingredients: [
      { name: '面条', quantity: '150', unit: 'g' },
      { name: '番茄', quantity: '1', unit: '个' },
      { name: '鸡蛋', quantity: '1', unit: '个' },
    ],
    steps: ['番茄炒软后加水煮开。', '下面条煮熟。', '打入蛋花并调味。'],
  },
  {
    name: '葱油拌面',
    categoryName: '主食',
    image: 'dish-8.png',
    description: '葱香浓郁的快手主食。',
    dishType: 'STAPLE',
    spicyLevel: 'NONE',
    cookingMinutes: 12,
    suitablePeople: 1,
    ingredients: [
      { name: '面条', quantity: '150', unit: 'g' },
      { name: '小葱', quantity: '1', unit: '把' },
      { name: '生抽', quantity: '2', unit: '勺' },
    ],
    steps: ['小葱炸至焦香。', '加入生抽调成葱油汁。', '面条煮熟后拌入葱油。'],
  },
  {
    name: '南瓜小米粥',
    categoryName: '早餐',
    image: 'dish-9.png',
    description: '暖胃的早餐粥。',
    dishType: 'STAPLE',
    spicyLevel: 'NONE',
    cookingMinutes: 30,
    suitablePeople: 3,
    ingredients: [
      { name: '小米', quantity: '80', unit: 'g' },
      { name: '南瓜', quantity: '200', unit: 'g' },
    ],
    steps: ['小米淘洗后浸泡。', '南瓜切块同煮。', '搅拌至浓稠即可。'],
  },
  {
    name: '红豆双皮奶',
    categoryName: '甜品',
    image: 'dish-10.png',
    description: '奶香细腻的固定甜品。',
    dishType: 'DESSERT',
    spicyLevel: 'NONE',
    cookingMinutes: 40,
    suitablePeople: 3,
    ingredients: [
      { name: '牛奶', quantity: '400', unit: 'ml' },
      { name: '蛋清', quantity: '2', unit: '个' },
      { name: '蜜红豆', quantity: '50', unit: 'g' },
    ],
    steps: ['牛奶加热后放凉。', '蛋清与牛奶混合过筛。', '蒸熟后铺上蜜红豆。'],
  },
];