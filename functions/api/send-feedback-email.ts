// Cloudflare Pages Function: "Kiff or Kak?" Customer Feedback & Rating Email -> info@afroschicken-hillcrest.co.za
import { sendTransactionalEmail } from '../utils/smtp';

export async function onRequestOptions() {
  return new Response(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Accept',
    },
  });
}

function escapeHtml(value: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function onRequestPost(context: any) {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Accept',
    'Content-Type': 'application/json',
  };

  try {
    const body = await context.request.json().catch(() => ({}));
    const { store, visitDate, rating, name, email, feedback, website } = body;

    // Silent honeypot check for spam bots
    if (website && String(website).trim().length > 0) {
      return new Response(JSON.stringify({ success: true, message: 'Feedback received' }), {
        status: 200,
        headers: corsHeaders,
      });
    }

    if (!name || !email) {
      return new Response(JSON.stringify({ error: 'Please fill in your name and email address.' }), {
        status: 400,
        headers: corsHeaders,
      });
    }

    const numericRating = Number(rating) || 0;
    const clampedRating = Math.max(0, Math.min(5, Math.round(numericRating)));
    const starsDisplay =
      clampedRating > 0
        ? `${'★'.repeat(clampedRating)}${'☆'.repeat(5 - clampedRating)} (${clampedRating}/5)`
        : 'Not rated';

    const safeName = escapeHtml(String(name).trim());
    const safeEmail = escapeHtml(String(email).trim());
    const safeStore = escapeHtml(String(store || 'Hillcrest').trim());
    const safeVisitDate = escapeHtml(String(visitDate || 'Not specified').trim());
    const safeFeedback = escapeHtml(String(feedback || 'No additional comments provided.').trim());
    const sentTime = new Date().toLocaleString('en-ZA', { timeZone: 'Africa/Johannesburg' });

    const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Customer Experience Rating - ${safeName}</title>
</head>
<body style="margin: 0; padding: 12px 4px; background-color: #0c0c0e; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 580px; margin: 0 auto; background-color: #18181b; border: 1px solid #27272a; border-radius: 12px; overflow: hidden;">
    <tr>
      <td height="6" style="background-color: #FFFF00; font-size: 0; line-height: 0;">&nbsp;</td>
    </tr>
    <tr>
      <td align="center" style="padding: 24px 16px 18px 16px; background-color: #121215; border-bottom: 1px solid #27272a;">
        <div style="font-size: 11px; font-weight: 800; letter-spacing: 1.5px; text-transform: uppercase; color: #FFFF00; margin-bottom: 6px;">
          AFRO'S CHICKEN SHOP &bull; HILLCREST
        </div>
        <h1 style="margin: 0 0 8px 0; font-size: 22px; line-height: 28px; font-weight: 800; color: #ffffff;">
          Kiff or Kak? Customer Feedback
        </h1>
        <div style="display: inline-block; background-color: #FFFF00; color: #000000; font-size: 14px; font-weight: 900; padding: 6px 16px; border-radius: 9999px; letter-spacing: 1px;">
          ${starsDisplay}
        </div>
      </td>
    </tr>
    <tr>
      <td style="padding: 20px 16px;">
        <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="border-collapse: collapse; border: 1px solid #27272a; border-radius: 8px; overflow: hidden; margin-bottom: 20px;">
          <tr style="border-bottom: 1px solid #27272a; background-color: #202024;">
            <td width="34%" style="padding: 10px 12px; color: #a1a1aa; font-size: 12px; font-weight: 700; text-transform: uppercase;">Store / Order Type</td>
            <td style="padding: 10px 12px; color: #ffffff; font-size: 14px; font-weight: 700;">${safeStore}</td>
          </tr>
          <tr style="border-bottom: 1px solid #27272a; background-color: #18181b;">
            <td style="padding: 10px 12px; color: #a1a1aa; font-size: 12px; font-weight: 700; text-transform: uppercase;">Date of Visit</td>
            <td style="padding: 10px 12px; color: #ffffff; font-size: 14px; font-weight: 600;">${safeVisitDate}</td>
          </tr>
          <tr style="border-bottom: 1px solid #27272a; background-color: #202024;">
            <td style="padding: 10px 12px; color: #a1a1aa; font-size: 12px; font-weight: 700; text-transform: uppercase;">Customer Name</td>
            <td style="padding: 10px 12px; color: #ffffff; font-size: 15px; font-weight: 700;">${safeName}</td>
          </tr>
          <tr style="background-color: #18181b;">
            <td style="padding: 10px 12px; color: #a1a1aa; font-size: 12px; font-weight: 700; text-transform: uppercase;">Email</td>
            <td style="padding: 10px 12px; color: #38bdf8; font-size: 14px;"><a href="mailto:${safeEmail}" style="color: #38bdf8; text-decoration: none;">${safeEmail}</a></td>
          </tr>
        </table>

        <div style="background-color: #202024; border: 1px solid #27272a; border-radius: 8px; padding: 16px; margin-bottom: 20px;">
          <div style="font-size: 11px; font-weight: 800; text-transform: uppercase; color: #FFFF00; margin-bottom: 8px;">Customer Feedback:</div>
          <div style="color: #ffffff; font-size: 14px; line-height: 22px; white-space: pre-wrap;">${safeFeedback}</div>
        </div>

        <div style="text-align: center; font-size: 11px; color: #71717a;">
          Received: ${sentTime} &bull; Sent from Afro's Chicken Hillcrest ("Kiff or Kak?" Rating Form)
        </div>
      </td>
    </tr>
  </table>
</body>
</html>
    `;

    const subjectRating = clampedRating > 0 ? `[${clampedRating}★] ` : '';
    const subject = `${subjectRating}Kiff or Kak? Feedback from ${String(name).trim()}`;

    const sent = await sendTransactionalEmail(
      {
        fromName: "Afro's Chicken Hillcrest Feedback",
        fromEmail: 'orders@afroschicken-hillcrest.co.za',
        to: 'info@afroschicken-hillcrest.co.za',
        replyTo: String(email).trim(),
        subject,
        html: htmlContent,
      },
      context.env
    );

    if (sent) {
      return new Response(JSON.stringify({ success: true, message: 'Lekker — thanks for the feedback.' }), {
        status: 200,
        headers: corsHeaders,
      });
    }

    return new Response(JSON.stringify({ error: 'Could not send feedback right now. Please try again.' }), {
      status: 500,
      headers: corsHeaders,
    });
  } catch (err: any) {
    console.error('Feedback form email error:', err);
    return new Response(JSON.stringify({ error: err.message || 'Internal error' }), {
      status: 500,
      headers: corsHeaders,
    });
  }
}
