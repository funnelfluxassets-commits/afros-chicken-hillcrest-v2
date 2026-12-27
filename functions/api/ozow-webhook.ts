// Cloudflare Pages Function: Ozow Webhook / IPN Listener
// Receives notifications from Ozow payment gateway (https://pay.ozow.com)

export async function onRequestPost(context: any): Promise<Response> {
  try {
    const contentType = context.request.headers.get('content-type') || '';
    let payload: Record<string, string> = {};

    if (contentType.includes('application/json')) {
      payload = await context.request.json().catch(() => ({}));
    } else {
      const formData = await context.request.formData().catch(() => null);
      if (formData) {
        formData.forEach((value: any, key: string) => {
          payload[key] = String(value);
        });
      } else {
        const text = await context.request.text().catch(() => '');
        const params = new URLSearchParams(text);
        params.forEach((value, key) => {
          payload[key] = value;
        });
      }
    }

    const transactionId = payload.TransactionId || payload.transactionId || '';
    const transactionReference = payload.TransactionReference || payload.transactionReference || '';
    const status = (payload.Status || payload.status || '').toLowerCase();
    const amount = payload.Amount || payload.amount || '0';

    console.log(`[Ozow Webhook] Notification received: ${transactionReference} (${transactionId}), Status: ${status}, Amount: R${amount}`);

    // Return 200 OK to Ozow so it marks notification as successfully delivered
    return new Response(
      JSON.stringify({
        status: 'received',
        transactionReference,
        transactionId,
        receivedAt: new Date().toISOString(),
      }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      }
    );
  } catch (err: any) {
    console.error('[Ozow Webhook Error]', err);
    return new Response(JSON.stringify({ error: err?.message || 'Internal error' }), {
      status: 200, // Return 200 so Ozow does not continuously retry if payload was malformed
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

export async function onRequestGet(): Promise<Response> {
  return new Response(
    JSON.stringify({ service: "Afro's Chicken Hillcrest - Ozow Webhook", status: 'online' }),
    {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    }
  );
}
