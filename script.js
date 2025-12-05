// State management
let currentAssignments = [];
let currentNames = [];

// Detect language from HTML lang attribute
const currentLang = document.documentElement.lang || 'en';

// Translations
const translations = {
    en: {
        errorNoNames: 'Please enter at least one name.',
        errorMinParticipants: 'You need at least 2 participants for Secret Santa.',
        errorDuplicateNames: 'All names must be unique. Please remove duplicates.',
        successCopy: 'Results copied to clipboard!',
        errorCopyFailed: 'Failed to copy. Please select and copy manually.',
        errorGenerateFirst: 'Please generate assignments first.',
        errorNoAssignments: 'No assignments to copy. Please generate assignments first.'
    },
    pl: {
        errorNoNames: 'Proszę wprowadzić przynajmniej jedno imię.',
        errorMinParticipants: 'Potrzebujesz przynajmniej 2 uczestników dla Świętego Mikołaja.',
        errorDuplicateNames: 'Wszystkie imiona muszą być unikalne. Proszę usunąć duplikaty.',
        successCopy: 'Wyniki skopiowane do schowka!',
        errorCopyFailed: 'Nie udało się skopiować. Proszę wybrać i skopiować ręcznie.',
        errorGenerateFirst: 'Proszę najpierw wygenerować przydziały.',
        errorNoAssignments: 'Brak przydziałów do skopiowania. Proszę najpierw wygenerować przydziały.'
    }
};

// Get translation function
function t(key) {
    return translations[currentLang]?.[key] || translations.en[key] || key;
}

// DOM elements
const namesInput = document.getElementById('names-input');
const generateBtn = document.getElementById('generate-btn');
const resultsSection = document.getElementById('results-section');
const resultsContainer = document.getElementById('results-container');
const redrawBtn = document.getElementById('redraw-btn');
const copyBtn = document.getElementById('copy-btn');
const errorMessage = document.getElementById('error-message');
const successMessage = document.getElementById('success-message');

/**
 * Parse names from textarea input
 * @param {string} textareaValue - The value from the textarea
 * @returns {string[]} Array of parsed names
 */
function parseNames(textareaValue) {
    return textareaValue
        .split('\n')
        .map(name => name.trim())
        .filter(name => name.length > 0);
}

/**
 * Validate input names
 * @param {string[]} names - Array of names to validate
 * @returns {{valid: boolean, message: string}} Validation result
 */
function validateInput(names) {
    if (names.length === 0) {
        return {
            valid: false,
            message: t('errorNoNames')
        };
    }

    if (names.length === 1) {
        return {
            valid: false,
            message: t('errorMinParticipants')
        };
    }

    // Check for duplicate names
    const uniqueNames = new Set(names.map(name => name.toLowerCase()));
    if (uniqueNames.size !== names.length) {
        return {
            valid: false,
            message: t('errorDuplicateNames')
        };
    }

    return { valid: true, message: '' };
}

/**
 * Generate random assignments ensuring no self-assignments
 * @param {string[]} names - Array of participant names
 * @returns {Array<{giver: string, receiver: string}>} Array of assignment objects
 */
function generateAssignments(names) {
    // Create a copy of names for receivers
    let receivers = [...names];
    const assignments = [];

    // Shuffle receivers array for randomness
    for (let i = receivers.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [receivers[i], receivers[j]] = [receivers[j], receivers[i]];
    }

    // Assign each giver to a receiver, ensuring no self-assignment
    for (let i = 0; i < names.length; i++) {
        const giver = names[i];

        // Filter out self from available receivers
        const availableReceivers = receivers.filter(receiver => receiver !== giver);

        // If no available receivers (shouldn't happen with proper algorithm),
        // regenerate the entire assignment
        if (availableReceivers.length === 0) {
            return generateAssignments(names);
        }

        // Randomly select a receiver
        const randomIndex = Math.floor(Math.random() * availableReceivers.length);
        const receiver = availableReceivers[randomIndex];

        assignments.push({ giver, receiver });

        // Remove selected receiver from pool
        receivers = receivers.filter(r => r !== receiver);
    }

    // Final check: ensure no self-assignments (safety check)
    const hasSelfAssignment = assignments.some(a => a.giver === a.receiver);
    if (hasSelfAssignment) {
        // Regenerate if self-assignment found
        return generateAssignments(names);
    }

    return assignments;
}

/**
 * Create a card element for displaying an assignment
 * @param {string} giver - The giver's name
 * @param {string} receiver - The receiver's name
 * @returns {HTMLElement} Card element
 */
function createCard(giver, receiver) {
    const card = document.createElement('div');
    card.className = 'card';

    const giverElement = document.createElement('div');
    giverElement.className = 'card-giver';
    giverElement.textContent = giver;

    const arrowElement = document.createElement('div');
    arrowElement.className = 'card-arrow';
    arrowElement.textContent = '→';

    const receiverElement = document.createElement('div');
    receiverElement.className = 'card-receiver';
    receiverElement.textContent = receiver;

    card.appendChild(giverElement);
    card.appendChild(arrowElement);
    card.appendChild(receiverElement);

    return card;
}

/**
 * Display results as cards
 * @param {Array<{giver: string, receiver: string}>} assignments - Array of assignments
 */
function displayResults(assignments) {
    // Clear previous results
    resultsContainer.innerHTML = '';

    // Create and append cards
    assignments.forEach(assignment => {
        const card = createCard(assignment.giver, assignment.receiver);
        resultsContainer.appendChild(card);
    });

    // Show results section
    resultsSection.style.display = 'block';

    // Scroll to results
    resultsSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

/**
 * Copy assignments to clipboard
 * @param {Array<{giver: string, receiver: string}>} assignments - Array of assignments
 */
async function copyToClipboard(assignments) {
    // Format assignments as text
    const text = assignments
        .map(assignment => `${assignment.giver} -> ${assignment.receiver}`)
        .join('\n');

    try {
        await navigator.clipboard.writeText(text);
        showSuccessMessage(t('successCopy'));
    } catch (err) {
        // Fallback for older browsers
        const textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        document.body.appendChild(textArea);
        textArea.select();
        try {
            document.execCommand('copy');
            showSuccessMessage(t('successCopy'));
        } catch (err) {
            showErrorMessage(t('errorCopyFailed'));
        }
        document.body.removeChild(textArea);
    }
}

/**
 * Show error message
 * @param {string} message - Error message to display
 */
function showErrorMessage(message) {
    errorMessage.textContent = message;
    errorMessage.classList.add('show');
    successMessage.classList.remove('show');
}

/**
 * Hide error message
 */
function hideErrorMessage() {
    errorMessage.classList.remove('show');
}

/**
 * Show success message
 * @param {string} message - Success message to display
 */
function showSuccessMessage(message) {
    successMessage.textContent = message;
    successMessage.classList.add('show');

    // Hide after 3 seconds
    setTimeout(() => {
        successMessage.classList.remove('show');
    }, 3000);
}

/**
 * Handle generate button click
 */
function handleGenerate() {
    hideErrorMessage();
    successMessage.classList.remove('show');

    // Parse names
    const names = parseNames(namesInput.value);
    currentNames = names;

    // Validate input
    const validation = validateInput(names);
    if (!validation.valid) {
        showErrorMessage(validation.message);
        resultsSection.style.display = 'none';
        return;
    }

    // Generate assignments
    currentAssignments = generateAssignments(names);

    // Display results
    displayResults(currentAssignments);
}

/**
 * Handle re-draw button click
 */
function handleRedraw() {
    if (currentNames.length === 0) {
        showErrorMessage(t('errorGenerateFirst'));
        return;
    }

    hideErrorMessage();
    successMessage.classList.remove('show');

    // Regenerate assignments with same names
    currentAssignments = generateAssignments(currentNames);

    // Update display
    displayResults(currentAssignments);
}

/**
 * Handle copy button click
 */
function handleCopy() {
    if (currentAssignments.length === 0) {
        showErrorMessage(t('errorNoAssignments'));
        return;
    }

    copyToClipboard(currentAssignments);
}

// Event listeners
generateBtn.addEventListener('click', handleGenerate);
redrawBtn.addEventListener('click', handleRedraw);
copyBtn.addEventListener('click', handleCopy);

// Optional: Allow Ctrl/Cmd + Enter to generate
namesInput.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        handleGenerate();
    }
});

