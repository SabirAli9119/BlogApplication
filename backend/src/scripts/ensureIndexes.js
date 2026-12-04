import { connectDB, disconnectDB } from "../config/db.js";
import * as models from "../models/index.js";
import { extraIndexes, ensureExtraIndexes } from "../models/extraIndexes.js";

const run = async () => {
  await connectDB();
  await Promise.all(Object.values(models).map((model) => model.createIndexes())); // the ones in the schemas
  await ensureExtraIndexes();
  console.log(`Indexes are in place (${extraIndexes.length} extra ones):`);
  for (const [Model, keys, why] of extraIndexes) console.log(` - ${Model.modelName} ${JSON.stringify(keys)}  (${why})`);
  await disconnectDB();
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});