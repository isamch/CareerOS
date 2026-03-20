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

  if (content.includes('react-router-dom')) {
    // Replace imports
    content = content.replace(/import\s+\{([^}]*)\}\s+from\s+['"]react-router-dom['"];/g, (match, importsStr) => {
      let imports = importsStr.split(',').map(s => s.trim());
      let nextNav = [];
      let nextLink = false;
      
      imports.forEach(imp => {
        if (imp === 'useNavigate') nextNav.push('useRouter as useNavigate');
        else if (imp === 'useLocation') nextNav.push('usePathname as useLocation');
        else if (imp === 'useParams') nextNav.push('useParams');
        else if (imp === 'Link') nextLink = true;
        // ignore BrowserRouter, Routes, Route, Navigate
      });

      let res = '';
      if (nextNav.length > 0) res += `import { ${nextNav.join(', ')} } from 'next/navigation';\n`;
      if (nextLink) res += `import Link from 'next/link';\n`;
      return res;
    });
    
    // Replace Navigate component usages
    content = content.replace(/<Navigate\s+to=(["'].*?["'])\s+replace\s*\/?>(<\/Navigate>)?/g, 'null /* Navigate removed */');

    changed = true;
  }

  if (changed) {
    fs.writeFileSync(file, content);
    console.log('Updated: ' + file);
  }
});
