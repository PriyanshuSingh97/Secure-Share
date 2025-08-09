// SecureShare - Peer-to-Peer File Sharing Application
class SecureShare {
    constructor() {
        this.peer = null;
        this.connections = new Map();
        this.selectedFiles = [];
        this.transferQueue = [];
        this.isReceiver = false;
        this.roomId = null;
        this.settings = {
            maxFileSize: 1000, // MB
            autoDownload: true,
            showWarnings: true
        };
        this.chunkSize = 16384; // 16KB chunks
        this.dangerousExtensions = [
            'exe', 'bat', 'cmd', 'com', 'scr', 'vbs', 'js', 'jar', 'app', 'deb', 'pkg', 'dmg'
        ];

        // Bind methods to preserve 'this' context
        this.showSendSection = this.showSendSection.bind(this);
        this.showReceiveSection = this.showReceiveSection.bind(this);
        this.showWelcomeSection = this.showWelcomeSection.bind(this);
        this.toggleTheme = this.toggleTheme.bind(this);
        this.openSettings = this.openSettings.bind(this);
        this.closeSettings = this.closeSettings.bind(this);

        this.init();
    }

    init() {
        console.log('Initializing SecureShare...');
        this.loadSettings();
        this.setupEventListeners();
        this.setupTheme();
        this.updateConnectionStatus('offline');
        console.log('SecureShare initialized successfully!');
    }

    // Event Listeners Setup
    setupEventListeners() {
        // Wait for DOM to be ready
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => this.bindEventListeners());
        } else {
            this.bindEventListeners();
        }
    }

    bindEventListeners() {
        console.log('Binding event listeners...');

        // Navigation buttons
        const sendBtn = document.getElementById('send-files-btn');
        const receiveBtn = document.getElementById('receive-files-btn');
        const backFromSend = document.getElementById('back-from-send');
        const backFromReceive = document.getElementById('back-from-receive');

        if (sendBtn) {
            sendBtn.addEventListener('click', (e) => {
                e.preventDefault();
                console.log('Send files button clicked');
                this.showSendSection();
            });
        }

        if (receiveBtn) {
            receiveBtn.addEventListener('click', (e) => {
                e.preventDefault();
                console.log('Receive files button clicked');
                this.showReceiveSection();
            });
        }

        if (backFromSend) {
            backFromSend.addEventListener('click', (e) => {
                e.preventDefault();
                this.showWelcomeSection();
            });
        }

        if (backFromReceive) {
            backFromReceive.addEventListener('click', (e) => {
                e.preventDefault();
                this.showWelcomeSection();
            });
        }

        // File selection
        const selectFilesBtn = document.getElementById('select-files-btn');
        const fileInput = document.getElementById('file-input');

        if (selectFilesBtn) {
            selectFilesBtn.addEventListener('click', (e) => {
                e.preventDefault();
                if (fileInput) fileInput.click();
            });
        }

        if (fileInput) {
            fileInput.addEventListener('change', (e) => this.handleFileSelection(e));
        }

        // Drag and drop
        const dropZone = document.getElementById('drop-zone');
        if (dropZone) {
            dropZone.addEventListener('dragover', (e) => this.handleDragOver(e));
            dropZone.addEventListener('dragleave', (e) => this.handleDragLeave(e));
            dropZone.addEventListener('drop', (e) => this.handleDrop(e));
            dropZone.addEventListener('click', (e) => {
                e.preventDefault();
                if (fileInput) fileInput.click();
            });
        }

        // Room connection
        const connectBtn = document.getElementById('connect-btn');
        const roomIdInput = document.getElementById('room-id-input');

        if (connectBtn) {
            connectBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.connectToRoom();
            });
        }

        if (roomIdInput) {
            roomIdInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    this.connectToRoom();
                }
            });
        }

        // Copy room ID
        const copyRoomId = document.getElementById('copy-room-id');
        if (copyRoomId) {
            copyRoomId.addEventListener('click', (e) => {
                e.preventDefault();
                this.copyRoomId();
            });
        }

        // Theme toggle
        const themeToggle = document.getElementById('theme-toggle');
        if (themeToggle) {
            themeToggle.addEventListener('click', (e) => {
                e.preventDefault();
                console.log('Theme toggle clicked');
                this.toggleTheme();
            });
        }

        // Settings
        const settingsBtn = document.getElementById('settings-btn');
        const settingsClose = document.getElementById('settings-close');

        if (settingsBtn) {
            settingsBtn.addEventListener('click', (e) => {
                e.preventDefault();
                console.log('Settings button clicked');
                this.openSettings();
            });
        }

        if (settingsClose) {
            settingsClose.addEventListener('click', (e) => {
                e.preventDefault();
                this.closeSettings();
            });
        }

        // Settings controls
        const maxFileSize = document.getElementById('max-file-size');
        const autoDownload = document.getElementById('auto-download');
        const showWarnings = document.getElementById('show-warnings');

        if (maxFileSize) {
            maxFileSize.addEventListener('change', (e) => {
                this.settings.maxFileSize = parseInt(e.target.value);
                this.saveSettings();
            });
        }

        if (autoDownload) {
            autoDownload.addEventListener('change', (e) => {
                this.settings.autoDownload = e.target.checked;
                this.saveSettings();
            });
        }

        if (showWarnings) {
            showWarnings.addEventListener('change', (e) => {
                this.settings.showWarnings = e.target.checked;
                this.saveSettings();
            });
        }

        // Click outside settings to close
        document.addEventListener('click', (e) => {
            const settingsPanel = document.getElementById('settings-panel');
            const settingsBtn = document.getElementById('settings-btn');
            if (settingsPanel && settingsBtn &&
                !settingsPanel.contains(e.target) &&
                !settingsBtn.contains(e.target) &&
                settingsPanel.classList.contains('open')) { // Only close if it's open
                this.closeSettings();
            }
        });

        console.log('Event listeners bound successfully');
    }

    // Theme Management
    setupTheme() {
        const savedTheme = localStorage.getItem('secure-share-theme') || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
        this.setTheme(savedTheme);
    }

    toggleTheme() {
        console.log('Toggling theme...');
        const currentTheme = document.documentElement.getAttribute('data-color-scheme') || 'light';
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        this.setTheme(newTheme);
    }

    setTheme(theme) {
        console.log('Setting theme to:', theme);
        document.documentElement.setAttribute('data-color-scheme', theme);
        const themeIcon = document.querySelector('.theme-icon');
        if (themeIcon) {
            themeIcon.textContent = theme === 'light' ? '☀️' : '☼︎';
            // Animate theme icon with a bounce effect
            themeIcon.style.animation = 'none'; // Reset animation
            void themeIcon.offsetWidth; // Trigger reflow
            themeIcon.style.animation = 'theme-icon-bounce 0.6s ease-out';
        }
        localStorage.setItem('secure-share-theme', theme);
    }


    // Settings Management
    loadSettings() {
        const saved = localStorage.getItem('secure-share-settings');
        if (saved) {
            try {
                this.settings = { ...this.settings, ...JSON.parse(saved) };
            } catch (e) {
                console.warn('Failed to load settings:', e);
            }
        }
        // Update UI after DOM is ready
        document.addEventListener('DOMContentLoaded', () => this.updateSettingsUI());
    }

    saveSettings() {
        localStorage.setItem('secure-share-settings', JSON.stringify(this.settings));
    }

    updateSettingsUI() {
        const maxFileSize = document.getElementById('max-file-size');
        const autoDownload = document.getElementById('auto-download');
        const showWarnings = document.getElementById('show-warnings');

        if (maxFileSize) maxFileSize.value = this.settings.maxFileSize;
        if (autoDownload) autoDownload.checked = this.settings.autoDownload;
        if (showWarnings) showWarnings.checked = this.settings.showWarnings;
    }

    openSettings() {
        console.log('Opening settings panel');
        const settingsPanel = document.getElementById('settings-panel');
        if (settingsPanel) {
            settingsPanel.classList.add('open');
        }
    }

    closeSettings() {
        console.log('Closing settings panel');
        const settingsPanel = document.getElementById('settings-panel');
        if (settingsPanel) {
            settingsPanel.classList.remove('open');
        }
    }

    // Navigation
    showWelcomeSection() {
        console.log('Showing welcome section');
        this.hideAllSections();
        const welcomeSection = document.getElementById('welcome-section');
        if (welcomeSection) {
            welcomeSection.classList.remove('hidden');
        }
        this.disconnectPeer();
    }

    showSendSection() {
        console.log('Showing send section');
        this.hideAllSections();
        const sendSection = document.getElementById('send-section');
        if (sendSection) {
            sendSection.classList.remove('hidden');
        }
        this.initializeSender();
    }

    showReceiveSection() {
        console.log('Showing receive section');
        this.hideAllSections();
        const receiveSection = document.getElementById('receive-section');
        if (receiveSection) {
            receiveSection.classList.remove('hidden');
        }
        this.isReceiver = true;
    }

    hideAllSections() {
        const sections = [
            'welcome-section',
            'send-section',
            'receive-section'
        ];

        sections.forEach(sectionId => {
            const section = document.getElementById(sectionId);
            if (section) {
                section.classList.add('hidden');
            }
        });
    }

    // Peer Connection Management
    initializeSender() {
        this.isReceiver = false;
        this.roomId = this.generateRoomId();
        const roomIdElement = document.getElementById('room-id');
        if (roomIdElement) {
            roomIdElement.textContent = this.roomId;
        }

        // Only initialize peer if PeerJS is available
        if (typeof Peer !== 'undefined') {
            this.initializePeer(this.roomId);
        } else {
            console.warn('PeerJS not available - running in demo mode');
            this.showNotification('Demo mode: PeerJS library not loaded', 'warning');
        }
    }

    generateRoomId() {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        let result = '';
        for (let i = 0; i < 8; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result;
    }

    copyRoomId() {
        const roomIdElement = document.getElementById('room-id');
        if (!roomIdElement) return;
        const roomId = roomIdElement.textContent;

        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(roomId).then(() => {
                this.showNotification('Room ID copied to clipboard!', 'success');
                this.animateCopyButton();
            }).catch(err => {
                console.warn('Clipboard API failed:', err);
                this.fallbackCopyText(roomId);
            });
        } else {
            this.fallbackCopyText(roomId);
        }
    }

    fallbackCopyText(text) {
        const textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        textArea.style.top = '-999999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        try {
            document.execCommand('copy');
            this.showNotification('Room ID copied to clipboard!', 'success');
            this.animateCopyButton();
        } catch (err) {
            console.error('Fallback copy failed:', err);
            this.showNotification('Failed to copy Room ID', 'error');
        }
        document.body.removeChild(textArea);
    }

    animateCopyButton() {
        const copyBtn = document.getElementById('copy-room-id');
        if (copyBtn) {
            // No need to change text content as the icon is now static for visual consistency.
            // The animation class will handle the visual feedback.
            copyBtn.classList.add('copied-animation'); // Add a class for CSS animation

            setTimeout(() => {
                copyBtn.classList.remove('copied-animation');
            }, 1000); // Revert after 1 second
        }
    }

    initializePeer(peerId) {
        try {
            // Commenting out PeerJS initialization to prevent server errors from unstable broker.
            // If you want to use PeerJS, uncomment these lines and ensure your broker is stable.
            this.peer = new Peer(peerId, {
                // host: 'broker-relay-production.herokuapp.com',
                // port: 443,
                // secure: true,
                // path: '/myapp',
                config: {
                    'iceServers': [
                        { urls: 'stun:stun.l.google.com:19302' },
                        { urls: 'stun:global.stun.twilio.com:3478' }
                    ]
                }
            });

            this.peer.on('open', (id) => {
                console.log('Peer connection opened with ID:', id);
                this.updateConnectionStatus('online');
                this.showNotification('Ready to share files!', 'success');
            });

            this.peer.on('connection', (conn) => {
                console.log('Incoming connection from:', conn.peer);
                this.handleIncomingConnection(conn);
            });

            this.peer.on('error', (err) => {
                console.error('Peer error:', err);
                this.updateConnectionStatus('offline');
                this.showNotification('Connection error: ' + err.message, 'error');
            });

            this.peer.on('disconnected', () => {
                console.log('Peer disconnected');
                this.updateConnectionStatus('offline');
                this.showNotification('Disconnected from peer server.', 'info');
                // Attempt to reconnect only if it was an unexpected disconnect
                if (this.peer && !this.peer.destroyed) {
                     console.log('Attempting to reconnect...');
                     this.peer.reconnect();
                }
            });

            this.peer.on('close', () => {
                console.log('Peer connection closed.');
                this.updateConnectionStatus('offline');
                this.showNotification('P2P connection closed.', 'info');
            });

        } catch (err) {
            console.error('Failed to initialize PeerJS:', err);
            this.updateConnectionStatus('offline');
            this.showNotification('Failed to initialize P2P connection. Ensure PeerJS library is loaded and network is available.', 'error');
        }
    }


    connectToRoom() {
        const roomIdInput = document.getElementById('room-id-input');
        const roomId = roomIdInput ? roomIdInput.value.trim() : '';

        if (!roomId) {
            this.showNotification('Please enter a Room ID.', 'warning');
            return;
        }

        if (this.peer && !this.peer.destroyed) {
            this.disconnectPeer(); // Disconnect existing before connecting to a new one
        }

        if (typeof Peer !== 'undefined') {
            this.initializePeer(); // Initialize PeerJS without a specific ID to generate one
            this.peer.on('open', (id) => {
                console.log('Receiver peer opened with ID:', id);
                this.roomId = roomId; // Set the room ID to connect to
                const conn = this.peer.connect(roomId, { reliable: true });
                conn.on('open', () => {
                    console.log('Connected to sender:', conn.peer);
                    this.connections.set(conn.peer, conn);
                    this.setupConnectionListeners(conn);
                    this.updateConnectionStatus('online');
                    document.getElementById('receiver-connection-text').textContent = `Connected to ${conn.peer}`;
                    this.showNotification(`Connected to room: ${roomId}`, 'success');
                    document.getElementById('receiver-progress-area').classList.remove('hidden');
                });
                conn.on('error', (err) => {
                    console.error('Connection error:', err);
                    this.showNotification(`Failed to connect to room ${roomId}: ${err.message}`, 'error');
                    this.updateConnectionStatus('offline');
                    document.getElementById('receiver-connection-text').textContent = 'Connection failed.';
                });
            });
        } else {
            console.warn('PeerJS not available - running in demo mode');
            this.showNotification('Demo mode: Cannot connect. PeerJS library not loaded.', 'warning');
        }
    }


    disconnectPeer() {
        if (this.peer) {
            console.log('Disconnecting peer...');
            this.peer.destroy(); // Close all connections and destroy the peer
            this.peer = null;
            this.connections.clear();
            this.selectedFiles = [];
            this.transferQueue = [];
            this.isReceiver = false;
            this.roomId = null;
            this.updateConnectionStatus('offline');
            this.showNotification('Disconnected.', 'info');
            this.clearFileLists();
            document.getElementById('sender-transfer-actions')?.classList.add('hidden');
            document.getElementById('sender-progress-area')?.classList.add('hidden');
            document.getElementById('receiver-progress-area')?.classList.add('hidden');
            document.getElementById('sender-connection-text').textContent = 'Waiting for recipient...';
            document.getElementById('receiver-connection-text').textContent = 'Enter Room ID to connect.';
        }
    }

    handleIncomingConnection(conn) {
        // Prevent multiple connections from the same peer, or self-connection
        if (this.connections.has(conn.peer) || conn.peer === this.peer.id) {
            console.warn('Attempted to connect to self or already connected peer, ignoring:', conn.peer);
            conn.close();
            return;
        }

        console.log('Incoming connection:', conn.peer);
        this.connections.set(conn.peer, conn);
        this.setupConnectionListeners(conn);
        this.updateConnectionStatus('online');
        document.getElementById('sender-connection-text').textContent = `Connected to: ${conn.peer}`;
        this.showNotification(`Connected to ${conn.peer}`, 'success');
        document.getElementById('sender-transfer-actions').classList.remove('hidden');
        document.getElementById('sender-progress-area').classList.remove('hidden');
    }

    setupConnectionListeners(conn) {
        conn.on('data', (data) => {
            if (data.type === 'file-metadata') {
                this.handleIncomingFileMetadata(conn.peer, data.metadata);
            } else if (data.type === 'file-chunk') {
                this.handleIncomingFileChunk(data.chunk, data.fileId, data.offset, data.isLast);
            } else if (data.type === 'transfer-complete') {
                this.handleIncomingTransferComplete(data.fileId);
            } else if (data.type === 'transfer-cancel') {
                this.handleIncomingTransferCancel(data.fileId);
            }
        });

        conn.on('close', () => {
            console.log('Connection with peer closed:', conn.peer);
            this.connections.delete(conn.peer);
            this.showNotification(`Connection with ${conn.peer} closed.`, 'info');
            if (this.connections.size === 0) {
                this.updateConnectionStatus('offline');
                if (this.isReceiver) {
                    document.getElementById('receiver-connection-text').textContent = 'Sender disconnected.';
                } else {
                    document.getElementById('sender-connection-text').textContent = 'Recipient disconnected.';
                    document.getElementById('sender-transfer-actions').classList.add('hidden');
                }
            }
        });

        conn.on('error', (err) => {
            console.error('DataConnection error:', err);
            this.showNotification(`Error with ${conn.peer}: ${err.message}`, 'error');
        });
    }

    // File Handling
    handleFileSelection(event) {
        const files = Array.from(event.target.files);
        this.addFiles(files);
        event.target.value = ''; // Clear input for re-selection
    }

    handleDragOver(event) {
        event.preventDefault();
        event.stopPropagation();
        const dropZone = document.getElementById('drop-zone');
        if (dropZone) dropZone.classList.add('drag-over');
    }

    handleDragLeave(event) {
        event.preventDefault();
        event.stopPropagation();
        const dropZone = document.getElementById('drop-zone');
        if (dropZone) dropZone.classList.remove('drag-over');
    }

    handleDrop(event) {
        event.preventDefault();
        event.stopPropagation();
        const dropZone = document.getElementById('drop-zone');
        if (dropZone) dropZone.classList.remove('drag-over');

        const files = Array.from(event.dataTransfer.files);
        this.addFiles(files);
    }

    addFiles(files) {
        if (!files || files.length === 0) return;

        const maxFileSizeMB = this.settings.maxFileSize;
        const maxFileSizeByte = maxFileSizeMB * 1024 * 1024;
        const fileListElement = document.getElementById('selected-files-list');

        files.forEach(file => {
            // Check for file size limits
            if (file.size > maxFileSizeByte) {
                this.showNotification(`File "${file.name}" (${(file.size / (1024 * 1024)).toFixed(2)} MB) exceeds the maximum allowed size of ${maxFileSizeMB} MB.`, 'error');
                return;
            }

            // Check for dangerous extensions if warnings are enabled
            const fileExtension = file.name.split('.').pop().toLowerCase();
            if (this.settings.showWarnings && this.dangerousExtensions.includes(fileExtension)) {
                if (!confirm(`Warning: The file "${file.name}" has a potentially dangerous extension (.${fileExtension}). Do you still want to add it?`)) {
                    return;
                }
            }

            // Add file to selectedFiles
            this.selectedFiles.push({
                file: file,
                id: `${file.name}-${file.size}-${Date.now()}`, // Unique ID for tracking
                progress: 0,
                status: 'pending',
                sentBytes: 0,
                conn: null // Connection for this specific transfer
            });

            // Update UI
            if (fileListElement) {
                const listItem = document.createElement('li');
                listItem.classList.add('file-list-item');
                listItem.dataset.fileId = this.selectedFiles[this.selectedFiles.length - 1].id;
                listItem.innerHTML = `
                    <span class="file-name">${file.name}</span>
                    <span class="file-size">${this.formatBytes(file.size)}</span>
                    <button class="remove-file-btn" data-file-id="${listItem.dataset.fileId}">✖</button>
                `;
                fileListElement.appendChild(listItem);

                const removeButton = listItem.querySelector('.remove-file-btn');
                if (removeButton) {
                    removeButton.addEventListener('click', (e) => this.removeFile(e.target.dataset.fileId));
                }
            }
        });

        if (this.selectedFiles.length > 0 && !this.isReceiver) {
            document.getElementById('sender-transfer-actions').classList.remove('hidden');
        }
    }

    removeFile(fileId) {
        this.selectedFiles = this.selectedFiles.filter(file => file.id !== fileId);
        const fileListItem = document.querySelector(`.file-list-item[data-file-id="${fileId}"]`);
        if (fileListItem) {
            fileListItem.remove();
        }
        if (this.selectedFiles.length === 0 && !this.isReceiver) {
            document.getElementById('sender-transfer-actions').classList.add('hidden');
        }
    }

    clearFileLists() {
        const selectedFilesList = document.getElementById('selected-files-list');
        if (selectedFilesList) selectedFilesList.innerHTML = '';
        const senderTransferList = document.getElementById('sender-transfer-list');
        if (senderTransferList) senderTransferList.innerHTML = '';
        const receiverTransferList = document.getElementById('receiver-transfer-list');
        if (receiverTransferList) receiverTransferList.innerHTML = '';
        this.selectedFiles = [];
        this.transferQueue = [];
    }

    // Transfer Management (Sender)
    startTransfer() {
        if (this.connections.size === 0) {
            this.showNotification('No recipient connected. Please wait for a connection.', 'warning');
            return;
        }
        if (this.selectedFiles.length === 0) {
            this.showNotification('No files selected to send.', 'warning');
            return;
        }

        // Add selected files to transfer queue
        this.transferQueue = [...this.selectedFiles];
        this.selectedFiles = []; // Clear selected files list once added to queue
        document.getElementById('selected-files-list').innerHTML = ''; // Clear UI list

        document.getElementById('sender-progress-area').classList.remove('hidden');

        // Start sending to all connected peers
        this.connections.forEach(conn => {
            this.transferQueue.forEach(fileData => {
                // Ensure unique ID for this connection's transfer
                const transferId = `${conn.peer}-${fileData.id}`;
                const fileMetadata = {
                    id: fileData.id, // Original file ID
                    name: fileData.file.name,
                    size: fileData.file.size,
                    type: fileData.file.type,
                    transferId: transferId // Unique ID for this specific transfer instance
                };

                conn.send({
                    type: 'file-metadata',
                    metadata: fileMetadata
                });
                console.log(`Sent metadata for ${fileMetadata.name} to ${conn.peer}`);

                // Add to sender's transfer list UI
                this.addTransferToSenderUI(fileMetadata);

                // Start sending chunks
                this.sendFileChunks(conn, fileData.file, fileMetadata.id); // Pass original file ID
            });
        });
    }

    addTransferToSenderUI(fileMetadata) {
        const transferList = document.getElementById('sender-transfer-list');
        if (!transferList) return;

        let listItem = transferList.querySelector(`[data-transfer-id="${fileMetadata.transferId}"]`);
        if (!listItem) {
            listItem = document.createElement('li');
            listItem.classList.add('transfer-item');
            listItem.dataset.transferId = fileMetadata.transferId;
            listItem.innerHTML = `
                <div class="transfer-details">
                    <span class="transfer-file-name">${fileMetadata.name}</span>
                    <span class="transfer-status-text" id="status-${fileMetadata.transferId}">Sending metadata...</span>
                </div>
                <div class="progress-bar-container">
                    <div class="progress-bar" id="progress-${fileMetadata.transferId}" style="width: 0%;"></div>
                </div>
                <div class="progress-info">
                    <span id="speed-${fileMetadata.transferId}">0 KB/s</span>
                    <span id="percent-${fileMetadata.transferId}">0%</span>
                    <span id="transferred-${fileMetadata.transferId}">0 / ${this.formatBytes(fileMetadata.size)}</span>
                </div>
                <div class="transfer-controls">
                    <button class="btn btn--danger btn--sm cancel-transfer-btn" data-transfer-id="${fileMetadata.transferId}">Cancel</button>
                </div>
            `;
            transferList.appendChild(listItem);

            listItem.querySelector('.cancel-transfer-btn').addEventListener('click', (e) => {
                this.cancelTransfer(e.target.dataset.transferId);
            });
        }
    }


    async sendFileChunks(conn, file, fileId) {
        const reader = file.stream().getReader();
        let offset = 0;
        const fileDataInQueue = this.transferQueue.find(f => f.id === fileId);

        if (!fileDataInQueue) {
            console.error(`File data for ID ${fileId} not found in queue.`);
            return;
        }

        fileDataInQueue.status = 'sending'; // Update status

        const transferId = `${conn.peer}-${fileId}`; // Specific transfer ID for this connection/file
        const startTime = Date.now();
        let lastSentBytes = 0;
        let lastTime = startTime;

        const updateProgressUI = () => {
            const now = Date.now();
            const timeElapsed = (now - lastTime) / 1000; // in seconds
            const bytesSentSinceLastUpdate = fileDataInQueue.sentBytes - lastSentBytes;
            const speed = timeElapsed > 0 ? (bytesSentSinceLastUpdate / timeElapsed) : 0; // Bytes per second

            const percentage = (offset / file.size) * 100;

            const progressBar = document.getElementById(`progress-${transferId}`);
            if (progressBar) progressBar.style.width = `${percentage}%`;

            const percentText = document.getElementById(`percent-${transferId}`);
            if (percentText) percentText.textContent = `${percentage.toFixed(1)}%`;

            const transferredText = document.getElementById(`transferred-${transferId}`);
            if (transferredText) transferredText.textContent = `${this.formatBytes(offset)} / ${this.formatBytes(file.size)}`;

            const speedText = document.getElementById(`speed-${transferId}`);
            if (speedText) speedText.textContent = `${this.formatBytes(speed)}/s`;

            lastSentBytes = fileDataInQueue.sentBytes;
            lastTime = now;
        };

        const progressInterval = setInterval(updateProgressUI, 1000); // Update every second

        try {
            while (true) {
                const { done, value } = await reader.read();
                if (done) {
                    break;
                }

                for (let i = 0; i < value.byteLength; i += this.chunkSize) {
                    const chunk = value.subarray(i, i + this.chunkSize);
                    conn.send({
                        type: 'file-chunk',
                        fileId: fileId, // Original file ID
                        chunk: chunk,
                        offset: offset + i,
                        isLast: (offset + i + chunk.byteLength) === file.size
                    });
                    fileDataInQueue.sentBytes = offset + i + chunk.byteLength;
                    updateProgressUI(); // Immediate UI update for each chunk

                    // Check for connection status or cancel request
                    if (conn.readyState !== 'open' || fileDataInQueue.status === 'cancelled') {
                        console.log(`Transfer for ${file.name} cancelled or connection closed.`);
                        clearInterval(progressInterval);
                        return; // Stop sending
                    }
                }
                offset += value.byteLength;
            }

            if (fileDataInQueue.status !== 'cancelled') {
                conn.send({
                    type: 'transfer-complete',
                    fileId: fileId
                });
                this.updateTransferStatusUI(transferId, 'Completed', 'success');
                console.log(`File ${file.name} sent successfully to ${conn.peer}`);
            }
        } catch (error) {
            console.error(`Error sending file ${file.name}:`, error);
            if (fileDataInQueue.status !== 'cancelled') { // Only show error if not manually cancelled
                this.updateTransferStatusUI(transferId, 'Failed', 'error');
                this.showNotification(`Failed to send ${file.name}: ${error.message}`, 'error');
            }
        } finally {
            clearInterval(progressInterval);
        }
    }

    cancelTransfer(transferId) {
        // transferId is 'peerId-fileId'
        const [peerId, fileId] = transferId.split('-');
        const conn = this.connections.get(peerId);
        if (conn && conn.readyState === 'open') {
            conn.send({
                type: 'transfer-cancel',
                fileId: fileId
            });
        }

        // Mark as cancelled in sender's queue if it exists
        const fileDataInQueue = this.transferQueue.find(f => f.id === fileId);
        if (fileDataInQueue) {
            fileDataInQueue.status = 'cancelled';
        }

        // Update sender's UI
        this.updateTransferStatusUI(transferId, 'Cancelled', 'info');
        this.showNotification(`Transfer of ${fileId} cancelled.`, 'info');
    }


    // Transfer Management (Receiver)
    incomingFiles = new Map(); // Stores Blob parts for ongoing transfers

    handleIncomingFileMetadata(peerId, metadata) {
        console.log('Received file metadata:', metadata);
        // Using transferId for unique identification across connections
        const transferId = `${peerId}-${metadata.id}`;

        if (this.settings.showWarnings) {
            const fileExtension = metadata.name.split('.').pop().toLowerCase();
            if (this.dangerousExtensions.includes(fileExtension)) {
                if (!confirm(`Warning: Incoming file "${metadata.name}" has a potentially dangerous extension (.${fileExtension}). Do you want to accept it?`)) {
                    // Reject transfer - send a message back to sender if possible
                    console.log(`File ${metadata.name} rejected by user.`);
                    this.sendTransferCancelToSender(peerId, metadata.id); // Notify sender
                    return;
                }
            }
        }

        this.incomingFiles.set(transferId, {
            metadata: metadata,
            receivedChunks: [],
            receivedBytes: 0,
            progress: 0,
            status: 'receiving',
            startTime: Date.now(),
            lastReceivedTime: Date.now()
        });

        this.addTransferToReceiverUI(transferId, metadata);
    }

    sendTransferCancelToSender(peerId, fileId) {
        const conn = this.connections.get(peerId);
        if (conn && conn.readyState === 'open') {
            conn.send({
                type: 'transfer-cancel',
                fileId: fileId // Original file ID
            });
            console.log(`Sent transfer cancel notification for file ${fileId} to ${peerId}`);
        }
    }

    addTransferToReceiverUI(transferId, metadata) {
        const transferList = document.getElementById('receiver-transfer-list');
        if (!transferList) return;

        let listItem = transferList.querySelector(`[data-transfer-id="${transferId}"]`);
        if (!listItem) {
            listItem = document.createElement('li');
            listItem.classList.add('transfer-item');
            listItem.dataset.transferId = transferId;
            listItem.innerHTML = `
                <div class="transfer-details">
                    <span class="transfer-file-name">${metadata.name}</span>
                    <span class="transfer-status-text" id="status-${transferId}">Connecting...</span>
                </div>
                <div class="progress-bar-container">
                    <div class="progress-bar" id="progress-${transferId}" style="width: 0%;"></div>
                </div>
                <div class="progress-info">
                    <span id="speed-${transferId}">0 KB/s</span>
                    <span id="percent-${transferId}">0%</span>
                    <span id="transferred-${transferId}">0 / ${this.formatBytes(metadata.size)}</span>
                </div>
                <div class="transfer-controls">
                    <button class="btn btn--secondary btn--sm download-btn hidden" data-transfer-id="${transferId}">Download</button>
                    <button class="btn btn--danger btn--sm cancel-receive-btn" data-transfer-id="${transferId}">Cancel</button>
                </div>
            `;
            transferList.appendChild(listItem);

            listItem.querySelector('.cancel-receive-btn').addEventListener('click', (e) => {
                this.cancelReceive(e.target.dataset.transferId);
            });

            // If auto-download is enabled, trigger download button immediately if it appears
            const downloadBtn = listItem.querySelector('.download-btn');
            if (this.settings.autoDownload && downloadBtn) {
                // We'll click it when the transfer is complete
            }
        }
    }

    handleIncomingFileChunk(chunk, fileId, offset, isLast) {
        // Reconstruct the transferId used by receiver: peerId-originalFileId
        // We need the peerId for this.  A more robust solution would pass peerId with chunk.
        // For simplicity, let's assume one sender, or lookup sender from current connections.
        // A better approach would be to include senderPeerId in the chunk message.
        // For now, let's iterate connections to find the one sending this fileId.
        let senderPeerId = null;
        for (const [pId, conn] of this.connections.entries()) {
            // This is a simplification; ideally, the chunk would contain sender's peerId.
            // If multiple senders, this would need refinement.
            senderPeerId = pId;
            break;
        }

        if (!senderPeerId) {
            console.error('Could not determine sender peer ID for incoming chunk.');
            return;
        }

        const transferId = `${senderPeerId}-${fileId}`;
        const transfer = this.incomingFiles.get(transferId);

        if (!transfer) {
            console.warn(`No active transfer found for file ID: ${fileId}. Chunk ignored.`);
            return;
        }

        transfer.receivedChunks.push(chunk);
        transfer.receivedBytes += chunk.byteLength;
        transfer.lastReceivedTime = Date.now();
        transfer.status = 'receiving';

        const percentage = (transfer.receivedBytes / transfer.metadata.size) * 100;
        transfer.progress = percentage;

        this.updateReceiverProgressUI(transferId, transfer);

        if (isLast) {
            console.log(`All chunks received for ${transfer.metadata.name}`);
            transfer.status = 'completed';
            this.updateTransferStatusUI(transferId, 'Ready to Download', 'success');
            const downloadBtn = document.querySelector(`[data-transfer-id="${transferId}"] .download-btn`);
            if (downloadBtn) {
                downloadBtn.classList.remove('hidden');
                if (this.settings.autoDownload) {
                    downloadBtn.click(); // Trigger download
                }
            }
        }
    }

    updateReceiverProgressUI(transferId, transfer) {
        const progressBar = document.getElementById(`progress-${transferId}`);
        if (progressBar) progressBar.style.width = `${transfer.progress.toFixed(1)}%`;

        const percentText = document.getElementById(`percent-${transferId}`);
        if (percentText) percentText.textContent = `${transfer.progress.toFixed(1)}%`;

        const transferredText = document.getElementById(`transferred-${transferId}`);
        if (transferredText) transferredText.textContent = `${this.formatBytes(transfer.receivedBytes)} / ${this.formatBytes(transfer.metadata.size)}`;

        const statusText = document.getElementById(`status-${transferId}`);
        if (statusText) statusText.textContent = `Receiving...`;

        // Calculate speed
        const timeElapsed = (Date.now() - transfer.startTime) / 1000; // in seconds
        const speed = timeElapsed > 0 ? (transfer.receivedBytes / timeElapsed) : 0; // Bytes per second
        const speedText = document.getElementById(`speed-${transferId}`);
        if (speedText) speedText.textContent = `${this.formatBytes(speed)}/s`;
    }

    handleIncomingTransferComplete(fileId) {
        // This message confirms sender has finished sending.
        // Receiver might still be processing the last chunk or assembling.
        console.log(`Sender confirmed transfer complete for file ID: ${fileId}`);
        // The actual completion for receiver is handled when isLast chunk is received.
    }

    handleIncomingTransferCancel(fileId) {
        // Find the transfer being cancelled by the sender using original fileId
        let cancelledTransferId = null;
        for (const [tId, tData] of this.incomingFiles.entries()) {
            if (tData.metadata.id === fileId) {
                cancelledTransferId = tId;
                break;
            }
        }

        if (cancelledTransferId) {
            const transfer = this.incomingFiles.get(cancelledTransferId);
            if (transfer) {
                transfer.status = 'cancelled';
                this.updateTransferStatusUI(cancelledTransferId, 'Cancelled by Sender', 'warning');
                this.incomingFiles.delete(cancelledTransferId); // Remove from active transfers
                this.showNotification(`Transfer of ${transfer.metadata.name} cancelled by sender.`, 'info');
            }
        } else {
            console.warn(`Received cancel for unknown file ID: ${fileId}`);
        }
    }

    cancelReceive(transferId) {
        const transfer = this.incomingFiles.get(transferId);
        if (transfer) {
            transfer.status = 'cancelled';
            this.updateTransferStatusUI(transferId, 'Cancelled', 'info');
            this.incomingFiles.delete(transferId); // Remove from active transfers

            // Optionally, notify the sender that the receiver cancelled
            const [peerId, fileId] = transferId.split('-');
            this.sendTransferCancelToSender(peerId, fileId);

            this.showNotification(`Receiving ${transfer.metadata.name} cancelled.`, 'info');
        }
    }

    // Utility Functions
    updateConnectionStatus(status) {
        const statusIndicator = document.getElementById('status-indicator');
        const statusText = document.getElementById('status-text');
        if (statusIndicator && statusText) {
            statusIndicator.classList.remove('online', 'offline');
            statusIndicator.classList.add(status);
            statusText.textContent = status === 'online' ? 'Online' : 'Offline';
        }
    }

    showNotification(message, type = 'info', duration = 3000) {
        const container = document.getElementById('notification-container');
        if (!container) return;

        const notification = document.createElement('div');
        notification.classList.add('notification', type);
        const icon = this.getNotificationIcon(type);
        notification.innerHTML = `
            <span class="notification-icon">${icon}</span>
            <span class="notification-message">${message}</span>
            <button class="notification-close">✕</button>
        `;
        container.appendChild(notification);

        notification.querySelector('.notification-close').addEventListener('click', () => {
            this.hideNotification(notification);
        });

        if (duration > 0) {
            setTimeout(() => {
                this.hideNotification(notification);
            }, duration);
        }
    }

    getNotificationIcon(type) {
        switch (type) {
            case 'success': return '✅';
            case 'error': return '❌';
            case 'warning': return '⚠️';
            case 'info': return 'ℹ️';
            default: return '';
        }
    }

    hideNotification(notificationElement) {
        notificationElement.style.animation = 'fadeOut 0.3s forwards ease-in';
        notificationElement.addEventListener('animationend', () => {
            notificationElement.remove();
        });
    }


    formatBytes(bytes, decimals = 2) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const dm = decimals < 0 ? 0 : decimals;
        const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
    }

    updateTransferStatusUI(transferId, statusText, statusType) {
        const statusElement = document.getElementById(`status-${transferId}`);
        const progressBar = document.getElementById(`progress-${transferId}`);
        const transferItem = document.querySelector(`[data-transfer-id="${transferId}"]`);

        if (statusElement) {
            statusElement.textContent = statusText;
            // Remove previous status classes and add new one for styling
            statusElement.classList.remove('text-success', 'text-error', 'text-warning', 'text-info');
            statusElement.classList.add(`text-${statusType}`);
        }

        if (progressBar) {
            // Adjust progress bar color based on status if needed
            progressBar.style.backgroundColor = `var(--color-${statusType})`;
        }

        if (transferItem) {
             // You can add a class to the whole item for different visual states
             transferItem.classList.remove('transfer-completed', 'transfer-failed', 'transfer-cancelled');
             if (statusType === 'success') transferItem.classList.add('transfer-completed');
             if (statusType === 'error') transferItem.classList.add('transfer-failed');
             if (statusType === 'info' && (statusText === 'Cancelled' || statusText === 'Cancelled by Sender')) transferItem.classList.add('transfer-cancelled');
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    window.secureShareApp = new SecureShare();
});