#!/bin/bash
# iconiq — generate portfolio & course imagery for the new build
set -u
P=/home/z/my-project/public/images/portfolio
C=/home/z/my-project/public/images/covers
mkdir -p "$P" "$C"

gen() { # $1 out, $2 size, $3 prompt
  if [ -s "$1" ]; then echo "SKIP $(basename $1)"; return; fi
  z-ai image -p "$3" -o "$1" -s "$2" >/dev/null 2>&1 \
    && echo "OK   $(basename $1) $(stat -c%s "$1")B" \
    || echo "FAIL $(basename $1)"
}

gen "$P/fliers.jpg"        1152x864 "Professional graphic design mockup of a vibrant event flier lying on a white table, bold typography, colorful geometric shapes, flat lay photography, high quality, detailed"
gen "$P/posters.jpg"       1152x864 "Graphic design mockup of bold music festival posters pasted on a wall, dramatic typography, vivid colors, studio lighting, high quality, detailed"
gen "$P/business-cards.jpg" 1152x864 "Elegant business card design mockup, stack of premium cards on white surface, minimal luxury branding, letterpress detail, professional product photography, high quality"
gen "$P/logos.jpg"         1152x864 "Logo design presentation board mockup, brand identity showcase with logo variations on white paper, designer workspace, professional, high quality, detailed"
gen "$P/social-media.jpg"  1152x864 "Social media post design mockup, set of colorful instagram post templates displayed on smartphone and printed cards, modern graphic design, high quality"
gen "$P/banners.jpg"       1152x864 "Large outdoor banner design mockup, event banner with bold typography and vibrant graphics mounted on wall, professional advertising design, high quality, detailed"
gen "$P/invitations.jpg"   1152x864 "Elegant wedding invitation card design mockup, printed invitation suite with envelope on textured paper, premium stationery, soft studio light, high quality"
gen "$P/brochures.jpg"     1152x864 "Tri-fold brochure design mockup, open colorful brochure on white background, clean corporate layout, professional print design, high quality, detailed"
gen "$C/design-fundamentals.jpg" 1152x864 "Course cover art: typography design workspace with laptop showing design software, color swatches and sketches on desk, top view, professional, high quality"
gen "$C/poster-design-pro.jpg"   1152x864 "Course cover art: designer pinning bold poster layouts on studio wall, printed posters with strong typography, creative studio, high quality"
gen "$C/brand-identity.jpg"      1152x864 "Course cover art: brand identity design flat lay with logo sketches, business cards and brand guideline book, minimal desk, professional, high quality"

echo "---- done ----"
ls -la "$P" "$C"
