import { reserveNames } from './reserve-usernames.mjs';

const [project,...args] = process.argv.slice(2);
if (args.some(arg => !['--apply','--emulator'].includes(arg))) throw Error('Invalid option');
const apply = args.includes('--apply');
const result = await reserveNames({
  project,apply,emulator:args.includes('--emulator'),token:process.env.FIRESTORE_MIGRATION_TOKEN,
});
if (result.issues.length) {
  console.error(result.issues.join('\n'));
  console.error('Resolve these conflicts and rerun. No writes made.');
  process.exitCode = 1;
} else {
  console.log(project, result.planned.size, apply ? 'names reserved' : 'names ready to reserve (dry run)');
}
