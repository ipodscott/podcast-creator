# 🎙️ Podcast Feed Builder

A lightweight, browser-based Progressive Web App (PWA) for creating, editing, and managing podcast RSS feeds. Built with vanilla JavaScript, HTML, CSS, and optional PHP backend support. No authentication required - just open and start creating!

## ✨ Features

### Core Functionality
- ✅ **Feed Management** - Create and edit podcast RSS feeds with an intuitive form interface
- ✅ **Episode Management** - Add, edit, delete, and organize podcast episodes
- ✅ **Import/Export** - Import existing RSS feeds and export as XML
- ✅ **Media Player** - Preview audio/video files with built-in HTML5 player
- ✅ **Auto Duration Detection** - Automatically detects media duration from URLs
- ✅ **Offline Support** - Full PWA functionality with service worker caching
- ✅ **Theme Toggle** - Switch between light and dark modes
- ✅ **Local Storage** - All data persists in browser localStorage
- ✅ **No Authentication** - Open access, no login required

### Technical Features
- 📱 Progressive Web App (PWA) - Installable on mobile and desktop
- 💾 LocalStorage for offline data persistence
- 🎵 Automatic audio/video duration detection
- 🎨 Responsive design for all screen sizes
- 🌙 Dark/Light theme support
- 📦 Optional PHP backend for server-side file operations

## 📋 Requirements

### Minimum Requirements
- Modern web browser (Chrome, Firefox, Safari, Edge)
- JavaScript enabled

### For Full Functionality
- Web server (Apache, Nginx, or PHP built-in server)
- PHP 7.4+ (optional, for server-side features)

## 🚀 Quick Start

### 1. Generate PWA Icons

Before using the app, you need to generate PNG icons from the SVG template:

```bash
cd assets
# Using ImageMagick:
convert -background none -resize 192x192 icon.svg icon-192.png
convert -background none -resize 512x512 icon.svg icon-512.png
```

See `assets/README.md` for alternative methods.

### 2. Start a Local Server

**Option A: PHP Built-in Server (Recommended)**
```bash
php -S localhost:8000
```

**Option B: Python HTTP Server**
```bash
python3 -m http.server 8000
```

**Option C: Node.js HTTP Server**
```bash
npx http-server -p 8000
```

### 3. Access the Application

Open your browser and navigate to:
```
http://localhost:8000
```

You'll go directly to the podcast builder interface - no login required!

## 📁 Project Structure

```
podcast-creator/
├── index.html              # Main application interface
├── manifest.json           # PWA manifest
├── sw.js                   # Service worker for offline support
├── .htaccess              # Apache configuration
│
├── css/
│   └── main.css           # Main app styles
│
├── js/
│   ├── app.js             # Main application logic
│   ├── storage.js         # LocalStorage management
│   └── feed-manager.js    # RSS feed generation, parsing & duration detection
│
├── php/                   # Optional backend scripts
│   ├── save-feed.php      # Save feeds to server
│   ├── load-feed.php      # Load feeds from server
│   └── list-feeds.php     # List available feeds
│
└── assets/                # Icons and images
    ├── icon.svg           # SVG icon template
    ├── icon-192.png       # 192x192 PWA icon (you need to generate)
    ├── icon-512.png       # 512x512 PWA icon (you need to generate)
    └── README.md          # Icon generation instructions
```

## 📖 Usage Guide

### Creating Your Podcast Feed

1. **Set Feed Settings**
   - Fill in your podcast title, description, and website URL
   - Add author information and category
   - Upload or link to your podcast artwork (1400x1400 to 3000x3000 px)
   - Mark explicit content if applicable

2. **Add Episodes**
   - Click "Add Episode" button
   - Enter episode title and description
   - Provide direct link to audio/video file
   - Duration is automatically detected from the media URL
   - Set publish date (or modify auto-detected duration if needed)
   - Save the episode

3. **Preview Media**
   - Each episode card includes a media player
   - Click play to preview and verify your media files

4. **Export Feed**
   - Click "Export Feed" to download your `feed.xml`
   - Upload this file to your podcast hosting server
   - Submit the feed URL to podcast directories (Apple Podcasts, Spotify, etc.)

### Importing Existing Feeds

1. Click "Import Feed"
2. Select an existing `feed.xml` file from your computer
3. Confirm import (this will replace current data)
4. Edit and manage imported episodes

### Managing Data

**All data is stored locally in your browser's localStorage**

- Feed settings persist between sessions
- Episodes are saved automatically
- Use Export to backup your feed
- Clear browser data will delete all content

### Installing as PWA

**Desktop:**
- Chrome: Click install icon in address bar
- Safari: Not supported natively
- Edge: Click install icon in address bar

**Mobile:**
- iOS Safari: Tap Share → Add to Home Screen
- Android Chrome: Tap menu → Install App

## 🔧 Configuration

### Changing Theme

Click the sun/moon icon in the header to toggle between light and dark themes. Your preference is saved automatically.

### Auto Duration Detection

When you enter a media URL in the episode form:
- The app automatically detects the duration after you stop typing
- Works with audio files (MP3, M4A, etc.) and video files
- Only fills duration if the field is empty
- Shows "Detecting duration..." while loading
- May fail due to CORS restrictions or invalid URLs

### Using PHP Backend

The PHP scripts allow you to save feeds to the server:

**Save Feed to Server:**
```javascript
const feedXML = feedManager.generateRSSFeed(feedSettings, episodes);

fetch('/php/save-feed.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ xml: feedXML, filename: 'my-podcast.xml' })
});
```

**Load Feed from Server:**
```javascript
fetch('/php/load-feed.php?filename=my-podcast.xml')
    .then(res => res.json())
    .then(data => console.log(data.xml));
```

## 🌐 Deployment

### Deploy to Web Server

1. **Upload files** to your web server via FTP/SFTP
2. **Generate PWA icons** (see assets/README.md)
3. **Set permissions** (PHP scripts need write access to `feeds/` directory)
   ```bash
   mkdir feeds
   chmod 755 feeds
   ```
4. **Update manifest.json** with your domain
5. **Enable HTTPS** for PWA features (required for service workers)
6. Access your site and start building feeds!

### Deploy to Apache Server

- The `.htaccess` file is already configured
- Ensure `mod_rewrite`, `mod_headers`, and `mod_expires` are enabled
- Adjust paths in `.htaccess` if deployed in a subdirectory

### Deploy to Nginx

Create an nginx configuration:
```nginx
server {
    listen 80;
    server_name your-domain.com;
    root /path/to/podcast-creator;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location ~ \.php$ {
        fastcgi_pass unix:/var/run/php/php7.4-fpm.sock;
        fastcgi_index index.php;
        include fastcgi_params;
    }
}
```

## 🔒 Security Notes

- **No Authentication**: This version has no login/password requirements for easier access
- **Local Storage**: All data is stored in browser localStorage (not encrypted)
- **HTTPS**: Always use HTTPS in production to protect data transmission
- **Content Security Policy**: Configured in `.htaccess` for added security
- **CORS**: Duration detection may be blocked by CORS policies on some media servers

## 🚀 What's New

### Recent Updates
- **Removed Authentication** - No more login required, just open and use
- **Auto Duration Detection** - Automatically detects media duration when you enter URLs
- **Improved RSS Import** - Better handling of various RSS feed formats and namespaces
- **Enhanced Error Handling** - More robust parsing of feed data

## 🐛 Troubleshooting

### Icons Not Showing
- Make sure you generated PNG icons from the SVG template
- Check browser console for 404 errors
- Verify icon paths in `manifest.json`

### PWA Not Installing
- Ensure you're using HTTPS (required for PWA)
- Check that service worker is registered (see browser console)
- Verify `manifest.json` is accessible

### Service Worker Issues
- Clear browser cache and reload
- Unregister old service workers in DevTools → Application → Service Workers
- Check console for errors

### Import/Export Not Working
- Ensure files are valid XML
- Check browser console for parsing errors
- The improved parser handles most RSS 2.0 feeds with iTunes extensions
- Verify file permissions if using PHP backend

### Duration Detection Not Working
- Check if the media server allows cross-origin requests (CORS)
- Ensure the URL is a direct link to the media file
- Some servers may block automated requests
- You can always enter duration manually

## 📝 License

This project is open source and available for personal and commercial use.

## 🤝 Contributing

Feel free to customize and extend this application for your needs!

## 📞 Support

For issues or questions:
- Check the browser console for error messages
- Review this README for troubleshooting tips
- Ensure all files are properly uploaded and accessible

---

**Happy Podcasting! 🎧**
