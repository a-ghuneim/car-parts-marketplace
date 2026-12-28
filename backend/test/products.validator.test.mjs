import assert from "node:assert/strict";
import test from "node:test";
import {
  parseProductData,
  parseProductPatchData,
  validateProductInput,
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

const corolla2014 = { car_model_id: 4, year_from: 2014, year_to: 2019 };

test("create and edit accept multiple compatibility ranges", () => {
  const compatibilities = [
    corolla2014,
    { car_model_id: 4, year_from: 2020, year_to: 2024 },
    { car_model_id: 7, year_from: 2014, year_to: 2014 },
  ];
  const listing = JSON.stringify({ ...usedListing, compatibilities });
  assert.deepEqual(parseProductData(listing).compatibilities, compatibilities);
  assert.deepEqual(parseProductPatchData(JSON.stringify({ compatibilities })), { compatibilities });
});

test("create defaults compatibilities to an empty list and edit leaves them out", () => {
  assert.deepEqual(parseProductData(JSON.stringify(usedListing)).compatibilities, []);
  assert.equal("compatibilities" in parseProductPatchData('{"stock":3}'), false);
  assert.deepEqual(parseProductPatchData('{"compatibilities":[]}'), { compatibilities: [] });
});

test("create and edit reject a starting year after the ending year", () => {
  const compatibilities = [{ car_model_id: 4, year_from: 2020, year_to: 2019 }];
  const isYearOrderError = error => error.statusCode === 400
    && error.details.compatibilities.includes("Starting year cannot exceed ending year");
  assert.throws(() => parseProductData(JSON.stringify({ ...usedListing, compatibilities })), isYearOrderError);
  assert.throws(() => parseProductPatchData(JSON.stringify({ compatibilities })), isYearOrderError);
});

test("create and edit reject years before 1900 and invalid vehicle values", () => {
  const invalidVehicles = [
    { car_model_id: 4, year_from: 1899, year_to: 2000 },
    { car_model_id: 4, year_from: 2000.5, year_to: 2001 },
    { car_model_id: 4, year_from: "2014", year_to: 2019 },
    { car_model_id: 0, year_from: 2014, year_to: 2019 },
    { ...corolla2014, product_id: 9 },
  ];
  for (const vehicle of invalidVehicles) {
    const data = JSON.stringify({ compatibilities: [vehicle] });
    assert.throws(() => parseProductPatchData(data), error => error.statusCode === 400 && Boolean(error.details.compatibilities));
  }
});

test("create rejects duplicate compatibility ranges with a field message", () => {
  const listing = JSON.stringify({ ...usedListing, compatibilities: [corolla2014, { ...corolla2014 }] });
  assert.throws(
    () => parseProductData(listing),
    error => error.statusCode === 400
      && error.details.compatibilities.includes("Each vehicle model and year range can be listed only once"),
  );
});

test("merged edits reject duplicate compatibility ranges", () => {
  assert.throws(
    () => validateProductInput({ ...usedListing, compatibilities: [corolla2014, corolla2014] }),
    error => error.statusCode === 400 && Boolean(error.details.compatibilities),
  );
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
