const fs = require('fs');

const imageBuffer = fs.readFileSync('public/qcc-logo.png');
const base64String = imageBuffer.toString('base64');
const dataUrl = `data:image/png;base64,${base64String}`;

console.log('export const COMPANY_LOGO_BASE64 = `' + dataUrl + '`');
