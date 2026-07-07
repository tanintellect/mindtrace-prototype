const fs = require('fs');
const path = require('path');

const iconsDir = path.join(__dirname, 'public', 'icons');
if (!fs.existsSync(iconsDir)){
    fs.mkdirSync(iconsDir, { recursive: true });
}

// 192x192 blue solid png
const base64_192 = 'iVBORw0KGgoAAAANSUhEUgAAAMAAAADACAMAAABlS43nAAAAA1BMVEU9WpDe+v24AAAANElEQVR4nO3BMQEAAADCoPVPbQwfoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADgEQFMAAHTyN2fAAAAAElFTkSuQmCC';

// 512x512 blue solid png
const base64_512 = 'iVBORw0KGgoAAAANSUhEUgAAAgAAAAIACAMAAADD3C76AAAAA1BMVEU9WpDe+v24AAAANElEQVR4nO3BMQEAAADCoPVPbQwfoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADgEQFMAAHTyN2fAAAAAElFTkSuQmCC';

fs.writeFileSync(path.join(iconsDir, 'icon-192.png'), Buffer.from(base64_192, 'base64'));
fs.writeFileSync(path.join(iconsDir, 'icon-512.png'), Buffer.from(base64_512, 'base64'));
fs.writeFileSync(path.join(iconsDir, 'icon-512-maskable.png'), Buffer.from(base64_512, 'base64'));

console.log('PWA icons created successfully in public/icons/');
