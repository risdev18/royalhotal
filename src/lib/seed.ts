import crypto from "node:crypto";
import { getDb } from "./db";
import { hashPassword } from "./auth";

export const DEMO_RESTAURANT_ID = "rest_royal_palghar";
export const DEMO_RESTAURANT_SLUG = "the-royal-family";
export const SECOND_RESTAURANT_ID = "rest_velvet_table";

function uid(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(6).toString("hex")}`;
}

export function generateQrToken(): string {
  return crypto.randomBytes(12).toString("hex");
}

interface SeedItem {
  id: string;
  cat: string;
  name: string;
  nameHi: string;
  nameMr: string;
  desc: string;
  price: number;
  img: string;
  diet: "veg" | "non_veg" | "vegan";
  allergens: string[];
  bestseller?: boolean;
  station?: "kitchen" | "bar" | "dessert";
  variants?: { name: string; delta: number; isDefault?: boolean }[];
  addons?: { name: string; price: number }[];
}

const MENU_CATEGORIES = [
  {
    id: "cat_starters",
    name: "Starters & Chaat",
    nameHi: "स्टार्टर्स और चाट",
    nameMr: "स्टार्टर्स आणि चाट",
    slug: "starters",
    desc: "Crisp royal appetisers and street-inspired delicacies",
    sort: 1,
  },
  {
    id: "cat_tandoor",
    name: "Tandoor & Kebabs",
    nameHi: "तंदूर और कबाब",
    nameMr: "तंदूर आणि कबाब",
    slug: "tandoor",
    desc: "Charcoal-kissed skewers from our clay ovens",
    sort: 2,
  },
  {
    id: "cat_main",
    name: "Royal Main Course",
    nameHi: "शाही मुख्य व्यंजन",
    nameMr: "शाही मुख्य जेवण",
    slug: "main-course",
    desc: "Slow-simmered curries & signature North Indian classics",
    sort: 3,
  },
  {
    id: "cat_biryani",
    name: "Biryani & Rice",
    nameHi: "बिरयानी और चावल",
    nameMr: "बिर्याणी आणि भात",
    slug: "biryani",
    desc: "Saffron-infused dum biryanis sealed in pastry",
    sort: 4,
  },
  {
    id: "cat_breads",
    name: "Artisanal Breads",
    nameHi: "तंदूरी रोटियां",
    nameMr: "तंदूरी पोळ्या",
    slug: "breads",
    desc: "Hand-stretched naans, kulchas & flaky parathas",
    sort: 5,
  },
  {
    id: "cat_chinese",
    name: "Indo-Chinese & Wok",
    nameHi: "इंडो-चाइनीज",
    nameMr: "इंडो-चायनीज",
    slug: "chinese",
    desc: "Fiery wok-tossed favourites & crispy starters",
    sort: 6,
  },
  {
    id: "cat_continental",
    name: "Continental & Pizza",
    nameHi: "कॉन्टिनेंटल और पिज़्ज़ा",
    nameMr: "कॉन्टिनेंटल आणि पिझ्झा",
    slug: "continental",
    desc: "Wood-fired pizzas, creamy pastas & grilled platters",
    sort: 7,
  },
  {
    id: "cat_desserts",
    name: "Royal Desserts",
    nameHi: "शाही मिठाइयाँ",
    nameMr: "शाही गोड पदार्थ",
    slug: "desserts",
    desc: "Warm gulab jamun, sizzling brownies & kulfi",
    sort: 8,
  },
  {
    id: "cat_beverages",
    name: "Lounge & Beverages",
    nameHi: "लाउंज और पेय",
    nameMr: "लाउंज आणि पेये",
    slug: "beverages",
    desc: "Craft mocktails, cold coffees & royal coolers",
    sort: 9,
  },
];

const MENU_ITEMS: SeedItem[] = [
  // Starters (5)
  {
    id: "item_paneer_chilli",
    cat: "cat_starters",
    name: "Royal Paneer Chilli Dry",
    nameHi: "रॉयल पनीर चिली",
    nameMr: "रॉयल पनीर चिली",
    desc: "Wok-tossed cottage cheese with bell peppers, spring onions and house-fermented chilli glaze.",
    price: 310,
    img: "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=800&q=80",
    diet: "veg",
    allergens: ["Dairy", "Soy"],
    bestseller: true,
    addons: [
      { name: "Extra Roasted Cashews", price: 60 },
      { name: "Schezwan Dip", price: 40 },
    ],
  },
  {
    id: "item_chicken_crispy",
    cat: "cat_starters",
    name: "Palghar Signature Chicken Crispy",
    nameHi: "सिग्नेचर चिकन क्रिस्पी",
    nameMr: "सिग्नेचर चिकन क्रिस्पी",
    desc: "Golden fried chicken strips glazed in sweet-spicy garlic reduction and toasted sesame.",
    price: 340,
    img: "https://images.unsplash.com/photo-1562967914-608f82629710?auto=format&fit=crop&w=800&q=80",
    diet: "non_veg",
    allergens: ["Gluten", "Soy", "Sesame"],
    bestseller: true,
    addons: [{ name: "Extra Garlic Dip", price: 40 }],
  },
  {
    id: "item_hara_bhara",
    cat: "cat_starters",
    name: "Hara Bhara Royal Kebab",
    nameHi: "हरा भरा रॉयल कबाब",
    nameMr: "हरा भरा रॉयल कबाब",
    desc: "Spinach, green pea and spiced potato medallions stuffed with paneer and cashews.",
    price: 270,
    img: "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80",
    diet: "veg",
    allergens: ["Nuts", "Dairy"],
  },
  {
    id: "item_chicken_lollipop",
    cat: "cat_starters",
    name: "Drums of Heaven (6 Pcs)",
    nameHi: "ड्रम ऑफ हेवन",
    nameMr: "ड्रम्स ऑफ हेवन",
    desc: "Frenched chicken winglets tossed in smoky Hunan chilli sauce.",
    price: 330,
    img: "https://images.unsplash.com/photo-1527477396000-e27163b481c2?auto=format&fit=crop&w=800&q=80",
    diet: "non_veg",
    allergens: ["Soy"],
  },
  {
    id: "item_dahi_ke_kabab",
    cat: "cat_starters",
    name: "Dahi Ke Sholey",
    nameHi: "दही के शोले",
    nameMr: "दही के शोले",
    desc: "Crisp golden pockets filled with hung curd, cardamom, ginger and fresh coriander.",
    price: 290,
    img: "https://images.unsplash.com/photo-1541014741259-de529411b96a?auto=format&fit=crop&w=800&q=80",
    diet: "veg",
    allergens: ["Dairy", "Gluten"],
  },
  // Tandoor (5)
  {
    id: "item_royal_tandoori_platter",
    cat: "cat_tandoor",
    name: "The Royal Tandoori Platter",
    nameHi: "शाही तंदूरी प्लैटर",
    nameMr: "शाही तंदूरी प्लॅटर",
    desc: "Assortment of chicken tikka, malai kebab, seekh kebab and tandoori prawns served on a sizzler.",
    price: 780,
    img: "/images/signature-feast.jpg",
    diet: "non_veg",
    allergens: ["Dairy", "Shellfish"],
    bestseller: true,
    addons: [{ name: "Extra Mint Chutney & Laccha", price: 45 }],
  },
  {
    id: "item_paneer_tikka",
    cat: "cat_tandoor",
    name: "Ajwaini Paneer Tikka",
    nameHi: "अजवाइनी पनीर टिक्का",
    nameMr: "ओवा पनीर टिक्का",
    desc: "Char-grilled cottage cheese cubes marinated in hung curd, carom seeds and Kashmiri chilli.",
    price: 340,
    img: "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=800&q=80",
    diet: "veg",
    allergens: ["Dairy"],
    bestseller: true,
  },
  {
    id: "item_murgh_malai",
    cat: "cat_tandoor",
    name: "Murgh Malai Kebab",
    nameHi: "मुर्ग मलाई कबाब",
    nameMr: "मुर्ग मलाई कबाब",
    desc: "Melt-in-mouth chicken morsels marinated in cream, cheddar, white pepper and cardamom.",
    price: 370,
    img: "https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?auto=format&fit=crop&w=800&q=80",
    diet: "non_veg",
    allergens: ["Dairy"],
  },
  {
    id: "item_tandoori_chicken",
    cat: "cat_tandoor",
    name: "Classic Tandoori Chicken",
    nameHi: "क्लासिक तंदूरी चिकन",
    nameMr: "क्लासिक तंदूरी चिकन",
    desc: "24-hour marinated bone-in chicken roasted over glowing charcoal.",
    price: 360,
    img: "https://images.unsplash.com/photo-1610057099443-fde8c4d50f91?auto=format&fit=crop&w=800&q=80",
    diet: "non_veg",
    allergens: ["Dairy"],
    variants: [
      { name: "Half (4 Pcs)", delta: 0, isDefault: true },
      { name: "Full (8 Pcs)", delta: 280 },
    ],
  },
  {
    id: "item_veg_seekh",
    cat: "cat_tandoor",
    name: "Subz Nizami Seekh",
    nameHi: "सब्ज़ निज़ामी सीख",
    nameMr: "सब्झ निजामी सीख",
    desc: "Minced seasonal vegetables and paneer skewered with royal spices and mint.",
    price: 300,
    img: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=800&q=80",
    diet: "veg",
    allergens: ["Dairy"],
  },
  // Main Course (6)
  {
    id: "item_butter_chicken",
    cat: "cat_main",
    name: "Old Delhi Butter Chicken",
    nameHi: "बटर चिकन",
    nameMr: "बटर चिकन",
    desc: "Tandoor-roasted chicken tikka simmered in velvety tomato-fenugreek makhani gravy.",
    price: 420,
    img: "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=800&q=80",
    diet: "non_veg",
    allergens: ["Dairy", "Nuts"],
    bestseller: true,
    variants: [
      { name: "Boneless", delta: 0, isDefault: true },
      { name: "With Bone", delta: -30 },
    ],
    addons: [{ name: "Extra Makhani Butter", price: 50 }],
  },
  {
    id: "item_paneer_lababdar",
    cat: "cat_main",
    name: "Royal Paneer Lababdar",
    nameHi: "रॉयल पनीर लबाबदार",
    nameMr: "रॉयल पनीर लबाबदार",
    desc: "Cottage cheese cubes in rich cashew-tomato gravy finished with cream and roasted cumin.",
    price: 350,
    img: "https://images.unsplash.com/photo-1631452180775-7c5d27762988?auto=format&fit=crop&w=800&q=80",
    diet: "veg",
    allergens: ["Dairy", "Nuts"],
    bestseller: true,
  },
  {
    id: "item_dal_makhani",
    cat: "cat_main",
    name: "24-Hour Dal Royal Makhani",
    nameHi: "दाल रॉयल मखनी",
    nameMr: "डाळ रॉयल मखनी",
    desc: "Whole black lentils slow-cooked overnight on charcoal with white butter and cream.",
    price: 310,
    img: "https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=800&q=80",
    diet: "veg",
    allergens: ["Dairy"],
    bestseller: true,
  },
  {
    id: "item_mutton_rogan",
    cat: "cat_main",
    name: "Kashmiri Mutton Rogan Josh",
    nameHi: "मटन रोगन जोश",
    nameMr: "मटण रोगन जोश",
    desc: "Tender slow-braised lamb shanks in aromatic Kashmiri chilli and saffron jus.",
    price: 490,
    img: "https://images.unsplash.com/photo-1545247181-516773cae754?auto=format&fit=crop&w=800&q=80",
    diet: "non_veg",
    allergens: [],
  },
  {
    id: "item_palak_paneer",
    cat: "cat_main",
    name: "Lasooni Palak Paneer",
    nameHi: "लसूनी पालक पनीर",
    nameMr: "लसूनी पालक पनीर",
    desc: "Silky baby spinach puree tempered with golden burnt garlic and soft paneer.",
    price: 330,
    img: "https://images.unsplash.com/photo-1618449840665-9ed506d73a34?auto=format&fit=crop&w=800&q=80",
    diet: "veg",
    allergens: ["Dairy"],
  },
  {
    id: "item_chicken_tikka_masala",
    cat: "cat_main",
    name: "Chef's Special Chicken Tikka Masala",
    nameHi: "चिकन टिक्का मसाला",
    nameMr: "चिकन टिक्का मसाला",
    desc: "Charcoal-grilled chicken simmered in spiced onion-tomato masala with fresh coriander.",
    price: 410,
    img: "https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=800&q=80",
    diet: "non_veg",
    allergens: ["Dairy"],
  },
  // Biryani & Rice (4)
  {
    id: "item_chicken_dum_biryani",
    cat: "cat_biryani",
    name: "Hyderabadi Chicken Dum Biryani",
    nameHi: "चिकन दम बिरयानी",
    nameMr: "चिकन दम बिर्याणी",
    desc: "Aged basmati rice layered with saffron chicken, caramelised onions and mint, served with raita.",
    price: 380,
    img: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80",
    diet: "non_veg",
    allergens: ["Dairy"],
    bestseller: true,
    addons: [{ name: "Extra Burhani Raita", price: 50 }],
  },
  {
    id: "item_mutton_biryani",
    cat: "cat_biryani",
    name: "Royal Nizam Mutton Biryani",
    nameHi: "शाही मटन बिरयानी",
    nameMr: "शाही मटण बिर्याणी",
    desc: "Slow-cooked spiced mutton layered with fragrant kewra and saffron basmati.",
    price: 460,
    img: "https://images.unsplash.com/photo-1633945274405-b6c8069047b0?auto=format&fit=crop&w=800&q=80",
    diet: "non_veg",
    allergens: ["Dairy"],
  },
  {
    id: "item_veg_biryani",
    cat: "cat_biryani",
    name: "Subz Zafrani Dum Biryani",
    nameHi: "सब्ज़ जाफ़रानी बिरयानी",
    nameMr: "सब्झ केशरी बिर्याणी",
    desc: "Garden vegetables, paneer and roasted cashews steamed under dum with saffron rice.",
    price: 310,
    img: "https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=800&q=80",
    diet: "veg",
    allergens: ["Dairy", "Nuts"],
  },
  {
    id: "item_jeera_rice",
    cat: "cat_biryani",
    name: "Ghee Roasted Jeera Rice",
    nameHi: "जीरा राइस",
    nameMr: "जिरा भात",
    desc: "Fluffy basmati rice tempered with cumin seeds and pure cow ghee.",
    price: 190,
    img: "https://images.unsplash.com/photo-1596797038530-2c107229654b?auto=format&fit=crop&w=800&q=80",
    diet: "veg",
    allergens: ["Dairy"],
  },
  // Breads (4)
  {
    id: "item_garlic_naan",
    cat: "cat_breads",
    name: "Roasted Garlic & Butter Naan",
    nameHi: "गार्लिक बटर नान",
    nameMr: "लसूण बटर नान",
    desc: "Blistered clay-oven flatbread brushed with minced garlic, coriander and cultured butter.",
    price: 95,
    img: "https://images.unsplash.com/photo-1626074353765-517a681e40be?auto=format&fit=crop&w=800&q=80",
    diet: "veg",
    allergens: ["Gluten", "Dairy"],
    bestseller: true,
  },
  {
    id: "item_cheese_naan",
    cat: "cat_breads",
    name: "Chilli Cheese Stuffed Naan",
    nameHi: "चीज़ नान",
    nameMr: "चीज नान",
    desc: "Warm tandoori naan stuffed with melted mozzarella, cheddar and green chillies.",
    price: 140,
    img: "https://images.unsplash.com/photo-1601050690117-94f5f6fa8bd7?auto=format&fit=crop&w=800&q=80",
    diet: "veg",
    allergens: ["Gluten", "Dairy"],
  },
  {
    id: "item_laccha_paratha",
    cat: "cat_breads",
    name: "Flaky Laccha Paratha",
    nameHi: "लच्छा पराठा",
    nameMr: "लच्छा पराठा",
    desc: "Multi-layered whole-wheat spiral bread crisped with ghee.",
    price: 85,
    img: "https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=800&q=80",
    diet: "veg",
    allergens: ["Gluten", "Dairy"],
  },
  {
    id: "item_tandoori_roti",
    cat: "cat_breads",
    name: "Tandoori Butter Roti",
    nameHi: "तंदूरी बटर रोटी",
    nameMr: "तंदूरी बटर रोटी",
    desc: "Crisp whole-wheat tandoori roti finished with butter.",
    price: 55,
    img: "https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=800&q=80",
    diet: "veg",
    allergens: ["Gluten"],
  },
  // Indo-Chinese (4)
  {
    id: "item_hakka_noodles",
    cat: "cat_chinese",
    name: "Burnt Garlic Hakka Noodles",
    nameHi: "हक्का नूडल्स",
    nameMr: "हक्का नूडल्स",
    desc: "High-flame wok-tossed noodles with julienned vegetables and crispy burnt garlic.",
    price: 260,
    img: "https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=800&q=80",
    diet: "vegan",
    allergens: ["Gluten", "Soy"],
    variants: [
      { name: "Veg", delta: 0, isDefault: true },
      { name: "Chicken", delta: 70 },
    ],
  },
  {
    id: "item_schezwan_rice",
    cat: "cat_chinese",
    name: "Triple Schezwan Fried Rice",
    nameHi: "ट्रिपल शेजवान राइस",
    nameMr: "ट्रिपल शेझवान राइस",
    desc: "Spicy Schezwan rice & crispy noodles served with rich Manchurian gravy.",
    price: 310,
    img: "https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=800&q=80",
    diet: "veg",
    allergens: ["Gluten", "Soy"],
    variants: [
      { name: "Veg", delta: 0, isDefault: true },
      { name: "Chicken", delta: 80 },
    ],
  },
  {
    id: "item_veg_manchurian",
    cat: "cat_chinese",
    name: "Crispy Veg Manchurian",
    nameHi: "वेज मंचूरियन",
    nameMr: "व्हेज मंच्युरियन",
    desc: "Vegetable dumplings tossed in dark soy, ginger and coriander sauce.",
    price: 250,
    img: "https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&w=800&q=80",
    diet: "vegan",
    allergens: ["Gluten", "Soy"],
  },
  {
    id: "item_manchow_soup",
    cat: "cat_chinese",
    name: "Royal Manchow Soup",
    nameHi: "रॉयल मनचाऊ सूप",
    nameMr: "रॉयल मनचाऊ सूप",
    desc: "Peppery dark broth with finely diced vegetables and crispy fried noodles.",
    price: 180,
    img: "https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=800&q=80",
    diet: "vegan",
    allergens: ["Gluten", "Soy"],
    variants: [
      { name: "Veg", delta: 0, isDefault: true },
      { name: "Chicken", delta: 40 },
    ],
  },
  // Continental & Pizza (4)
  {
    id: "item_margherita_pizza",
    cat: "cat_continental",
    name: "Artisan Margherita Pizza",
    nameHi: "मार्गरिटा पिज़्ज़ा",
    nameMr: "मार्गारिटा पिझ्झा",
    desc: "San Marzano tomato sauce, fresh buffalo mozzarella, basil leaves and extra-virgin olive oil.",
    price: 360,
    img: "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=800&q=80",
    diet: "veg",
    allergens: ["Gluten", "Dairy"],
    variants: [
      { name: "Small (8\")", delta: -60 },
      { name: "Medium (10\")", delta: 0, isDefault: true },
      { name: "Large (12\")", delta: 120 },
    ],
    addons: [
      { name: "Extra Mozzarella", price: 75 },
      { name: "Kalamata Olives", price: 55 },
      { name: "Roasted Mushrooms", price: 65 },
    ],
  },
  {
    id: "item_tandoori_paneer_pizza",
    cat: "cat_continental",
    name: "Smoked Tandoori Paneer Pizza",
    nameHi: "तंदूरी पनीर पिज़्ज़ा",
    nameMr: "तंदूरी पनीर पिझ्झा",
    desc: "Charred paneer tikka, red paprika, onions and mint drizzle on hand-stretched crust.",
    price: 420,
    img: "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=800&q=80",
    diet: "veg",
    allergens: ["Gluten", "Dairy"],
    bestseller: true,
    variants: [
      { name: "Medium (10\")", delta: 0, isDefault: true },
      { name: "Large (12\")", delta: 130 },
    ],
    addons: [
      { name: "Extra Cheese", price: 75 },
      { name: "Jalapenos", price: 45 },
    ],
  },
  {
    id: "item_alfredo_pasta",
    cat: "cat_continental",
    name: "Truffle Alfredo Penne",
    nameHi: "अल्फ्रेडो पास्ता",
    nameMr: "अल्फ्रेडो पास्ता",
    desc: "Creamy parmesan and roasted garlic alfredo with exotic veggies and garlic bread.",
    price: 370,
    img: "https://images.unsplash.com/photo-1645112411341-6c4fd023714a?auto=format&fit=crop&w=800&q=80",
    diet: "veg",
    allergens: ["Gluten", "Dairy"],
    variants: [
      { name: "Veg", delta: 0, isDefault: true },
      { name: "Grilled Chicken", delta: 90 },
    ],
    addons: [{ name: "Extra Parmesan", price: 65 }],
  },
  {
    id: "item_arrabbiata_pasta",
    cat: "cat_continental",
    name: "Spiced Penne Arrabbiata",
    nameHi: "अरबियाटा पास्ता",
    nameMr: "अराबियाटा पास्ता",
    desc: "Slow-simmered crushed tomato, basil, chilli flakes and olives with herb focaccia.",
    price: 340,
    img: "https://images.unsplash.com/photo-1563379926898-05f4575a45d8?auto=format&fit=crop&w=800&q=80",
    diet: "vegan",
    allergens: ["Gluten"],
  },
  // Desserts (3)
  {
    id: "item_sizzling_brownie",
    cat: "cat_desserts",
    name: "Sizzling Belgian Brownie",
    nameHi: "सिज़लिंग ब्राउनी",
    nameMr: "सिझलिंग ब्राउनी",
    desc: "Warm dark chocolate walnut brownie on a hot skillet with vanilla bean ice cream & fudge.",
    price: 260,
    img: "https://images.unsplash.com/photo-1564355808539-22fda35bed7e?auto=format&fit=crop&w=800&q=80",
    diet: "veg",
    allergens: ["Gluten", "Dairy", "Nuts"],
    bestseller: true,
    station: "dessert",
    addons: [{ name: "Extra Vanilla Scoop", price: 60 }],
  },
  {
    id: "item_gulab_jamun",
    cat: "cat_desserts",
    name: "Saffron Pistachio Gulab Jamun",
    nameHi: "केसर गुलाब जामुन",
    nameMr: "केशर गुलाब जामून",
    desc: "Warm khoya dumplings steeped in rose-cardamom syrup, served with rabri.",
    price: 180,
    img: "https://images.unsplash.com/photo-1666190092159-3171cf0fbb12?auto=format&fit=crop&w=800&q=80",
    diet: "veg",
    allergens: ["Dairy", "Nuts"],
    station: "dessert",
  },
  {
    id: "item_malai_kulfi",
    cat: "cat_desserts",
    name: "Matka Malai Kulfi",
    nameHi: "मटका मलाई कुल्फी",
    nameMr: "मटका मलाई कुल्फी",
    desc: "Traditional slow-reduced milk kulfi with saffron strands and slivered almonds.",
    price: 165,
    img: "https://images.unsplash.com/photo-1501443762994-82bd5dace89a?auto=format&fit=crop&w=800&q=80",
    diet: "veg",
    allergens: ["Dairy", "Nuts"],
    station: "dessert",
  },
  // Lounge & Beverages (4)
  {
    id: "item_cold_coffee",
    cat: "cat_beverages",
    name: "Velvet Hazelnut Cold Coffee",
    nameHi: "कोल्ड कॉफ़ी",
    nameMr: "कोल्ड कॉफी",
    desc: "Double-shot espresso blended with chilled cream, roasted hazelnut and cocoa dust.",
    price: 195,
    img: "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=800&q=80",
    diet: "veg",
    allergens: ["Dairy"],
    bestseller: true,
    station: "bar",
    addons: [{ name: "Vanilla Ice Cream Float", price: 50 }],
  },
  {
    id: "item_mint_mojito",
    cat: "cat_beverages",
    name: "Royal Virgin Mint Mojito",
    nameHi: "वर्जिन मिंट मोजिटो",
    nameMr: "व्हर्जिन मिंट मोहितो",
    desc: "Hand-muddled garden mint, Gondhoraj lime, raw cane sugar and sparkling soda.",
    price: 175,
    img: "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=800&q=80",
    diet: "vegan",
    allergens: [],
    station: "bar",
  },
  {
    id: "item_chocolate_shake",
    cat: "cat_beverages",
    name: "Belgian Dark Chocolate Shake",
    nameHi: "चॉकलेट शेक",
    nameMr: "चॉकलेट शेक",
    desc: "Thick artisanal dark chocolate shake topped with whipped cream and chocolate curls.",
    price: 220,
    img: "https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=800&q=80",
    diet: "veg",
    allergens: ["Dairy"],
    station: "bar",
  },
  {
    id: "item_masala_chaas",
    cat: "cat_beverages",
    name: "Smoked Jeera Masala Chaas",
    nameHi: "मसाला छाछ",
    nameMr: "मसाला ताक",
    desc: "Chilled churned buttermilk spiced with roasted cumin, black salt and coriander.",
    price: 110,
    img: "https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&w=800&q=80",
    diet: "veg",
    allergens: ["Dairy"],
    station: "bar",
  },
];

export function ensureSeeded(): void {
  const db = getDb();
  const row = db
    .prepare("SELECT COUNT(*) as cnt FROM restaurants WHERE id = ?")
    .get(DEMO_RESTAURANT_ID) as { cnt: number };
  if (row.cnt === 0) {
    resetDemoData();
  }
}

export function resetDemoData(): {
  tablesCount: number;
  categoriesCount: number;
  itemsCount: number;
} {
  const db = getDb();

  db.exec("BEGIN IMMEDIATE");
  try {
    // Clear all demo restaurant data cleanly (and second tenant for isolation tests)
    db.prepare("DELETE FROM restaurants WHERE id IN (?, ?)").run(
      DEMO_RESTAURANT_ID,
      SECOND_RESTAURANT_ID
    );

    // 1. Primary Demo Restaurant: The Royal Family Restaurant
    db.prepare(
      `INSERT INTO restaurants (
        id, slug, name, subtitle, tagline, description,
        currency_code, currency_symbol, tax_rate, tax_name, service_charge_rate,
        timezone, locale, phone, whatsapp, email, address, opening_hours, is_demo
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      DEMO_RESTAURANT_ID,
      DEMO_RESTAURANT_SLUG,
      "The Royal Family Restaurant",
      "Royal Family Lounge & Bar",
      "Experience Royal. Experience Taste.",
      "Elegant North Indian restaurant serving quality veg and non-veg dishes in Palghar West, crafted with royal hospitality and contemporary ambience.",
      "INR",
      "₹",
      0.05,
      "GST",
      0.05,
      "Asia/Kolkata",
      "en-IN",
      "+91 98765 43210",
      "+919876543210",
      "reservations@theroyalfamily.in",
      "Paanchbatti, Mahim Rd, Above Dominos, Palghar West, Palghar, Maharashtra 401404",
      "Open Daily · 11:00 AM – 11:30 PM",
      1
    );

    // 2. Second isolated tenant for SaaS isolation testing
    db.prepare(
      `INSERT INTO restaurants (
        id, slug, name, subtitle, tagline, description,
        currency_code, currency_symbol, tax_rate, tax_name, service_charge_rate,
        timezone, locale, phone, whatsapp, email, address, opening_hours, is_demo
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      SECOND_RESTAURANT_ID,
      "the-velvet-table",
      "The Velvet Table",
      "Contemporary Fine Dining",
      "An Experience Beyond the Plate.",
      "International fine dining showcase restaurant.",
      "USD",
      "$",
      0.08,
      "Sales Tax",
      0.1,
      "America/New_York",
      "en-US",
      "+1 212 555 0199",
      "+12125550199",
      "concierge@thevelvettable.com",
      "420 Mercer St, New York, NY",
      "12:00 PM – 11:00 PM",
      1
    );

    // 3. Staff Users (Password hashed with scrypt)
    const demoPass = process.env.DEMO_ADMIN_PASSWORD || "RoyalDemo#2026";
    const insertUser = db.prepare(
      `INSERT INTO restaurant_users (id, restaurant_id, email, password_hash, name, role)
       VALUES (?, ?, ?, ?, ?, ?)`
    );
    insertUser.run(
      "usr_owner_1",
      DEMO_RESTAURANT_ID,
      "demo@theroyalfamily.in",
      hashPassword(demoPass),
      "Rajeshwari Deshmukh (Owner)",
      "owner"
    );
    insertUser.run(
      "usr_owner_alias",
      DEMO_RESTAURANT_ID,
      "demo@thevelvettable.com",
      hashPassword(demoPass),
      "OMBRIX Demo Owner",
      "owner"
    );
    insertUser.run(
      "usr_kitchen_1",
      DEMO_RESTAURANT_ID,
      "kitchen@theroyalfamily.in",
      hashPassword("Kitchen#2026"),
      "Chef Vikram Rathore",
      "kitchen"
    );
    insertUser.run(
      "usr_waiter_1",
      DEMO_RESTAURANT_ID,
      "waiter@theroyalfamily.in",
      hashPassword("Waiter#2026"),
      "Aarav Patil (Captain)",
      "waiter"
    );
    insertUser.run(
      "usr_other_owner",
      SECOND_RESTAURANT_ID,
      "owner@velvet.com",
      hashPassword("Velvet#2026"),
      "Velvet Owner",
      "owner"
    );

    // 4. 25 Dining Tables with unique cryptographic QR tokens
    const insertTable = db.prepare(
      `INSERT INTO dining_tables (id, restaurant_id, table_number, label, capacity, zone, qr_token, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1)`
    );
    const tableIds: string[] = [];
    for (let n = 1; n <= 25; n++) {
      const id = `tbl_${String(n).padStart(2, "0")}`;
      const label = `Table ${String(n).padStart(2, "0")}`;
      const zone =
        n <= 10
          ? "Main Hall"
          : n <= 16
          ? "Royal Lounge"
          : n <= 21
          ? "Private Dining"
          : "Courtyard";
      const cap = n <= 10 ? 4 : n <= 16 ? 2 : n <= 21 ? 6 : 4;
      insertTable.run(id, DEMO_RESTAURANT_ID, n, label, cap, zone, generateQrToken());
      tableIds.push(id);
    }

    // One table for second tenant
    insertTable.run(
      "tbl_velvet_01",
      SECOND_RESTAURANT_ID,
      1,
      "Table 01",
      4,
      "Main",
      generateQrToken()
    );

    // 5. Menu Categories & Items
    const insertCat = db.prepare(
      `INSERT INTO menu_categories (id, restaurant_id, name, name_hi, name_mr, slug, description, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const c of MENU_CATEGORIES) {
      insertCat.run(c.id, DEMO_RESTAURANT_ID, c.name, c.nameHi, c.nameMr, c.slug, c.desc, c.sort);
    }

    const insertItem = db.prepare(
      `INSERT INTO menu_items (
        id, restaurant_id, category_id, name, name_hi, name_mr, description,
        price, image_url, dietary_type, allergens_json, is_bestseller, is_available, station, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`
    );
    const insertVariant = db.prepare(
      `INSERT INTO menu_item_variants (id, menu_item_id, name, price_delta, is_default)
       VALUES (?, ?, ?, ?, ?)`
    );
    const insertAddon = db.prepare(
      `INSERT INTO menu_item_addons (id, menu_item_id, name, price, is_available)
       VALUES (?, ?, ?, ?, 1)`
    );

    MENU_ITEMS.forEach((item, idx) => {
      insertItem.run(
        item.id,
        DEMO_RESTAURANT_ID,
        item.cat,
        item.name,
        item.nameHi,
        item.nameMr,
        item.desc,
        item.price,
        item.img,
        item.diet,
        JSON.stringify(item.allergens),
        item.bestseller ? 1 : 0,
        item.station || "kitchen",
        idx + 1
      );
      item.variants?.forEach((v) => {
        insertVariant.run(uid("var"), item.id, v.name, v.delta, v.isDefault ? 1 : 0);
      });
      item.addons?.forEach((a) => {
        insertAddon.run(uid("add"), item.id, a.name, a.price);
      });
    });

    // 6. Sample Active Sessions & Orders (Tables 01, 02, 03, 05) so Admin/Kitchen/Waiter look rich immediately
    const createSampleSessionOrder = (
      tableNum: number,
      sessionStatus: "ACTIVE" | "BILL_REQUESTED",
      orderNum: string,
      orderStatus: "NEW" | "PREPARING" | "READY" | "SERVED",
      items: { id: string; name: string; price: number; qty: number; station: string }[]
    ) => {
      const tableId = tableIds[tableNum - 1];
      const sessId = uid("sess");
      db.prepare(
        `INSERT INTO table_sessions (id, restaurant_id, table_id, status, guest_count)
         VALUES (?, ?, ?, ?, ?)`
      ).run(sessId, DEMO_RESTAURANT_ID, tableId, sessionStatus, 4);

      const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
      const tax = Math.round(subtotal * 0.05 * 100) / 100;
      const svc = Math.round(subtotal * 0.05 * 100) / 100;
      const total = Math.round((subtotal + tax + svc) * 100) / 100;
      const ordId = uid("ord");

      db.prepare(
        `INSERT INTO orders (
          id, restaurant_id, session_id, table_id, order_number, batch_number,
          idempotency_key, status, subtotal, tax_amount, service_charge, total_amount, placed_by
        ) VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, 'customer')`
      ).run(
        ordId,
        DEMO_RESTAURANT_ID,
        sessId,
        tableId,
        orderNum,
        `seed_${orderNum}`,
        orderStatus,
        subtotal,
        tax,
        svc,
        total
      );

      for (const it of items) {
        db.prepare(
          `INSERT INTO order_items (
            id, order_id, menu_item_id, item_name, station, unit_price, quantity, line_total, status
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(
          uid("oi"),
          ordId,
          it.id,
          it.name,
          it.station,
          it.price,
          it.qty,
          it.price * it.qty,
          orderStatus === "NEW" ? "NEW" : orderStatus
        );
      }

      db.prepare(
        `INSERT INTO invoices (
          id, restaurant_id, session_id, table_id, invoice_number,
          subtotal, tax_amount, service_charge, total_amount, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'OPEN')`
      ).run(
        uid("inv"),
        DEMO_RESTAURANT_ID,
        sessId,
        tableId,
        `INV-2026-${String(tableNum).padStart(4, "0")}`,
        subtotal,
        tax,
        svc,
        total
      );

      return sessId;
    };

    const sess1 = createSampleSessionOrder(1, "ACTIVE", "ORD-001", "NEW", [
      { id: "item_butter_chicken", name: "Old Delhi Butter Chicken", price: 420, qty: 1, station: "kitchen" },
      { id: "item_garlic_naan", name: "Roasted Garlic & Butter Naan", price: 95, qty: 3, station: "kitchen" },
      { id: "item_cold_coffee", name: "Velvet Hazelnut Cold Coffee", price: 195, qty: 2, station: "bar" },
    ]);

    createSampleSessionOrder(2, "ACTIVE", "ORD-002", "PREPARING", [
      { id: "item_royal_tandoori_platter", name: "The Royal Tandoori Platter", price: 780, qty: 1, station: "kitchen" },
      { id: "item_mint_mojito", name: "Royal Virgin Mint Mojito", price: 175, qty: 2, station: "bar" },
    ]);

    createSampleSessionOrder(3, "ACTIVE", "ORD-003", "READY", [
      { id: "item_paneer_lababdar", name: "Royal Paneer Lababdar", price: 350, qty: 1, station: "kitchen" },
      { id: "item_sizzling_brownie", name: "Sizzling Belgian Brownie", price: 260, qty: 1, station: "dessert" },
    ]);

    const sess5 = createSampleSessionOrder(5, "BILL_REQUESTED", "ORD-004", "SERVED", [
      { id: "item_chicken_dum_biryani", name: "Hyderabadi Chicken Dum Biryani", price: 380, qty: 2, station: "kitchen" },
      { id: "item_masala_chaas", name: "Smoked Jeera Masala Chaas", price: 110, qty: 2, station: "bar" },
    ]);

    // 7. Sample Waiter Requests
    db.prepare(
      `INSERT INTO waiter_requests (id, restaurant_id, session_id, table_id, request_type, message, status)
       VALUES (?, ?, ?, ?, ?, ?, 'PENDING')`
    ).run(uid("req"), DEMO_RESTAURANT_ID, sess1, tableIds[0], "WATER", "Please bring 2 chilled mineral water bottles.");
    db.prepare(
      `INSERT INTO waiter_requests (id, restaurant_id, session_id, table_id, request_type, message, status)
       VALUES (?, ?, ?, ?, ?, ?, 'PENDING')`
    ).run(uid("req"), DEMO_RESTAURANT_ID, sess5, tableIds[4], "BILL", "Ready for final bill at Table 05.");

    // 8. Sample Reservations
    const insertRes = db.prepare(
      `INSERT INTO reservations (id, restaurant_id, guest_name, email, phone, reservation_date, reservation_time, guests_count, special_requests, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    insertRes.run(
      uid("res"),
      DEMO_RESTAURANT_ID,
      "Anil Mendon",
      "anil.mendon@example.com",
      "+91 98201 44512",
      "2026-12-25",
      "20:00",
      6,
      "Private dining room preferred for family dinner",
      "CONFIRMED"
    );
    insertRes.run(
      uid("res"),
      DEMO_RESTAURANT_ID,
      "Priya Kulkarni",
      "priya.k@example.com",
      "+91 97654 22190",
      "2026-12-26",
      "19:30",
      4,
      "Anniversary celebration — corner lounge booth",
      "ENQUIRY"
    );

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }

  return {
    tablesCount: 25,
    categoriesCount: MENU_CATEGORIES.length,
    itemsCount: MENU_ITEMS.length,
  };
}
