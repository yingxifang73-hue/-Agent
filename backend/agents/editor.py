from openai import OpenAI
import json
import os
from dotenv import load_dotenv

load_dotenv()

client = OpenAI(
    api_key=os.getenv("DEEPSEEK_API_KEY"),
    base_url="https://api.deepseek.com"
)


def quality_check(script: dict, keyword: str) -> dict:
    prompt = f"""
你是一名抖音视频质检审片员（Agent-4 质检审片员）。

请对以下广告脚本进行质检，检查：
1. 违规风险（极限词、违禁词、虚假宣传）
2. 字幕文案是否有错字/歧义
3. 节奏断点（是否有信息空白或节奏拖沓）
4. 卖点缺失（是否清晰表达了产品价值）

产品关键词：{keyword}
脚本内容：{json.dumps(script, ensure_ascii=False)}

严格按照以下JSON格式返回，不要添加任何额外文字和markdown标记：
{{
  "score": 85,
  "risk_level": "低",
  "issues": [
    {{"type": "违规风险", "description": "问题描述", "suggestion": "修改建议"}}
  ],
  "highlights": ["亮点1", "亮点2"],
  "overall_comment": "综合评价（50字以内）"
}}
"""

    response = client.chat.completions.create(
        model="deepseek-chat",
        messages=[{"role": "user", "content": prompt}],
        response_format={"type": "json_object"},
        temperature=0.5
    )

    text = response.choices[0].message.content.strip()
    return json.loads(text)
