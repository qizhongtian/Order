export interface BuiltinMenu {
  name: string;
  description: string;
  mealType: string;
  suitablePeople: number;
  dishNames: string[];
}

export const BUILTIN_MENUS: BuiltinMenu[] = [
  { name: '二人快手晚餐', description: '两荤一素一汤，适合工作日晚餐。', mealType: 'DINNER', suitablePeople: 2, dishNames: ['番茄炒蛋','蒜蓉西兰花','紫菜蛋花汤','蛋炒饭'] },
  { name: '三口之家经典晚餐', description: '清蒸鱼配家常热菜和汤，口味清淡。', mealType: 'DINNER', suitablePeople: 3, dishNames: ['清蒸鲈鱼','香菇油菜','玉米排骨汤','蛋炒饭'] },
  { name: '川味下饭四人餐', description: '麻辣鲜香，适合喜欢重口味的家庭。', mealType: 'DINNER', suitablePeople: 4, dishNames: ['麻婆豆腐','宫保鸡丁','干煸四季豆','紫菜蛋花汤'] },
  { name: '周末热闹家宴', description: '荤素汤搭配，适合周末家庭聚餐。', mealType: 'PARTY', suitablePeople: 4, dishNames: ['红烧肉','清蒸鲈鱼','蒜蓉西兰花','玉米排骨汤','凉拌黄瓜'] },
  { name: '清爽轻食午餐', description: '低负担高蛋白，适合一人午餐。', mealType: 'LUNCH', suitablePeople: 1, dishNames: ['鸡胸蔬菜沙拉','南瓜浓汤','柠檬水'] },
  { name: '早餐元气组合', description: '粥、蛋和豆浆，简单饱腹。', mealType: 'BREAKFAST', suitablePeople: 2, dishNames: ['南瓜小米粥','水煮蛋','豆浆'] },
  { name: '广式家常晚餐', description: '白切鸡、海鲜和靓汤的经典组合。', mealType: 'DINNER', suitablePeople: 4, dishNames: ['白切鸡','白灼虾','蒜蓉粉丝蒸扇贝','玉米排骨汤'] },
  { name: '江浙风味晚餐', description: '浓油赤酱与时令清鲜兼顾。', mealType: 'DINNER', suitablePeople: 4, dishNames: ['东坡肉','龙井虾仁','油焖笋','西湖牛肉羹'] },
  { name: '湘味下饭组合', description: '香辣下饭，适合喜欢湘菜的家庭。', mealType: 'DINNER', suitablePeople: 3, dishNames: ['辣椒炒肉','剁椒蒸芋头','酸豆角肉末','紫菜蛋花汤'] },
  { name: '东北硬菜四人餐', description: '分量足、味道浓，适合多人分享。', mealType: 'DINNER', suitablePeople: 4, dishNames: ['锅包肉','地三鲜','小鸡炖蘑菇','猪肉炖粉条'] },
  { name: '西北风味套餐', description: '手抓羊肉配油泼面和凉菜。', mealType: 'DINNER', suitablePeople: 4, dishNames: ['手抓羊肉','油泼面','凉拌黄瓜'] },
  { name: '夏日凉菜餐', description: '四道凉菜，清爽解腻。', mealType: 'LUNCH', suitablePeople: 3, dishNames: ['凉拌木耳','蒜泥茄子','老醋花生','皮蛋豆腐'] },
  { name: '一人食快手晚餐', description: '面、凉菜和饮品，二十分钟完成。', mealType: 'DINNER', suitablePeople: 1, dishNames: ['番茄鸡蛋面','凉拌黄瓜','柠檬水'] },
  { name: '日式简餐', description: '照烧鸡腿饭配沙拉和饮品。', mealType: 'LUNCH', suitablePeople: 2, dishNames: ['照烧鸡腿饭','牛油果鸡蛋沙拉','柠檬水'] },
  { name: '韩式聚餐', description: '炸鸡、泡菜汤和部队锅，适合分享。', mealType: 'PARTY', suitablePeople: 4, dishNames: ['韩式炸鸡','泡菜汤','部队锅'] },
  { name: '东南亚风味餐', description: '酸辣汤、菠萝炒饭和越南春卷。', mealType: 'DINNER', suitablePeople: 3, dishNames: ['冬阴功汤','泰式菠萝炒饭','越南春卷'] },
  { name: '西式约会晚餐', description: '牛排、浓汤和土豆泥的简单西餐。', mealType: 'DINNER', suitablePeople: 2, dishNames: ['黑椒牛排','奶油蘑菇汤','土豆泥','柠檬水'] },
  { name: '烘焙下午茶', description: '司康、曲奇搭配奶茶。', mealType: 'CUSTOM', suitablePeople: 3, dishNames: ['原味司康','黄油曲奇','珍珠奶茶'] },
  { name: '儿童友好套餐', description: '酸甜鸡翅、番茄炒蛋和蒸蛋，口味温和。', mealType: 'DINNER', suitablePeople: 3, dishNames: ['可乐鸡翅','番茄炒蛋','肉末蒸蛋','蛋炒饭'] },
  { name: '长辈清淡套餐', description: '清蒸鱼、香菇油菜和山药鸡汤。', mealType: 'DINNER', suitablePeople: 3, dishNames: ['清蒸鲈鱼','香菇油菜','山药鸡汤'] },
  { name: '朋友聚会小食', description: '烤串、炸鸡翅、土豆和水果茶。', mealType: 'PARTY', suitablePeople: 5, dishNames: ['新疆羊肉串','炸鸡翅','狼牙土豆','水果茶'] },
  { name: '低卡减脂午餐', description: '藜麦鸡胸、希腊沙拉和柠檬水。', mealType: 'LUNCH', suitablePeople: 1, dishNames: ['藜麦鸡胸碗','希腊沙拉','柠檬水'] },
  { name: '早餐面包组合', description: '吐司、鸡蛋和咖啡。', mealType: 'BREAKFAST', suitablePeople: 1, dishNames: ['牛奶吐司','水煮蛋','拿铁咖啡'] },
  { name: '冬日暖锅组合', description: '麻辣烫、关东煮和热可可。', mealType: 'DINNER', suitablePeople: 3, dishNames: ['麻辣烫','关东煮','热可可'] },
];