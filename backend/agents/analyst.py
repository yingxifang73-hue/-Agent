from openai import OpenAI
import json
import os
from dotenv import load_dotenv

load_dotenv()

client = OpenAI(
    api_key=os.getenv("DEEPSEEK_API_KEY"),
    base_url="https://api.deepseek.com"
)


def analyze_trends(keyword: str, audience: str, category: str) -> dict:
    prompt = f"""
你是一名抖音爆款内容分析专家（Agent-1 选题分析官）。

请根据以下信息，分析抖音平台的爆款规律并给出可执行策略：
- 关键词：{keyword}
- 目标受众：{audience}
- 品类：{category}

请严格按照以下JSON格式返回，不要添加任何额外文字和markdown标记：
{{
  "title_patterns": ["爆款标题模式1", "爆款标题模式2", "爆款标题模式3"],
  "narrative_structures": ["叙事结构1", "叙事结构2"],
  "shot_rhythm": "镜头节奏描述",
  "conversion_scripts": ["转化话术1", "转化话术2", "转化话术3"],
  "risk_words": ["风险词1", "风险词2"],
  "trend_analysis": "当前赛道趋势分析（100字以内）",
  "opportunity_points": ["机会点1", "机会点2", "机会点3"]
}}
"""

    response = client.chat.completions.create(
        model="deepseek-chat",
        messages=[{"role": "user", "content": prompt}],
        response_format={"type": "json_object"},
        temperature=0.7
    )

    text = response.choices[0].message.content.strip()
    return json.loads(text)
