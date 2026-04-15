/**
 * Print and PDF Generation Utilities for Marketing Module
 * Provides consistent print styling and PDF generation across all marketing pages
 */

/**
 * Triggers browser print dialog with optimized styling
 * @param elementId - Optional ID of specific element to print (prints entire page if not provided)
 */
export function printPage(elementId?: string) {
  if (elementId) {
    // Print specific element
    const element = document.getElementById(elementId)
    if (!element) {
      console.error(`Element with ID "${elementId}" not found`)
      return
    }

    const printWindow = window.open('', '_blank')
    if (!printWindow) {
      alert('Please allow popups to print')
      return
    }

    const styles = Array.from(document.styleSheets)
      .map(styleSheet => {
        try {
          return Array.from(styleSheet.cssRules)
            .map(rule => rule.cssText)
            .join('\n')
        } catch (e) {
          // Handle CORS errors for external stylesheets
          return ''
        }
      })
      .join('\n')

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Print - ${document.title}</title>
          <style>
            ${styles}
            
            /* Additional print-specific styles */
            @media print {
              body {
                margin: 0;
                padding: 20px;
                font-family: Arial, sans-serif;
              }
              
              /* Hide unnecessary elements */
              button, .no-print {
                display: none !important;
              }
              
              /* Optimize table printing */
              table {
                page-break-inside: avoid;
                border-collapse: collapse;
                width: 100%;
              }
              
              th, td {
                border: 1px solid #ddd;
                padding: 8px;
                text-align: left;
              }
              
              th {
                background-color: #f3f4f6 !important;
                font-weight: bold;
              }
              
              /* Page breaks */
              .page-break {
                page-break-after: always;
              }
              
              /* Headers and footers */
              @page {
                margin: 1.5cm;
              }
            }
          </style>
        </head>
        <body>
          ${element.innerHTML}
        </body>
      </html>
    `)
    
    printWindow.document.close()
    printWindow.focus()
    
    // Wait for content to load then print
    setTimeout(() => {
      printWindow.print()
      printWindow.close()
    }, 250)
  } else {
    // Print entire page
    window.print()
  }
}

/**
 * Generates and downloads PDF from current page or specific element
 * Uses browser's built-in print-to-PDF functionality
 * @param filename - Name for the downloaded PDF file
 * @param elementId - Optional ID of specific element to convert to PDF
 */
export async function generatePDF(filename: string = 'document.pdf', elementId?: string) {
  // For modern browsers with better print-to-PDF support
  if (elementId) {
    printPage(elementId)
    alert('Please select "Save as PDF" from the print dialog destination dropdown')
  } else {
    window.print()
    alert('Please select "Save as PDF" from the print dialog destination dropdown')
  }
}

/**
 * Generates PDF from HTML content using external library (if needed)
 * This is a placeholder for future implementation with jsPDF or similar
 */
export async function generateAdvancedPDF(
  elementId: string,
  filename: string = 'document.pdf',
  options?: {
    orientation?: 'portrait' | 'landscape'
    format?: 'a4' | 'letter'
    margin?: number
  }
) {
  // For now, fallback to print dialog
  console.warn('Advanced PDF generation not yet implemented. Using print dialog.')
  generatePDF(filename, elementId)
  
  // TODO: Implement with jsPDF or similar library if needed
  // Example implementation:
  /*
  const element = document.getElementById(elementId)
  if (!element) return
  
  const html2pdf = (await import('html2pdf.js')).default
  
  const opt = {
    margin: options?.margin || 10,
    filename: filename,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { scale: 2 },
    jsPDF: { 
      unit: 'mm', 
      format: options?.format || 'a4', 
      orientation: options?.orientation || 'portrait' 
    }
  }
  
  html2pdf().set(opt).from(element).save()
  */
}

/**
 * Adds print-friendly styling to a page
 * Call this in useEffect to prepare page for printing
 */
export function addPrintStyles() {
  const styleId = 'custom-print-styles'
  
  // Remove existing style if present
  const existingStyle = document.getElementById(styleId)
  if (existingStyle) {
    existingStyle.remove()
  }
  
  const style = document.createElement('style')
  style.id = styleId
  style.textContent = `
    @media print {
      /* Hide navigation and sidebars */
      nav, aside, .sidebar, header:not(.print-header), footer:not(.print-footer) {
        display: none !important;
      }
      
      /* Full width content */
      main, .content {
        width: 100% !important;
        margin: 0 !important;
        padding: 0 !important;
      }
      
      /* Hide buttons and interactive elements */
      button:not(.print-button), 
      .no-print,
      [role="button"]:not(.print-button) {
        display: none !important;
      }
      
      /* Optimize backgrounds for printing */
      * {
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      
      /* Better table printing */
      table {
        page-break-inside: auto;
      }
      
      tr {
        page-break-inside: avoid;
        page-break-after: auto;
      }
      
      /* Card styling */
      .card, [class*="card"] {
        border: 1px solid #ddd !important;
        box-shadow: none !important;
        page-break-inside: avoid;
      }
      
      /* Text contrast */
      body {
        color: #000 !important;
        background: #fff !important;
      }
    }
  `
  
  document.head.appendChild(style)
  
  return () => {
    const styleElement = document.getElementById(styleId)
    if (styleElement) {
      styleElement.remove()
    }
  }
}

/**
 * Formats data for PDF export
 * Useful for preparing complex data structures before printing
 */
export function formatForPrint(data: any[]): string {
  // Convert array of objects to HTML table
  if (!data || data.length === 0) return '<p>No data available</p>'
  
  const keys = Object.keys(data[0])
  
  let html = '<table style="width:100%; border-collapse: collapse;">'
  html += '<thead><tr>'
  keys.forEach(key => {
    html += `<th style="border: 1px solid #ddd; padding: 8px; background: #f3f4f6;">${key.replace(/_/g, ' ').toUpperCase()}</th>`
  })
  html += '</tr></thead><tbody>'
  
  data.forEach(row => {
    html += '<tr>'
    keys.forEach(key => {
      const value = row[key]
      const displayValue = value === null || value === undefined ? '-' : String(value)
      html += `<td style="border: 1px solid #ddd; padding: 8px;">${displayValue}</td>`
    })
    html += '</tr>'
  })
  
  html += '</tbody></table>'
  return html
}
