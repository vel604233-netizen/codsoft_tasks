import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const categories = [
  { id: "breakfast", name: "Breakfast", nameTa: "காலை உணவு", sortOrder: 1 },
  { id: "tiffin", name: "Tiffin", nameTa: "டிபன்", sortOrder: 2 },
  { id: "meals", name: "Meals", nameTa: "சாப்பாடு", sortOrder: 3 },
  { id: "rice", name: "Rice", nameTa: "சாதம்", sortOrder: 4 },
  { id: "biryani", name: "Biryani", nameTa: "பிரியாணி", sortOrder: 5 },
  { id: "specials", name: "Specials", nameTa: "சிறப்பு உணவுகள்", sortOrder: 6 },
  { id: "beverages", name: "Beverages", nameTa: "பானங்கள்", sortOrder: 7 },
];

const dishes = [
  { id: "ghee-podi-idli", name: "Ghee Podi Idli", nameTa: "நெய் பொடி இட்லி", description: "Soft idlis tossed in house podi and finished with warm ghee.", descriptionTa: "வீட்டில் அரைத்த பொடியும் நெய்யும் சேர்த்த மென்மையான இட்லி.", price: 145, veg: true, minutes: 12, categoryId: "breakfast", image: "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=720&q=85" },
  { id: "masala-dosa", name: "Masala Dosa", nameTa: "மசாலா தோசை", description: "Golden crisp dosa with spiced potato masala and chutneys.", descriptionTa: "உருளைக்கிழங்கு மசாலாவுடன் மொறுமொறுப்பான தோசை.", price: 165, veg: true, minutes: 15, categoryId: "tiffin", image: "https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=720&q=85" },
  { id: "pongal", name: "Ven Pongal", nameTa: "வெண் பொங்கல்", description: "Rice and lentils with pepper, cumin and cashew.", descriptionTa: "மிளகு, சீரகம், முந்திரியுடன் அரிசி மற்றும் பருப்பு.", price: 125, veg: true, minutes: 10, categoryId: "breakfast", image: "https://images.unsplash.com/photo-1630383249896-424e482df921?auto=format&fit=crop&w=720&q=85" },
  { id: "south-indian-meals", name: "South Indian Meals", nameTa: "தென்னிந்திய சாப்பாடு", description: "A generous seasonal banana-leaf style meal.", descriptionTa: "வாழை இலையில் பரிமாறப்படும் பருவகால தென்னிந்திய விருந்து.", price: 245, veg: true, minutes: 18, categoryId: "meals", image: "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=720&q=85" },
  { id: "curd-rice", name: "Thayir Sadam", nameTa: "தயிர் சாதம்", description: "Cool curd rice with a mustard and curry leaf tempering.", descriptionTa: "கடுகு, கருவேப்பிலை தாளித்த குளிர்ந்த தயிர் சாதம்.", price: 115, veg: true, minutes: 8, categoryId: "rice", image: "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=720&q=85" },
  { id: "chicken-biryani", name: "Chicken Biryani", nameTa: "சிக்கன் பிரியாணி", description: "Seeraga samba rice layered with fragrant Kongu-style chicken.", descriptionTa: "மணமிக்க கொங்கு பாணி கோழியுடன் சீரக சம்பா பிரியாணி.", price: 285, veg: false, minutes: 22, categoryId: "biryani", image: "https://images.unsplash.com/photo-1596797038530-2c107229654b?auto=format&fit=crop&w=720&q=85" },
  { id: "chicken-65", name: "Chicken 65", nameTa: "சிக்கன் 65", description: "A crisp, peppery Tamil Nadu classic with curry leaves.", descriptionTa: "கருவேப்பிலையுடன் மொறுமொறுப்பான மிளகு சுவை கோழி.", price: 225, veg: false, minutes: 16, categoryId: "specials", image: "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=720&q=85" },
  { id: "filter-coffee", name: "Filter Coffee", nameTa: "ஃபில்டர் காபி", description: "Freshly brewed degree coffee, served the traditional way.", descriptionTa: "பாரம்பரிய முறையில் தயாரிக்கப்பட்ட ஃபில்டர் காபி.", price: 55, veg: true, minutes: 5, categoryId: "beverages", image: "https://images.unsplash.com/photo-1570968915860-54d5c301fa9f?auto=format&fit=crop&w=720&q=85" },
];

function businessDate() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
}

async function main() {
  const password = process.env.SEED_DEMO_PASSWORD ?? "DineDesk-Demo-Only-2026";
  const passwordHash = await bcrypt.hash(password, 12);
  for (const account of [
    { email: "admin@dinedesk.local", name: "DineDesk Admin", role: "ADMIN" as const },
    { email: "kitchen@dinedesk.local", name: "Kitchen Team", role: "KITCHEN" as const },
    { email: "cashier@dinedesk.local", name: "Front Desk", role: "CASHIER" as const },
    { email: "customer@dinedesk.local", name: "Demo Customer", role: "CUSTOMER" as const },
  ]) {
    await prisma.user.upsert({
      where: { email: account.email },
      update: { name: account.name, role: account.role },
      create: { ...account, passwordHash },
    });
  }

  for (const category of categories) {
    await prisma.menuCategory.upsert({ where: { id: category.id }, update: category, create: category });
  }
  for (const dish of dishes) {
    const item = await prisma.menuItem.upsert({
      where: { id: dish.id },
      update: {
        name: dish.name, nameTa: dish.nameTa, description: dish.description, descriptionTa: dish.descriptionTa,
        pricePaise: dish.price * 100, isVegetarian: dish.veg, preparationMinutes: dish.minutes, imageUrl: dish.image,
        categoryId: dish.categoryId, active: true,
      },
      create: {
        id: dish.id, name: dish.name, nameTa: dish.nameTa, description: dish.description, descriptionTa: dish.descriptionTa,
        pricePaise: dish.price * 100, isVegetarian: dish.veg, preparationMinutes: dish.minutes, imageUrl: dish.image,
        categoryId: dish.categoryId,
      },
    });
    await prisma.dailyDishCapacity.upsert({
      where: { businessDate_menuItemId: { businessDate: businessDate(), menuItemId: item.id } },
      update: { capacity: 50 },
      create: { businessDate: businessDate(), menuItemId: item.id, capacity: 50 },
    });
  }
  for (const [label, seats] of [["T1", 2], ["T2", 2], ["T3", 4], ["T4", 4], ["T5", 6]] as const) {
    await prisma.diningTable.upsert({ where: { label }, update: { seats, active: true }, create: { label, seats } });
  }
  await prisma.restaurantSettings.upsert({
    where: { id: "restaurant" },
    update: {},
    create: { id: "restaurant", restaurantName: "DineDesk", deliveryFeePaise: 4000, servicePostcodes: "600001,600002,600004" },
  });
  console.info(`Seeded ${dishes.length} dishes, ${categories.length} categories, five tables and four local accounts.`);
}

main()
  .catch((error: unknown) => {
    console.error("Database seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
