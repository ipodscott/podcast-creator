/**
 * Storage Module
 * Handles data persistence using localStorage
 */

class Storage {
    constructor() {
        this.FEED_KEY = 'podcast_feed_data';
        this.EPISODES_KEY = 'podcast_episodes';
        this.SETTINGS_KEY = 'podcast_settings';
    }

    // Feed Settings
    saveFeedSettings(feedData) {
        try {
            localStorage.setItem(this.FEED_KEY, JSON.stringify(feedData));
            return true;
        } catch (error) {
            console.error('Error saving feed settings:', error);
            return false;
        }
    }

    getFeedSettings() {
        try {
            const data = localStorage.getItem(this.FEED_KEY);
            return data ? JSON.parse(data) : this.getDefaultFeedSettings();
        } catch (error) {
            console.error('Error loading feed settings:', error);
            return this.getDefaultFeedSettings();
        }
    }

    getDefaultFeedSettings() {
        return {
            title: '',
            link: '',
            description: '',
            language: 'en',
            author: '',
            email: '',
            category: 'Education',
            subcategory: '',
            explicit: 'false',
            feedUrl: '',
            image: ''
        };
    }

    // Episodes
    saveEpisodes(episodes) {
        try {
            localStorage.setItem(this.EPISODES_KEY, JSON.stringify(episodes));
            return true;
        } catch (error) {
            console.error('Error saving episodes:', error);
            return false;
        }
    }

    getEpisodes() {
        try {
            const data = localStorage.getItem(this.EPISODES_KEY);
            return data ? JSON.parse(data) : [];
        } catch (error) {
            console.error('Error loading episodes:', error);
            return [];
        }
    }

    addEpisode(episode) {
        const episodes = this.getEpisodes();
        episodes.push(episode);
        return this.saveEpisodes(episodes);
    }

    updateEpisode(id, updatedEpisode) {
        const episodes = this.getEpisodes();
        const index = episodes.findIndex(ep => ep.id === id);

        if (index !== -1) {
            episodes[index] = { ...episodes[index], ...updatedEpisode };
            return this.saveEpisodes(episodes);
        }

        return false;
    }

    deleteEpisode(id) {
        const episodes = this.getEpisodes();
        const filtered = episodes.filter(ep => ep.id !== id);
        return this.saveEpisodes(filtered);
    }

    getEpisodeById(id) {
        const episodes = this.getEpisodes();
        return episodes.find(ep => ep.id === id);
    }

    // App Settings
    saveSettings(settings) {
        try {
            const currentSettings = this.getSettings();
            const newSettings = { ...currentSettings, ...settings };
            localStorage.setItem(this.SETTINGS_KEY, JSON.stringify(newSettings));
            return true;
        } catch (error) {
            console.error('Error saving settings:', error);
            return false;
        }
    }

    getSettings() {
        try {
            const data = localStorage.getItem(this.SETTINGS_KEY);
            return data ? JSON.parse(data) : this.getDefaultSettings();
        } catch (error) {
            console.error('Error loading settings:', error);
            return this.getDefaultSettings();
        }
    }

    getDefaultSettings() {
        return {
            theme: 'light',
            autoBackup: true
        };
    }

    // Import/Export All Data
    exportAllData() {
        return {
            feed: this.getFeedSettings(),
            episodes: this.getEpisodes(),
            settings: this.getSettings(),
            exportDate: new Date().toISOString()
        };
    }

    importAllData(data) {
        try {
            if (data.feed) {
                this.saveFeedSettings(data.feed);
            }
            if (data.episodes) {
                this.saveEpisodes(data.episodes);
            }
            if (data.settings) {
                this.saveSettings(data.settings);
            }
            return true;
        } catch (error) {
            console.error('Error importing data:', error);
            return false;
        }
    }

    // Clear all data
    clearAllData() {
        try {
            localStorage.removeItem(this.FEED_KEY);
            localStorage.removeItem(this.EPISODES_KEY);
            localStorage.removeItem(this.SETTINGS_KEY);
            return true;
        } catch (error) {
            console.error('Error clearing data:', error);
            return false;
        }
    }

    // Storage info
    getStorageInfo() {
        try {
            let totalSize = 0;
            for (let key in localStorage) {
                if (localStorage.hasOwnProperty(key)) {
                    totalSize += localStorage[key].length + key.length;
                }
            }

            return {
                used: totalSize,
                usedKB: (totalSize / 1024).toFixed(2),
                usedMB: (totalSize / (1024 * 1024)).toFixed(2)
            };
        } catch (error) {
            console.error('Error getting storage info:', error);
            return null;
        }
    }
}

// Create global storage instance
window.storage = new Storage();
