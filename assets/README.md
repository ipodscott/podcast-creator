# PWA Icons

This directory contains the app icons for the Progressive Web App.

## Current Status

The `icon.svg` file is a placeholder SVG icon. You need to generate PNG versions for the PWA to work properly.

## Required Icons

You need the following PNG icons:
- `icon-192.png` - 192x192 pixels
- `icon-512.png` - 512x512 pixels

## How to Generate PNG Icons

### Option 1: Use an online converter
1. Go to https://convertio.co/svg-png/ or https://cloudconvert.com/svg-to-png
2. Upload `icon.svg`
3. Convert to PNG at 192x192 and 512x512 resolutions
4. Save as `icon-192.png` and `icon-512.png` in this directory

### Option 2: Use ImageMagick (command line)
```bash
# Install ImageMagick if you don't have it
# macOS: brew install imagemagick
# Ubuntu/Debian: sudo apt-get install imagemagick

# Generate 192x192 icon
convert -background none -resize 192x192 icon.svg icon-192.png

# Generate 512x512 icon
convert -background none -resize 512x512 icon.svg icon-512.png
```

### Option 3: Use Inkscape (GUI)
1. Open `icon.svg` in Inkscape
2. Go to File → Export PNG Image
3. Set width to 192, height to 192, export as `icon-192.png`
4. Repeat with width 512, height 512, export as `icon-512.png`

### Option 4: Use a PWA icon generator
Visit https://www.pwabuilder.com/imageGenerator to upload your SVG and generate all required sizes.

## Custom Icons

Feel free to replace `icon.svg` with your own custom podcast icon design. Just make sure to regenerate the PNG files after making changes.

## Testing

After generating the icons, test your PWA:
1. Open the app in a browser
2. Check the browser console for any icon-related errors
3. Try installing the PWA to your home screen
4. Verify the icon appears correctly
