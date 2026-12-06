import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getClientIp, verifySameOrigin } from '@/lib/auth/csrf';
import { checkRateLimit } from '@/lib/auth/rate-limit';
import { apiError } from '@/lib/http';
import { auditService } from '@/services/audit.service';

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(100),
  email: z.string().trim().email('Valid email is required'),
  phone: z.string().trim().max(30).optional().default(''),
  subject: z.string().trim().min(2, 'Subject is required').max(150),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(2000),
});

export async function POST(request: NextRequest) {
  const originErr = verifySameOrigin(request);
  if (originErr) return originErr;

  const ip = getClientIp(request);
  const rl = checkRateLimit(`contact:${ip}`, 8, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Please wait a minute before sending another message.' },
      { status: 429 }
    );
  }

  try {
    const parsed = contactSchema.parse(await request.json());
    await auditService.log({
      adminEmail: parsed.email,
      action: 'CONTACT_INQUIRY',
      entityType: 'Contact',
      summary: `Customer inquiry from ${parsed.name}: ${parsed.subject}`,
      afterJson: JSON.stringify(parsed),
      ipAddress: ip,
    });
    return NextResponse.json({ ok: true, message: 'Thank you for reaching out. Our Dhaka team will respond shortly.' });
  } catch (err) {
    return apiError(err, 400);
  }
}
