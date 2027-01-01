import { db } from "../../src/lib/db";

// Enough abayas to need several pages, dated oldest so they never crowd out other tests' products.
async function main() {
  for (let n = 1; n <= 30; n += 1) {
    const label = String(n).padStart(2, "0");
    await db.product.create({
      data: {
        name: `Paged ${label}`,
        slug: `paged-${label}`,
        description: "For the pagination tests.",
        colour: "Grey",
        price: 1000 + n,
        createdAt: new Date(Date.UTC(2020, 0, n)),
      },
    });
  }
  await db.$disconnect();
}

main();
