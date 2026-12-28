// Run only after the site operator has verified the creator and reviewed the public fields.
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import '../assets/profile.js';
const [action,handle,file] = process.argv.slice(2);
const root = new URL('../creator/',import.meta.url);
const directory = new URL('directory.json',root);
const names = JSON.parse(readFileSync(directory));
const read = path => readFileSync(path,'utf8');
const pageFile = name => new URL(name+'/index.html',root);
const marker = '<script id="publishedProfile" type="application/json">';
function generate(name,input) {
  if(!ProfilePolicy.validUsername(name)) throw Error('Invalid username');
  const page = ProfilePolicy.project(input);
  if(!page.name) throw Error('Missing display name');
  const data = JSON.stringify(page).replaceAll('<','\\u003c');
  const title = [page.name,page.role,'Enpage'].filter(Boolean).join(' · ')
    .replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const shell = read(new URL('index.html',root))
    .replaceAll('Creator portfolio — Enpage',()=>title)
    .replaceAll('="../','="../../')
    .replace('</head>',()=>marker+data+'</script></head>');
  mkdirSync(new URL(name+'/',root),{recursive:true});
  writeFileSync(pageFile(name),shell);
}
if(action==='refresh'){
  for(const name of names){
    const data = read(pageFile(name)).split(marker)[1].split('</script>')[0];
    generate(name,JSON.parse(data));
  }
} else {
  if(!ProfilePolicy.validUsername(handle) || !['create','update'].includes(action))
    throw Error('Use create or update, username and a reviewed public JSON export');
  const exists = names.includes(handle);
  if(exists !== (action==='update') || exists !== existsSync(pageFile(handle)))
    throw Error('Username taken or directory mismatch');
  const record = JSON.parse(read(file));
  if(record.username!==handle) throw Error('Export username mismatch');
  generate(handle,record.profile);
  if(!exists) writeFileSync(directory,JSON.stringify([...names,handle].sort())+'\n');
}
