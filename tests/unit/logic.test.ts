import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { compareSizes, formatNaira, productCode, slugify } from "../../src/lib/format";
import { transformImage } from "../../src/lib/images";
import { pageList } from "../../src/lib/pagination";
import { hashPassword, verifyPassword } from "../../src/lib/password";
import { parseShopFilters, shopHref } from "../../src/lib/shop-filters";
import { rejectReason } from "../../src/lib/upload";
import { cartRequestSchema, productInputSchema, settingsSchema } from "../../src/lib/validation";
import { normaliseWhatsAppNumber, orderMessage, whatsAppUrl } from "../../src/lib/whatsapp";

const ORDER = [
  { productId: 1, name: "Classic Black Abaya", colour: "Black", sizes: ["56"], unitPrice: 45000 },
  { productId: 2, name: "Premium Brown Abaya", colour: "Brown", sizes: ["56", "58"], unitPrice: 50000 },
];

describe("WhatsApp order", () => {
  it("writes the agreed message", () => {
    assert.equal(
      orderMessage("TMB", ORDER),
      `Hello TMB! I would like to make an order.

My selected items:

1. Classic Black Abaya
   - Product ID: TMB-001
   - Colour: Black
   - Size: 56
   - Quantity: 1
   - Price: ₦45,000

2. Premium Brown Abaya
   - Product ID: TMB-002
   - Colour: Brown
   - Available sizes: 56, 58
   - Quantity: 1
   - Price: ₦50,000

Total: ₦95,000

Please confirm availability and provide the next steps for completing my order.`,
    );
  });

  it("leaves the size line out when no sizes are listed", () => {
    assert.doesNotMatch(orderMessage("TMB", [{ ...ORDER[0], sizes: [] }]), /size/i);
  });

  it("survives URL encoding, including names with reserved characters", () => {
    const message = orderMessage("TMB", [{ ...ORDER[0], name: "Black & Gold #1 100% + more?" }]);
    const url = new URL(whatsAppUrl("2348012345678", message));
    assert.equal(url.origin + url.pathname, "https://wa.me/2348012345678");
    assert.equal(url.searchParams.get("text"), message);
  });

  it("normalises the ways a Nigerian number is written", () => {
    for (const input of ["08012345678", "+234 801 234 5678", "234-801-234-5678", "+234 (0)801 234 5678", "002348012345678"]) {
      assert.equal(normaliseWhatsAppNumber(input), "2348012345678", input);
    }
    assert.equal(normaliseWhatsAppNumber("+44 7700 900123"), "447700900123");
    for (const input of ["", "12345", "not a number", "0801234567", "javascript:1234567890"]) {
      assert.equal(normaliseWhatsAppNumber(input), null, input);
    }
  });
});

describe("formatting", () => {
  it("formats money, codes, slugs and sizes", () => {
    assert.equal(formatNaira(1450000), "₦1,450,000");
    assert.equal(productCode(7), "TMB-007");
    assert.equal(productCode(1234), "TMB-1234");
    assert.equal(slugify("  Émeraude & Gold — Abaya! "), "emeraude-gold-abaya");
    assert.equal(slugify("عباية"), "abaya");
    assert.deepEqual(["XL", "56", "Free", "S", "52", "100"].sort(compareSizes), ["52", "56", "100", "S", "XL", "Free"]);
  });

  it("transforms only Cloudinary images", () => {
    assert.equal(
      transformImage("https://res.cloudinary.com/x/image/upload/v1/a", "w_100"),
      "https://res.cloudinary.com/x/image/upload/w_100/v1/a",
    );
    assert.equal(transformImage("/brand/a.png", "w_100"), "/brand/a.png");
  });
});

describe("shop filters", () => {
  it("round-trips through the URL", () => {
    const filters = parseShopFilters({ q: "gold", colour: ["Black", "Navy Blue"], size: "56", min: "1000", available: "1", sort: "price-asc", page: "2" });
    const params = new URL(shopHref(filters, { page: 2 }), "http://x").searchParams;
    assert.deepEqual(params.getAll("colour"), ["Black", "Navy Blue"]);
    assert.equal(params.get("page"), "2");
    assert.equal(new URL(shopHref(filters, { q: "" }), "http://x").searchParams.get("page"), null);
  });

  it("ignores nonsense", () => {
    const filters = parseShopFilters({ min: "-5", max: "1e9", page: "0", sort: "drop table", available: "yes" });
    assert.deepEqual(
      [filters.min, filters.max, filters.page, filters.sort, filters.availableOnly],
      [null, null, 1, "newest", false],
    );
  });
});

describe("page numbers", () => {
  it("keeps the ends and the neighbours", () => {
    const show = (page: number, count: number) => pageList(page, count).map((p) => p ?? "…").join(" ");
    assert.equal(show(1, 1), "1");
    assert.equal(show(2, 3), "1 2 3");
    assert.equal(show(1, 20), "1 2 3 4 … 20");
    assert.equal(show(4, 20), "1 2 3 4 5 … 20");
    assert.equal(show(10, 20), "1 … 9 10 11 … 20");
    assert.equal(show(20, 20), "1 … 17 18 19 20");
  });
});

describe("validation", () => {
  const valid = {
    name: "  Black\n Abaya ",
    description: "Nice",
    price: 45000,
    status: "AVAILABLE",
    isHidden: false,
    featured: false,
    colour: " navy  BLUE ",
    sizes: ["xl", "XL ", "56"],
    images: [],
  };

  it("tidies product input", () => {
    const product = productInputSchema.parse(valid);
    assert.equal(product.name, "Black Abaya");
    assert.equal(product.colour, "Navy Blue");
    assert.deepEqual(product.sizes, ["XL", "56"]);
  });

  it("refuses the same single piece twice in one order", () => {
    const item = { productId: 1, seenPrice: 5 };
    assert.equal(cartRequestSchema.safeParse([item, { productId: 2, seenPrice: 5 }]).success, true);
    assert.equal(cartRequestSchema.safeParse([item, item]).success, false);
  });

  it("rejects bad products", () => {
    const bad = [
      { price: 0 },
      { price: 10.5 },
      { price: Number.NaN },
      { price: "45000" },
      { name: " " },
      { colour: " " },
      { sizes: [""] },
      { images: [{ kind: "new", url: "https://evil.example/x.jpg", isPrimary: true }] },
    ];
    for (const change of bad) {
      assert.equal(productInputSchema.safeParse({ ...valid, ...change }).success, false, JSON.stringify(change));
    }
  });

  it("accepts Instagram handles and links but not other sites", () => {
    const parse = (instagramUrl: string) =>
      settingsSchema.safeParse({ brandName: "TMB", whatsappNumber: "", secondWhatsappNumber: "", contactEmail: "", instagramUrl, showSoldOut: true });
    for (const input of ["@tmb.ng", "tmb.ng", "instagram.com/tmb.ng/", "https://www.instagram.com/tmb.ng?igsh=abc"]) {
      assert.equal(parse(input).data?.instagramUrl, "https://www.instagram.com/tmb.ng", input);
    }
    assert.equal(parse("javascript:alert(1)").success, false);
    assert.equal(parse("https://evil.example/tmb").success, false);
  });

  it("refuses files that are not photos", () => {
    assert.equal(rejectReason({ type: "image/jpeg", size: 1000 }), null);
    assert.ok(rejectReason({ type: "image/svg+xml", size: 1000 }));
    assert.ok(rejectReason({ type: "image/png", size: 26 * 1024 * 1024 }));
  });
});

describe("passwords", () => {
  it("verifies only the right password and salts each hash", async () => {
    const [first, second] = await Promise.all([hashPassword("correct horse"), hashPassword("correct horse")]);
    assert.notEqual(first, second);
    assert.equal(await verifyPassword("correct horse", first), true);
    assert.equal(await verifyPassword("wrong horse", first), false);
    assert.equal(await verifyPassword("anything", "garbage"), false);
  });
});
