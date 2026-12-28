import assert from "node:assert/strict";
import test from "node:test";
import {
  parseProductData,
  parseProductPatchData,
  publicProductFilters,
} from "../dist/validators/products.validator.js";

const usedListing = {
  name: "Used alternator",
  description: "Tested working alternator.",
  category_id: 2,
  condition: "USED",
  condition_notes: "Minor scratches; tested working.",
  price: "65.00",
  stock: 1,
};

test("product creation requires used condition notes", () => {
  assert.throws(
    () => parseProductData(JSON.stringify({ ...usedListing, condition_notes: null })),
    error => error.statusCode === 400 && Boolean(error.details.condition_notes),
  );
  assert.equal(parseProductData(JSON.stringify(usedListing)).condition, "USED");
});

test("product edits accept an empty data object for image-only replacement", () => {
  assert.deepEqual(parseProductPatchData("{}"), {});
});

test("product edits reject fields that clients must not control", () => {
  assert.throws(
    () => parseProductPatchData('{"image_url":"/uploads/other.webp"}'),
    error => error.statusCode === 400,
  );
});

test("product edits accept archive and restore status but reject removal", () => {
  assert.deepEqual(parseProductPatchData('{"status":"ARCHIVED"}'), { status: "ARCHIVED" });
  assert.deepEqual(parseProductPatchData('{"status":"ACTIVE"}'), { status: "ACTIVE" });
  assert.throws(
    () => parseProductPatchData('{"status":"REMOVED"}'),
    error => error.statusCode === 400,
  );
});

test("create and edit accept positive decimal prices and zero stock", () => {
  assert.equal(parseProductData(JSON.stringify({ ...usedListing, stock: 0 })).price, "65.00");
  assert.deepEqual(parseProductPatchData('{"price":"65.00","stock":0}'), { price: "65.00", stock: 0 });
});

test("create and edit reject invalid prices and stock", () => {
  const invalidPrices = ["0", "-1.00", "1.001", 65];
  for (const price of invalidPrices) {
    assert.throws(
      () => parseProductData(JSON.stringify({ ...usedListing, price })),
      error => error.statusCode === 400,
    );
    assert.throws(
      () => parseProductPatchData(JSON.stringify({ price })),
      error => error.statusCode === 400,
    );
  }

  const invalidStock = [-1, 1.5, "2", 2_147_483_648];
  for (const stock of invalidStock) {
    assert.throws(
      () => parseProductData(JSON.stringify({ ...usedListing, stock })),
      error => error.statusCode === 400,
    );
    assert.throws(
      () => parseProductPatchData(JSON.stringify({ stock })),
      error => error.statusCode === 400,
    );
  }
});

test("public vehicle filters require a model for year and parse IDs and year", () => {
  assert.equal(publicProductFilters.safeParse({ make_id: "1", year: "2018" }).success, false);

  const result = publicProductFilters.safeParse({
    make_id: "1",
    model_id: "4",
    year: "2018",
  });
  assert.equal(result.success, true);
  if (result.success) {
    assert.equal(result.data.make_id, 1);
    assert.equal(result.data.model_id, 4);
    assert.equal(result.data.year, 2018);
  }
});
