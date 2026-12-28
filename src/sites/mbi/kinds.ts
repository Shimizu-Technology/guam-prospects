/** What things are, in the order /range lists them. Every product group belongs to exactly one. */
export const KINDS: { id: string; name: string; groups: string[] }[] = [
  { id: "meat", name: "Fish, poultry and beef", groups: ["Chilled and frozen", "Canned"] },
  { id: "dairy", name: "Butter, milk and cheese", groups: ["Butter and cream", "Milk", "Cheese"] },
  { id: "sauces", name: "Sauces, pasta, oats and mixes", groups: ["Sauces", "Pasta", "Oats", "Baking mix"] },
  { id: "frozen", name: "Frozen", groups: ["Pizza and meals", "Ice cream and frozen treats"] },
  { id: "drinks", name: "Drinks", groups: ["Juice", "Cold tea and water", "Coffee and creamer", "Shakes"] },
  { id: "snacks", name: "Snacks and baby food", groups: ["Chips", "Macadamias", "Chocolate and candy", "Gum", "Baby food"] },
  { id: "care", name: "Cleaning and care", groups: ["Dishes and surfaces", "Laundry", "Hands and body"] },
];
