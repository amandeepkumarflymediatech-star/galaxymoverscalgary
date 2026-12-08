import { NextResponse } from 'next/server';
import type { ResultSetHeader } from 'mysql2';
import nodemailer from 'nodemailer';
import { ensureMysqlSchema, getPool, isMysqlConfigured } from '@/lib/db';

function str(val: unknown): string | null {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;

    // Honeypot bot checks matching the original site's forms
    if (body.company_website_url || body.website_url || body.fax_number) {
      return NextResponse.json(
        { ok: true, message: 'Thank you! Your request has been submitted.' },
        { status: 200 }
      );
    }

    const name = str(body.name);
    const email = str(body.email);
    const phone = str(body.phone);

    if (!name || (!email && !phone)) {
      return NextResponse.json(
        { ok: false, error: 'Please provide your name and contact email or phone number.' },
        { status: 400 }
      );
    }

    // Optional Cloudflare Turnstile verification if TURNSTILE_SECRET_KEY is configured
    const turnstileSecret = process.env.TURNSTILE_SECRET_KEY;
    const turnstileToken = str(body['cf-turnstile-response']) || '';
    if (turnstileSecret) {
      if (!turnstileToken) {
        return NextResponse.json(
          { ok: false, error: 'Please complete the security verification check.' },
          { status: 400 }
        );
      }
      const verifyRes = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          secret: turnstileSecret,
          response: turnstileToken,
        }),
      });
      const verifyJson = (await verifyRes.json()) as { success?: boolean };
      if (!verifyJson.success) {
        return NextResponse.json(
          { ok: false, error: 'Security verification failed. Please try again.' },
          { status: 400 }
        );
      }
    }

    const sourceRoute = str(body._sourceRoute);
    const formType =
      sourceRoute === '/contact-us/' ? 'contact' : body.pickup_location ? 'quote' : 'inquiry';
    const services = Array.isArray(body.services) ? body.services : null;
    const message = str(body.message) || str(body.notes);

    const ipAddress =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      request.headers.get('x-real-ip') ||
      null;
    const userAgent = request.headers.get('user-agent')?.slice(0, 500) || null;

    let submissionId: number | null = null;
    if (isMysqlConfigured()) {
      await ensureMysqlSchema();
      const pool = getPool();
      const [result] = await pool.execute<ResultSetHeader>(
        `INSERT INTO form_submissions (
          source_route, form_type, name, email, phone, subject,
          move_type, home_size, pickup_location, delivery_location, move_date,
          services_json, message, raw_payload_json, ip_address, user_agent
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          sourceRoute,
          formType,
          name,
          email,
          phone,
          str(body.subject),
          str(body.move_type),
          str(body.home_size),
          str(body.pickup_location),
          str(body.delivery_location),
          str(body.move_date),
          services ? JSON.stringify(services) : null,
          message,
          JSON.stringify(body),
          ipAddress,
          userAgent,
        ]
      );
      submissionId = result.insertId;
    }

    const leadSummaryText = [
      `Submission ID: ${submissionId ?? 'N/A'}`,
      `Form Type: ${formType}`,
      `Source Route: ${sourceRoute || '/'}`,
      `Name: ${name}`,
      `Email: ${email || 'N/A'}`,
      `Phone: ${phone || 'N/A'}`,
      `Subject: ${str(body.subject) || 'N/A'}`,
      `Move Type: ${str(body.move_type) || 'N/A'}`,
      `Home Size: ${str(body.home_size) || 'N/A'}`,
      `Pickup: ${str(body.pickup_location) || 'N/A'}`,
      `Delivery: ${str(body.delivery_location) || 'N/A'}`,
      `Move Date: ${str(body.move_date) || 'N/A'}`,
      `Services: ${services ? services.join(', ') : 'N/A'}`,
      `Message: ${message || 'N/A'}`,
    ].join('\n');

    // Nodemailer SMTP delivery (supports comma/semicolon-separated multiple MAIL_TO recipients)
    const smtpHost = process.env.SMTP_HOST;
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;
    const mailTo = process.env.MAIL_TO || process.env.QUOTE_EMAIL_TO;
    const mailFrom =
      process.env.MAIL_FROM ||
      process.env.QUOTE_EMAIL_FROM ||
      'Galaxy Movers Calgary <info@galaxymoverscalgary.ca>';

    if (smtpHost && smtpUser && smtpPass && mailTo) {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: Number(process.env.SMTP_PORT || 587),
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });

      await transporter.sendMail({
        from: mailFrom,
        to: mailTo
          .split(/[,;]+/)
          .map((s) => s.trim())
          .filter(Boolean),
        replyTo: email || undefined,
        subject: `New ${formType} lead from ${name}`,
        text: leadSummaryText,
      });
    }

    // Optional Resend email notification (if configured instead of SMTP)
    const resendKey = process.env.RESEND_API_KEY;
    const resendTo = process.env.QUOTE_EMAIL_TO || process.env.MAIL_TO;
    const resendFrom =
      process.env.QUOTE_EMAIL_FROM ||
      process.env.MAIL_FROM ||
      'Galaxy Movers <onboarding@resend.dev>';
    if (resendKey && resendTo) {
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: resendFrom,
          to: resendTo
            .split(/[,;]+/)
            .map((s) => s.trim())
            .filter(Boolean),
          subject: `New ${formType} lead from ${name}`,
          text: leadSummaryText,
        }),
      });
    }

    // Optional webhook forwarding (e.g., Zapier / Make / custom CRM / email relay)
    const webhookUrl = process.env.QUOTE_WEBHOOK_URL;
    if (webhookUrl) {
      await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          submissionId,
          submittedAt: new Date().toISOString(),
          ...body,
        }),
      });
    }

    return NextResponse.json({
      ok: true,
      submissionId,
      message:
        'Thank you! Your request has been received. Our Calgary moving team will get back to you within 30 minutes.',
    });
  } catch (err) {
    console.error('[POST /api/submit/]', err);
    return NextResponse.json(
      { ok: false, error: 'Unable to process your request. Please call 403-618-9052.' },
      { status: 500 }
    );
  }
}
