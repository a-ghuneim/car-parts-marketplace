import assert from "node:assert/strict";
import test from "node:test";
import { parseProductData, parseProductPatchData } from "../dist/validators/products.validator.js";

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
