/* The VicAnn Cafe menu.
   Change a name, price or description here and it updates everywhere on the site.

   price    number, in the currency set in config.js
   temp     'hot', 'iced' or 'food' (used by the menu filters)
   cutout   true when the photo has a transparent background
   options  which choices the customizer shows, from VICANN.optionGroups below

   Prices are drafts, apart from Espresso Supreme, Vanilla Cold Brew and
   Hazelnut Latte, which come from the original site. */

VICANN.menu = [
  {
    id: "signatures",
    title: "Signatures",
    items: [
      {
        id: "didi-good-caramel",
        name: "Didi Good Caramel",
        description: "Iced espresso and milk under golden caramel foam.",
        price: 5.00,
        image: "images/menu/didi-good-caramel.webp",
        cutout: true,
        temp: "iced",
        options: ["size", "milk", "extras", "ice"]
      },
      {
        id: "didi-good-mocha",
        name: "Didi Good Mocha",
        description: "Velvety chocolate, espresso and a whisper of spice.",
        price: 5.50,
        image: "images/menu/didi-good-mocha.webp",
        cutout: true,
        temp: "iced",
        options: ["size", "milk", "extras", "ice"]
      },
      {
        id: "tropical-didi-good",
        name: "Tropical Didi Good",
        description: "Berries, lime and fresh mint over plenty of ice.",
        price: 5.00,
        image: "images/menu/tropical-didi-good.webp",
        cutout: true,
        temp: "iced",
        options: ["size", "ice"]
      }
    ]
  },
  {
    id: "hot-coffee",
    title: "Hot coffee",
    items: [
      {
        id: "espresso-supreme",
        name: "Espresso Supreme",
        description: "Pure intensity and aroma in a single shot.",
        price: 3.50,
        image: "images/menu/espresso-supreme.webp",
        temp: "hot",
        options: ["shots"]
      },
      {
        id: "americano",
        name: "Americano",
        description: "Espresso opened up with hot water. Clean and bold.",
        price: 3.50,
        image: "images/menu/americano.webp",
        temp: "hot",
        options: ["size", "extras"]
      },
      {
        id: "cappuccino",
        name: "Cappuccino",
        description: "Thick, airy foam with a dusting of cocoa.",
        price: 4.00,
        image: "images/menu/cappuccino.webp",
        temp: "hot",
        options: ["size", "milk", "extras"]
      },
      {
        id: "flat-white",
        name: "Flat White",
        description: "A double shot under thin, silky milk.",
        price: 4.00,
        image: "images/menu/flat-white.webp",
        temp: "hot",
        options: ["size", "milk", "extras"]
      },
      {
        id: "caffe-latte",
        name: "Caffè Latte",
        description: "Smooth espresso with plenty of steamed milk.",
        price: 4.25,
        image: "images/menu/caffe-latte.webp",
        temp: "hot",
        options: ["size", "milk", "extras"]
      }
    ]
  },
  {
    id: "iced-coffee",
    title: "Iced coffee",
    items: [
      {
        id: "vanilla-cold-brew",
        name: "Vanilla Cold Brew",
        description: "Chilled smoothness with a hint of sweet vanilla.",
        price: 4.00,
        image: "images/menu/vanilla-cold-brew.webp",
        cutout: true,
        temp: "iced",
        options: ["size", "milk", "extras", "ice"]
      },
      {
        id: "hazelnut-latte",
        name: "Hazelnut Latte",
        description: "Hazelnut and creamy milk, finished with whipped cream.",
        price: 4.50,
        image: "images/menu/hazelnut-latte.webp",
        cutout: true,
        temp: "iced",
        options: ["size", "milk", "extras", "ice"]
      },
      {
        id: "iced-latte",
        name: "Iced Latte",
        description: "Espresso poured slowly over cold milk and ice.",
        price: 4.50,
        image: "images/menu/iced-latte.webp",
        temp: "iced",
        options: ["size", "milk", "extras", "ice"]
      },
      {
        id: "iced-americano",
        name: "Iced Americano",
        description: "Dark, crisp and nothing in the way.",
        price: 3.75,
        image: "images/menu/iced-americano.webp",
        temp: "iced",
        options: ["size", "extras", "ice"]
      },
      {
        id: "affogato",
        name: "Affogato",
        description: "Hot espresso poured over vanilla ice cream.",
        price: 5.00,
        image: "images/menu/affogato.webp",
        temp: "iced",
        options: ["shots"]
      }
    ]
  },
  {
    id: "not-coffee",
    title: "Not coffee",
    items: [
      {
        id: "hot-chocolate",
        name: "Hot Chocolate",
        description: "Rich dark chocolate with a soft cream top.",
        price: 4.25,
        image: "images/menu/hot-chocolate.webp",
        temp: "hot",
        options: ["size", "milk", "extras"]
      },
      {
        id: "chai-latte",
        name: "Chai Latte",
        description: "Black tea, warm milk, star anise and cinnamon.",
        price: 4.25,
        image: "images/menu/chai-latte.webp",
        temp: "hot",
        options: ["size", "milk", "extras"]
      },
      {
        id: "iced-matcha-latte",
        name: "Iced Matcha Latte",
        description: "Whisked green tea layered over cold milk.",
        price: 4.75,
        image: "images/menu/iced-matcha-latte.webp",
        temp: "iced",
        options: ["size", "milk", "extras", "ice"]
      },
      {
        id: "iced-tea-lime",
        name: "Iced Tea with Lime",
        description: "Chilled black tea, fresh lime and mint.",
        price: 3.50,
        image: "images/menu/iced-tea-lime.webp",
        temp: "iced",
        options: ["size", "ice"]
      },
      {
        id: "berry-smoothie",
        name: "Berry Smoothie",
        description: "Raspberries and blueberries blended with yoghurt.",
        price: 5.00,
        image: "images/menu/berry-smoothie.webp",
        temp: "iced",
        options: ["size"]
      }
    ]
  },
  {
    id: "bakery",
    title: "Bakery",
    items: [
      {
        id: "butter-croissant",
        name: "Butter Croissant",
        description: "Crisp outside, soft layers inside.",
        price: 3.00,
        image: "images/menu/butter-croissant.webp",
        temp: "food",
        options: ["warm"]
      },
      {
        id: "cinnamon-roll",
        name: "Cinnamon Roll",
        description: "Warm, sticky and covered in vanilla icing.",
        price: 3.75,
        image: "images/menu/cinnamon-roll.webp",
        temp: "food",
        options: ["warm"]
      },
      {
        id: "blueberry-muffin",
        name: "Blueberry Muffin",
        description: "Packed with berries and dusted with sugar.",
        price: 3.25,
        image: "images/menu/blueberry-muffin.webp",
        temp: "food",
        options: ["warm"]
      },
      {
        id: "banana-bread",
        name: "Banana Bread",
        description: "Moist banana loaf with toasted walnuts.",
        price: 3.25,
        image: "images/menu/banana-bread.webp",
        temp: "food",
        options: ["warm"]
      },
      {
        id: "chocolate-chip-cookies",
        name: "Chocolate Chip Cookies",
        description: "Two chewy cookies with dark chocolate.",
        price: 2.75,
        image: "images/menu/chocolate-chip-cookies.webp",
        temp: "food",
        options: ["warm"]
      },
      {
        id: "vanilla-cheesecake",
        name: "Vanilla Cheesecake",
        description: "Creamy baked cheesecake with fresh berries.",
        price: 4.75,
        image: "images/menu/vanilla-cheesecake.webp",
        temp: "food",
        options: []
      }
    ]
  },
  {
    id: "breakfast",
    title: "Breakfast and bites",
    items: [
      {
        id: "avocado-toast",
        name: "Avocado Toast",
        description: "Smashed avocado and chopped vegetables on sourdough.",
        price: 6.50,
        image: "images/menu/avocado-toast.webp",
        temp: "food",
        options: ["warm"]
      },
      {
        id: "egg-bagel",
        name: "Seeded Egg Bagel",
        description: "Egg, cheese and crisp lettuce in a seeded bagel.",
        price: 6.00,
        image: "images/menu/egg-bagel.webp",
        temp: "food",
        options: ["warm"]
      },
      {
        id: "toasted-cheese-sandwich",
        name: "Cheese and Corn Toastie",
        description: "Melted cheese and sweetcorn in grilled bread.",
        price: 5.50,
        image: "images/menu/toasted-cheese-sandwich.webp",
        temp: "food",
        options: ["warm"]
      },
      {
        id: "walnut-pancakes",
        name: "Walnut Pancakes",
        description: "A fluffy stack with walnuts and warm syrup.",
        price: 6.75,
        image: "images/menu/walnut-pancakes.webp",
        temp: "food",
        options: ["warm"]
      }
    ]
  }
];

/* The choices in the customizer. "add" is added to the price of the item.
   type "one" lets the customer pick one, "many" lets them pick several.
   The first choice in a "one" group is the default. */
VICANN.optionGroups = {
  size: {
    title: "Size", type: "one",
    choices: [
      { id: "small", name: "Small", add: 0 },
      { id: "medium", name: "Medium", add: 0.5 },
      { id: "large", name: "Large", add: 1 }
    ]
  },
  shots: {
    title: "Espresso", type: "one",
    choices: [
      { id: "single", name: "Single shot", add: 0 },
      { id: "double", name: "Double shot", add: 1 }
    ]
  },
  milk: {
    title: "Milk", type: "one",
    choices: [
      { id: "whole", name: "Whole milk", add: 0 },
      { id: "skimmed", name: "Skimmed milk", add: 0 },
      { id: "oat", name: "Oat milk", add: 0.6 },
      { id: "almond", name: "Almond milk", add: 0.6 }
    ]
  },
  ice: {
    title: "Ice", type: "one",
    choices: [
      { id: "regular", name: "Regular ice", add: 0 },
      { id: "less", name: "Less ice", add: 0 },
      { id: "none", name: "No ice", add: 0 }
    ]
  },
  extras: {
    title: "Extras", type: "many",
    choices: [
      { id: "shot", name: "Extra shot", add: 0.75 },
      { id: "vanilla", name: "Vanilla syrup", add: 0.5 },
      { id: "caramel", name: "Caramel syrup", add: 0.5 },
      { id: "cream", name: "Whipped cream", add: 0.5 }
    ]
  },
  warm: {
    title: "Serve it", type: "one",
    choices: [
      { id: "as-is", name: "As it comes", add: 0 },
      { id: "warm", name: "Warmed up", add: 0 }
    ]
  }
};
