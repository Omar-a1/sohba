const bcrypt = require("bcryptjs");
const { BCRYPT_ROUNDS } = require("./config");

const DEMO_PASSWORD = "password123";

function daysAgoIso(daysAgo, hoursOffset = 0) {
  const ms = Date.now() - (daysAgo * 24 + hoursOffset) * 60 * 60 * 1000;
  return new Date(ms).toISOString();
}

const SEED_USERS = [
  {
    fullName: "Nadia Mansour",
    username: "nadia.mansour",
    email: "nadia@sohba.app",
    bio: "Architectural book editor collecting old neighborhood maps, strong cardamom coffee, and quiet Sunday walks.",
    location: "Cairo, Egypt",
    avatarUrl: "https://i.pravatar.cc/256?u=nadia.mansour",
    daysAgo: 18,
  },
  {
    fullName: "Karim El-Sayed",
    username: "karim.elsayed",
    email: "karim@sohba.app",
    bio: "Independent filmmaker and sound designer. Always looking for late-night screening clubs and documentary recommendations.",
    location: "Alexandria, Egypt",
    avatarUrl: "https://i.pravatar.cc/256?u=karim.elsayed",
    daysAgo: 16,
  },
  {
    fullName: "Maya Haddad",
    username: "maya.haddad",
    email: "maya@sohba.app",
    bio: "Product designer focused on tactile tools and accessible typography. Weekend ceramicist and sourdough beginner.",
    location: "Beirut, Lebanon",
    avatarUrl: "https://i.pravatar.cc/256?u=maya.haddad",
    daysAgo: 14,
  },
  {
    fullName: "Omar Farouk",
    username: "omar.farouk",
    email: "omar@sohba.app",
    bio: "Systems engineer building open-source transit maps. Enjoys cycling before sunrise and analog film photography.",
    location: "Amman, Jordan",
    avatarUrl: "",
    daysAgo: 12,
  },
  {
    fullName: "Layla Darwish",
    username: "layla.darwish",
    email: "layla@sohba.app",
    bio: "Botanical illustrator and urban gardener keeping notes on balcony herbs, printmaking fairs, and regional cookbooks.",
    location: "Tunis, Tunisia",
    avatarUrl: "https://i.pravatar.cc/256?u=layla.darwish",
    daysAgo: 10,
  },
  {
    fullName: "Tarek Hassan",
    username: "tarek.hassan",
    email: "tarek@sohba.app",
    bio: "Coffee roaster and community radio host spinning classic funk, jazz, and North African vinyl every Thursday.",
    location: "Dubai, UAE",
    avatarUrl: "",
    daysAgo: 8,
  },
  {
    fullName: "Hannah Novak",
    username: "hannah.novak",
    email: "hannah@sohba.app",
    bio: "Archivist and digital historian working on oral history collections. Loves train travel and handwritten postcards.",
    location: "Vienna, Austria",
    avatarUrl: "https://i.pravatar.cc/256?u=hannah.novak",
    daysAgo: 6,
  },
  {
    fullName: "David Okafor",
    username: "david.okafor",
    email: "david@sohba.app",
    bio: "Frontend engineer and runner organizing small book swaps and park chess afternoons around East London.",
    location: "London, UK",
    avatarUrl: "https://i.pravatar.cc/256?u=david.okafor",
    daysAgo: 4,
  },
];

// [userUsername, friendUsername, daysAgo]
const SEED_FRIENDSHIPS = [
  ["nadia.mansour", "karim.elsayed", 12],
  ["nadia.mansour", "maya.haddad", 9],
  ["nadia.mansour", "david.okafor", 5],
  ["karim.elsayed", "maya.haddad", 11],
  ["karim.elsayed", "omar.farouk", 7],
  ["maya.haddad", "layla.darwish", 6],
];

function seedDatabase(db) {
  const { count } = db.prepare("SELECT COUNT(*) AS count FROM users").get();
  if (Number(count) > 0) {
    return { seeded: false, usersCount: Number(count), friendshipsCount: 0 };
  }

  const passwordHash = bcrypt.hashSync(DEMO_PASSWORD, BCRYPT_ROUNDS);
  const insertUser = db.prepare(`
    INSERT INTO users (full_name, username, email, password_hash, bio, location, avatar_url, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertFriendship = db.prepare(`
    INSERT OR IGNORE INTO friendships (user_id, friend_id, created_at)
    VALUES (?, ?, ?)
  `);

  const usernameToId = new Map();

  db.exec("BEGIN TRANSACTION;");
  try {
    for (const user of SEED_USERS) {
      const info = insertUser.run(
        user.fullName,
        user.username,
        user.email,
        passwordHash,
        user.bio,
        user.location,
        user.avatarUrl,
        daysAgoIso(user.daysAgo)
      );
      usernameToId.set(user.username, Number(info.lastInsertRowid));
    }

    let friendshipsCount = 0;
    for (const [userUsername, friendUsername, daysAgo] of SEED_FRIENDSHIPS) {
      const userId = usernameToId.get(userUsername);
      const friendId = usernameToId.get(friendUsername);
      if (userId && friendId) {
        const res = insertFriendship.run(userId, friendId, daysAgoIso(daysAgo));
        friendshipsCount += Number(res.changes);
      }
    }

    db.exec("COMMIT;");
    return {
      seeded: true,
      usersCount: SEED_USERS.length,
      friendshipsCount,
    };
  } catch (err) {
    db.exec("ROLLBACK;");
    throw err;
  }
}

module.exports = {
  SEED_USERS,
  SEED_FRIENDSHIPS,
  DEMO_PASSWORD,
  seedDatabase,
};
