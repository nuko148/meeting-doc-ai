"use client";

import { useState } from "react";
import { Document, Packer, Paragraph, TextRun } from "docx";

export default function Home() {
  const [input, setInput] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSummarize = async () => {
    setLoading(true);
    setResult("");

    const res = await fetch("/api/summarize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: input }),
    });

    const data = await res.json();
    setResult(data.summary ?? data.error ?? "整形に失敗しました。");
    setLoading(false);
  };

  // Word ダウンロード
  const handleDownloadDocx = async () => {
    if (!result) return;

    const lines = result.split(/\r?\n/);

    const paragraphs: Paragraph[] = lines.map((line) => {
      const textRun = new TextRun({
        text: line || " ",
        font: "MS Gothic", // 好きなフォントに変えてOK
      });

      return new Paragraph({
        children: [textRun],
      });
    });

    const doc = new Document({
      sections: [
        {
          properties: {},
          children: paragraphs,
        },
      ],
    });

    const blob = await Packer.toBlob(doc);

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "議事録.docx";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="min-h-screen bg-gray-100">
      <div className="max-w-5xl mx-auto p-6">
        <h1 className="text-3xl font-bold mb-4">AI議事録整形ツール</h1>

        <p className="mb-6 text-sm text-gray-600">
          会議中のメモやラフな議事録を貼り付けて「議事録を作成」を押すと、
          クライアントにそのまま提出できる形式の議事録を自動生成します。
        </p>

        <div className="grid md:grid-cols-2 gap-6 items-stretch">
          {/* 左：入力エリア */}
          <div className="flex flex-col">
            <label className="font-semibold mb-2 text-sm">会議メモ</label>
            <textarea
              className="w-full flex-1 border p-3 rounded bg-white resize-vertical"
              rows={12}
              placeholder="会議メモ・ラフな議事録を貼り付けてください"
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />

            <div className="flex gap-3 mt-4">
              <button
                onClick={handleSummarize}
                className="bg-blue-500 text-white px-4 py-2 rounded text-sm disabled:opacity-60"
                disabled={loading || !input}
              >
                {loading ? "議事録を作成中..." : "議事録を作成"}
              </button>

              <button
                onClick={handleDownloadDocx}
                className="bg-green-600 text-white px-4 py-2 rounded text-sm disabled:opacity-60"
                disabled={!result}
              >
                Wordとしてダウンロード
              </button>
            </div>
          </div>

          {/* 右：結果表示 */}
          <div className="flex flex-col">
            <label className="font-semibold mb-2 text-sm">整形結果</label>
            <div className="flex-1 border rounded bg-white p-3 overflow-auto">
              {result ? (
                <pre className="whitespace-pre-wrap text-sm leading-relaxed">
                  {result}
                </pre>
              ) : (
                <p className="text-gray-400 text-sm">
                  ここに整形された議事録が表示されます。
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
