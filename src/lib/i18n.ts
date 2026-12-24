export type LocaleCode = "en" | "hi" | "mr";

export const UI_TRANSLATIONS: Record<
  LocaleCode,
  {
    scanToOrder: string;
    searchPlaceholder: string;
    allCategories: string;
    bestseller: string;
    addToCart: string;
    unavailable: string;
    viewCart: string;
    myOrders: string;
    callWaiter: string;
    requestBill: string;
    subtotal: string;
    total: string;
    placeOrder: string;
    emptyCart: string;
    customize: string;
    add: string;
    activeSession: string;
  }
> = {
  en: {
    scanToOrder: "Dining at Table",
    searchPlaceholder: "Search dishes, biryani, tandoor...",
    allCategories: "All",
    bestseller: "Bestseller",
    addToCart: "Add",
    unavailable: "Sold Out",
    viewCart: "View Cart",
    myOrders: "Table Bill & Orders",
    callWaiter: "Service",
    requestBill: "Request Bill",
    subtotal: "Subtotal",
    total: "Total",
    placeOrder: "Send Order to Kitchen",
    emptyCart: "Your royal feast awaits. Add dishes from the menu.",
    customize: "Customise Dish",
    add: "Add to Order",
    activeSession: "Active Table Session",
  },
  hi: {
    scanToOrder: "टेबल नंबर",
    searchPlaceholder: "डिश, बिरयानी, तंदूर खोजें...",
    allCategories: "सभी",
    bestseller: "बेस्टसेलर",
    addToCart: "जोड़ें",
    unavailable: "उपलब्ध नहीं",
    viewCart: "कार्ट देखें",
    myOrders: "टेबल बिल और ऑर्डर",
    callWaiter: "वेटर बुलाएं",
    requestBill: "बिल मंगवाएं",
    subtotal: "उप-योग",
    total: "कुल राशि",
    placeOrder: "किचन को ऑर्डर भेजें",
    emptyCart: "मेनू से अपने पसंदीदा व्यंजन चुनें।",
    customize: "कस्टमाइज़ करें",
    add: "ऑर्डर में जोड़ें",
    activeSession: "सक्रिय टेबल सत्र",
  },
  mr: {
    scanToOrder: "टेबल क्रमांक",
    searchPlaceholder: "डिश, बिर्याणी, तंदूर शोधा...",
    allCategories: "सर्व",
    bestseller: "लोकप्रिय",
    addToCart: "जोडा",
    unavailable: "उपलब्ध नाही",
    viewCart: "कार्ट पहा",
    myOrders: "टेबल बिल आणि ऑर्डर",
    callWaiter: "वेटर बोलवा",
    requestBill: "बिल मागवा",
    subtotal: "उप-एकूण",
    total: "एकूण रक्कम",
    placeOrder: "किचनला ऑर्डर पाठवा",
    emptyCart: "मेनूमधून आपल्या आवडीचे पदार्थ निवडा.",
    customize: "कस्टमाइझ करा",
    add: "ऑर्डरमध्ये जोडा",
    activeSession: "सक्रिय टेबल सत्र",
  },
};
