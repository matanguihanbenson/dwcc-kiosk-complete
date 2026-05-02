const escapeHtml = (value) => {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
};

const sanitizeFileName = (value) => {
    return String(value ?? '')
        .trim()
        .replace(/[^a-z0-9-_]+/gi, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '')
        .toLowerCase();
};

const buildReceiptRows = (rows = []) => {
    return rows
        .map((detail) => {
            const label = escapeHtml(detail?.label ?? '');
            const value = escapeHtml(detail?.value ?? '-');
            const valueClass = detail?.emphasis ? 'row-value value-strong' : 'row-value';

            return `<div class="row"><span class="row-label">${label}</span><span class="${valueClass}">${value}</span></div>`;
        })
        .join('');
};

export const buildReceiptHtml = ({
    receiptTitle = 'SMART CARD RECEIPT',
    sections = [],
    footerText = 'Thank you for your transaction!',
    autoPrint = true,
} = {}) => {
    const title = escapeHtml(receiptTitle);
    const footer = escapeHtml(footerText);
    const strongDivider = '='.repeat(40);
    const lightDivider = '-'.repeat(40);

    const sectionMarkup = sections
        .map((sectionRows, index) => {
            const rows = buildReceiptRows(sectionRows ?? []);
            const separator = index < sections.length - 1
                ? `<div class="line light">${lightDivider}</div>`
                : '';

            return `<div class="section">${rows}</div>${separator}`;
        })
        .join('');

    const printScript = autoPrint
        ? `
                <script>
                    window.onload = function () {
                        window.print();
                        window.close();
                    };
                </script>
            `
        : '';

    return `
        <html>
            <head>
                <title>${title}</title>
                <style>
                    @page {
                        size: 58mm auto;
                        margin: 0;
                    }
                    html, body {
                        margin: 0;
                        padding: 0;
                        background: #ffffff;
                        color: #111827;
                        font-family: Arial, Helvetica, sans-serif;
                        font-size: 10px;
                        font-weight: 600;
                        line-height: 1.25;
                    }
                    body {
                        display: flex;
                        justify-content: center;
                    }
                    .receipt {
                        width: 55mm;
                        box-sizing: border-box;
                        padding: 3mm;
                    }
                    .line {
                        text-align: center;
                        white-space: nowrap;
                        overflow: hidden;
                        letter-spacing: 0;
                    }
                    .line.strong {
                        font-weight: 700;
                        margin: 0;
                    }
                    .line.light {
                        font-weight: 700;
                        margin: 1.2mm 0;
                    }
                    .title {
                        text-align: center;
                        font-weight: 700;
                        margin: 1mm 0;
                        text-transform: uppercase;
                    }
                    .header {
                        text-align: center;
                        margin: 1.2mm 0 0.8mm;
                    }
                    .logo {
                        width: 9mm;
                        height: 9mm;
                        object-fit: contain;
                        display: block;
                        margin: 0 auto 0.8mm;
                    }
                    .school {
                        font-weight: 700;
                        font-size: 9px;
                        line-height: 1.15;
                    }
                    .address {
                        margin-top: 0.4mm;
                        font-size: 8.5px;
                        line-height: 1.15;
                    }
                    .section {
                        margin: 1.2mm 0;
                    }
                    .footer {
                        text-align: center;
                        font-weight: 700;
                        margin: 1mm 0;
                    }
                    .row {
                        display: grid;
                        grid-template-columns: 16mm 1fr;
                        align-items: start;
                        gap: 1.4mm;
                        padding: 0.55mm 0;
                        font-size: 8.6px;
                        line-height: 1.2;
                    }
                    .row-label {
                        font-weight: 700;
                        white-space: nowrap;
                        color: #374151;
                        text-align: left;
                    }
                    .row-value {
                        text-align: left;
                        word-break: break-word;
                        overflow-wrap: anywhere;
                        color: #111827;
                        font-weight: 600;
                    }
                    .value-strong {
                        font-weight: 700;
                    }
                </style>
            </head>
            <body>
                <div class="receipt">
                    <div class="header">
                        <img src="/assets/images/dwcc-logo.png" alt="DWCC Logo" class="logo" />
                        <div class="school">Divine Word College of Calapan, Inc.</div>
                        <div class="address">Gov. Infantado, Calapan City, Oriental Mindoro</div>
                    </div>

                    <div class="line strong">${strongDivider}</div>
                    <div class="title">${title}</div>
                    <div class="line strong">${strongDivider}</div>

                    ${sectionMarkup}

                    <div class="line strong">${strongDivider}</div>
                    <div class="footer">${footer}</div>
                    <div class="line strong">${strongDivider}</div>
                </div>
                ${printScript}
            </body>
        </html>
    `;
};

export const printReceiptTemplate = ({ receiptTitle, details, sections, footerText } = {}) => {
    const printWindow = window.open('', '_blank', 'width=420,height=760');

    if (!printWindow) {
        return;
    }

    const normalizedSections = Array.isArray(sections) && sections.length > 0
        ? sections
        : [details ?? []];

    const html = buildReceiptHtml({
        receiptTitle,
        sections: normalizedSections,
        footerText,
        autoPrint: true,
    });

    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
};

export const downloadReceiptPdfTemplate = async ({
    receiptTitle = 'SMART CARD RECEIPT',
    details,
    sections,
    footerText = 'Thank you for your transaction!',
    fileName,
} = {}) => {
    const { jsPDF } = await import('jspdf');
    const { default: html2canvas } = await import('html2canvas');

    const normalizedSections = Array.isArray(sections) && sections.length > 0
        ? sections
        : [details ?? []];

    const html = buildReceiptHtml({
        receiptTitle,
        sections: normalizedSections,
        footerText,
        autoPrint: false,
    });

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.left = '-10000px';
    iframe.style.top = '0';
    iframe.style.width = '226.77px';
    iframe.style.height = '800px';
    iframe.style.opacity = '0';
    iframe.setAttribute('aria-hidden', 'true');

    document.body.appendChild(iframe);

    try {
        await new Promise((resolve, reject) => {
            iframe.onload = () => resolve();
            iframe.onerror = () => reject(new Error('Failed to load receipt template.'));
            iframe.srcdoc = html;
        });

        const frameDocument = iframe.contentDocument;
        const receiptNode = frameDocument?.querySelector('.receipt');

        if (!frameDocument || !receiptNode) {
            return;
        }

        await Promise.all(
            Array.from(frameDocument.images).map((image) => {
                if (image.complete) {
                    return Promise.resolve();
                }

                return new Promise((resolve) => {
                    image.onload = () => resolve();
                    image.onerror = () => resolve();
                });
            })
        );

        const canvas = await html2canvas(receiptNode, {
            backgroundColor: '#ffffff',
            scale: 2,
            useCORS: true,
            logging: false,
        });

        const imageData = canvas.toDataURL('image/png');
        const pdfWidth = 226.77;
        const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

        const doc = new jsPDF({
            unit: 'pt',
            format: [pdfWidth, pdfHeight],
        });

        doc.addImage(imageData, 'PNG', 0, 0, pdfWidth, pdfHeight);

        const fallbackName = `receipt-${Date.now()}`;
        const baseName = sanitizeFileName(fileName) || fallbackName;

        doc.save(`${baseName}.pdf`);
    } finally {
        document.body.removeChild(iframe);
    }
};
