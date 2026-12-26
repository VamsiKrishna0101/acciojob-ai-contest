import { splitSize } from "./dishes";

/** The colours are in globals.css, with the same names. Black text is readable on all of them. */
type Colour = "haldi" | "mirchi" | "pudina" | "aasman" | "gulab" | "nimbu";

/** The word behind each dish, and the colour that makes the food stand out. */
const LOOKS: Record<string, [word: string, colour: Colour]> = {
  "Aloo Paratha": ["Paratha", "pudina"],
  "Bhel Puri": ["Bhel", "aasman"],
  "Butter Chicken": ["Butter", "aasman"],
  "Chettinad Chicken": ["Chicken", "aasman"],
  "Chicken Kathi Roll": ["Kathi", "gulab"],
  "Chilli Paneer": ["Chilli", "nimbu"],
  "Chocolate Brownie": ["Brownie", "gulab"],
  "Chole Bhature": ["Chole", "aasman"],
  "Crab Masala": ["Crab", "aasman"],
  Dabeli: ["Dabeli", "pudina"],
  "Dal Makhani": ["Makhani", "haldi"],
  "Egg Biryani": ["Biryani", "aasman"],
  "Egg Fried Rice": ["Egg", "mirchi"],
  "Fish Fry": ["Fish", "nimbu"],
  "Fruit Custard": ["Custard", "gulab"],
  "Grilled Chicken Bowl": ["Grilled", "nimbu"],
  "Gulab Jamun": ["Jamun", "gulab"],
  "Hyderabadi Chicken Biryani": ["Biryani", "pudina"],
  "Idli Sambar": ["Sambar", "mirchi"],
  "Jeera Rice": ["Jeera", "mirchi"],
  "Kadai Paneer": ["Kadai", "nimbu"],
  "Kung Pao Chicken": ["Kung Pao", "haldi"],
  "Lemon Rice": ["Lemon", "aasman"],
  "Masala Dosa": ["Dosa", "aasman"],
  "Medu Vada": ["Vada", "pudina"],
  "Millet Khichdi": ["Khichdi", "gulab"],
  "Mutton Biryani": ["Mutton", "haldi"],
  "Mysore Masala Dosa": ["Mysore", "haldi"],
  "Paneer Biryani": ["Biryani", "gulab"],
  "Paneer Butter Masala": ["Paneer", "aasman"],
  "Paneer Tikka Salad": ["Tikka", "haldi"],
  "Pani Puri": ["Puri", "gulab"],
  "Pav Bhaji": ["Bhaji", "nimbu"],
  "Peanut Chikki": ["Chikki", "pudina"],
  "Prawn Curry": ["Prawn", "pudina"],
  "Quinoa Salad": ["Quinoa", "haldi"],
  Rasmalai: ["Rasmalai", "mirchi"],
  "Rava Upma": ["Upma", "pudina"],
  "Rogan Josh": ["Rogan", "nimbu"],
  "Schezwan Fried Rice": ["Schezwan", "mirchi"],
  "Sprouts Chaat": ["Chaat", "haldi"],
  "Vada Pav": ["Pav", "nimbu"],
  "Veg Dum Biryani": ["Dum", "haldi"],
  "Veg Hakka Noodles": ["Noodles", "haldi"],
  "Veg Manchurian": ["Manchurian", "pudina"],
  "Veg Thali (Coastal)": ["Thali", "gulab"],
};

export function lookOf(dish: string): { word: string; colour: string } {
  const [word, colour] = LOOKS[splitSize(dish).base] ?? [dish.split(" ")[0]!, "haldi"];
  return { word, colour: `var(--color-${colour})` };
}
