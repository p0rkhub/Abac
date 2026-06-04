/**
 * scripts/generate-icon.js — Application icon generator
 *
 * Generates public/icon.ico from an SVG source using two npm packages:
 *   sharp      — rasterizes the SVG to a PNG buffer (Node.js image processing)
 *   png-to-ico — converts a PNG buffer to the ICO format Windows requires
 *
 * This script runs as part of `npm run package` (via the "generate-icon" script
 * in package.json) so the icon is always up-to-date before a release build.
 * It can also be run standalone: `node scripts/generate-icon.js`
 *
 * Icon design:
 *   Dark navy rounded square (#1a1a2e) with a purple ∑ (sigma) symbol (#a78bfa).
 *   The sigma is the mathematical summation symbol, reflecting the "Abac" name
 *   (short for abacus) and the app's scientific calculator identity.
 *   The purple accent contrasts cleanly against the dark background at small sizes.
 *
 * Output: public/icon.ico (256×256, single frame)
 *   Windows displays this icon in:
 *     - The window title bar
 *     - The taskbar button
 *     - The portable exe file itself (shown in Explorer)
 *     - Alt-Tab switcher
 */

const sharp     = require('sharp');
const pngToIco  = require('png-to-ico');
const fs        = require('fs');
const path      = require('path');

/**
 * SVG source for the icon.
 *
 * Designed at 256×256 (the largest ICO frame size Windows uses).
 * Key design choices:
 *   rx="40"       — rounded corners to match the calculator card's border-radius
 *   font-size="160" — large enough for the symbol to be clear at 32×32 (taskbar)
 *   &#x2211;      — Unicode code point for ∑ (HTML entity, avoids encoding issues)
 *   y="190"       — vertically centers the glyph accounting for baseline offset
 *                   (text is positioned by its baseline, not its visual center)
 */
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
  <rect width="256" height="256" rx="40" fill="#1a1a2e"/>
  <text x="128" y="190" text-anchor="middle"
        font-family="serif" font-size="160" fill="#a78bfa">&#x2211;</text>
</svg>`;

/**
 * generate — async main function that runs the full SVG → PNG → ICO pipeline.
 *
 * Steps:
 *   1. Pass the SVG string to sharp as a Buffer. sharp uses libvips internally
 *      to rasterize the SVG at the target resolution.
 *   2. Resize to exactly 256×256 (sharp may choose a slightly different size
 *      from the SVG viewBox; resize ensures the output is the right dimensions).
 *   3. Convert to PNG format as an in-memory Buffer (no intermediate file needed).
 *   4. Pass the PNG buffer to png-to-ico, which wraps it in the ICO container
 *      format. We pass a single-element array; png-to-ico supports multiple
 *      frames (different sizes) for multi-resolution ICOs, but one 256×256
 *      frame is sufficient for modern Windows.
 *   5. Ensure the public/ directory exists, then write the ICO buffer to disk.
 */
async function generate() {
  // Step 1–3: SVG → PNG buffer via sharp
  const png = await sharp(Buffer.from(svg))
    .resize(256, 256)
    .png()
    .toBuffer();

  // Step 4: PNG buffer → ICO buffer
  const ico = await pngToIco([png]);

  // Step 5: Write to disk (create public/ if it doesn't exist)
  fs.mkdirSync(path.join(__dirname, '../public'), { recursive: true });
  fs.writeFileSync(path.join(__dirname, '../public/icon.ico'), ico);

  console.log('Icon generated: public/icon.ico');
}

generate();
