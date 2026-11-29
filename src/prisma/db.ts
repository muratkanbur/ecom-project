import "server-only";

import "dotenv/config";
import mongo from "@prisma/orm-mongo/runtime";
import { contractFromJson } from "@prisma/orm-mongo/static";
import type { Contract } from "./contract.d.js";
import contractJson from "./contract.json" with { type: "json" };

export const contract = contractFromJson<Contract>(contractJson);

console.log("DB URL:", process.env["DATABASE_URL"]?.slice(0, 20));

export const db = mongo({
  contract,
  url: process.env["DATABASE_URL"]!,
});
