// app/api/chat/route.ts
import Groq from "groq-sdk";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    // 1) Parse JSON body
    let body: any;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON body" },
        { status: 400 }
      );
    }

    // 2) Validate input
    if (!body?.messages || !Array.isArray(body.messages)) {
      return NextResponse.json(
        { error: "Request must include `messages` array" },
        { status: 400 }
      );
    }

    // 3) Validate API key
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      console.error(" Missing GROQ_API_KEY");
      return NextResponse.json(
        { error: "Missing GROQ_API_KEY" },
        { status: 500 }
      );
    }

    // 4) Initialize Groq client
    //This is connection object (client) that allows my server to talk to the Groq AI service using my secret API key
    const client = new Groq({ apiKey });

    // 5) System prompt (continuation-only mode)
    const systemPrompt = {
      role: "system",
      content:
        "You are a writing continuation assistant. Your job is to seamlessly continue the text provided by the user. Do NOT greet, introduce yourself, or respond conversationally. Simply continue writing from where the user left off, matching their style, tone, and context. Write 2-4 sentences that flow naturally from the existing text. Keep it in one sentence only.",
    };

    // 6) Build request payload
    const requestPayload = {
      model: "llama-3.3-70b-versatile",
      messages: [systemPrompt, ...body.messages],
      temperature:
        typeof body.temperature === "number" ? body.temperature : 0.7,
      max_tokens: 100,
    };

    // 7) Send request to Groq
    let response: any;
    try {
      response = await client.chat.completions.create(requestPayload);
    } catch (err) {
      console.error(" Groq request failed:", err);
      return NextResponse.json(
        { error: "Groq request failed" },
        { status: 502 }
      );
    }

    // 8) Parse AI response
    const choice = response?.choices?.[0];
    if (!choice) {
      console.error(" No choices returned by AI");
      return NextResponse.json(
        { error: "AI returned no choices" },
        { status: 500 }
      );
    }

    

//     {
    //   "id": "chatcmpl-xyz",
    //   "object": "chat.completion",
    //   "created": 1730000000,
    //   "model": "llama-3.3-70b-versatile",
    //   "choices": [
    //     {
    //       "index": 0,
    //       "message": {
    //         "role": "assistant",
    //         "content": "The story continued into the quiet night..."
    //       },
    //       "finish_reason": "stop"
    //     }
    //   ],
    //   "usage": {
    //     "prompt_tokens": 120,
    //     "completion_tokens": 42,
    //     "total_tokens": 162
//   }
// }

    const aiText =
      choice?.message?.content ??
      choice?.text ??
      (typeof response === "string" ? response : undefined);

    if (!aiText) {
      console.error(" Invalid AI response format");
      return NextResponse.json(
        { error: "AI returned invalid response" },
        { status: 500 }
      );
    }

    // 9) Success
    return NextResponse.json({ text: aiText });
  } catch (error: any) {
    console.error(" Uncaught error in /api/chat:", error);
    return NextResponse.json(
      { error: "Unexpected server error" },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({ status: "ok" });
}
