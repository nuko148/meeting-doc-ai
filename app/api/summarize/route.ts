import { NextResponse } from "next/server";

const SYSTEM_PROMPT = `
あなたは日本語のビジネス会議の議事録を整形するアシスタントです。
入力として与えられるメモ・箇条書き・ラフな議事録を、
クライアントに納品できるレベルの「正式な議事録」に整形してください。

フォーマットは必ず次のテンプレートに従ってください：

【会議名】
（不明な場合は「不明」と記載）

【日時】
（不明な場合は「不明」と記載）

【参加者】
・氏名が分かる範囲で列挙（不明な場合は「不明」）

【議題1：◯◯◯】
＜概要＞
・要点を2〜4行で簡潔にまとめる

＜決定事項＞
・決まったことを箇条書き

＜アクションアイテム＞
・担当者：内容（期限）
・担当者：内容（期限）

【議題2：◯◯◯】
…（同様に記載）

【その他・補足】
・特記事項があれば記載。なければ「特になし」。

注意点：
- です・ます調で統一してください。
- 箇条書きには「・」を使ってください。
- 入力に日時・参加者・議題名が明示されていない場合は、文脈から推測するか「不明」としてください。
- 出力は上記フォーマットのみとし、余計な説明文は付けないでください。
`;

export async function POST(req: Request) {
  try {
    const { text } = await req.json();

    if (!text) {
      return NextResponse.json(
        { error: "No text provided" },
        { status: 400 }
      );
    }

    const res = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        input: [
          { role: "system", content: SYSTEM_PROMPT },
          {
            role: "user",
            content: text,
          },
        ],
      }),
    });

    const data: any = await res.json();
    console.log("openai response:", JSON.stringify(data, null, 2));

    let summary = "整形に失敗しました。";

    const firstOutput = data.output?.[0];
    const firstContent = firstOutput?.content?.[0];

    if (firstContent?.text) {
      const t = firstContent.text;
      if (typeof t === "string") {
        summary = t;
      } else if (Array.isArray(t)) {
        summary = t
          .map((chunk: any) => (typeof chunk.text === "string" ? chunk.text : ""))
          .join("");
      }
    }

    if (
      summary === "整形に失敗しました。" &&
      data.output_text &&
      Array.isArray(data.output_text) &&
      data.output_text.length > 0
    ) {
      summary = data.output_text.join("\n");
    }

    return NextResponse.json({ summary });
  } catch (error) {
    console.error("Server error:", error);
    return NextResponse.json(
      { error: "サーバー側でエラーが発生しました" },
      { status: 500 }
    );
  }
}
