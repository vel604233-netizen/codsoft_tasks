export type MenuItem = {
  id: string;
  name: string;
  tamil: string;
  category: string;
  price: number;
  vegetarian: boolean;
  minutes: number;
  description: string;
  image: string;
  featured?: boolean;
};

export const categories = ["All", "Breakfast", "Tiffin", "Meals", "Rice", "Biryani", "Specials", "Snacks", "Beverages", "Desserts"];

export const menu: MenuItem[] = [
  { id: "ghee-podi-idli", name: "Ghee Podi Idli", tamil: "நெய் பொடி இட்லி", category: "Breakfast", price: 145, vegetarian: true, minutes: 12, description: "Soft idlis tossed in house podi and finished with warm ghee.", image: "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=720&q=85", featured: true },
  { id: "masala-dosa", name: "Masala Dosa", tamil: "மசாலா தோசை", category: "Tiffin", price: 165, vegetarian: true, minutes: 15, description: "Golden, crisp dosa with spiced potato masala and fresh chutneys.", image: "https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=720&q=85", featured: true },
  { id: "pongal", name: "Ven Pongal", tamil: "வெண் பொங்கல்", category: "Breakfast", price: 125, vegetarian: true, minutes: 10, description: "Rice and lentils slow-cooked with pepper, cumin and cashew.", image: "https://images.unsplash.com/photo-1630383249896-424e482df921?auto=format&fit=crop&w=720&q=85" },
  { id: "south-indian-meals", name: "South Indian Meals", tamil: "தென்னிந்திய சாப்பாடு", category: "Meals", price: 245, vegetarian: true, minutes: 18, description: "A generous banana-leaf style spread with seasonal sides.", image: "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=720&q=85", featured: true },
  { id: "chicken-biryani", name: "Chicken Biryani", tamil: "சிக்கன் பிரியாணி", category: "Biryani", price: 285, vegetarian: false, minutes: 22, description: "Seeraga samba rice layered with fragrant Kongu-style chicken.", image: "https://images.unsplash.com/photo-1596797038530-2c107229654b?auto=format&fit=crop&w=720&q=85", featured: true },
  { id: "curd-rice", name: "Thayir Sadam", tamil: "தயிர் சாதம்", category: "Rice", price: 115, vegetarian: true, minutes: 8, description: "Cool, creamy curd rice with a mustard and curry leaf tempering.", image: "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=720&q=85" },
  { id: "chicken-65", name: "Chicken 65", tamil: "சிக்கன் 65", category: "Specials", price: 225, vegetarian: false, minutes: 16, description: "A crisp, peppery Tamil Nadu classic with curry leaves.", image: "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=720&q=85" },
  { id: "filter-coffee", name: "Filter Coffee", tamil: "ஃபில்டர் காபி", category: "Beverages", price: 55, vegetarian: true, minutes: 5, description: "Freshly brewed degree coffee, served the traditional way.", image: "https://images.unsplash.com/photo-1570968915860-54d5c301fa9f?auto=format&fit=crop&w=720&q=85" },
];

export function calculateSubtotal(lines: { price: number; quantity: number }[]) {
  return lines.reduce((total, line) => total + line.price * line.quantity, 0);
}
