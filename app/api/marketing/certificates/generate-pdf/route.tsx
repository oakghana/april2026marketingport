import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'
import { Document, Page, Text, View, StyleSheet, pdf, Image } from '@react-pdf/renderer'
import { format } from 'date-fns'

// A4 size: 210mm x 297mm (595.28 x 841.89 points)
const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontSize: 11,
    fontFamily: 'Helvetica',
    backgroundColor: '#ffffff',
  },
  header: {
    marginBottom: 30,
    borderBottom: '2 solid #1e40af',
    paddingBottom: 15,
  },
  logo: {
    width: 120,
    height: 60,
    marginBottom: 10,
  },
  companyName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1e40af',
    marginBottom: 5,
  },
  companyInfo: {
    fontSize: 9,
    color: '#666666',
    marginBottom: 3,
  },
  certificateTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#1e40af',
    marginTop: 20,
    marginBottom: 10,
    textTransform: 'uppercase',
    letterSpacing: 2,
  },
  certificateNumber: {
    fontSize: 12,
    textAlign: 'center',
    color: '#666666',
    marginBottom: 30,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#1e40af',
    marginBottom: 8,
    borderBottom: '1 solid #e5e7eb',
    paddingBottom: 4,
  },
  row: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  label: {
    width: '35%',
    fontSize: 10,
    color: '#4b5563',
    fontWeight: 'bold',
  },
  value: {
    width: '65%',
    fontSize: 10,
    color: '#1f2937',
  },
  servicesBox: {
    backgroundColor: '#f3f4f6',
    padding: 12,
    borderRadius: 4,
    marginTop: 8,
  },
  servicesText: {
    fontSize: 10,
    lineHeight: 1.5,
    color: '#1f2937',
  },
  footer: {
    position: 'absolute',
    bottom: 40,
    left: 40,
    right: 40,
    marginTop: 40,
    borderTop: '1 solid #e5e7eb',
    paddingTop: 20,
  },
  signatureRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 40,
  },
  signatureBlock: {
    width: '45%',
    alignItems: 'center',
  },
  signatureImage: {
    width: 120,
    height: 50,
    marginBottom: 10,
  },
  signatureLine: {
    borderTop: '1 solid #000000',
    width: '100%',
    marginBottom: 5,
  },
  signatureLabel: {
    fontSize: 9,
    color: '#4b5563',
    textAlign: 'center',
  },
  signatureName: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#1f2937',
    textAlign: 'center',
    marginTop: 3,
  },
  validityBox: {
    backgroundColor: '#dbeafe',
    padding: 15,
    borderRadius: 4,
    marginTop: 20,
    border: '1 solid #3b82f6',
  },
  validityText: {
    fontSize: 10,
    color: '#1e40af',
    textAlign: 'center',
    fontWeight: 'bold',
  },
  watermark: {
    position: 'absolute',
    top: '40%',
    left: '25%',
    fontSize: 60,
    color: '#f3f4f6',
    opacity: 0.3,
    transform: 'rotate(-45deg)',
  },
})

interface CertificatePDFProps {
  certificate: any
  companyLogo?: string
}

const CertificatePDF = ({ certificate, companyLogo }: CertificatePDFProps) => {
  const issueDate = certificate.issue_date ? format(new Date(certificate.issue_date), 'dd MMMM yyyy') : 'N/A'
  const expiryDate = certificate.expiry_date ? format(new Date(certificate.expiry_date), 'dd MMMM yyyy') : 'N/A'

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Watermark */}
        <Text style={styles.watermark}>CERTIFIED</Text>

        {/* Header with Logo */}
        <View style={styles.header}>
          {companyLogo && (
            <Image src={companyLogo} style={styles.logo} />
          )}
          <Text style={styles.companyName}>FUMIGATION SERVICES COMPANY</Text>
          <Text style={styles.companyInfo}>Professional Pest Control & Fumigation Services</Text>
          <Text style={styles.companyInfo}>Email: info@fumigation.com | Phone: +233 XXX XXX XXX</Text>
        </View>

        {/* Certificate Title */}
        <Text style={styles.certificateTitle}>Certificate of Service</Text>
        <Text style={styles.certificateNumber}>Certificate No: {certificate.certificate_number}</Text>

        {/* Client Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Client Information</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Client Name:</Text>
            <Text style={styles.value}>{certificate.client_name}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Location:</Text>
            <Text style={styles.value}>{certificate.location || 'N/A'}</Text>
          </View>
          {certificate.house_number && (
            <View style={styles.row}>
              <Text style={styles.label}>House Number:</Text>
              <Text style={styles.value}>{certificate.house_number}</Text>
            </View>
          )}
          {certificate.gps_coordinates && (
            <View style={styles.row}>
              <Text style={styles.label}>GPS Coordinates:</Text>
              <Text style={styles.value}>{certificate.gps_coordinates}</Text>
            </View>
          )}
        </View>

        {/* Certificate Details */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Certificate Details</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Issue Date:</Text>
            <Text style={styles.value}>{issueDate}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Expiry Date:</Text>
            <Text style={styles.value}>{expiryDate}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Estimate Number:</Text>
            <Text style={styles.value}>{certificate.estimate?.estimate_number || 'N/A'}</Text>
          </View>
        </View>

        {/* Services Provided */}
        {certificate.services_description && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Services Provided</Text>
            <View style={styles.servicesBox}>
              <Text style={styles.servicesText}>{certificate.services_description}</Text>
            </View>
          </View>
        )}

        {/* Job Types */}
        {certificate.job_types && certificate.job_types.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Treatment Types</Text>
            <View style={styles.servicesBox}>
              <Text style={styles.servicesText}>{certificate.job_types.join(', ')}</Text>
            </View>
          </View>
        )}

        {/* Validity Notice */}
        <View style={styles.validityBox}>
          <Text style={styles.validityText}>
            This certificate is valid until {expiryDate}
          </Text>
          <Text style={[styles.validityText, { marginTop: 5, fontSize: 9 }]}>
            Regular maintenance and inspections are recommended
          </Text>
        </View>

        {/* Footer with Signatures */}
        <View style={styles.footer}>
          <View style={styles.signatureRow}>
            {/* MD Signature */}
            <View style={styles.signatureBlock}>
              {certificate.managing_director_signature_url && (
                <Image 
                  src={certificate.managing_director_signature_url} 
                  style={styles.signatureImage} 
                />
              )}
              <View style={styles.signatureLine} />
              <Text style={styles.signatureLabel}>Managing Director</Text>
              <Text style={styles.signatureName}>Signature & Date</Text>
            </View>

            {/* Company Seal */}
            <View style={styles.signatureBlock}>
              <View style={{ height: 50, marginBottom: 10 }} />
              <View style={styles.signatureLine} />
              <Text style={styles.signatureLabel}>Company Seal</Text>
              <Text style={styles.signatureName}>Official Stamp</Text>
            </View>
          </View>

          {/* Certificate Footer */}
          <View style={{ marginTop: 20, paddingTop: 10, borderTop: '1 solid #e5e7eb' }}>
            <Text style={{ fontSize: 8, color: '#6b7280', textAlign: 'center' }}>
              This is an official certificate issued by Fumigation Services Company
            </Text>
            <Text style={{ fontSize: 8, color: '#6b7280', textAlign: 'center', marginTop: 2 }}>
              Generated on {format(new Date(), 'dd MMMM yyyy')} | Certificate ID: {certificate.id}
            </Text>
          </View>
        </View>
      </Page>
    </Document>
  )
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()

    // Check authentication
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Verify user role
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('role_id, roles!inner(name)')
      .eq('id', user.id)
      .single()

    const roleName = (profile as any)?.roles?.name
    if (!['marketing-head-office', 'marketing-head', 'admin'].includes(roleName)) {
      return NextResponse.json(
        { error: 'Insufficient permissions' },
        { status: 403 }
      )
    }

    // Get certificate ID from request
    const { certificateId, companyLogo } = await request.json()

    if (!certificateId) {
      return NextResponse.json(
        { error: 'Certificate ID is required' },
        { status: 400 }
      )
    }

    // Fetch certificate with estimate details
    const { data: certificate, error: certError } = await supabase
      .from('certificates')
      .select(`
        *,
        estimate:estimates_table(estimate_number, total_amount)
      `)
      .eq('id', certificateId)
      .single()

    if (certError || !certificate) {
      return NextResponse.json(
        { error: 'Certificate not found' },
        { status: 404 }
      )
    }

    // Generate PDF
    const pdfDoc = <CertificatePDF certificate={certificate} companyLogo={companyLogo} />
    const pdfBlob = await pdf(pdfDoc).toBlob()

    // Convert blob to buffer
    const arrayBuffer = await pdfBlob.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    // Upload PDF to storage
    const fileName = `certificate-${certificate.certificate_number}.pdf`
    const { data: uploadData, error: uploadError } = await supabase
      .storage
      .from('certificates')
      .upload(`pdfs/${fileName}`, buffer, {
        contentType: 'application/pdf',
        cacheControl: '3600',
        upsert: true
      })

    if (uploadError) {
      console.error('PDF upload error:', uploadError)
      return NextResponse.json(
        { error: 'Failed to upload PDF: ' + uploadError.message },
        { status: 500 }
      )
    }

    // Get public URL
    const { data: { publicUrl } } = supabase
      .storage
      .from('certificates')
      .getPublicUrl(`pdfs/${fileName}`)

    // Update certificate with PDF URL and status
    const { error: updateError } = await supabase
      .from('certificates')
      .update({
        pdf_url: publicUrl,
        status: 'generated',
        generated_at: new Date().toISOString(),
        authorized_by: user.id,
        authorized_at: new Date().toISOString()
      })
      .eq('id', certificateId)

    if (updateError) {
      console.error('Certificate update error:', updateError)
      return NextResponse.json(
        { error: 'Failed to update certificate' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      pdfUrl: publicUrl,
      message: 'Certificate PDF generated successfully'
    })

  } catch (error) {
    console.error('PDF generation error:', error)
    return NextResponse.json(
      { error: 'Internal server error: ' + (error as Error).message },
      { status: 500 }
    )
  }
}

// GET endpoint to download/view PDF
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()

    // Check authentication
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Get certificate ID from query params
    const searchParams = request.nextUrl.searchParams
    const certificateId = searchParams.get('id')

    if (!certificateId) {
      return NextResponse.json(
        { error: 'Certificate ID is required' },
        { status: 400 }
      )
    }

    // Fetch certificate
    const { data: certificate, error: certError } = await supabase
      .from('certificates')
      .select('pdf_url, certificate_number')
      .eq('id', certificateId)
      .single()

    if (certError || !certificate) {
      return NextResponse.json(
        { error: 'Certificate not found' },
        { status: 404 }
      )
    }

    if (!certificate.pdf_url) {
      return NextResponse.json(
        { error: 'PDF not generated yet' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      pdfUrl: certificate.pdf_url,
      certificateNumber: certificate.certificate_number
    })

  } catch (error) {
    console.error('PDF retrieval error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
