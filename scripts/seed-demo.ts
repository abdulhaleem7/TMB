import "dotenv/config";
import { db } from "../src/lib/db";
import { slugify } from "../src/lib/format";

// Demonstration catalogue for local development only.

interface DemoProduct {
  name: string;
  description: string;
  price: number;
  photos: string[];
  colour: string;
  sizes: string[];
  featured?: boolean;
  soldOut?: boolean;
  hidden?: boolean;
}

const ALL = ["52", "54", "56", "58", "60"];

// Oldest first, so the last entry is the newest arrival.
const PRODUCTS: DemoProduct[] = [
  {
    name: "Bronze Trim Abaya",
    description:
      "A black open abaya edged from shoulder to hem in woven bronze trim, with the same band at the cuffs. Falls straight from the shoulder.",
    price: 58000,
    photos: ["bronze-trim-1"],
    colour: "Black",
    sizes: ["52", "54", "56", "58"],
  },
  {
    name: "Lilac Print Abaya",
    description: "A light, flowing abaya in a soft lilac print. Loose through the body with wide sleeves.",
    price: 42000,
    photos: ["lilac-print-1"],
    colour: "Lilac",
    sizes: ["52", "54", "56"],
    soldOut: true,
  },
  {
    name: "Stone Open Abaya",
    description: "An open-front abaya in pale stone. Layer it over a matching inner dress or wear it over your own.",
    price: 45000,
    photos: ["stone-open-1"],
    colour: "Stone",
    sizes: ALL,
  },
  {
    name: "Navy Everyday Abaya",
    description: "A plain navy open abaya with a clean edge and slim sleeves, made for daily wear.",
    price: 38000,
    photos: ["navy-open-1"],
    colour: "Navy",
    sizes: ["54", "56", "58", "60"],
  },
  {
    name: "Velvet Evening Abaya",
    description: "Deep black velvet with beaded cuffs. A relaxed, draped cut for evenings and occasions.",
    price: 85000,
    photos: ["velvet-1"],
    colour: "Black",
    sizes: ["54", "56"],
    featured: true,
  },
  {
    name: "Pearl Edge Abaya",
    description: "Black abaya with hand-finished pearl and bead edging along the front opening and cuffs.",
    price: 72000,
    photos: ["pearl-trim-1"],
    colour: "Black",
    sizes: ALL,
    featured: true,
  },
  {
    name: "Blush Flared Abaya",
    description: "A belted blush abaya with a panelled skirt that moves as you walk. Stitched detail on the sleeves.",
    price: 64000,
    photos: ["blush-flared-1"],
    colour: "Blush",
    sizes: ["52", "54", "56", "58"],
    featured: true,
  },
  {
    name: "Monochrome Vine Abaya",
    description: "Black and ivory abaya with a vine of white embroidery down the front and across the collar.",
    price: 78000,
    photos: ["monochrome-1"],
    colour: "Black",
    sizes: ["56", "58", "60"],
  },
  {
    name: "Satin Lined Abaya",
    description: "Black crepe lined in warm bronze satin, with an embroidered motif at the hip.",
    price: 90000,
    photos: ["satin-lined-1"],
    colour: "Black",
    sizes: ["54", "56", "58"],
  },
  {
    name: "Mint Embroidered Abaya",
    description: "Black and pale mint abaya with gold embroidery at the yoke, cuffs and hem.",
    price: 95000,
    photos: ["mint-embroidered-1", "mint-embroidered-2", "mint-embroidered-3"],
    colour: "Mint",
    sizes: ["52", "54", "56", "58"],
    featured: true,
  },
  {
    name: "Beaded Black Abaya",
    description: "A classic closed black abaya with tonal beading on the sleeves and shoulder.",
    price: 55000,
    photos: ["beaded-black-1", "beaded-black-2"],
    colour: "Black",
    sizes: ["52", "54", "58", "60"],
  },
  {
    name: "Taupe Belted Abaya",
    description:
      "A structured taupe abaya with a slim belt and a softly flared skirt. Wear it closed, or open over an inner dress.",
    price: 68000,
    photos: ["taupe-belted-1", "taupe-belted-2"],
    colour: "Taupe",
    sizes: ["52", "54", "56", "60"],
    featured: true,
  },
];

async function main() {
  if (!process.env.DATABASE_URL?.startsWith("file:")) {
    throw new Error("Demo products are for local development. DATABASE_URL is not a local file.");
  }
  if ((await db.product.count()) > 0) {
    console.log("Products already exist. Demo catalogue not added.");
    return;
  }
  const start = Date.now() - PRODUCTS.length * 86_400_000;
  for (const [index, product] of PRODUCTS.entries()) {
    await db.product.create({
      data: {
        name: product.name,
        slug: slugify(product.name),
        description: product.description,
        price: product.price,
        featured: product.featured ?? false,
        isHidden: product.hidden ?? false,
        status: product.soldOut ? "SOLD_OUT" : "AVAILABLE",
        createdAt: new Date(start + index * 86_400_000),
        images: {
          create: product.photos.map((photo, sortOrder) => ({
            imageUrl: `/demo/${photo}.jpg`,
            isPrimary: sortOrder === 0,
            sortOrder,
          })),
        },
        colour: product.colour,
        sizes: { create: product.sizes.map((size) => ({ size })) },
      },
    });
  }
  console.log(`Added ${PRODUCTS.length} demo products.`);
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
