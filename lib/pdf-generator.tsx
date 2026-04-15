"use client"

// PDF Generation Utility for all modules
export interface PDFData {
  title: string
  subtitle?: string
  date: string
  data: Record<string, any>[]
  columns: { key: string; label: string }[]
  summary?: Record<string, string | number>
  footer?: string
}

export const generatePDF = (data: PDFData) => {
  // Create a new window for printing
  const printWindow = window.open("", "_blank")
  if (!printWindow) {
    alert("Please allow popups to generate PDF")
    return
  }

  // Generate HTML content
  const htmlContent = `
    <!DOCTYPE html>
    <html>
      <head>
        <title>${data.title}</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { 
            font-family: Arial, sans-serif; 
            padding: 40px; 
            color: #333;
          }
          .header { 
            text-align: center; 
            margin-bottom: 30px; 
            border-bottom: 3px solid #0891b2;
            padding-bottom: 20px;
          }
          .header h1 { 
            font-size: 28px; 
            color: #0891b2; 
            margin-bottom: 8px;
          }
          .header p { 
            font-size: 14px; 
            color: #666; 
          }
          .meta { 
            margin-bottom: 30px; 
            font-size: 12px; 
            color: #666;
          }
          table { 
            width: 100%; 
            border-collapse: collapse; 
            margin-bottom: 30px;
          }
          th { 
            background-color: #0891b2; 
            color: white; 
            padding: 12px; 
            text-align: left; 
            font-weight: 600;
            font-size: 13px;
          }
          td { 
            padding: 10px 12px; 
            border-bottom: 1px solid #e5e7eb; 
            font-size: 12px;
          }
          tr:hover { background-color: #f9fafb; }
          .summary { 
            background-color: #f0f9ff; 
            padding: 20px; 
            border-radius: 8px; 
            margin-bottom: 30px;
          }
          .summary-item { 
            display: flex; 
            justify-content: space-between; 
            padding: 8px 0; 
            border-bottom: 1px solid #e0f2fe;
          }
          .summary-item:last-child { border-bottom: none; }
          .summary-label { 
            font-weight: 600; 
            color: #0891b2;
          }
          .summary-value { 
            font-weight: 700; 
            color: #0c4a6e;
          }
          .footer { 
            text-align: center; 
            margin-top: 40px; 
            padding-top: 20px; 
            border-top: 2px solid #e5e7eb; 
            font-size: 11px; 
            color: #666;
          }
          @media print {
            body { padding: 20px; }
            .no-print { display: none; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>${data.title}</h1>
          ${data.subtitle ? `<p>${data.subtitle}</p>` : ""}
        </div>
        
        <div class="meta">
          <strong>Generated:</strong> ${data.date}
        </div>

        ${
          data.summary
            ? `
          <div class="summary">
            ${Object.entries(data.summary)
              .map(
                ([key, value]) => `
              <div class="summary-item">
                <span class="summary-label">${key}:</span>
                <span class="summary-value">${value}</span>
              </div>
            `,
              )
              .join("")}
          </div>
        `
            : ""
        }

        <table>
          <thead>
            <tr>
              ${data.columns.map((col) => `<th>${col.label}</th>`).join("")}
            </tr>
          </thead>
          <tbody>
            ${data.data
              .map(
                (row) => `
              <tr>
                ${data.columns.map((col) => `<td>${row[col.key] || "-"}</td>`).join("")}
              </tr>
            `,
              )
              .join("")}
          </tbody>
        </table>

        <div class="footer">
          ${data.footer || "Quality Control Company Limited - Marketing & Accounts System"}
          <br>
          Generated on ${new Date().toLocaleString()}
        </div>

        <div class="no-print" style="text-align: center; margin-top: 20px;">
          <button onclick="window.print()" style="
            background-color: #0891b2; 
            color: white; 
            padding: 12px 24px; 
            border: none; 
            border-radius: 6px; 
            cursor: pointer;
            font-size: 14px;
            font-weight: 600;
          ">
            Print / Save as PDF
          </button>
          <button onclick="window.close()" style="
            background-color: #6b7280; 
            color: white; 
            padding: 12px 24px; 
            border: none; 
            border-radius: 6px; 
            cursor: pointer;
            font-size: 14px;
            font-weight: 600;
            margin-left: 10px;
          ">
            Close
          </button>
        </div>
      </body>
    </html>
  `

  printWindow.document.write(htmlContent)
  printWindow.document.close()
}

// Export to Excel (CSV format)
export const exportToExcel = (data: PDFData) => {
  // Create CSV content
  const headers = data.columns.map((col) => col.label).join(",")
  const rows = data.data.map((row) => data.columns.map((col) => `"${row[col.key] || ""}"`).join(",")).join("\n")

  const csvContent = `${headers}\n${rows}`

  // Create blob and download
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
  const link = document.createElement("a")
  const url = URL.createObjectURL(blob)

  link.setAttribute("href", url)
  link.setAttribute("download", `${data.title.replace(/\s+/g, "_")}_${Date.now()}.csv`)
  link.style.visibility = "hidden"

  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}
