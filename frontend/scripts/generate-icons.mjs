import sharp from "sharp";
import { mkdir } from "node:fs/promises";

await mkdir("public/icons", {
  recursive: true,
});

const svg = `
<svg xmlns="http://www.w3.org/2000/svg"
     width="512"
     height="512"
     viewBox="0 0 192 192">

  <rect width="192"
        height="192"
        fill="#0b111b"/>

  <circle cx="96"
          cy="96"
          r="63"
          fill="#34d399"
          opacity=".1"/>

  <circle cx="96"
          cy="96"
          r="46"
          fill="#34d399"/>

  <path d="M60 69Q96 96 132 123
           M65 63Q101 90 137 117"
        fill="none"
        stroke="#0b111b"
        stroke-width="4"/>

  <path d="M72 75l-5 7
           m16 1l-5 7
           m16 1l-5 7
           m16 1l-5 7
           m16 1l-5 7"
        stroke="#0b111b"
        stroke-width="2"/>
</svg>
`;

for (const size of [192, 512]) {
  await sharp(Buffer.from(svg))
    .resize(size, size)
    .png()
    .toFile(`public/icons/icon-${size}.png`);
}

await sharp(Buffer.from(svg))
  .resize(512, 512)
  .png()
  .toFile("public/icons/maskable-512.png");

await sharp(Buffer.from(svg))
  .resize(180, 180)
  .png()
  .toFile("public/icons/apple-touch-icon.png");

console.log("PWA icons generated successfully.");