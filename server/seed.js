const { getDb, closeDb } = require("./db");
const { seedDatabase } = require("./seedData");

try {
  const db = getDb();
  const result = seedDatabase(db);
  if (result.seeded) {
    console.log(
      `Seeded ${result.usersCount} users and ${result.friendshipsCount} friendships.`
    );
  } else {
    console.log(
      `Database already contains ${result.usersCount} users. Skipping seed.`
    );
  }
} catch (err) {
  console.error("Failed to seed database:", err);
  process.exitCode = 1;
} finally {
  closeDb();
}
