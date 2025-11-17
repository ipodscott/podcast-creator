/**
 * Main Application Script
 * Handles UI interactions and application logic
 */

class PodcastBuilder {
    constructor() {
        this.currentEpisodeId = null;
        this.init();
    }

    init() {
        // Initialize theme
        this.initTheme();

        // Load saved data
        this.loadFeedSettings();
        this.loadEpisodes();

        // Setup event listeners
        this.setupEventListeners();

        // Register service worker
        this.registerServiceWorker();
    }

    initTheme() {
        const settings = storage.getSettings();
        const theme = settings.theme || 'light';
        document.documentElement.setAttribute('data-theme', theme);
    }

    setupEventListeners() {
        // Theme toggle
        const themeToggle = document.getElementById('themeToggle');
        if (themeToggle) {
            themeToggle.addEventListener('click', () => this.toggleTheme());
        }


        // Feed settings form
        const feedForm = document.getElementById('feedSettingsForm');
        if (feedForm) {
            feedForm.addEventListener('submit', (e) => this.saveFeedSettings(e));
        }

        // Feed settings toggle
        const toggleFeedSettings = document.getElementById('toggleFeedSettings');
        if (toggleFeedSettings) {
            toggleFeedSettings.addEventListener('click', () => this.toggleSection('feedSettingsContent', toggleFeedSettings));
        }

        // Import/Export
        const importBtn = document.getElementById('importBtn');
        const exportBtn = document.getElementById('exportBtn');
        const importFile = document.getElementById('importFile');

        if (importBtn) {
            importBtn.addEventListener('click', () => importFile.click());
        }

        if (importFile) {
            importFile.addEventListener('change', (e) => this.handleImport(e));
        }

        if (exportBtn) {
            exportBtn.addEventListener('click', () => this.exportFeed());
        }

        // Episode modal
        const addEpisodeBtn = document.getElementById('addEpisodeBtn');
        const closeModal = document.getElementById('closeModal');
        const cancelEpisode = document.getElementById('cancelEpisode');
        const episodeForm = document.getElementById('episodeForm');

        if (addEpisodeBtn) {
            addEpisodeBtn.addEventListener('click', () => this.openEpisodeModal());
        }

        if (closeModal) {
            closeModal.addEventListener('click', () => this.closeEpisodeModal());
        }

        if (cancelEpisode) {
            cancelEpisode.addEventListener('click', () => this.closeEpisodeModal());
        }

        if (episodeForm) {
            episodeForm.addEventListener('submit', (e) => this.saveEpisode(e));
        }

        // Close modal on background click
        const modal = document.getElementById('episodeModal');
        if (modal) {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    this.closeEpisodeModal();
                }
            });
        }

        // Auto-detect duration when audio URL changes
        const audioUrlInput = document.getElementById('episodeAudioUrl');
        const durationInput = document.getElementById('episodeDuration');
        
        if (audioUrlInput) {
            let detectionTimeout;
            
            audioUrlInput.addEventListener('input', (e) => {
                clearTimeout(detectionTimeout);
                
                // Only detect if URL looks valid and duration is empty
                const url = e.target.value.trim();
                if (url && durationInput && !durationInput.value) {
                    // Wait 1 second after user stops typing
                    detectionTimeout = setTimeout(async () => {
                        await this.detectAndSetDuration(url);
                    }, 1000);
                }
            });
        }
    }

    toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';

        document.documentElement.setAttribute('data-theme', newTheme);
        storage.saveSettings({ theme: newTheme });
    }

    toggleSection(contentId, toggleBtn) {
        const content = document.getElementById(contentId);
        if (content) {
            const isVisible = content.style.display !== 'none';
            content.style.display = isVisible ? 'none' : 'block';
            toggleBtn.classList.toggle('collapsed', isVisible);
        }
    }

    // Feed Settings
    loadFeedSettings() {
        const feedSettings = storage.getFeedSettings();

        document.getElementById('feedTitle').value = feedSettings.title || '';
        document.getElementById('feedLink').value = feedSettings.link || '';
        document.getElementById('feedDescription').value = feedSettings.description || '';
        document.getElementById('feedLanguage').value = feedSettings.language || 'en';
        document.getElementById('feedAuthor').value = feedSettings.author || '';
        document.getElementById('feedEmail').value = feedSettings.email || '';
        document.getElementById('feedCategory').value = feedSettings.category || 'Education';
        document.getElementById('feedSubcategory').value = feedSettings.subcategory || '';
        document.getElementById('feedExplicit').value = feedSettings.explicit || 'false';
        document.getElementById('feedUrl').value = feedSettings.feedUrl || '';
        document.getElementById('feedImage').value = feedSettings.image || '';
    }

    saveFeedSettings(e) {
        e.preventDefault();

        const feedData = {
            title: document.getElementById('feedTitle').value,
            link: document.getElementById('feedLink').value,
            description: document.getElementById('feedDescription').value,
            language: document.getElementById('feedLanguage').value,
            author: document.getElementById('feedAuthor').value,
            email: document.getElementById('feedEmail').value,
            category: document.getElementById('feedCategory').value,
            subcategory: document.getElementById('feedSubcategory').value,
            explicit: document.getElementById('feedExplicit').value,
            feedUrl: document.getElementById('feedUrl').value,
            image: document.getElementById('feedImage').value
        };

        if (storage.saveFeedSettings(feedData)) {
            this.showToast('Feed settings saved successfully!', 'success');
        } else {
            this.showToast('Error saving feed settings', 'error');
        }
    }

    // Episodes
    loadEpisodes() {
        const episodes = storage.getEpisodes();
        this.renderEpisodes(episodes);
    }

    renderEpisodes(episodes) {
        const episodesList = document.getElementById('episodesList');

        if (!episodesList) return;

        if (episodes.length === 0) {
            episodesList.innerHTML = `
                <div class="empty-state">
                    <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                        <rect x="3" y="3" width="18" height="18" rx="2"/>
                        <line x1="9" x2="15" y1="9" y2="9"/>
                        <line x1="9" x2="15" y1="15" y2="15"/>
                    </svg>
                    <p>No episodes yet. Click "Add Episode" to get started.</p>
                </div>
            `;
            return;
        }

        // Sort episodes by publish date (newest first)
        const sortedEpisodes = [...episodes].sort((a, b) => {
            return new Date(b.pubDate) - new Date(a.pubDate);
        });

        episodesList.innerHTML = sortedEpisodes.map(episode => this.renderEpisodeCard(episode)).join('');

        // Add event listeners to episode actions
        this.setupEpisodeEventListeners();
    }

    renderEpisodeCard(episode) {
        const pubDate = new Date(episode.pubDate).toLocaleDateString();
        const mediaType = this.getMediaType(episode.audioUrl);
        
        // Build display title with episode number if available
        let displayTitle = episode.title;
        if (episode.episodeNumber) {
            displayTitle = `Ep.${episode.episodeNumber} ${episode.title}`;
        }

        return `
            <div class="episode-card" data-id="${episode.id}">
                <div class="episode-header">
                    <div class="episode-info">
                        <h3>${this.escapeHTML(displayTitle)}</h3>
                        <div class="episode-meta">
                            <span>📅 ${pubDate}</span>
                            ${episode.duration ? `<span>⏱️ ${episode.duration}</span>` : ''}
                            ${episode.season ? `<span>📺 Season ${episode.season}</span>` : ''}
                        </div>
                    </div>
                    <div class="episode-actions">
                        <button class="edit-btn" data-id="${episode.id}">Edit</button>
                        <button class="delete-btn" data-id="${episode.id}">Delete</button>
                    </div>
                </div>
                <p class="episode-description">${this.escapeHTML(episode.description).substring(0, 200)}${episode.description.length > 200 ? '...' : ''}</p>
                ${episode.audioUrl ? `
                    <div class="episode-player">
                        ${mediaType === 'video'
                            ? `<video controls><source src="${episode.audioUrl}">Your browser does not support the video tag.</video>`
                            : `<audio controls><source src="${episode.audioUrl}">Your browser does not support the audio tag.</audio>`
                        }
                    </div>
                ` : ''}
            </div>
        `;
    }

    setupEpisodeEventListeners() {
        // Edit buttons
        document.querySelectorAll('.edit-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.target.getAttribute('data-id');
                this.editEpisode(id);
            });
        });

        // Delete buttons
        document.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.target.getAttribute('data-id');
                this.deleteEpisode(id);
            });
        });
    }

    openEpisodeModal(episodeId = null) {
        const modal = document.getElementById('episodeModal');
        const form = document.getElementById('episodeForm');
        const modalTitle = document.getElementById('modalTitle');

        this.currentEpisodeId = episodeId;

        if (episodeId) {
            // Edit mode
            modalTitle.textContent = 'Edit Episode';
            const episode = storage.getEpisodeById(episodeId);

            if (episode) {
                document.getElementById('episodeId').value = episode.id;
                document.getElementById('episodeTitle').value = episode.title;
                document.getElementById('episodeDescription').value = episode.description;
                document.getElementById('episodeAudioUrl').value = episode.audioUrl;
                document.getElementById('episodeLink').value = episode.link || '';
                document.getElementById('episodeFileSize').value = episode.fileSize || '';
                document.getElementById('episodePubDate').value = this.formatDateForInput(episode.pubDate);
                document.getElementById('episodeDuration').value = episode.duration || '';
                document.getElementById('episodeGuid').value = episode.guid || '';
                document.getElementById('episodeSeason').value = episode.season || '';
                document.getElementById('episodeNumber').value = episode.episodeNumber || '';
            }
        } else {
            // Add mode
            modalTitle.textContent = 'Add Episode';
            form.reset();
            document.getElementById('episodePubDate').value = this.formatDateForInput(new Date().toISOString());
        }

        modal.style.display = 'flex';
    }

    closeEpisodeModal() {
        const modal = document.getElementById('episodeModal');
        modal.style.display = 'none';
        this.currentEpisodeId = null;
    }

    saveEpisode(e) {
        e.preventDefault();

        const episodeData = {
            title: document.getElementById('episodeTitle').value,
            description: document.getElementById('episodeDescription').value,
            audioUrl: document.getElementById('episodeAudioUrl').value,
            link: document.getElementById('episodeLink').value,
            fileSize: document.getElementById('episodeFileSize').value || '0',
            pubDate: new Date(document.getElementById('episodePubDate').value).toISOString(),
            duration: document.getElementById('episodeDuration').value,
            guid: document.getElementById('episodeGuid').value,
            season: document.getElementById('episodeSeason').value ? parseInt(document.getElementById('episodeSeason').value) : null,
            episodeNumber: document.getElementById('episodeNumber').value ? parseInt(document.getElementById('episodeNumber').value) : null
        };

        if (this.currentEpisodeId) {
            // Update existing episode
            episodeData.id = this.currentEpisodeId;
            if (storage.updateEpisode(this.currentEpisodeId, episodeData)) {
                this.showToast('Episode updated successfully!', 'success');
                this.loadEpisodes();
                this.closeEpisodeModal();
            } else {
                this.showToast('Error updating episode', 'error');
            }
        } else {
            // Add new episode
            episodeData.id = feedManager.generateId();
            episodeData.guid = episodeData.guid || episodeData.id;

            if (storage.addEpisode(episodeData)) {
                this.showToast('Episode added successfully!', 'success');
                this.loadEpisodes();
                this.closeEpisodeModal();
            } else {
                this.showToast('Error adding episode', 'error');
            }
        }
    }

    editEpisode(id) {
        this.openEpisodeModal(id);
    }

    deleteEpisode(id) {
        if (confirm('Are you sure you want to delete this episode?')) {
            if (storage.deleteEpisode(id)) {
                this.showToast('Episode deleted successfully!', 'success');
                this.loadEpisodes();
            } else {
                this.showToast('Error deleting episode', 'error');
            }
        }
    }

    // Import/Export
    async handleImport(e) {
        const file = e.target.files[0];
        if (!file) return;

        try {
            const data = await feedManager.importFromFile(file);

            if (confirm('Import this feed? This will replace your current feed settings and episodes.')) {
                storage.saveFeedSettings(data.feedSettings);
                storage.saveEpisodes(data.episodes);

                this.loadFeedSettings();
                this.loadEpisodes();

                this.showToast('Feed imported successfully!', 'success');
            }
        } catch (error) {
            console.error('Import error:', error);
            this.showToast('Error importing feed: ' + error.message, 'error');
        }

        // Reset file input
        e.target.value = '';
    }

    exportFeed() {
        const feedSettings = storage.getFeedSettings();
        const episodes = storage.getEpisodes();

        // Validate feed
        const validation = feedManager.validateFeed(feedSettings, episodes);
        if (!validation.valid) {
            alert('Please fix the following errors before exporting:\n\n' + validation.errors.join('\n'));
            return;
        }

        // Generate RSS XML
        const xmlContent = feedManager.generateRSSFeed(feedSettings, episodes);

        // Download file
        const blob = new Blob([xmlContent], { type: 'application/xml' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'feed.xml';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        this.showToast('Feed exported successfully!', 'success');
    }

    // Utilities
    formatDateForInput(isoString) {
        const date = new Date(isoString);
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');

        return `${year}-${month}-${day}T${hours}:${minutes}`;
    }

    escapeHTML(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    getMediaType(url) {
        const extension = url.split('.').pop().toLowerCase().split('?')[0];
        const videoFormats = ['mp4', 'mov', 'avi', 'webm'];
        return videoFormats.includes(extension) ? 'video' : 'audio';
    }

    showToast(message, type = 'success') {
        const toast = document.getElementById('toast');
        if (!toast) return;

        toast.textContent = message;
        toast.className = `toast ${type}`;
        toast.style.display = 'block';

        setTimeout(() => {
            toast.style.display = 'none';
        }, 3000);
    }

    async detectAndSetDuration(url) {
        const durationInput = document.getElementById('episodeDuration');
        if (!durationInput) return;
        
        // Store original value
        const originalValue = durationInput.value;
        const originalPlaceholder = durationInput.placeholder;
        
        // Show loading state
        durationInput.placeholder = 'Detecting duration...';
        durationInput.disabled = true;
        
        try {
            const duration = await feedManager.detectMediaDuration(url);
            // Only set if user hasn't manually entered a value
            if (!durationInput.value) {
                durationInput.value = duration;
                this.showToast('Duration detected: ' + duration, 'success');
            }
        } catch (error) {
            console.log('Duration detection failed:', error);
            // Restore original state if detection fails
            durationInput.value = originalValue;
        } finally {
            durationInput.disabled = false;
            durationInput.placeholder = originalPlaceholder;
        }
    }

    registerServiceWorker() {
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register('/sw.js')
                .then(registration => {
                    console.log('Service Worker registered:', registration);
                })
                .catch(error => {
                    console.log('Service Worker registration failed:', error);
                });
        }
    }
}

// Initialize app when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.app = new PodcastBuilder();
    });
} else {
    window.app = new PodcastBuilder();
}
