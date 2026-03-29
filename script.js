document.addEventListener('DOMContentLoaded', () => {
    // --- Configuration ---
    const BASE_PRICE = 19.90;
    const BUMP_PRICE = 9.90;
    const PIX_KEY = 'hnzdev@outlook.com';
    const MERCHANT_NAME = 'HENZO DEV';
    const MERCHANT_CITY = 'CAMPO MOURAO';

    // --- State ---
    let totalAmount = BASE_PRICE;
    let isBumpChecked = false;

    // --- DOM Elements ---
    const bumpCheckbox = document.getElementById('bump-checkbox');
    const totalPriceDisplay = document.getElementById('total-price-display');
    const modalTotalValue = document.getElementById('modal-total-value');
    const summaryBumpRow = document.getElementById('summary-bump-row');
    const finishBtn = document.getElementById('finish-btn');
    const nameInput = document.getElementById('full-name');
    const nameError = document.getElementById('name-error');
    const pixModal = document.getElementById('pix-modal');
    const closeModalBtn = document.getElementById('close-pix-modal');
    const successContainer = document.getElementById('success-container');
    const alreadyPaidBtn = document.getElementById('already-paid-btn');
    const pixPayloadInput = document.getElementById('pix-payload-input');
    const copyPixBtn = document.getElementById('copy-pix-btn');
    const orderBumpContainer = document.getElementById('order-bump-container');

    // --- Initialization ---
    updateDisplay();

    // --- Event Listeners ---
    
    // Toggle Order Bump
    bumpCheckbox.addEventListener('change', () => {
        isBumpChecked = bumpCheckbox.checked;
        updateDisplay();
    });

    // Finalize Purchase
    finishBtn.addEventListener('click', () => {
        if (validateName()) {
            showPixModal();
        }
    });

    // Modal Controls
    closeModalBtn.addEventListener('click', () => {
        closeModal();
    });

    // Close on outer click
    pixModal.addEventListener('click', (e) => {
        if (e.target === pixModal) closeModal();
    });

    function closeModal() {
        pixModal.style.opacity = '0';
        setTimeout(() => {
            pixModal.style.display = 'none';
            pixModal.classList.add('hidden');
        }, 300);
    }

    alreadyPaidBtn.addEventListener('click', () => {
        alreadyPaidBtn.innerText = 'Verificando pagamento...';
        alreadyPaidBtn.disabled = true;
        
        setTimeout(() => {
            pixModal.style.display = 'none';
            pixModal.classList.add('hidden');
            successContainer.style.display = 'flex';
            successContainer.classList.remove('hidden');
            window.scrollTo(0, 0);
        }, 2000);
    });

    // Copy Pix Key
    copyPixBtn.addEventListener('click', () => {
        pixPayloadInput.select();
        document.execCommand('copy');
        const originalText = copyPixBtn.innerText;
        copyPixBtn.innerText = 'Copiado!';
        setTimeout(() => copyPixBtn.innerText = originalText, 2000);
    });

    // --- Functions ---

    function updateDisplay() {
        totalAmount = isBumpChecked ? (BASE_PRICE + BUMP_PRICE) : BASE_PRICE;
        
        const formatted = totalAmount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
        totalPriceDisplay.innerText = formatted;
        modalTotalValue.innerText = formatted;

        // Add pulse animation
        totalPriceDisplay.classList.remove('price-pulse');
        void totalPriceDisplay.offsetWidth; // Trigger reflow
        totalPriceDisplay.classList.add('price-pulse');

        if (isBumpChecked) {
            summaryBumpRow.classList.remove('hidden');
        } else {
            summaryBumpRow.classList.add('hidden');
        }
    }

    function validateName() {
        const name = nameInput.value.trim();
        const nameGroup = document.getElementById('name-group');

        if (name.length < 3) {
            nameInput.style.borderColor = '#e53e3e';
            nameError.style.display = 'block';
            
            // Add shake animation
            if (nameGroup) {
                nameGroup.classList.remove('shake');
                void nameGroup.offsetWidth; // Trigger reflow
                nameGroup.classList.add('shake');
            }
            
            return false;
        } else {
            nameInput.style.borderColor = '#eee';
            nameError.style.display = 'none';
            if (nameGroup) nameGroup.classList.remove('shake');
            return true;
        }
    }

    function showPixModal() {
        const payload = generatePixPayload(totalAmount.toFixed(2));
        pixPayloadInput.value = payload;
        
        // Clear previous QR Code completely
        const qrElement = document.getElementById('qrcode');
        qrElement.innerHTML = '';
        
        // Generate new QR Code
        try {
            new QRCode(qrElement, {
                text: payload,
                width: 200,
                height: 200,
                colorDark: "#000000",
                colorLight: "#ffffff",
                correctLevel: QRCode.CorrectLevel.H
            });
        } catch (e) {
            console.error("Erro ao gerar QR Code:", e);
        }

        pixModal.style.display = 'flex';
        pixModal.style.opacity = '1';
        pixModal.classList.remove('hidden');
    }



    // --- PIX Payload Generator (BRCode Official Standard) ---
    function generatePixPayload(amount) {
        // Helper to format ID + Length + Value
        const f = (id, val) => id + String(String(val).length).padStart(2, '0') + val;

        // 26 - Merchant Account Information (The complex part)
        const gui = f('00', 'br.gov.bcb.pix');
        const key = f('01', PIX_KEY);
        const merchantAccountInfo = f('26', gui + key);

        // 62 - Additional Data Field (TxID)
        const txid = f('05', '***');
        const additionalData = f('62', txid);

        const payload = [
            '00' + '02' + '01', // Payload Format Indicator
            merchantAccountInfo,
            '52' + '04' + '0000', // MCC
            '53' + '03' + '986', // Currency (BRL)
            f('54', amount), // Amount
            '58' + '02' + 'BR', // Country Code
            f('59', MERCHANT_NAME),
            f('60', MERCHANT_CITY),
            additionalData,
            '63' + '04' // CRC16 Header
        ].join('');

        return payload + getCRC16(payload);
    }

    function getCRC16(data) {
        let crc = 0xFFFF;
        for (let i = 0; i < data.length; i++) {
            crc ^= (data.charCodeAt(i) << 8);
            for (let j = 0; j < 8; j++) {
                if (crc & 0x8000) {
                    crc = (crc << 1) ^ 0x1021;
                } else {
                    crc <<= 1;
                }
            }
        }
        return (crc & 0xFFFF).toString(16).toUpperCase().padStart(4, '0');
    }
});

// --- Image Fallback Logic ---
function handleImageError(element, type) {
    const placeholders = {
        banner: 'data:image/svg+xml;charset=UTF-8,%3Csvg%20width%3D%22800%22%20height%3D%22200%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Crect%20width%3D%22100%25%22%20height%3D%22100%25%22%20fill%3D%22%23eeeeee%22%2F%3E%3Ctext%20x%3D%2250%25%22%20y%3D%2250%25%22%20font-family%3D%22Arial%22%20font-size%3D%2224%22%20fill%3D%22%23999999%22%20text-anchor%3D%22middle%22%20dy%3D%22.3em%22%3EPack%20Grupo%20O%CC%81rbita%3C%2Ftext%3E%3C%2Fsvg%3E',
        product: 'data:image/svg+xml;charset=UTF-8,%3Csvg%20width%3D%22200%22%20height%3D%22200%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Crect%20width%3D%22100%25%22%20height%3D%22100%25%22%20fill%3D%22%23f8f8f8%22%2F%3E%3Ctext%20x%3D%2250%25%22%20y%3D%2250%25%22%20font-family%3D%22Arial%22%20font-size%3D%2214%22%20fill%3D%22%23cccccc%22%20text-anchor%3D%22middle%22%20dy%3D%22.3em%22%3EProduto%3C%2Ftext%3E%3C%2Fsvg%3E',
        bump: 'data:image/svg+xml;charset=UTF-8,%3Csvg%20width%3D%22200%22%20height%3D%22200%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Crect%20width%3D%22100%25%22%20height%3D%22100%25%22%20fill%3D%22%23f8f8f8%22%2F%3E%3Ctext%20x%3D%2250%25%22%20y%3D%2250%25%22%20font-family%3D%22Arial%22%20font-size%3D%2214%22%20fill%3D%22%23cccccc%22%20text-anchor%3D%22middle%22%20dy%3D%22.3em%22%3EBonus%3C%2Ftext%3E%3C%2Fsvg%3E'
    };
    
    element.onerror = null; // Prevent infinite loop
    element.src = placeholders[type] || placeholders.product;
    element.classList.add('broken-image');
}
