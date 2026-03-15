from openai import OpenAI
import json
import os
from dotenv import load_dotenv

load_dotenv()

client = OpenAI(
    api_key=os.getenv("DEEPSEEK_API_KEY"),
    base_url="https://api.deepseek.com"
)


def generate_scripts(keyword: str, audience: str, category: str, brand_tone: str, trend_analysis: dict) -> dict:
    trend_context = json.dumps(trend_analysis, ensure_ascii=False) if trend_analysis else "{}"

    prompt = f"""
你是一名抖音广告创意总监（Agent-2 创意总监），擅长创作高转化率的美妆/服饰短视频脚本。

创意原则：少即是多、质感优先、故事先于卖货、镜头语言替代硬广堆砌。

任务信息：
- 产品/关键词：{keyword}
- 目标受众：{audience}
- 品类：{category}
- 品牌调性：{brand_tone}
- 爆款分析参考：{trend_context}

请生成3条抖音竖版广告脚本（分别对应15秒/30秒/45秒），严格按照以下JSON格式返回，不要添加任何额外文字和markdown标记：
{{
  "scripts": [
    {{
      "duration": 15,
      "hook": "开场钩子（前3秒，制造悬念/反差/冲突）",
      "selling_point": "核心卖点（1个，简洁有力）",
      "trust": "信任背书（用户证言/数据/场景）",
      "cta": "收尾CTA（引导行动）",
      "subtitle_text": "字幕文案（完整台词）",
      "shot_list": [
        {{"time": "0-3s", "description": "镜头描述", "caption": "字幕"}},
        {{"time": "3-8s", "description": "镜头描述", "caption": "字幕"}},
        {{"time": "8-15s", "description": "镜头描述", "caption": "字幕"}}
      ],
      "bgm_style": "BGM风格建议"
    }},
    {{
      "duration": 30,
      "hook": "开场钩子",
      "selling_point": "核心卖点",
      "trust": "信任背书",
      "cta": "收尾CTA",
      "subtitle_text": "字幕文案",
      "shot_list": [
        {{"time": "0-3s", "description": "镜头描述", "caption": "字幕"}},
        {{"time": "3-10s", "description": "镜头描述", "caption": "字幕"}},
        {{"time": "10-22s", "description": "镜头描述", "caption": "字幕"}},
        {{"time": "22-30s", "description": "镜头描述", "caption": "字幕"}}
      ],
      "bgm_style": "BGM风格建议"
    }},
    {{
      "duration": 45,
      "hook": "开场钩子",
      "selling_point": "核心卖点",
      "trust": "信任背书",
      "cta": "收尾CTA",
      "subtitle_text": "字幕文案",
      "shot_list": [
        {{"time": "0-3s", "description": "镜头描述", "caption": "字幕"}},
        {{"time": "3-12s", "description": "镜头描述", "caption": "字幕"}},
        {{"time": "12-30s", "description": "镜头描述", "caption": "字幕"}},
        {{"time": "30-40s", "description": "镜头描述", "caption": "字幕"}},
        {{"time": "40-45s", "description": "镜头描述", "caption": "字幕"}}
      ],
      "bgm_style": "BGM风格建议"
    }}
  ]
}}
"""

    response = client.chat.completions.create(
        model="deepseek-chat",
        messages=[{"role": "user", "content": prompt}],
        response_format={"type": "json_object"},
        temperature=0.8
    )

    text = response.choices[0].message.content.strip()
    return json.loads(text)
