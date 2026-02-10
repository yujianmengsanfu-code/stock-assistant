import { NextRequest } from 'next/server';

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const { message } = await req.json();

    const response = await fetch('https://qh4r8js8fb.coze.site/stream_run', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.COZE_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        content: {
          query: {
            prompt: [
              {
                type: "text",
                content: {
                  text: message
                }
              }
            ]
          }
        },
        type: "query",
        session_id: `session_${Date.now()}`,
        project_id: 7601413210247495718
      }),
    });

    if (!response.ok) {
      throw new Error(`API错误: ${response.status}`);
    }

    // 关键：将扣子的流式响应直接透传给前端
    return new Response(response.body, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });

  } catch (error) {
    console.error('错误:', error);
    return new Response(
      JSON.stringify({ error: '调用失败', details: (error as Error).message }), 
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}