const fs = require('fs');
const path = require('path');

// Read the logo file
const logoPath = path.join(__dirname, 'public', 'qcc-logo.png');
const logoBuffer = fs.readFileSync(logoPath);
const base64Logo = logoBuffer.toString('base64');
const dataUri = `data:image/png;base64,${base64Logo}`;

// Write to the logo-base64.ts file
const content = `// Base64 encoded company logo for PDF generation
export const COMPANY_LOGO_BASE64 = "${dataUri}";
`;

fs.writeFileSync(path.join(__dirname, 'lib', 'logo-base64.ts'), content);

console.log('✅ Logo converted successfully!');
console.log(`Logo size: ${(base64Logo.length / 1024).toFixed(2)} KB`);
