const dotenv = require('dotenv');
const mongoose = require('mongoose');

dotenv.config();

const LOCAL_URI = process.env.LOCAL_MONGODB_URI || 'mongodb://127.0.0.1:27017/alangship_connect';
const ATLAS_URI = process.argv[2] || process.env.ATLAS_URI;

async function copyLocalToAtlas() {
  if (!ATLAS_URI || !ATLAS_URI.startsWith('mongodb')) {
    console.error('Usage: node server/seed/copyLocalToAtlas.js "mongodb+srv://USER:PASS@cluster.mongodb.net/alangship_connect"');
    process.exit(1);
  }

  const localConn = await mongoose.createConnection(LOCAL_URI).asPromise();
  const atlasConn = await mongoose.createConnection(ATLAS_URI, { dbName: 'alangship_connect' }).asPromise();

  try {
    console.log(`Connected Local : ${LOCAL_URI}`);
    console.log(`Connected Atlas : ${atlasConn.host}/${atlasConn.name}`);

    const collections = await localConn.db.listCollections().toArray();
    for (const col of collections) {
      const name = col.name;
      if (name.startsWith('system.')) continue;

      const docs = await localConn.db.collection(name).find({}).toArray();
      await atlasConn.db.collection(name).deleteMany({});
      if (docs.length > 0) {
        await atlasConn.db.collection(name).insertMany(docs);
      }
      console.log(`  Copied ${name}: ${docs.length} documents`);
    }

    console.log('Done! Refresh MongoDB Compass on your Atlas connection to see alangship_connect.');
  } finally {
    await localConn.close();
    await atlasConn.close();
  }
}

copyLocalToAtlas().catch((err) => {
  console.error('Copy failed:', err.message);
  process.exit(1);
});
