/* Offers, news, quotes and photos. The offers, news and quotes are samples:
   replace them with real ones, then set the matching "sample" flag to false. */

VICANN.sample = { offers: true, news: true, quotes: true };

/* Drinks in the home page line-up, with the background each one brings. */
VICANN.lineup = [
  { id: "didi-good-caramel", light: "#f1cc95", dark: "#5b3815" },
  { id: "vanilla-cold-brew", light: "#e4cfb6", dark: "#3d2a1b" },
  { id: "tropical-didi-good", light: "#f3c7bb", dark: "#5c2a25" },
  { id: "hazelnut-latte", light: "#ecd0b0", dark: "#4e311d" },
  { id: "didi-good-mocha", light: "#d8b698", dark: "#3f2417" }
];

/* Offers apply themselves in the cart while they are running.
   type "percent"  takes percent off everything in the listed categories
   type "free"     makes one freeItem free once the cart has enough drinks */
VICANN.offers = [
  {
    id: "free-croissant",
    title: "Free croissant mornings",
    text: "Order any two drinks before 10 am and a butter croissant is on us.",
    when: "Monday to Saturday, 7 to 10 am",
    image: "images/menu/butter-croissant.webp",
    link: "menu.html#hot-coffee",
    days: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday"],
    from: "07:00", to: "10:00",
    type: "free", freeItem: "butter-croissant", drinksNeeded: 2
  },
  {
    id: "iced-afternoons",
    title: "Iced afternoons",
    text: "15% off every iced coffee while the sun is at its worst.",
    when: "Monday to Friday, 2 to 5 pm",
    image: "images/menu/iced-americano.webp",
    link: "menu.html#iced-coffee",
    days: ["monday", "tuesday", "wednesday", "thursday", "friday"],
    from: "14:00", to: "17:00",
    type: "percent", percent: 15, categories: ["iced-coffee"]
  },
  {
    id: "signature-saturday",
    title: "Signature Saturday",
    text: "10% off all three Didi Good drinks, all day.",
    when: "Saturday, 7 am to 8 pm",
    image: "images/menu/didi-good-caramel.webp",
    cutout: true,
    link: "menu.html#signatures",
    days: ["saturday"],
    from: "07:00", to: "20:00",
    type: "percent", percent: 10, categories: ["signatures"]
  }
];

VICANN.news = [
  {
    title: "Breakfast now has its own menu",
    text: "Avocado toast, a seeded egg bagel, a cheese and corn toastie and walnut pancakes. Each one goes with a flat white.",
    image: "images/menu/walnut-pancakes.webp",
    link: "menu.html#breakfast", linkText: "See breakfast"
  },
  {
    title: "Plenty to drink without coffee",
    text: "Matcha, chai, hot chocolate, iced tea and a berry smoothie, for the person who came along with the coffee drinker.",
    image: "images/menu/iced-matcha-latte.webp",
    link: "menu.html#not-coffee", linkText: "See the drinks"
  },
  {
    title: "Ask for a table before you come",
    text: "Pick a day, a time and how many of you there are, and tell us if it is a birthday.",
    image: "images/gallery/interior.webp",
    link: "visit.html#book", linkText: "Book a table"
  }
];

VICANN.quotes = [
  { text: "I came in for a quick espresso and stayed for the cinnamon roll.", by: "Sample customer" },
  { text: "The caramel one looks too good to drink. I managed.", by: "Sample customer" },
  { text: "Ordered from my desk, picked it up on the way out. Still hot.", by: "Sample customer" }
];

VICANN.gallery = [
  { src: "images/gallery/latte-pour.webp", alt: "Milk being poured into a latte in a leaf pattern" },
  { src: "images/menu/affogato.webp", alt: "Espresso poured over vanilla ice cream" },
  { src: "images/menu/iced-americano.webp", alt: "Iced coffee seen from above in striped sunlight" },
  { src: "images/menu/cinnamon-roll.webp", alt: "Icing dripping onto a stack of cinnamon rolls" },
  { src: "images/menu/flat-white.webp", alt: "Flat white with a heart drawn in the foam" },
  { src: "images/menu/blueberry-muffin.webp", alt: "Blueberry muffins dusted with sugar" },
  { src: "images/menu/cappuccino.webp", alt: "Cappuccino with a dusting of cocoa" }
];

VICANN.questions = [
  { q: "How do I change a drink?", a: "Tap its photo. You can pick the size, milk and extras, and the price updates as you go." },
  { q: "How do I pay?", a: "At the counter, when you pick up or sit down. The site never asks for card details." },
  { q: "Can I book a table?", a: "Yes. Choose a day and time on the <a href=\"visit.html#book\">Visit page</a>." },
  { q: "Where did my cart go?", a: "It is saved in the browser you used, so it will not appear on another phone or computer." }
];
