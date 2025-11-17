/**
 * Feed Manager Module
 * Handles RSS feed generation, parsing, and validation
 */

class FeedManager {
    constructor() {
        this.parser = new DOMParser();
        this.serializer = new XMLSerializer();
    }

    /**
     * Generate RSS feed XML from feed settings and episodes
     */
    generateRSSFeed(feedSettings, episodes) {
        const now = new Date().toUTCString();

        let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
        xml += '<rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">\n';
        xml += '  <channel>\n';

        // Required channel elements
        xml += `    <title>${this.escapeXML(feedSettings.title)}</title>\n`;
        xml += `    <link>${this.escapeXML(feedSettings.link)}</link>\n`;

        // Atom self-referencing link (recommended)
        if (feedSettings.feedUrl) {
            xml += `    <atom:link href="${this.escapeXML(feedSettings.feedUrl)}" rel="self" type="application/rss+xml"/>\n`;
        }

        xml += `    <description>${this.escapeXML(feedSettings.description)}</description>\n`;
        xml += `    <language>${feedSettings.language}</language>\n`;
        xml += `    <lastBuildDate>${now}</lastBuildDate>\n`;

        // iTunes specific tags
        if (feedSettings.author) {
            xml += `    <itunes:author>${this.escapeXML(feedSettings.author)}</itunes:author>\n`;
        }

        if (feedSettings.category) {
            xml += `    <itunes:category text="${this.escapeXML(feedSettings.category)}">\n`;
            if (feedSettings.subcategory) {
                xml += `      <itunes:category text="${this.escapeXML(feedSettings.subcategory)}"/>\n`;
            }
            xml += `    </itunes:category>\n`;
        }

        if (feedSettings.explicit) {
            // Convert yes/no to true/false for iTunes compliance
            const explicitValue = (feedSettings.explicit === 'yes' || feedSettings.explicit === 'true') ? 'true' : 'false';
            xml += `    <itunes:explicit>${explicitValue}</itunes:explicit>\n`;
        }

        if (feedSettings.email) {
            xml += `    <itunes:email>${this.escapeXML(feedSettings.email)}</itunes:email>\n`;
        }

        // iTunes owner tag (required for proper author display)
        if (feedSettings.author || feedSettings.email) {
            xml += `    <itunes:owner>\n`;
            if (feedSettings.author) {
                xml += `      <itunes:name>${this.escapeXML(feedSettings.author)}</itunes:name>\n`;
            }
            if (feedSettings.email) {
                xml += `      <itunes:email>${this.escapeXML(feedSettings.email)}</itunes:email>\n`;
            }
            xml += `    </itunes:owner>\n`;
        }

        // iTunes type tag (episodic or serial)
        // Default to episodic if not specified
        const podcastType = feedSettings.podcastType || 'episodic';
        xml += `    <itunes:type>${podcastType}</itunes:type>\n`;

        if (feedSettings.image) {
            xml += `    <itunes:image href="${this.escapeXML(feedSettings.image)}"/>\n`;
            xml += `    <image>\n`;
            xml += `      <url>${this.escapeXML(feedSettings.image)}</url>\n`;
            xml += `      <title>${this.escapeXML(feedSettings.title)}</title>\n`;
            xml += `      <link>${this.escapeXML(feedSettings.link)}</link>\n`;
            xml += `    </image>\n`;
        }

        // Sort episodes by publish date (newest first)
        const sortedEpisodes = [...episodes].sort((a, b) => {
            return new Date(b.pubDate) - new Date(a.pubDate);
        });

        // Add episodes
        sortedEpisodes.forEach(episode => {
            xml += this.generateEpisodeXML(episode);
        });

        xml += '  </channel>\n';
        xml += '</rss>';

        return xml;
    }

    /**
     * Generate XML for a single episode
     */
    generateEpisodeXML(episode) {
        let xml = '    <item>\n';
        xml += `      <title>${this.escapeXML(episode.title)}</title>\n`;
        xml += `      <description>${this.escapeXML(episode.description)}</description>\n`;

        // Add iTunes summary (same as description for basic compatibility)
        xml += `      <itunes:summary>${this.escapeXML(episode.description)}</itunes:summary>\n`;

        // Add content:encoded with HTML for Apple Podcasts Episode Notes
        const htmlContent = this.convertToHTML(episode.description);
        xml += `      <content:encoded><![CDATA[${htmlContent}]]></content:encoded>\n`;

        // Add episode link if available
        if (episode.link) {
            xml += `      <link>${this.escapeXML(episode.link)}</link>\n`;
        }

        xml += `      <pubDate>${new Date(episode.pubDate).toUTCString()}</pubDate>\n`;
        xml += `      <guid isPermaLink="false">${this.escapeXML(episode.guid || episode.id)}</guid>\n`;

        if (episode.audioUrl) {
            // Determine mime type from URL extension
            const mimeType = this.getMimeType(episode.audioUrl);
            // Use actual file size if available, otherwise default to 0
            const length = episode.fileSize || episode.length || "0";
            xml += `      <enclosure url="${this.escapeXML(episode.audioUrl)}" type="${mimeType}" length="${length}"/>\n`;
        }

        if (episode.duration) {
            xml += `      <itunes:duration>${this.escapeXML(episode.duration)}</itunes:duration>\n`;
        }

        // Add season and episode numbers for episodic podcasts
        if (episode.season) {
            xml += `      <itunes:season>${episode.season}</itunes:season>\n`;
        }
        
        if (episode.episodeNumber) {
            xml += `      <itunes:episode>${episode.episodeNumber}</itunes:episode>\n`;
        }

        xml += '    </item>\n';
        return xml;
    }

    /**
     * Parse RSS feed XML and extract feed settings and episodes
     */
    parseRSSFeed(xmlString) {
        try {
            console.log('Parsing RSS feed...');
            const xmlDoc = this.parser.parseFromString(xmlString, 'text/xml');

            // Check for parsing errors
            const parserError = xmlDoc.querySelector('parsererror');
            if (parserError) {
                console.error('XML parsing error:', parserError);
                throw new Error('XML parsing error: ' + parserError.textContent);
            }

            const channel = xmlDoc.querySelector('channel');
            if (!channel) {
                throw new Error('Invalid RSS feed: No channel element found');
            }

            // Extract feed settings
            // Try different namespace approaches for better compatibility
            const categoryElement = channel.querySelector('itunes\\:category') || channel.querySelector('[itunes\\:category]') || channel.querySelector('category');
            const subcategoryElement = categoryElement ? (categoryElement.querySelector('itunes\\:category') || categoryElement.querySelector('[itunes\\:category]') || categoryElement.querySelector('category')) : null;

            const feedSettings = {
                title: this.getElementText(channel, 'title'),
                link: this.getElementText(channel, 'link'),
                description: this.getElementText(channel, 'description'),
                language: this.getElementText(channel, 'language') || 'en',
                author: this.getElementText(channel, 'itunes\\:author') || this.getElementText(channel, 'author'),
                email: this.getElementText(channel, 'itunes\\:email') || this.getElementText(channel, 'email'),
                category: this.getAttributeText(channel, 'itunes\\:category', 'text') || this.getAttributeText(channel, 'category', 'text') || 'Education',
                subcategory: subcategoryElement ? subcategoryElement.getAttribute('text') : '',
                explicit: this.getElementText(channel, 'itunes\\:explicit') || this.getElementText(channel, 'explicit') || 'false',
                feedUrl: this.getAttributeText(channel, 'atom\\:link', 'href') || this.getAttributeText(channel, 'link[rel="self"]', 'href') || '',
                image: this.getAttributeText(channel, 'itunes\\:image', 'href') || this.getElementText(channel, 'image > url') || this.getElementText(channel, 'image')
            };

            // Extract episodes
            const items = xmlDoc.querySelectorAll('item');
            const episodes = [];

            items.forEach((item, index) => {
                const episode = {
                    id: this.generateId(),
                    title: this.getElementText(item, 'title'),
                    description: this.getElementText(item, 'description'),
                    link: this.getElementText(item, 'link'),
                    audioUrl: this.getAttributeText(item, 'enclosure', 'url') || this.getElementText(item, 'enclosure'),
                    fileSize: this.getAttributeText(item, 'enclosure', 'length') || '0',
                    pubDate: this.parseDate(this.getElementText(item, 'pubDate')),
                    guid: this.getElementText(item, 'guid'),
                    duration: this.getElementText(item, 'itunes\\:duration') || this.getElementText(item, 'duration') || '',
                    season: parseInt(this.getElementText(item, 'itunes\\:season') || this.getElementText(item, 'season')) || null,
                    episodeNumber: parseInt(this.getElementText(item, 'itunes\\:episode') || this.getElementText(item, 'episode')) || null
                };

                episodes.push(episode);
            });

            console.log('Parsed feed settings:', feedSettings);
            console.log('Parsed episodes count:', episodes.length);
            
            return {
                feedSettings,
                episodes
            };
        } catch (error) {
            console.error('Error parsing RSS feed:', error);
            throw error;
        }
    }

    /**
     * Helper: Get text content from element
     */
    getElementText(parent, selector) {
        // Try multiple approaches for namespace compatibility
        let element = parent.querySelector(selector);
        
        // If selector contains namespace, try without it
        if (!element && selector.includes(':')) {
            const simplifiedSelector = selector.split(':').pop();
            element = parent.querySelector(simplifiedSelector);
        }
        
        // Try getElementsByTagName for better namespace support
        if (!element && selector.includes(':')) {
            const tagName = selector.split(':').pop();
            const elements = parent.getElementsByTagName(tagName);
            if (elements.length > 0) {
                element = elements[0];
            }
        }
        
        return element ? element.textContent.trim() : '';
    }

    /**
     * Helper: Get attribute value from element
     */
    getAttributeText(parent, selector, attribute) {
        // Try multiple approaches for namespace compatibility
        let element = parent.querySelector(selector);
        
        // If selector contains namespace, try without it
        if (!element && selector.includes(':')) {
            const simplifiedSelector = selector.split(':').pop();
            element = parent.querySelector(simplifiedSelector);
        }
        
        // Try getElementsByTagName for better namespace support
        if (!element && selector.includes(':')) {
            const tagName = selector.split(':').pop();
            const elements = parent.getElementsByTagName(tagName);
            if (elements.length > 0) {
                element = elements[0];
            }
        }
        
        return element ? element.getAttribute(attribute) : '';
    }

    /**
     * Helper: Parse date string to ISO format
     */
    parseDate(dateString) {
        if (!dateString) return new Date().toISOString();

        try {
            return new Date(dateString).toISOString();
        } catch (error) {
            return new Date().toISOString();
        }
    }

    /**
     * Helper: Escape XML special characters
     */
    escapeXML(str) {
        if (!str) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&apos;');
    }

    /**
     * Helper: Convert plain text to HTML for content:encoded
     */
    convertToHTML(text) {
        if (!text) return '';

        // Split by double line breaks to create paragraphs
        const paragraphs = text.split(/\n\n+/);

        // Convert each paragraph
        const htmlParagraphs = paragraphs.map(para => {
            // Convert single line breaks to <br> tags
            const withBreaks = para.replace(/\n/g, '<br>');
            return `<p>${withBreaks}</p>`;
        });

        return htmlParagraphs.join('\n');
    }

    /**
     * Helper: Determine MIME type from file extension
     */
    getMimeType(url) {
        const extension = url.split('.').pop().toLowerCase().split('?')[0];

        const mimeTypes = {
            'mp3': 'audio/mpeg',
            'm4a': 'audio/x-m4a',
            'mp4': 'video/mp4',
            'mov': 'video/quicktime',
            'ogg': 'audio/ogg',
            'wav': 'audio/wav'
        };

        return mimeTypes[extension] || 'audio/mpeg';
    }

    /**
     * Helper: Generate unique ID
     */
    generateId() {
        return `episode-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }

    /**
     * Validate feed data
     */
    validateFeed(feedSettings, episodes) {
        const errors = [];

        // Validate feed settings
        if (!feedSettings.title) errors.push('Feed title is required');
        if (!feedSettings.link) errors.push('Feed link is required');
        if (!feedSettings.description) errors.push('Feed description is required');

        // Validate URL format
        if (feedSettings.link && !this.isValidURL(feedSettings.link)) {
            errors.push('Feed link must be a valid URL');
        }

        if (feedSettings.image && !this.isValidURL(feedSettings.image)) {
            errors.push('Image URL must be a valid URL');
        }

        // Validate episodes
        episodes.forEach((episode, index) => {
            if (!episode.title) errors.push(`Episode ${index + 1}: Title is required`);
            if (!episode.audioUrl) errors.push(`Episode ${index + 1}: Media URL is required`);
            if (episode.audioUrl && !this.isValidURL(episode.audioUrl)) {
                errors.push(`Episode ${index + 1}: Media URL must be valid`);
            }
        });

        return {
            valid: errors.length === 0,
            errors
        };
    }

    /**
     * Helper: Validate URL
     */
    isValidURL(string) {
        try {
            new URL(string);
            return true;
        } catch (_) {
            return false;
        }
    }

    /**
     * Import feed from URL
     */
    async importFromURL(url) {
        try {
            const response = await fetch(url);
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const xmlText = await response.text();
            return this.parseRSSFeed(xmlText);
        } catch (error) {
            console.error('Error importing from URL:', error);
            throw error;
        }
    }

    /**
     * Import feed from file
     */
    async importFromFile(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();

            reader.onload = (e) => {
                try {
                    const xmlText = e.target.result;
                    const data = this.parseRSSFeed(xmlText);
                    resolve(data);
                } catch (error) {
                    reject(error);
                }
            };

            reader.onerror = () => {
                reject(new Error('Failed to read file'));
            };

            reader.readAsText(file);
        });
    }

    /**
     * Detect media duration from URL
     */
    async detectMediaDuration(url) {
        return new Promise((resolve, reject) => {
            const media = new Audio();
            
            // Set up event listeners
            media.addEventListener('loadedmetadata', () => {
                const duration = media.duration;
                if (!isNaN(duration) && duration > 0) {
                    // Convert seconds to HH:MM:SS format
                    const hours = Math.floor(duration / 3600);
                    const minutes = Math.floor((duration % 3600) / 60);
                    const seconds = Math.floor(duration % 60);
                    
                    const formatted = [
                        hours.toString().padStart(2, '0'),
                        minutes.toString().padStart(2, '0'),
                        seconds.toString().padStart(2, '0')
                    ].join(':');
                    
                    resolve(formatted);
                } else {
                    reject(new Error('Could not determine duration'));
                }
            });
            
            media.addEventListener('error', () => {
                reject(new Error('Failed to load media'));
            });
            
            // Some browsers need crossOrigin for CORS
            media.crossOrigin = 'anonymous';
            
            // Start loading the media
            media.src = url;
            media.load();
            
            // Timeout after 30 seconds
            setTimeout(() => {
                media.src = '';
                reject(new Error('Timeout loading media'));
            }, 30000);
        });
    }
}

// Create global feed manager instance
window.feedManager = new FeedManager();
