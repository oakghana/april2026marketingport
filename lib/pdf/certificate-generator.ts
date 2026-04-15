// Certificate PDF generation utilities using jsPDF
// A4 size: 210mm x 297mm (595.28pt x 841.89pt)

export interface CertificateData {
  certificate_number: string;
  issue_date: string;
  expiry_date: string;
  client_name: string;
  location: string;
  house_number?: string;
  gps_coordinates?: string;
  services_description: string;
  managing_director_signature_url?: string;
  isDraft?: boolean; // Flag to indicate if this is a draft certificate
  jcr_number?: string; // JCR number for approved estimates
  estimate_status?: string; // Status of the estimate
}

/**
 * Generates a certificate PDF on the client side
 * Returns a Blob that can be downloaded
 */
export async function generateCertificatePDF(
  data: CertificateData,
  companyLogoUrl?: string
): Promise<Blob> {
  // Dynamically import jsPDF (client-side only)
  const { jsPDF } = await import('jspdf');
  
  // Create new PDF document with A4 size
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4', // 210 x 297 mm (595.28pt x 841.89pt)
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const margin = 20;
  const contentWidth = pageWidth - (margin * 2);

  // Add elegant gradient border effect (multiple rectangles)
  doc.setLineWidth(1);
  doc.setDrawColor(139, 69, 19); // Brown color matching logo
  doc.rect(8, 8, pageWidth - 16, pageHeight - 16);
  
  doc.setLineWidth(0.5);
  doc.setDrawColor(165, 117, 44); // Golden brown
  doc.rect(10, 10, pageWidth - 20, pageHeight - 20);
  
  // Add decorative inner border
  doc.setLineWidth(0.3);
  doc.setDrawColor(100, 100, 100);
  doc.rect(12, 12, pageWidth - 24, pageHeight - 24);

  let yPosition = 25;

  // Add company logo - QCC Logo (circular logo)
  try {
    // Convert the logo to base64 or use the provided URL
    // For now, we'll use a placeholder or the provided URL
    const logoUrl = companyLogoUrl || '/images/cocobod-logo.png'; // COCOBOD logo from public folder
    const logoWidth = 40;
    const logoHeight = 40; // Square logo (circular design)
    const logoX = (pageWidth - logoWidth) / 2;
    doc.addImage(logoUrl, 'PNG', logoX, yPosition, logoWidth, logoHeight);
    yPosition += logoHeight + 5;
  } catch (error) {
    console.error('Error adding logo:', error);
    yPosition += 5;
  }

  // Company Name
  doc.setFont('times', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(139, 69, 19); // Brown color
  doc.text('QUALITY CONTROL COMPANY LTD', pageWidth / 2, yPosition, { align: 'center' });
  yPosition += 7;
  doc.setFontSize(12);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 100, 100);
  doc.text('COCOBOD', pageWidth / 2, yPosition, { align: 'center' });
  yPosition += 12;

  // Title
  doc.setFont('times', 'bold');
  doc.setFontSize(26);
  doc.setTextColor(139, 69, 19); // Brown color matching logo
  doc.text('SERVICE CERTIFICATE', pageWidth / 2, yPosition, { align: 'center' });
  yPosition += 4;
  
  // Decorative line under title
  doc.setLineWidth(0.8);
  doc.setDrawColor(165, 117, 44); // Golden brown
  const lineMargin = 60;
  doc.line(lineMargin, yPosition, pageWidth - lineMargin, yPosition);
  yPosition += 10;

  // Certificate Number and JCR (if available)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(0, 0, 0);
  doc.text(`Certificate No: ${data.certificate_number}`, pageWidth / 2, yPosition, { align: 'center' });
  yPosition += 6;
  
  if (data.jcr_number && !data.isDraft) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(80, 80, 80);
    doc.text(`JCR Number: ${data.jcr_number}`, pageWidth / 2, yPosition, { align: 'center' });
    yPosition += 10;
  } else {
    yPosition += 5;
  }

  // Add DRAFT watermark if draft
  if (data.isDraft || data.estimate_status === 'draft' || !data.jcr_number) {
    doc.saveGraphicsState();
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(80);
    doc.setTextColor(200, 200, 200, 0.2);
    
    // Rotate and add watermark
    const centerX = pageWidth / 2;
    const centerY = pageHeight / 2;
    doc.text('DRAFT', centerX, centerY, {
      align: 'center',
      angle: 45,
    });
    doc.restoreGraphicsState();
  }

  yPosition += 5;

  // Horizontal line
  doc.setLineWidth(0.5);
  doc.setDrawColor(0, 51, 102);
  doc.line(margin, yPosition, pageWidth - margin, yPosition);
  yPosition += 15;

  // Certificate body
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.setTextColor(0, 0, 0);

  // Certification text
  const certificationText = 'This is to certify that';
  doc.text(certificationText, pageWidth / 2, yPosition, { align: 'center' });
  yPosition += 10;

  // Client name (bold and larger)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(data.client_name.toUpperCase(), pageWidth / 2, yPosition, { align: 'center' });
  yPosition += 12;

  // Location details
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  
  if (data.house_number) {
    doc.text(`House Number: ${data.house_number}`, pageWidth / 2, yPosition, { align: 'center' });
    yPosition += 7;
  }
  
  if (data.location) {
    doc.text(`Location: ${data.location}`, pageWidth / 2, yPosition, { align: 'center' });
    yPosition += 7;
  }
  
  if (data.gps_coordinates) {
    doc.text(`GPS: ${data.gps_coordinates}`, pageWidth / 2, yPosition, { align: 'center' });
    yPosition += 10;
  }

  yPosition += 5;

  // Services section
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Has successfully completed the following pest control services:', margin, yPosition);
  yPosition += 10;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  
  // Split services description into lines that fit within content width
  const lines = doc.splitTextToSize(data.services_description, contentWidth);
  doc.text(lines, margin, yPosition);
  yPosition += lines.length * 6 + 10;

  // Validity period - Prominent display for approved certificates
  yPosition += 10;
  
  // Format dates
  const issueDate = new Date(data.issue_date).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });
  const expiryDate = new Date(data.expiry_date).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });

  // Add colored box for validity dates (only for non-draft)
  if (!data.isDraft && data.jcr_number) {
    doc.setFillColor(245, 245, 220); // Light beige background
    doc.setDrawColor(165, 117, 44); // Golden brown border
    doc.setLineWidth(0.5);
    doc.roundedRect(margin, yPosition, contentWidth, 25, 2, 2, 'FD');
    yPosition += 5;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(139, 69, 19);
  doc.text('CERTIFICATE VALIDITY:', margin + 5, yPosition + 5);
  yPosition += 12;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(0, 0, 0);
  
  // Issue date
  doc.setFont('helvetica', 'bold');
  doc.text('Date of Issue:', margin + 10, yPosition);
  doc.setFont('helvetica', 'normal');
  doc.text(issueDate, margin + 45, yPosition);
  yPosition += 7;
  
  // Expiry date
  doc.setFont('helvetica', 'bold');
  doc.text('Date of Expiry:', margin + 10, yPosition);
  doc.setFont('helvetica', 'normal');
  doc.text(expiryDate, margin + 45, yPosition);
  yPosition += 15;

  // Signature section - only show for non-draft certificates
  const signatureY = pageHeight - 65;
  
  if (!data.isDraft && data.jcr_number) {
    // Add signature box
    doc.setDrawColor(165, 117, 44);
    doc.setLineWidth(0.3);
    const sigBoxWidth = 70;
    const sigBoxHeight = 35;
    const sigBoxX = pageWidth - margin - sigBoxWidth - 10;
    doc.roundedRect(sigBoxX, signatureY - sigBoxHeight, sigBoxWidth, sigBoxHeight, 2, 2);
    
    // MD Signature
    if (data.managing_director_signature_url) {
      try {
        const sigWidth = 45;
        const sigHeight = 20;
        const sigX = sigBoxX + (sigBoxWidth - sigWidth) / 2;
        doc.addImage(
          data.managing_director_signature_url,
          'PNG',
          sigX,
          signatureY - sigBoxHeight + 5,
          sigWidth,
          sigHeight
        );
      } catch (error) {
        console.error('Error adding signature:', error);
      }
    }

    // Signature line
    const sigLineY = signatureY - 8;
    const sigLineWidth = 50;
    const sigLineX = sigBoxX + (sigBoxWidth - sigLineWidth) / 2;
    
    doc.setLineWidth(0.5);
    doc.setDrawColor(0, 0, 0);
    doc.line(sigLineX, sigLineY, sigLineX + sigLineWidth, sigLineY);

    // Signature labels
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(0, 0, 0);
    doc.text('Managing Director', sigBoxX + sigBoxWidth / 2, sigLineY + 4, { align: 'center' });
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8);
    doc.setTextColor(100, 100, 100);
    doc.text('Authorized Signatory', sigBoxX + sigBoxWidth / 2, sigLineY + 8, { align: 'center' });
    
    // Company stamp placeholder (if no signature image)
    if (!data.managing_director_signature_url) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8);
      doc.setTextColor(150, 150, 150);
      doc.text('Company Seal', sigBoxX + sigBoxWidth / 2, signatureY - sigBoxHeight + 15, { align: 'center' });
    }
  } else {
    // Draft message
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(10);
    doc.setTextColor(150, 150, 150);
    doc.text('Signature will appear on final approved certificate', pageWidth - margin - 35, signatureY, { align: 'center' });
  }

  // Footer section
  const footerY = pageHeight - 30;
  
  // Certificate reference info (left side)
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(80, 80, 80);
  
  // Certificate number
  const certNumber = data.certificate_number || `CERT-${new Date().getFullYear()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
  doc.text(`Certificate No: ${certNumber}`, margin + 5, footerY);
  
  // JCR Number if available
  if (data.jcr_number) {
    doc.text(`JCR No: ${data.jcr_number}`, margin + 5, footerY + 4);
  }
  
  // Footer note (center)
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8);
  doc.setTextColor(120, 120, 120);
  
  const footerText = data.isDraft || !data.jcr_number
    ? 'This is a draft certificate. Final certificate will be issued upon approval and JCR assignment.'
    : 'This certificate is valid only for the period and location specified above. Any alterations will render it invalid.';
  
  const footerLines = doc.splitTextToSize(footerText, pageWidth - (margin * 2) - 10);
  doc.text(footerLines, pageWidth / 2, footerY + 10, { align: 'center' });
  
  // Bottom border accent
  doc.setDrawColor(165, 117, 44);
  doc.setLineWidth(0.5);
  doc.line(margin + 10, pageHeight - 14, pageWidth - margin - 10, pageHeight - 14);

  // Return as Blob
  return doc.output('blob');
}

/**
 * Download the generated PDF
 */
export async function downloadCertificatePDF(
  data: CertificateData,
  companyLogoUrl?: string
) {
  const blob = await generateCertificatePDF(data, companyLogoUrl);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `Certificate_${data.certificate_number}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Preview certificate in a new window/tab
 */
export async function previewCertificatePDF(
  data: CertificateData,
  companyLogoUrl?: string
) {
  const blob = await generateCertificatePDF(data, companyLogoUrl);
  const url = URL.createObjectURL(blob);
  window.open(url, '_blank');
}
