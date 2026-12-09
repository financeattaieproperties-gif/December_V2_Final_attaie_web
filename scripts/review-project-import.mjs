import fs from 'node:fs/promises';
import path from 'node:path';
import { reviewProjectImport } from '../shared/project-import-review.mjs';

async function main() {
  if(process.argv.length!==3) throw new Error('Usage: node scripts/review-project-import.mjs <private-manifest.json>');
  const file=path.resolve(process.argv[2]);
  const stat=await fs.stat(file);
  if(!stat.isFile()||stat.size>5*1024*1024) throw new Error('Manifest must be a file no larger than 5 MB');
  const review=reviewProjectImport(JSON.parse(await fs.readFile(file,'utf8')));
  const root=await fs.realpath(path.dirname(file));
  for(const asset of review.assets) {
    const assetPath=await fs.realpath(path.resolve(root,asset));
    if(!assetPath.startsWith(root+path.sep)||!(await fs.stat(assetPath)).isFile()) throw new Error('Invalid or missing asset: '+asset);
  }
  console.log(JSON.stringify({...review,assetFilesPresent:true},null,2));
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
