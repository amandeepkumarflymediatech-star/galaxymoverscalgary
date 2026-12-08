import { NextResponse } from 'next/server';
import type { ResultSetHeader } from 'mysql2';
import nodemailer from 'nodemailer';
import { ensureMysqlSchema, getPool, isMysqlConfigured } from '@/lib/db';

function str(val: unknown): string | null {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildLeadEmailHtml(data: {
  submissionId: number | null;
  formType: string;
  sourceRoute: string | null;
  name: string;
  email: string | null;
  phone: string | null;
  subject: string | null;
  moveType: string | null;
  homeSize: string | null;
  pickupLocation: string | null;
  deliveryLocation: string | null;
  moveDate: string | null;
  services: unknown[] | null;
  message: string | null;
}): string {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://galaxymoverscalgary.ca').replace(/\/+$/, '');
  const badgeLabel = data.formType.toUpperCase();
  const submittedAt = new Date().toLocaleString('en-CA', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const rows: Array<[string, string]> = [];
  if (data.subject) rows.push(['Subject', escapeHtml(data.subject)]);
  if (data.moveType) rows.push(['Move Type', escapeHtml(data.moveType)]);
  if (data.homeSize) rows.push(['Home / Space Size', escapeHtml(data.homeSize)]);
  if (data.pickupLocation) rows.push(['Pickup Location', escapeHtml(data.pickupLocation)]);
  if (data.deliveryLocation) rows.push(['Delivery Location', escapeHtml(data.deliveryLocation)]);
  if (data.moveDate) rows.push(['Preferred Move Date', escapeHtml(data.moveDate)]);

  const servicesBadges =
    data.services && data.services.length > 0
      ? data.services
          .map(
            (s) =>
              `<span style="display:inline-block;margin:2px 6px 2px 0;padding:4px 10px;border-radius:999px;background:#eef2ff;color:#071b4d;font-size:12px;font-weight:600;border:1px solid #cbd5e1;">${escapeHtml(
                String(s)
              )}</span>`
          )
          .join('')
      : '';

  const detailsRowsHtml = rows
    .map(
      ([label, val]) => `
        <tr>
          <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;color:#64748b;font-size:13px;font-weight:600;width:38%;vertical-align:top;">${label}</td>
          <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-size:14px;font-weight:500;">${val}</td>
        </tr>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:24px 12px;background:#f1f5f9;font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;margin:0 auto;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e2e8f0;box-shadow:0 8px 24px rgba(7,27,77,0.08);">
    <tr>
      <td style="background:#071b4d;padding:24px 28px;color:#ffffff;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
          <tr>
            <td>
              <div style="font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#94a3b8;margin-bottom:6px;">Galaxy Movers Calgary</div>
              <h1 style="margin:0;font-size:21px;line-height:1.3;color:#ffffff;">New ${escapeHtml(badgeLabel)} Lead Received</h1>
            </td>
            <td align="right" style="vertical-align:top;">
              <span style="display:inline-block;padding:5px 12px;border-radius:999px;background:#c71111;color:#ffffff;font-size:11px;font-weight:700;letter-spacing:0.05em;">${escapeHtml(badgeLabel)}</span>
            </td>
          </tr>
        </table>
      </td>
    </tr>

    <tr>
      <td style="padding:24px 28px 10px;">
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:16px 18px;margin-bottom:18px;">
          <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#64748b;margin-bottom:8px;">Customer Contact</div>
          <div style="font-size:18px;font-weight:700;color:#071b4d;margin-bottom:8px;">${escapeHtml(data.name)}</div>
          ${
            data.phone
              ? `<div style="margin-bottom:5px;font-size:14px;"><strong>Phone:</strong> <a href="tel:${escapeHtml(data.phone)}" style="color:#c71111;text-decoration:none;font-weight:600;">${escapeHtml(data.phone)}</a></div>`
              : ''
          }
          ${
            data.email
              ? `<div style="font-size:14px;"><strong>Email:</strong> <a href="mailto:${escapeHtml(data.email)}" style="color:#071b4d;text-decoration:underline;">${escapeHtml(data.email)}</a></div>`
              : ''
          }
        </div>

        ${
          rows.length > 0 || servicesBadges
            ? `<div style="margin-bottom:18px;">
                <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#64748b;margin-bottom:8px;">Move &amp; Request Details</div>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #e2e8f0;border-radius:10px;border-collapse:collapse;">
                  ${detailsRowsHtml}
                  ${
                    servicesBadges
                      ? `<tr>
                          <td style="padding:10px 12px;color:#64748b;font-size:13px;font-weight:600;width:38%;vertical-align:top;">Requested Services</td>
                          <td style="padding:10px 12px;">${servicesBadges}</td>
                        </tr>`
                      : ''
                  }
                </table>
              </div>`
            : ''
        }

        ${
          data.message
            ? `<div style="margin-bottom:20px;">
                <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#64748b;margin-bottom:8px;">Customer Message / Notes</div>
                <div style="background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:14px 16px;font-size:14px;line-height:1.55;color:#1e293b;white-space:pre-wrap;">${escapeHtml(data.message)}</div>
              </div>`
            : ''
        }

        <table role="presentation" cellspacing="0" cellpadding="0" style="margin-bottom:16px;">
          <tr>
            ${
              data.phone
                ? `<td style="padding-right:10px;"><a href="tel:${escapeHtml(data.phone)}" style="display:inline-block;padding:10px 18px;background:#c71111;color:#ffffff;text-decoration:none;border-radius:8px;font-size:13px;font-weight:700;">Call Customer</a></td>`
                : ''
            }
            ${
              data.email
                ? `<td style="padding-right:10px;"><a href="mailto:${escapeHtml(data.email)}" style="display:inline-block;padding:10px 18px;background:#071b4d;color:#ffffff;text-decoration:none;border-radius:8px;font-size:13px;font-weight:700;">Reply by Email</a></td>`
                : ''
            }
            <td><a href="${siteUrl}/admin/leads/" style="display:inline-block;padding:10px 16px;background:#f1f5f9;color:#071b4d;text-decoration:none;border-radius:8px;font-size:13px;font-weight:600;border:1px solid #cbd5e1;">Open Admin CRM</a></td>
          </tr>
        </table>
      </td>
    </tr>

    <tr>
      <td style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:14px 28px;font-size:12px;color:#64748b;">
        Lead ID: <strong>#${data.submissionId ?? 'N/A'}</strong> · Source: <a href="${siteUrl}${escapeHtml(data.sourceRoute || '/')}" style="color:#071b4d;">${escapeHtml(data.sourceRoute || '/')}</a> · ${escapeHtml(submittedAt)}
      </td>
    </tr>
  </table>
</body>
</html>`;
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

    const subjectStr = str(body.subject);
    const moveTypeStr = str(body.move_type);
    const homeSizeStr = str(body.home_size);
    const pickupStr = str(body.pickup_location);
    const deliveryStr = str(body.delivery_location);
    const moveDateStr = str(body.move_date);

    const leadSummaryText = [
      `Submission ID: ${submissionId ?? 'N/A'}`,
      `Form Type: ${formType}`,
      `Source Route: ${sourceRoute || '/'}`,
      `Name: ${name}`,
      `Email: ${email || 'N/A'}`,
      `Phone: ${phone || 'N/A'}`,
      `Subject: ${subjectStr || 'N/A'}`,
      `Move Type: ${moveTypeStr || 'N/A'}`,
      `Home Size: ${homeSizeStr || 'N/A'}`,
      `Pickup: ${pickupStr || 'N/A'}`,
      `Delivery: ${deliveryStr || 'N/A'}`,
      `Move Date: ${moveDateStr || 'N/A'}`,
      `Services: ${services ? services.join(', ') : 'N/A'}`,
      `Message: ${message || 'N/A'}`,
    ].join('\n');

    const leadSummaryHtml = buildLeadEmailHtml({
      submissionId,
      formType,
      sourceRoute,
      name,
      email,
      phone,
      subject: subjectStr,
      moveType: moveTypeStr,
      homeSize: homeSizeStr,
      pickupLocation: pickupStr,
      deliveryLocation: deliveryStr,
      moveDate: moveDateStr,
      services,
      message,
    });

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
        html: leadSummaryHtml,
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
          html: leadSummaryHtml,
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
