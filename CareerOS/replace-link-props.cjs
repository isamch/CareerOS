const fs = require('fs');
const path = require('path');

function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    file = path.join(dir, file);
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) {
      results = results.concat(walk(file));
    } else {
      if (file.endsWith('.tsx') || file.endsWith('.ts')) results.push(file);
    }
  });
  return results;
}

const files = walk(path.join(__dirname, 'src'));

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  let changed = false;

  // Replace <Link to=... to <Link href=...
  if (content.match(/<Link\b[^>]*\bto[\s=]/)) {
    content = content.replace(/(<Link\b[^>]*?)\bto(\s*=)/g, '$1href$2');
    changed = true;
  }

  if (changed) {
    fs.writeFileSync(file, content);
    console.log('Updated Link in: ' + file);
  }
});
