export type ProductType = "Dhupion" | "Satin Textile" | "Banglory";

export type ProductVariant = {
  id: number;
  type: ProductType;
  colorCode: string;
  colorName: string;
  cutSize: string;
  pricePerMeter: number;
};

export const productTypes: ProductType[] = [
  "Dhupion",
  "Satin Textile",
  "Banglory",
];

export const productVariants: ProductVariant[] = [
  {
    id: 1,
    type: "Dhupion",
    colorCode: "D101",
    colorName: "Red",
    cutSize: "0.8",
    pricePerMeter: 20,
  },
  {
    id: 2,
    type: "Dhupion",
    colorCode: "D101",
    colorName: "Red",
    cutSize: "1",
    pricePerMeter: 22,
  },
  {
    id: 3,
    type: "Dhupion",
    colorCode: "D102",
    colorName: "Blue",
    cutSize: "1.25",
    pricePerMeter: 24,
  },
  {
    id: 4,
    type: "Satin Textile",
    colorCode: "S201",
    colorName: "Gold",
    cutSize: "1.25",
    pricePerMeter: 25,
  },
  {
    id: 5,
    type: "Satin Textile",
    colorCode: "S201",
    colorName: "Gold",
    cutSize: "1.5",
    pricePerMeter: 28,
  },
  {
    id: 6,
    type: "Satin Textile",
    colorCode: "S202",
    colorName: "Pink",
    cutSize: "2",
    pricePerMeter: 30,
  },
  {
    id: 7,
    type: "Banglory",
    colorCode: "B301",
    colorName: "Green",
    cutSize: "2",
    pricePerMeter: 30,
  },
  {
    id: 8,
    type: "Banglory",
    colorCode: "B302",
    colorName: "Black",
    cutSize: "2.5",
    pricePerMeter: 35,
  },
];