/**
 * ============================================
 * ACCESSIBLE MODAL COMPONENT
 * ============================================
 * Provides focus trap, ESC to close, and focus restoration
 */

class AccessibleModal {
    constructor(options = {}) {
        this.modalId = options.id || `modal-${Date.now()}`;
        this.title = options.title || 'Modal';
        this.content = options.content || '';
        this.onConfirm = options.onConfirm || null;
        this.onCancel = options.onCancel || null;
        this.focusTrapActive = false;
        this.previousActiveElement = null;
        this.focusableElements = [];
        this.firstFocusableElement = null;
        this.lastFocusableElement = null;
        
        // Store listener functions for cleanup
        this.closeBtnListener = null;
        this.cancelBtnListener = null;
        this.confirmBtnListener = null;
        this.overlayListener = null;

        this.createModal();
    }

    createModal() {
        // Check if modal already exists
        const existingModal = document.getElementById(this.modalId);
        if (existingModal) {
            // Reuse existing modal but update content and title
            this.modal = existingModal;
            this.overlay = existingModal.closest('.modal-overlay');
            
            // Update title
            const title = this.modal.querySelector('.modal-header h2');
            if (title) {
                title.textContent = this.title;
            }
            
            // Update content
            const body = this.modal.querySelector('.modal-body');
            if (body) {
                body.innerHTML = this.content;
            }
            
            // Re-setup event listeners with new callbacks
            this.setupEventListeners();
            return;
        }

        // Create overlay
        const overlay = document.createElement('div');
        overlay.className = 'modal-overlay';
        overlay.setAttribute('role', 'presentation');

        // Create modal container
        const modal = document.createElement('div');
        modal.id = this.modalId;
        modal.className = 'modal';
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');
        modal.setAttribute('aria-labelledby', `${this.modalId}-title`);

        // Create modal content
        modal.innerHTML = `
            <div class="modal-header">
                <h2 id="${this.modalId}-title">${this.title}</h2>
                <button class="modal-close-btn" aria-label="Close dialog">×</button>
            </div>
            <div class="modal-body">
                ${this.content}
            </div>
            <div class="modal-footer">
                <button class="btn modal-cancel-btn" aria-label="Cancel">Cancel</button>
                <button class="btn btn-primary modal-confirm-btn" aria-label="Confirm">Confirm</button>
            </div>
        `;

        overlay.appendChild(modal);
        document.body.appendChild(overlay);

        this.overlay = overlay;
        this.modal = modal;
        this.setupModalEventListeners();
    }

    setupModalEventListeners() {
        // Get button elements
        const closeBtn = this.modal.querySelector('.modal-close-btn');
        const cancelBtn = this.modal.querySelector('.modal-cancel-btn');
        const confirmBtn = this.modal.querySelector('.modal-confirm-btn');
        
        // Remove old listeners if they exist (for reused modals)
        if (this.closeBtnListener) {
            closeBtn.removeEventListener('click', this.closeBtnListener);
        }
        if (this.cancelBtnListener) {
            cancelBtn.removeEventListener('click', this.cancelBtnListener);
        }
        if (this.confirmBtnListener) {
            confirmBtn.removeEventListener('click', this.confirmBtnListener);
        }
        if (this.overlayListener) {
            this.overlay.removeEventListener('click', this.overlayListener);
        }
        
        // Add new listeners
        this.closeBtnListener = () => this.close();
        closeBtn.addEventListener('click', this.closeBtnListener);

        this.cancelBtnListener = () => {
            if (this.onCancel) this.onCancel();
            this.close();
        };
        cancelBtn.addEventListener('click', this.cancelBtnListener);

        this.confirmBtnListener = () => {
            if (this.onConfirm) this.onConfirm(this.getFormData());
            this.close();
        };
        confirmBtn.addEventListener('click', this.confirmBtnListener);

        // Overlay click to close
        this.overlayListener = (e) => {
            if (e.target === this.overlay) {
                this.close();
            }
        };
        this.overlay.addEventListener('click', this.overlayListener);

        // ESC key to close
        this.escKeyListener = (e) => {
            if (e.key === 'Escape') {
                this.close();
            }
        };
    }

    /**
     * Get all focusable elements within the modal
     */
    getFocusableElements() {
        const focusableSelectors = [
            'button',
            'a[href]',
            'input',
            'select',
            'textarea',
            '[tabindex]:not([tabindex="-1"])'
        ].join(',');

        return Array.from(
            this.modal.querySelectorAll(focusableSelectors)
        ).filter(el => !el.hasAttribute('disabled'));
    }

    /**
     * Create focus trap to keep keyboard focus within modal
     */
    createFocusTrap() {
        this.focusableElements = this.getFocusableElements();

        if (this.focusableElements.length === 0) {
            return;
        }

        this.firstFocusableElement = this.focusableElements[0];
        this.lastFocusableElement = this.focusableElements[this.focusableElements.length - 1];

        // Set initial focus to first focusable element
        this.firstFocusableElement.focus();

        // Trap Tab key
        this.tabKeyListener = (e) => {
            if (e.key !== 'Tab') return;

            if (e.shiftKey) {
                // Shift + Tab
                if (document.activeElement === this.firstFocusableElement) {
                    e.preventDefault();
                    this.lastFocusableElement.focus();
                }
            } else {
                // Tab
                if (document.activeElement === this.lastFocusableElement) {
                    e.preventDefault();
                    this.firstFocusableElement.focus();
                }
            }
        };

        this.modal.addEventListener('keydown', this.tabKeyListener);
        this.focusTrapActive = true;
    }

    /**
     * Remove focus trap
     */
    removeFocusTrap() {
        if (this.tabKeyListener) {
            this.modal.removeEventListener('keydown', this.tabKeyListener);
        }
        this.focusTrapActive = false;
    }

    /**
     * Open the modal
     */
    open() {
        // Store the element that had focus before modal opened
        this.previousActiveElement = document.activeElement;

        // Show modal
        this.overlay.classList.add('active');

        // Create focus trap
        this.createFocusTrap();

        // Add ESC key listener
        document.addEventListener('keydown', this.escKeyListener);

        // Disable body scroll
        document.body.style.overflow = 'hidden';

        // Announce modal to screen readers
        this.modal.focus();
    }

    /**
     * Close the modal
     */
    close() {
        // Remove focus trap
        this.removeFocusTrap();

        // Remove ESC key listener
        document.removeEventListener('keydown', this.escKeyListener);

        // Hide modal
        this.overlay.classList.remove('active');

        // Re-enable body scroll
        document.body.style.overflow = '';

        // Return focus to the element that opened the modal
        if (this.previousActiveElement && this.previousActiveElement.focus) {
            this.previousActiveElement.focus();
        }
    }

    /**
     * Get form data from modal inputs
     */
    getFormData() {
        const formData = {};
        const inputs = this.modal.querySelectorAll('input, textarea, select');

        inputs.forEach(input => {
            if (input.name) {
                formData[input.name] = input.value;
            }
        });

        return formData;
    }

    /**
     * Update modal content
     */
    updateContent(newContent) {
        const body = this.modal.querySelector('.modal-body');
        body.innerHTML = newContent;
        // Refresh focusable elements
        if (this.focusTrapActive) {
            this.createFocusTrap();
        }
    }

    /**
     * Destroy modal from DOM
     */
    destroy() {
        this.removeFocusTrap();
        document.removeEventListener('keydown', this.escKeyListener);
        if (this.overlay && this.overlay.parentNode) {
            this.overlay.parentNode.removeChild(this.overlay);
        }
    }
}

/**
 * ============================================
 * DECK MANAGER - CRUD OPERATIONS
 * ============================================
 * Manages deck data in memory
 */

class DeckManager {
    constructor() {
        this.decks = this.loadDecks();
    }

    /**
     * Load decks from localStorage or use defaults
     */
    loadDecks() {
        const defaultDecks = [
            { id: 1, name: 'Spanish Vocabulary', icon: '📖', cards: 24 },
            { id: 2, name: 'Math Formulas', icon: '🧮', cards: 15 },
            { id: 3, name: 'Biology Terms', icon: '🔬', cards: 32 },
            { id: 4, name: 'World Capitals', icon: '🌍', cards: 195 },
            { id: 5, name: 'Programming', icon: '💻', cards: 48 }
        ];

        return loadState('flashcards_decks', defaultDecks, 1);
    }

    /**
     * Save decks to localStorage
     */
    saveDecks() {
        saveState('flashcards_decks', this.decks, 1);
    }

    /**
     * Create a new deck
     */
    createDeck(name, icon = '📚') {
        const id = Math.max(0, ...this.decks.map(d => d.id)) + 1;
        const newDeck = {
            id,
            name,
            icon,
            cards: 0
        };
        this.decks.push(newDeck);
        this.saveDecks();
        return newDeck;
    }

    /**
     * Read/Get all decks
     */
    getAllDecks() {
        return [...this.decks]; // Return copy to prevent external mutation
    }

    /**
     * Read/Get a single deck by ID
     */
    getDeckById(id) {
        return this.decks.find(deck => deck.id === id);
    }

    /**
     * Update a deck
     */
    updateDeck(id, updates) {
        const deck = this.getDeckById(id);
        if (!deck) {
            throw new Error(`Deck with ID ${id} not found`);
        }

        Object.assign(deck, updates, { id }); // Prevent ID change
        this.saveDecks();
        return deck;
    }

    /**
     * Delete a deck
     */
    deleteDeck(id) {
        const index = this.decks.findIndex(deck => deck.id === id);
        if (index === -1) {
            throw new Error(`Deck with ID ${id} not found`);
        }

        const deleted = this.decks.splice(index, 1);
        this.saveDecks();
        return deleted[0];
    }

    /**
     * Get total number of decks
     */
    getDecksCount() {
        return this.decks.length;
    }

    /**
     * Get total cards across all decks
     */
    getTotalCards() {
        return this.decks.reduce((sum, deck) => sum + deck.cards, 0);
    }
}

/**
 * ============================================
 * UI MANAGER
 * ============================================
 * Handles rendering and UI interactions
 */

class UIManager {
    constructor(deckManager, cardManager) {
        this.deckManager = deckManager;
        this.cardManager = cardManager;
        this.currentDeckId = null;
        this.currentModal = null;
        
        // Study mode properties
        this.isStudyMode = false;
        this.studyDeckId = null;
        this.studyCardIndex = 0;
        this.studyCards = [];
        this.isStudyCardFlipped = false;
        this.studyKeyboardHandler = null;
        
        this.init();
    }

    init() {
        this.cacheDOMElements();
        this.renderDecks();
        this.setupEventListeners();
    }

    /**
     * Cache DOM elements for performance
     */
    cacheDOMElements() {
        this.decksList = document.querySelector('.decks-list');
        this.addDeckBtn = document.querySelector('.sidebar-header .add-btn');
        this.mainContent = document.querySelector('.main-content');
        this.cardsGrid = document.querySelector('.cards-grid');
        this.deckTitle = document.querySelector('.deck-title');
        this.toolbar = document.querySelector('.toolbar');
        this.cardsSection = document.getElementById('cards-section');
        this.studyModeSection = document.getElementById('study-mode');
        this.studyModeBtn = document.querySelector('.btn-primary'); // Study Mode button in toolbar
        this.searchInput = document.querySelector('.search-input');
        this.studyExitBtn = document.getElementById('study-exit-btn');
        this.studyCardInner = document.getElementById('study-card-inner');
        this.studyCardFront = document.getElementById('study-card-front');
        this.studyCardBack = document.getElementById('study-card-back');
        this.cardCounter = document.getElementById('card-counter');
        this.studyPrevBtn = document.getElementById('study-prev-btn');
        this.studyNextBtn = document.getElementById('study-next-btn');
    }

    /**
     * Setup event listeners
     */
    setupEventListeners() {
        this.addDeckBtn.addEventListener('click', () => this.openCreateDeckModal());

        // Study Mode button - always use currentDeckId
        this.studyModeBtn.addEventListener('click', () => {
            if (this.currentDeckId) {
                this.enterStudyMode(this.currentDeckId);
            }
        });

        // Search input with debounce (300ms)
        const debouncedSearch = debounce((searchQuery) => {
            const deck = this.deckManager.getDeckById(this.currentDeckId);
            if (deck) {
                this.renderCards(deck, searchQuery);
            }
        }, 300);

        this.searchInput.addEventListener('input', (e) => {
            const searchQuery = e.target.value.toLowerCase().trim();
            debouncedSearch(searchQuery);
        });

        // Study Mode controls
        this.studyExitBtn.addEventListener('click', () => this.exitStudyMode());
        this.studyPrevBtn.addEventListener('click', () => this.studyPreviousCard());
        this.studyNextBtn.addEventListener('click', () => this.studyNextCard());

        // Study card flip on click
        this.studyCardInner.addEventListener('click', () => {
            this.studyCardInner.classList.toggle('flipped');
            this.isStudyCardFlipped = this.studyCardInner.classList.contains('flipped');
        });

        // Delegated event listeners for cards
        this.cardsGrid.addEventListener('click', (e) => {
            // Flip card on card-inner click
            const cardInner = e.target.closest('.card-inner');
            if (cardInner && !e.target.closest('.card-actions')) {
                const card = cardInner.closest('.card:not(.card-new)');
                if (card) {
                    card.classList.toggle('is-flipped');
                }
            }

            // Edit card button
            if (e.target.closest('.icon-btn[title="Edit"]')) {
                const card = e.target.closest('.card');
                const cardElement = card.querySelector('.card-inner');
                if (cardElement) {
                    const cardData = cardElement.dataset;
                    const cardId = parseInt(cardData.cardId);
                    const cardObj = this.cardManager.getCardById(cardId);
                    if (cardObj) {
                        this.openEditCardModal(cardObj);
                    }
                }
            }

            // Delete card button
            if (e.target.closest('.icon-btn[title="Delete"]')) {
                const card = e.target.closest('.card');
                const cardElement = card.querySelector('.card-inner');
                if (cardElement) {
                    const cardData = cardElement.dataset;
                    const cardId = parseInt(cardData.cardId);
                    const cardObj = this.cardManager.getCardById(cardId);
                    if (cardObj) {
                        this.openDeleteCardConfirmModal(cardObj);
                    }
                }
            }

            // Add new card button
            if (e.target.closest('.card-new')) {
                this.openCreateCardModal();
            }
        });
    }

    /**
     * Render all decks in sidebar
     */
    renderDecks() {
        const decks = this.deckManager.getAllDecks();
        this.decksList.innerHTML = '';

        decks.forEach(deck => {
            // Calculate actual card count from CardManager
            const actualCardCount = this.cardManager.getCardCountByDeckId(deck.id);
            
            // Update deck's card count
            deck.cards = actualCardCount;
            
            const button = document.createElement('button');
            button.className = 'deck-item';
            button.dataset.deckId = deck.id;
            if (this.currentDeckId === deck.id) {
                button.classList.add('active');
            }

            button.innerHTML = `
                <span class="deck-icon">${deck.icon}</span>
                <span class="deck-name">${this.escapeHtml(deck.name)}</span>
                <span class="deck-count">${actualCardCount}</span>
            `;

            button.addEventListener('click', () => {
                this.selectDeck(deck.id, button);
            });

            // Add context menu for edit/delete (right-click)
            button.addEventListener('contextmenu', (e) => {
                e.preventDefault();
                this.openDeckContextMenu(deck, e);
            });

            this.decksList.appendChild(button);
        });

        // Save updated deck counts
        this.deckManager.saveDecks();

        // Select first deck if none selected
        if (!this.currentDeckId && decks.length > 0) {
            this.selectDeck(decks[0].id);
        }
    }

    /**
     * Select a deck and render its cards
     */
    selectDeck(deckId, deckButton = null) {
        this.currentDeckId = deckId;
        const deck = this.deckManager.getDeckById(deckId);

        if (!deck) return;

        // Clear search when switching decks
        this.searchInput.value = '';

        // Update title
        this.deckTitle.textContent = deck.name;

        // Update active state in sidebar
        const deckItems = document.querySelectorAll('.deck-item');
        deckItems.forEach(item => item.classList.remove('active'));
        
        if (deckButton) {
            deckButton.classList.add('active');
        } else {
            // Find and activate the button with matching deckId
            const targetButton = document.querySelector(`[data-deckId="${deckId}"]`);
            if (targetButton) {
                targetButton.classList.add('active');
            }
        }

        // Render cards (placeholder - would connect to cards data later)
        this.renderCards(deck);
    }

    /**
     * Render cards for the current deck
     */
    renderCards(deck, searchQuery = '') {
        // Clear existing cards except the "Add Card" button
        const cards = this.cardsGrid.querySelectorAll('.card:not(.card-new)');
        cards.forEach(card => card.remove());

        // Get cards for this deck
        let deckCards = this.cardManager.getCardsByDeckId(deck.id);
        let filteredCards = deckCards;

        // Filter cards if search query is provided
        if (searchQuery) {
            filteredCards = deckCards.filter(card =>
                card.front.toLowerCase().includes(searchQuery) ||
                card.back.toLowerCase().includes(searchQuery)
            );
        }

        // Update search results display
        this.updateSearchResultsCount(filteredCards.length, deckCards.length, searchQuery);

        // Render each card
        filteredCards.forEach(cardData => {
            const card = document.createElement('div');
            card.className = 'card';
            card.innerHTML = `
                <div class="card-inner" data-card-id="${cardData.id}">
                    <div class="card-front">
                        <p class="card-content">${this.escapeHtml(cardData.front)}</p>
                    </div>
                    <div class="card-back">
                        <p class="card-content">${this.escapeHtml(cardData.back)}</p>
                    </div>
                </div>
                <div class="card-actions">
                    <button class="icon-btn" title="Edit">✏️</button>
                    <button class="icon-btn" title="Delete">🗑️</button>
                </div>
            `;

            // Insert before the "Add Card" button
            const addCardBtn = this.cardsGrid.querySelector('.card-new');
            if (addCardBtn) {
                this.cardsGrid.insertBefore(card, addCardBtn);
            } else {
                this.cardsGrid.appendChild(card);
            }
        });

        console.log(`Displaying ${filteredCards.length}/${deckCards.length} cards from deck: ${deck.name}` + (searchQuery ? ` (search: "${searchQuery}")` : ''));
    }

    /**
     * Open modal to create a new deck
     */
    openCreateDeckModal() {
        const content = `
            <form class="modal-form">
                <div class="form-group">
                    <label for="deck-icon">Icon:</label>
                    <div class="icon-picker">
                        <button type="button" class="icon-btn-select" data-icon="📚">📚</button>
                        <button type="button" class="icon-btn-select" data-icon="📖">📖</button>
                        <button type="button" class="icon-btn-select" data-icon="🧮">🧮</button>
                        <button type="button" class="icon-btn-select" data-icon="🔬">🔬</button>
                        <button type="button" class="icon-btn-select" data-icon="🌍">🌍</button>
                        <button type="button" class="icon-btn-select" data-icon="💻">💻</button>
                        <button type="button" class="icon-btn-select" data-icon="🎨">🎨</button>
                        <button type="button" class="icon-btn-select" data-icon="🎵">🎵</button>
                    </div>
                    <input type="hidden" name="icon" value="📚" required>
                </div>
                <div class="form-group">
                    <label for="deck-name">Deck Name:</label>
                    <input type="text" id="deck-name" name="name" placeholder="Enter deck name" required autofocus>
                </div>
            </form>
        `;

        this.currentModal = new AccessibleModal({
            id: 'create-deck-modal',
            title: 'Create New Deck',
            content,
            onConfirm: (data) => this.handleCreateDeck(data)
        });

        this.currentModal.open();

        // Setup icon picker after modal is open
        this.setupIconPicker();
    }

    /**
     * Setup icon picker in modal
     */
    setupIconPicker() {
        const iconButtons = this.currentModal.modal.querySelectorAll('.icon-btn-select');
        const iconInput = this.currentModal.modal.querySelector('input[name="icon"]');

        iconButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                iconButtons.forEach(b => b.classList.remove('selected'));
                btn.classList.add('selected');
                iconInput.value = btn.dataset.icon;
            });
        });

        // Mark first icon as selected
        iconButtons[0].classList.add('selected');
    }

    /**
     * Handle deck creation
     */
    handleCreateDeck(data) {
        if (!data.name.trim()) {
            alert('Please enter a deck name');
            return;
        }

        try {
            this.deckManager.createDeck(data.name, data.icon);
            this.renderDecks();
            this.showNotification('Deck created successfully!');
        } catch (error) {
            console.error('Error creating deck:', error);
            alert('Failed to create deck');
        }
    }

    /**
     * Open modal to edit a deck
     */
    openEditDeckModal(deck) {
        const content = `
            <form class="modal-form">
                <div class="form-group">
                    <label for="deck-icon-edit">Icon:</label>
                    <div class="icon-picker">
                        <button type="button" class="icon-btn-select" data-icon="📚">📚</button>
                        <button type="button" class="icon-btn-select" data-icon="📖">📖</button>
                        <button type="button" class="icon-btn-select" data-icon="🧮">🧮</button>
                        <button type="button" class="icon-btn-select" data-icon="🔬">🔬</button>
                        <button type="button" class="icon-btn-select" data-icon="🌍">🌍</button>
                        <button type="button" class="icon-btn-select" data-icon="💻">💻</button>
                        <button type="button" class="icon-btn-select" data-icon="🎨">🎨</button>
                        <button type="button" class="icon-btn-select" data-icon="🎵">🎵</button>
                    </div>
                    <input type="hidden" name="icon" value="${deck.icon}" required>
                </div>
                <div class="form-group">
                    <label for="deck-name-edit">Deck Name:</label>
                    <input type="text" id="deck-name-edit" name="name" value="${this.escapeHtml(deck.name)}" required autofocus>
                </div>
            </form>
        `;

        this.currentModal = new AccessibleModal({
            id: 'edit-deck-modal',
            title: 'Edit Deck',
            content,
            onConfirm: (data) => this.handleEditDeck(deck.id, data)
        });

        this.currentModal.open();
        this.setupIconPicker();
    }

    /**
     * Handle deck editing
     */
    handleEditDeck(deckId, data) {
        if (!data.name.trim()) {
            alert('Please enter a deck name');
            return;
        }

        try {
            this.deckManager.updateDeck(deckId, {
                name: data.name,
                icon: data.icon
            });
            this.renderDecks();
            if (this.currentDeckId === deckId) {
                this.deckTitle.textContent = data.name;
            }
            this.showNotification('Deck updated successfully!');
        } catch (error) {
            console.error('Error updating deck:', error);
            alert('Failed to update deck');
        }
    }

    /**
     * Open context menu for deck (edit/delete options)
     */
    openDeckContextMenu(deck, event) {
        const menuId = `context-menu-${deck.id}`;
        let menu = document.getElementById(menuId);

        if (menu) {
            menu.remove();
            return;
        }

        menu = document.createElement('div');
        menu.id = menuId;
        menu.className = 'context-menu';
        menu.innerHTML = `
            <button class="context-menu-item edit-item">✏️ Edit</button>
            <button class="context-menu-item delete-item">🗑️ Delete</button>
        `;

        document.body.appendChild(menu);

        // Position menu at cursor
        menu.style.position = 'fixed';
        menu.style.top = event.clientY + 'px';
        menu.style.left = event.clientX + 'px';

        // Edit handler
        menu.querySelector('.edit-item').addEventListener('click', () => {
            this.openEditDeckModal(deck);
            menu.remove();
        });

        // Delete handler
        menu.querySelector('.delete-item').addEventListener('click', () => {
            this.openDeleteConfirmModal(deck);
            menu.remove();
        });

        // Close menu on click elsewhere
        const closeMenu = (e) => {
            if (!menu.contains(e.target) && !event.target.closest('.deck-item')) {
                menu.remove();
                document.removeEventListener('click', closeMenu);
            }
        };

        setTimeout(() => {
            document.addEventListener('click', closeMenu);
        }, 100);
    }

    /**
     * Open confirmation modal for deck deletion
     */
    openDeleteConfirmModal(deck) {
        const content = `
            <p style="margin: 0; color: var(--text-secondary);">
                Are you sure you want to delete <strong>"${this.escapeHtml(deck.name)}"</strong>? 
                This action cannot be undone.
            </p>
        `;

        this.currentModal = new AccessibleModal({
            id: 'delete-deck-confirm-modal',
            title: 'Delete Deck',
            content,
            onConfirm: () => this.handleDeleteDeck(deck.id)
        });

        // Change confirm button to danger style
        const confirmBtn = this.currentModal.modal.querySelector('.modal-confirm-btn');
        confirmBtn.textContent = 'Delete';
        confirmBtn.classList.add('btn-danger');

        this.currentModal.open();
    }

    /**
     * Handle deck deletion
     */
    handleDeleteDeck(deckId) {
        try {
            this.deckManager.deleteDeck(deckId);
            if (this.currentDeckId === deckId) {
                this.currentDeckId = null;
            }
            this.renderDecks();
            this.showNotification('Deck deleted successfully!');
        } catch (error) {
            console.error('Error deleting deck:', error);
            alert('Failed to delete deck');
        }
    }

    /**
     * Open modal to create a new card
     */
    openCreateCardModal() {
        const content = `
            <form class="modal-form">
                <div class="form-group">
                    <label for="card-front">Front (Question):</label>
                    <input type="text" id="card-front" name="front" placeholder="Enter question or term" required autofocus>
                </div>
                <div class="form-group">
                    <label for="card-back">Back (Answer):</label>
                    <textarea id="card-back" name="back" placeholder="Enter answer or definition" required></textarea>
                </div>
            </form>
        `;

        this.currentModal = new AccessibleModal({
            id: 'create-card-modal',
            title: 'Create New Card',
            content,
            onConfirm: (data) => this.handleCreateCard(data)
        });

        this.currentModal.open();
    }

    /**
     * Handle card creation
     */
    handleCreateCard(data) {
        if (!data.front.trim() || !data.back.trim()) {
            alert('Please fill in both front and back');
            return;
        }

        try {
            this.cardManager.createCard(this.currentDeckId, data.front, data.back);
            
            // Update deck's card count
            const deck = this.deckManager.getDeckById(this.currentDeckId);
            deck.cards = this.cardManager.getCardCountByDeckId(this.currentDeckId);
            this.deckManager.saveDecks();
            
            // Re-render decks to update count in sidebar
            this.renderDecks();
            
            // Re-render cards
            this.renderCards(deck);
            
            this.showNotification('Card created successfully!');
        } catch (error) {
            console.error('Error creating card:', error);
            alert('Failed to create card');
        }
    }

    /**
     * Open modal to edit a card
     */
    openEditCardModal(card) {
        // Destroy old modal if exists
        if (this.currentModal) {
            this.currentModal.destroy();
        }

        const content = `
            <form class="modal-form">
                <div class="form-group">
                    <label for="card-front-edit">Front (Question):</label>
                    <input type="text" id="card-front-edit" name="front" value="${this.escapeHtml(card.front)}" required autofocus>
                </div>
                <div class="form-group">
                    <label for="card-back-edit">Back (Answer):</label>
                    <textarea id="card-back-edit" name="back" required>${this.escapeHtml(card.back)}</textarea>
                </div>
            </form>
        `;

        this.currentModal = new AccessibleModal({
            id: `edit-card-modal-${card.id}-${Date.now()}`,
            title: 'Edit Card',
            content,
            onConfirm: (data) => this.handleEditCard(card.id, data)
        });

        this.currentModal.open();
    }

    /**
     * Handle card editing
     */
    handleEditCard(cardId, data) {
        if (!data.front.trim() || !data.back.trim()) {
            alert('Please fill in both front and back');
            return;
        }

        try {
            this.cardManager.updateCard(cardId, {
                front: data.front,
                back: data.back
            });
            
            // Ensure current deck is still selected and visible
            if (this.currentDeckId) {
                const deck = this.deckManager.getDeckById(this.currentDeckId);
                if (deck) {
                    // Re-render the cards to reflect the update
                    this.renderCards(deck);
                    // Re-ensure the deck is visually selected in sidebar
                    const deckItems = document.querySelectorAll('.deck-item');
                    deckItems.forEach(item => {
                        if (parseInt(item.dataset.deckId) === this.currentDeckId) {
                            item.classList.add('active');
                        } else {
                            item.classList.remove('active');
                        }
                    });
                }
            }
            
            this.showNotification('Card updated successfully!');
        } catch (error) {
            console.error('Error updating card:', error);
            alert('Failed to update card');
        }
    }

    /**
     * Open confirmation modal for card deletion
     */
    openDeleteCardConfirmModal(card) {
        // Destroy old modal if exists
        if (this.currentModal) {
            this.currentModal.destroy();
        }

        const content = `
            <p style="margin: 0; color: var(--text-secondary);">
                Are you sure you want to delete this card?<br>
                <strong>"${this.escapeHtml(card.front)}"</strong> 
                <br>This action cannot be undone.
            </p>
        `;

        this.currentModal = new AccessibleModal({
            id: `delete-card-confirm-modal-${card.id}-${Date.now()}`,
            title: 'Delete Card',
            content,
            onConfirm: () => this.handleDeleteCard(card.id)
        });

        // Change confirm button to danger style
        const confirmBtn = this.currentModal.modal.querySelector('.modal-confirm-btn');
        confirmBtn.textContent = 'Delete';
        confirmBtn.classList.add('btn-danger');

        this.currentModal.open();
    }

    /**
     * Handle card deletion
     */
    handleDeleteCard(cardId) {
        try {
            this.cardManager.deleteCard(cardId);
            
            // Update deck's card count
            const deck = this.deckManager.getDeckById(this.currentDeckId);
            deck.cards = this.cardManager.getCardCountByDeckId(this.currentDeckId);
            this.deckManager.saveDecks();
            
            // Re-render decks to update count in sidebar
            this.renderDecks();
            
            // Ensure current deck is still selected and visible
            if (this.currentDeckId) {
                if (deck) {
                    // Re-render the cards to reflect the deletion
                    this.renderCards(deck);
                    // Re-ensure the deck is visually selected in sidebar
                    const deckItems = document.querySelectorAll('.deck-item');
                    deckItems.forEach(item => {
                        if (parseInt(item.dataset.deckId) === this.currentDeckId) {
                            item.classList.add('active');
                        } else {
                            item.classList.remove('active');
                        }
                    });
                }
            }
            
            this.showNotification('Card deleted successfully!');
        } catch (error) {
            console.error('Error deleting card:', error);
            alert('Failed to delete card');
        }
    }

    /**
     * Show notification toast
     */
    showNotification(message, duration = 3000) {
        const notification = document.createElement('div');
        notification.className = 'notification';
        notification.textContent = message;
        notification.setAttribute('role', 'status');
        notification.setAttribute('aria-live', 'polite');

        document.body.appendChild(notification);

        // Trigger animation
        setTimeout(() => notification.classList.add('show'), 10);

        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => notification.remove(), 300);
        }, duration);
    }

    /**
     * Escape HTML to prevent XSS
     */
    escapeHtml(text) {
        const map = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        };
        return text.replace(/[&<>"']/g, m => map[m]);
    }

    /**
     * Update search results count display
     */
    updateSearchResultsCount(matchedCount, totalCount, searchQuery) {
        // Create or update a results counter element
        let resultCounter = document.querySelector('.search-results-count');
        
        if (!resultCounter) {
            resultCounter = document.createElement('div');
            resultCounter.className = 'search-results-count';
            const searchWrapper = this.searchInput.parentElement;
            searchWrapper.appendChild(resultCounter);
        }

        if (searchQuery) {
            resultCounter.textContent = `${matchedCount} / ${totalCount} cards`;
            resultCounter.style.display = 'block';
        } else {
            resultCounter.style.display = 'none';
        }
    }

    /**
     * Enter study mode for a deck
     */
    enterStudyMode(deckId) {
        const deck = this.deckManager.getDeckById(deckId);
        if (!deck) return;

        // Always get all cards for the deck (ignore any search filters)
        this.studyCards = this.cardManager.getCardsByDeckId(deckId);
        if (this.studyCards.length === 0) {
            this.showNotification('No cards in this deck to study');
            return;
        }

        this.isStudyMode = true;
        this.studyDeckId = deckId;
        this.studyCardIndex = 0;
        this.isStudyCardFlipped = false;

        // Clear search input to show user they're studying the full deck
        this.searchInput.value = '';

        // Hide cards section, show study mode
        this.cardsSection.style.display = 'none';
        this.studyModeSection.style.display = 'flex';

        // Render first card
        this.renderStudyCard();

        // Setup keyboard shortcuts
        this.setupStudyKeyboardShortcuts();

        console.log(`Study mode started for deck: ${deck.name} (${this.studyCards.length} cards)`);
    }

    /**
     * Exit study mode
     */
    exitStudyMode() {
        if (!this.isStudyMode) return;

        this.isStudyMode = false;
        this.studyDeckId = null;
        this.studyCardIndex = 0;
        this.studyCards = [];
        this.isStudyCardFlipped = false;

        // Clean up keyboard listeners
        this.removeStudyKeyboardShortcuts();

        // Hide study mode, show cards section
        this.studyModeSection.style.display = 'none';
        this.cardsSection.style.display = 'block';

        // Reset card flip state
        this.studyCardInner.classList.remove('flipped');

        // Clear search and re-render the current deck
        this.searchInput.value = '';
        const deck = this.deckManager.getDeckById(this.currentDeckId);
        if (deck) {
            this.renderCards(deck);
        }

        console.log('Study mode exited');
    }

    /**
     * Render the current study card
     */
    renderStudyCard() {
        if (this.studyCardIndex < 0 || this.studyCardIndex >= this.studyCards.length) {
            return;
        }

        const card = this.studyCards[this.studyCardIndex];

        // Update content
        this.studyCardFront.textContent = this.escapeHtml(card.front);
        this.studyCardBack.textContent = this.escapeHtml(card.back);

        // Reset flip state
        this.isStudyCardFlipped = false;
        this.studyCardInner.classList.remove('flipped');

        // Update counter
        this.cardCounter.textContent = `${this.studyCardIndex + 1} / ${this.studyCards.length}`;

        // Update button states
        this.studyPrevBtn.disabled = this.studyCardIndex === 0;
        this.studyNextBtn.disabled = this.studyCardIndex === this.studyCards.length - 1;
    }

    /**
     * Navigate to the next card
     */
    studyNextCard() {
        if (this.studyCardIndex < this.studyCards.length - 1) {
            this.studyCardIndex++;
            this.renderStudyCard();
        }
    }

    /**
     * Navigate to the previous card
     */
    studyPreviousCard() {
        if (this.studyCardIndex > 0) {
            this.studyCardIndex--;
            this.renderStudyCard();
        }
    }

    /**
     * Setup keyboard shortcuts for study mode
     */
    setupStudyKeyboardShortcuts() {
        this.studyKeyboardHandler = (e) => {
            if (!this.isStudyMode) return;

            switch (e.key) {
                case ' ':
                    // Space to flip card
                    e.preventDefault();
                    this.studyCardInner.classList.toggle('flipped');
                    this.isStudyCardFlipped = this.studyCardInner.classList.contains('flipped');
                    break;
                case 'ArrowRight':
                    // Right arrow to next card
                    e.preventDefault();
                    this.studyNextCard();
                    break;
                case 'ArrowLeft':
                    // Left arrow to previous card
                    e.preventDefault();
                    this.studyPreviousCard();
                    break;
                case 'Escape':
                    // Escape to exit study mode
                    e.preventDefault();
                    this.exitStudyMode();
                    break;
            }
        };

        document.addEventListener('keydown', this.studyKeyboardHandler);
    }

    /**
     * Remove keyboard shortcuts for study mode
     */
    removeStudyKeyboardShortcuts() {
        if (this.studyKeyboardHandler) {
            document.removeEventListener('keydown', this.studyKeyboardHandler);
            this.studyKeyboardHandler = null;
        }
    }
}

/**
 * ============================================
 * CARD MANAGER - CRUD OPERATIONS
 * ============================================
 * Manages card data in memory (within decks)
 */

class CardManager {
    constructor() {
        this.cards = this.loadCards();
    }

    /**
     * Load cards from localStorage or use defaults
     */
    loadCards() {
        const defaultCards = [
            { id: 1, deckId: 1, front: 'Hola', back: 'Hello' },
            { id: 2, deckId: 1, front: 'Adiós', back: 'Goodbye' },
            { id: 3, deckId: 1, front: 'Gracias', back: 'Thank you' },
            { id: 4, deckId: 1, front: 'Por favor', back: 'Please' },
            { id: 5, deckId: 1, front: 'De nada', back: 'You\'re welcome' },
            { id: 6, deckId: 1, front: 'Sí / No', back: 'Yes / No' }
        ];

        return loadState('flashcards_cards', defaultCards, 1);
    }

    /**
     * Save cards to localStorage
     */
    saveCards() {
        saveState('flashcards_cards', this.cards, 1);
    }

    /**
     * Create a new card
     */
    createCard(deckId, front, back) {
        const id = Math.max(0, ...this.cards.map(c => c.id)) + 1;
        const newCard = { id, deckId, front, back };
        this.cards.push(newCard);
        this.saveCards();
        return newCard;
    }

    /**
     * Get all cards for a deck
     */
    getCardsByDeckId(deckId) {
        return this.cards.filter(card => card.deckId === deckId);
    }

    /**
     * Get a single card by ID
     */
    getCardById(id) {
        return this.cards.find(card => card.id === id);
    }

    /**
     * Update a card
     */
    updateCard(id, updates) {
        const card = this.getCardById(id);
        if (!card) {
            throw new Error(`Card with ID ${id} not found`);
        }

        Object.assign(card, updates, { id }); // Prevent ID change
        this.saveCards();
        return card;
    }

    /**
     * Delete a card
     */
    deleteCard(id) {
        const index = this.cards.findIndex(card => card.id === id);
        if (index === -1) {
            throw new Error(`Card with ID ${id} not found`);
        }

        const deleted = this.cards.splice(index, 1);
        this.saveCards();
        return deleted[0];
    }

    /**
     * Get card count for a deck
     */
    getCardCountByDeckId(deckId) {
        return this.cards.filter(card => card.deckId === deckId).length;
    }
}

/**
 * ============================================
 * INITIALIZATION
 * ============================================
 */

document.addEventListener('DOMContentLoaded', () => {
    // Initialize deck manager with in-memory array
    const deckManager = new DeckManager();

    // Initialize card manager
    const cardManager = new CardManager();

    // Initialize UI manager
    const uiManager = new UIManager(deckManager, cardManager);

    // Expose globally for debugging
    window.deckManager = deckManager;
    window.cardManager = cardManager;
    window.uiManager = uiManager;

    console.log('Flashcards App initialized');
    console.log('Decks:', deckManager.getAllDecks());
    console.log('Cards:', cardManager.getCardsByDeckId(1));

    // Initialize sidebar resizing
    initializeSidebarResize();
});

/**
 * Initialize sidebar resize functionality
 */
function initializeSidebarResize() {
    const sidebar = document.getElementById('sidebar');
    const resizeHandle = document.querySelector('.sidebar-resize-handle');
    
    // Restore saved width from localStorage
    const savedWidth = localStorage.getItem('sidebar_width');
    if (savedWidth) {
        sidebar.style.width = savedWidth + 'px';
    }

    let isResizing = false;
    let startX = 0;

    resizeHandle.addEventListener('mousedown', (e) => {
        isResizing = true;
        startX = e.clientX;
        document.body.style.cursor = 'col-resize';
        document.body.style.userSelect = 'none';
    });

    document.addEventListener('mousemove', (e) => {
        if (!isResizing) return;

        const currentX = e.clientX;
        const deltaX = currentX - startX;
        const currentWidth = sidebar.offsetWidth;
        const newWidth = Math.max(180, Math.min(500, currentWidth + deltaX)); // Min 180px, max 500px

        sidebar.style.width = newWidth + 'px';
        startX = currentX;
    });

    document.addEventListener('mouseup', () => {
        if (isResizing) {
            isResizing = false;
            document.body.style.cursor = 'auto';
            document.body.style.userSelect = '';

            // Save the new width
            const finalWidth = sidebar.offsetWidth;
            localStorage.setItem('sidebar_width', finalWidth);
        }
    });
}
