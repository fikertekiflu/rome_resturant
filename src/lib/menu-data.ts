// Transcribed from the printed Rome Cafe & Restaurant menu. Prices in Birr.
// Edit anything later from the admin dashboard. Tuple: [english, amharic, price]

export type SeedCategory = { name: string; am: string; items: [string, string, number][] };

const menuData: SeedCategory[] = [
  {
    name: 'Breakfast', am: 'ቁርስ',
    items: [
      ['Scrambled Egg', 'እንቁላል ስክራምብል', 350],
      ['Egg with Meat', 'እንቁላል በስጋ', 410],
      ['Egg Sandwich', 'እንቁላል ሳንድዊች', 330],
      ['Ful', 'ፉል', 240],
      ['Special Ful', 'ስፔሻል ፉል', 450],
      ['Ful with Tuna', 'ፉል በቱና', 450],
      ['Fetira with Honey', 'ፈጢራ በማር', 240],
      ['Fetira with Egg', 'ፈጢራ በእንቁላል', 380],
      ['Fetira with Tuna', 'ፈጢራ በቱና', 450],
      ['Chechebsa with Egg', 'ጨጨብሳ በእንቁላል', 400],
      ['Chechebsa with Honey', 'ጨጨብሳ በማር', 260],
    ],
  },
  {
    name: 'Traditional', am: 'ባህላዊ ምግቦች',
    items: [
      ['Chekina Tibs', 'ቅቅና ጥብስ', 750],
      ['Tibs', 'ጥብስ', 610],
      ['Tibs Firfir', 'ጥብስ ፍርፍር', 550],
      ['Quanta Firfir', 'ቋንጣ ፍርፍር', 600],
      ['Special Firfir', 'ስፔሻል ፍርፍር', 760],
      ['Special Combo', 'ስፔሻል ኮምቦ', 1250],
      ['Fasting Combo', 'የጾም ኮምቦ', 850],
      ['Beyaynet', 'በያይነት', 310],
      ['Shiro', 'ሽሮ', 420],
      ['Dirkosh Firfir', 'ድርቆሽ ፍርፍር', 380],
      ['Fasting Firfir', 'የጾም ፍርፍር', 300],
      ['Dulet', 'ዱለት', 380],
      ['Bozena Shiro', 'ቦዘና ሽሮ', 490],
      ['Suf Firfir', 'ሱፍ ፍርፍር', 295],
      ['Pasta with Vegetable', 'ፓስታ በአትክልት', 450],
      ['Pasta with Tomato Sauce', 'ፓስታ በቲማቲም', 400],
      ['Pasta with Meat Sauce', 'ፓስታ በስጋ', 650],
      ['Rice with Chicken', 'ሩዝ በዶሮ', 700],
      ['Rice with Vegetable', 'ሩዝ በአትክልት', 450],
    ],
  },
  {
    name: 'Burgers & Sandwiches', am: 'በርገር',
    items: [
      ['Rome Special Burger', 'ሮም ስፔሻል በርገር', 780],
      ['Special Chicken Burger', 'ስፔሻል ችክን በርገር', 850],
      ['Chicken Cheese Burger', 'ችክን ቺዝ በርገር', 700],
      ['Cheese Burger', 'ቺዝ በርገር', 650],
      ['Beef Burger', 'ቢፍ በርገር', 550],
      ['Club Sandwich', 'ክለብ ሳንድዊች', 710],
      ['Tuna Sandwich', 'ቱና ሳንድዊች', 650],
      ['Tuna Club Sandwich', 'ቱና ክለብ ሳንድዊች', 680],
      ['Vegetable Sandwich', 'አትክልት ሳንድዊች', 300],
      ['French Fries', 'ችፕስ', 350],
    ],
  },
  {
    name: 'Pizza', am: 'ፒዛ',
    items: [
      ['Special Pizza', 'ስፔሻል ፒዛ', 950],
      ['Chicken Pizza', 'ችክን ፒዛ', 870],
      ['Margarita Pizza', 'ማርጋሪታ ፒዛ', 800],
      ['Beef Pizza', 'ቢፍ ፒዛ', 850],
      ['Tuna Cheese Pizza', 'ቱና ቺዝ ፒዛ', 870],
      ['Tuna Pizza', 'ቱና ፒዛ', 750],
      ['Vegetable Pizza', 'አትክልት ፒዛ', 700],
    ],
  },
  {
    name: 'Wraps', am: 'ራፕ',
    items: [
      ['Rome Special Wrap', 'ሮም ስፔሻል ራፕ', 720],
      ['Chicken Wrap', 'ችክን ራፕ', 660],
      ['Tuna Wrap', 'ቱና ራፕ', 640],
      ['Beef Wrap', 'ቢፍ ራፕ', 520],
      ['Vegetable Wrap', 'አትክልት ራፕ', 380],
      ['Tuna Club', 'ቱና ክለብ', 680],
    ],
  },
  {
    name: 'Noodles', am: 'ኑድል',
    items: [
      ['Chicken Noodle', 'የዶሮ ኑድል', 800],
      ['Chicken Noodle with Salad', 'የዶሮ ኑድል በሰላጣ', 1050],
      ['Beef Noodle', 'የስጋ ኑድል', 750],
      ['Vegetable Noodle', 'የአትክልት ኑድል', 650],
    ],
  },
  {
    name: 'Seafood', am: 'የባህር ምግብ',
    items: [
      ['Fish Goulash', 'አሳ ጉላሽ', 800],
      ['Fish Cutlet', 'አሳ ኮተሌት', 750],
    ],
  },
  {
    name: 'Salads', am: 'ሰላጣ',
    items: [
      ['Normal Salad', 'ኖርማል ሰላጣ', 320],
      ['Special Salad', 'ስፔሻል ሰላጣ', 700],
      ['Chicken Salad', 'የዶሮ ሰላጣ', 580],
    ],
  },
  {
    name: 'Juice', am: 'ጁስ',
    items: [
      ['Special Juice', 'ስፔሻል ጁስ', 330],
      ['Mixed Juice', 'ሚክስድ ጁስ', 295],
      ['Strawberry Juice', 'ስትሮበሪ ጁስ', 310],
      ['Banana Juice', 'ሙዝ ጁስ', 295],
      ['Mango Juice', 'ማንጎ ጁስ', 310],
      ['Avocado Juice', 'አቮካዶ ጁስ', 285],
      ['Papaya Juice', 'ፓፓያ ጁስ', 285],
      ['Fruit Punch', 'ፍሩት ፓንች', 450],
    ],
  },
  {
    name: 'Mojito & Cold', am: 'ሞጂቶ',
    items: [
      ['Strawberry Mojito', 'ስትሮበሪ ሞጂቶ', 250],
      ['Classic Mojito', 'ክላሲክ ሞጂቶ', 250],
      ['Lemon Mojito', 'ሎሚ ሞጂቶ', 250],
      ['Iced Latte', 'አይስ ላቴ', 195],
    ],
  },
  {
    name: 'Hot Drinks', am: 'ትኩስ መጠጦች',
    items: [
      ['Special Tea with Peanut', 'ስፔሻል ሻይ በለውዝ', 180],
      ['Special Tea', 'ስፔሻል ሻይ', 160],
      ['Orange Tea', 'ብርቱካን ሻይ', 105],
      ['Mango Tea', 'ማንጎ ሻይ', 105],
      ['Pineapple Tea', 'አናናስ ሻይ', 105],
      ['Tea', 'ሻይ', 60],
      ['Macchiato', 'ማኪያቶ', 110],
      ['Coffee', 'ቡና', 100],
      ['Kesher with Honey', 'ቀሽር በማር', 105],
      ['Cappuccino', 'ካፑቺኖ', 160],
      ['Milk', 'ወተት', 110],
      ['Tea with Peanut', 'ሻይ በለውዝ', 110],
      ['Kesher Tea', 'ቀሽር ሻይ', 75],
      ['Tea with Lemon', 'ሻይ በሎሚ', 65],
      ['Spris', 'ስፕሪስ', 95],
    ],
  },
  {
    name: 'Soft Drinks & Water', am: 'ለስላሳ መጠጦች',
    items: [
      ['Soft Drink', 'ለስላሳ', 85],
      ['Water 2L', '2 ሊትር ውሃ', 85],
      ['Water 1L', '1 ሊትር ውሃ', 70],
      ['Water ½L', 'ግማሽ ሊትር ውሃ', 60],
      ['Ambo Water', 'አምቦ ውሃ', 80],
    ],
  },
  {
    name: 'Extras', am: 'ተጨማሪ',
    items: [
      ['Mayonnaise', 'ማዮኔዝ', 100],
      ['Cheese', 'ቺዝ', 100],
      ['Full Injera', 'ሙሉ እንጀራ', 40],
      ['Burger Box', 'የበርገር መያዣ', 50],
      ['Pizza Box', 'የፒዛ መያዣ', 70],
    ],
  },
];

export default menuData;
