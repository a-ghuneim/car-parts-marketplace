import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const uploadDirectory = resolve("uploads");
export const demoProductImageDirectory = fileURLToPath(new URL("../../assets/demo-products", import.meta.url));
