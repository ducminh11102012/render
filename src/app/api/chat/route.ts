import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
// Allow long-running streaming responses
export const maxDuration = 300;

type ChatMessage = { role: 'system' | 'user' | 'assistant'; content: string };

/**
 * POST /api/chat
 *
 * Body (OpenAI-compatible):
 *   { messages: [{role, content}], stream?: boolean, model?: string }
 *
 * Picks the highest-priority active provider (or the explicit `model` id).
 * Supports:
 *   - nvidia_nims    -> OpenAI-compatible /chat/completions on integrate.api.nvidia.com
 *   - openai_compat  -> OpenAI-compatible /chat/completions on the configured baseUrl
 *   - claude         -> Anthropic /v1/messages (translated to OpenAI format on the way out)
 *   - other          -> treated as OpenAI-compatible
 *
 * Non-streaming returns { choices: [{ message: { role, content } }] } (OpenAI shape).
 * Streaming returns SSE chunks in OpenAI delta format.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const messages: ChatMessage[] = Array.isArray(body?.messages) ? body.messages : [];
    const stream = Boolean(body?.stream);
    const requestedModel = typeof body?.model === 'string' ? body.model : undefined;
    const temperature =
      typeof body?.temperature === 'number' ? body.temperature : 0.7;
    const maxTokens =
      typeof body?.max_tokens === 'number' ? body.max_tokens : 2048;

    if (messages.length === 0) {
      return NextResponse.json({ error: 'messages[] is required' }, { status: 400 });
    }

    // Optional auth: signed-in users get higher limits, but we still allow anon chat
    // so the public landing experience "just works" with the admin-configured provider.
    const user = await getCurrentUser().catch(() => null);
    if (user && user.plan !== 'free' && user.planExpiresAt && new Date(user.planExpiresAt) < new Date()) {
      // Plan expired — fall back to free limits (still allowed to chat).
    }

    // Pick provider: explicit model id first, else default, else highest-priority active
    const where = requestedModel
      ? { isActive: true, modelName: requestedModel }
      : { isActive: true, isDefault: true };
    let provider = await db.provider.findFirst({
      where,
      orderBy: [{ priority: 'asc' }, { createdAt: 'asc' }],
    });
    if (!provider && requestedModel) {
      provider = await db.provider.findFirst({
        where: { isActive: true },
        orderBy: [{ priority: 'asc' }, { createdAt: 'asc' }],
      });
    }
    if (!provider) {
      return NextResponse.json(
        {
          error:
            'No AI provider is configured yet. An administrator must add at least one provider in /admin.',
        },
        { status: 503 }
      );
    }

    if (provider.type === 'claude') {
      return await callClaude(provider, messages, { stream, temperature, maxTokens });
    }
    // Default: OpenAI-compatible (covers nvidia_nims, openai_compat, other)
    return await callOpenAICompatible(provider, messages, { stream, temperature, maxTokens });
  } catch (e: any) {
    console.error('[chat] error', e);
    return NextResponse.json(
      { error: e?.message || 'Server error during chat' },
      { status: 500 }
    );
  }
}

// ---------------------------------------------------------------------------
// OpenAI-compatible call (NVIDIA NIMS, OpenAI, vLLM, Ollama, LM Studio, etc.)
// ---------------------------------------------------------------------------
async function callOpenAICompatible(
  provider: { baseUrl: string; apiKey: string; modelName: string },
  messages: ChatMessage[],
  opts: { stream: boolean; temperature: number; maxTokens: number }
) {
  const url = joinUrl(provider.baseUrl, '/chat/completions');
  const payload: any = {
    model: provider.modelName,
    messages,
    temperature: opts.temperature,
    max_tokens: opts.maxTokens,
    stream: opts.stream,
  };

  const upstream = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${provider.apiKey}`,
      Accept: opts.stream ? 'text/event-stream' : 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!upstream.ok) {
    const text = await upstream.text();
    return NextResponse.json(
      { error: `Upstream ${upstream.status}: ${text.slice(0, 500)}` },
      { status: 502 }
    );
  }

  if (!opts.stream) {
    const data = await upstream.json();
    return NextResponse.json(data, { status: 200 });
  }

  // Stream SSE through, normalising to OpenAI delta chunks
  return streamSse(upstream);
}

// ---------------------------------------------------------------------------
// Anthropic Claude call — translate OpenAI messages -> Anthropic messages
// ---------------------------------------------------------------------------
async function callClaude(
  provider: { baseUrl: string; apiKey: string; modelName: string },
  messages: ChatMessage[],
  opts: { stream: boolean; temperature: number; maxTokens: number }
) {
  const url = joinUrl(provider.baseUrl, '/v1/messages');
  // Anthropic separates system prompt from the conversation
  const sysMsgs = messages.filter((m) => m.role === 'system');
  const convMsgs = messages
    .filter((m) => m.role !== 'system')
    .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content }));

  const payload: any = {
    model: provider.modelName,
    system: sysMsgs.map((m) => m.content).join('\n\n') || undefined,
    messages: convMsgs,
    temperature: opts.temperature,
    max_tokens: opts.maxTokens,
    stream: opts.stream,
  };

  const upstream = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': provider.apiKey,
      'anthropic-version': '2023-06-01',
      Accept: opts.stream ? 'text/event-stream' : 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!upstream.ok) {
    const text = await upstream.text();
    return NextResponse.json(
      { error: `Upstream ${upstream.status}: ${text.slice(0, 500)}` },
      { status: 502 }
    );
  }

  if (!opts.stream) {
    // Convert Anthropic response -> OpenAI shape
    const data = await upstream.json();
    const text = Array.isArray(data?.content)
      ? data.content.map((c: any) => c?.text || '').join('')
      : '';
    return NextResponse.json(
      {
        id: data?.id,
        object: 'chat.completion',
        created: Math.floor(Date.now() / 1000),
        model: provider.modelName,
        choices: [
          {
            index: 0,
            message: { role: 'assistant', content: text },
            finish_reason: data?.stop_reason || 'stop',
          },
        ],
        usage: data?.usage,
      },
      { status: 200 }
    );
  }

  // Streaming: wrap Anthropic events as OpenAI delta chunks
  return streamAnthropicAsOpenAI(upstream, provider.modelName);
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function joinUrl(base: string, suffix: string): string {
  return base.replace(/\/+$/, '') + suffix;
}

function streamSse(upstream: Response): NextResponse {
  // Pass OpenAI-style SSE straight through to the client.
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const reader = upstream.body?.getReader();
      if (!reader) {
        controller.close();
        return;
      }
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          controller.enqueue(encoder.encode(decoder.decode(value)));
        }
      } catch (e) {
        console.error('[chat] stream error', e);
      } finally {
        controller.close();
      }
    },
  });

  return new NextResponse(stream, {
    status: 200,
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      Connection: 'keep-alive',
    },
  });
}

function streamAnthropicAsOpenAI(upstream: Response, model: string): NextResponse {
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  const id = `chatcmpl-${Date.now()}`;
  const created = Math.floor(Date.now() / 1000);

  const stream = new ReadableStream({
    async start(controller) {
      const reader = upstream.body?.getReader();
      if (!reader) {
        controller.close();
        return;
      }
      let buffer = '';
      const send = (obj: any) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(obj)}\n\n`));
      };
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';
          for (const line of lines) {
            if (!line.startsWith('data:')) continue;
            const json = line.slice(5).trim();
            if (!json) continue;
            try {
              const evt = JSON.parse(json);
              if (evt.type === 'content_block_delta' && evt.delta?.text) {
                send({
                  id,
                  object: 'chat.completion.chunk',
                  created,
                  model,
                  choices: [{ index: 0, delta: { content: evt.delta.text }, finish_reason: null }],
                });
              } else if (evt.type === 'message_stop') {
                send({
                  id,
                  object: 'chat.completion.chunk',
                  created,
                  model,
                  choices: [{ index: 0, delta: {}, finish_reason: 'stop' }],
                });
              }
            } catch {
              // ignore malformed lines
            }
          }
        }
        controller.enqueue(encoder.encode('data: [DONE]\n\n'));
      } catch (e) {
        console.error('[chat] anthropic stream error', e);
      } finally {
        controller.close();
      }
    },
  });

  return new NextResponse(stream, {
    status: 200,
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      Connection: 'keep-alive',
    },
  });
}

// ---------------------------------------------------------------------------
// GET — simple health/info endpoint listing available models in OpenAI shape
// ---------------------------------------------------------------------------
export async function GET() {
  const providers = await db.provider.findMany({
    where: { isActive: true },
    orderBy: [{ priority: 'asc' }, { createdAt: 'asc' }],
    select: { id: true, name: true, type: true, modelName: true, isDefault: true },
  });
  return NextResponse.json({
    object: 'list',
    data: providers.map((p) => ({
      id: p.modelName,
      object: 'model',
      created: 0,
      owned_by: p.type,
      _displayName: p.name,
      _isDefault: p.isDefault,
    })),
  });
}
