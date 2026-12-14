import { initSchema } from './db.js';
import { seedStarterData, importFullDatasets, importFullInterlinear } from './seedData.js';

async function main() {
  console.log('Initializing SQLite schema...');
  initSchema();

  console.log('Seeding starter metadata, sample passages, interlinear & lexicon...');
  seedStarterData();

  if (process.argv.includes('--web')) {
    console.log('Downloading full World English Bible (WEB)...');
    const res = await importFullDatasets(['WEB']);
    console.log('WEB import result:', JSON.stringify(res, null, 2));
  }

  if (process.argv.includes('--interlinear')) {
    console.log('Downloading full 66-book STEPBible interlinear (TAGNT + TAHOT)...');
    const res = await importFullInterlinear();
    console.log('Interlinear import result:', JSON.stringify(res, null, 2));
  }

  if (process.argv.includes('--full')) {
    console.log('Downloading full public-domain Bibles (KJV, WEB, ASV, BSB) and Strong’s Lexicon...');
    const res = await importFullDatasets(['KJV', 'WEB', 'ASV', 'BSB']);
    console.log('Full dataset import result:', JSON.stringify(res, null, 2));
    console.log('Downloading full 66-book STEPBible interlinear (TAGNT + TAHOT)...');
    const interRes = await importFullInterlinear();
    console.log('Interlinear import result:', JSON.stringify(interRes, null, 2));
  }
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
