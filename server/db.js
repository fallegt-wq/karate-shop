import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Sjálfgefið er gagnagrunnurinn í server/db, eins og áður.
//
// Á Render er sú mappa hluti af uppsetningunni sjálfri og hún er endurnýjuð
// við hvert deploy. Þá tapast öll gögn: iðkendur, skráningar og greiðslur.
// Til að komast hjá því er hægt að tengja varanlegan disk við þjónustuna og
// setja umhverfisbreytuna SQLITE_DB_DIR á slóð disksins, til dæmis /var/data.
// Þá er þetta stillingaratriði en ekki kóðabreyting.
const configuredDir = String(process.env.SQLITE_DB_DIR || "").trim();

const dbDir = configuredDir
  ? path.resolve(configuredDir)
  : path.join(__dirname, "db");

fs.mkdirSync(dbDir, { recursive: true });

export const DB_DIR = dbDir;
export const ORDERS_DB_PATH = path.join(dbDir, "orders.json");
export const SQLITE_DB_PATH = path.join(dbDir, "sqlite.db");
