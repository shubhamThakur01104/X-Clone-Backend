import { MongoClient } from 'mongodb';
import { ENV } from '../util/env.js';

const createSearchIndex = async () => {
  const client = await MongoClient.connect(ENV.MONGODB_URI);

  const db = client.db();

  await db.collection('users').createSearchIndex({
    name: 'username_autocomplete',
    definition: {
      mappings: {
        fields: {
          userName: [{ type: 'autocomplete' }],
        },
      },
    },
  });

  await db.collection('posts').createSearchIndex({
    name: 'hashTags_search',
    definition: {
      mappings: {
        fields: {
          hashTags: [
            {
              type: 'autocomplete',
              analyzer: 'lucene.standard',
              tokenization: 'edgeGram',
              minGrams: 2,
              maxGrams: 15,
            },
          ],
        },
      },
    },
  });
  await client.close();
};

createSearchIndex();
