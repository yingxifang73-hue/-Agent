"""
TTS 口播生成模块
使用 edge-tts（微软 Edge 浏览器 TTS，完全免费，无需 API Key）
支持多种中文音色
"""
import asyncio
import os
from pathlib import Path

# 可用音色列表（中文）
VOICES = {
    "温柔女声": "zh-CN-XiaoxiaoNeural",   # 晓晓：温暖自然，适合美妆/生活
    "活力男声": "zh-CN-YunxiNeural",       # 云希：年轻活力，适合潮流/运动
    "专业女声": "zh-CN-XiaohanNeural",     # 晓涵：沉稳优雅，适合高端品牌
    "沉稳男声": "zh-CN-YunjianNeural",     # 云健：低沉有力，适合科技/汽车
    "甜美女声": "zh-CN-XiaomoNeural",      # 晓墨：清新甜美，适合食品/饮料
}

DEFAULT_VOICE = "温柔女声"


async def _tts_async(text: str, voice: str, output_path: str):
    try:
        import edge_tts
        communicate = edge_tts.Communicate(text, voice)
        await asyncio.wait_for(communicate.save(output_path), timeout=30)
    except asyncio.TimeoutError:
        raise RuntimeError("TTS 超时（>30s），跳过口播")
    except Exception as e:
        raise RuntimeError(f"TTS 生成失败：{e}")


def generate_tts(text: str, voice_name: str, output_path: str) -> bool:
    """
    将文字转为语音并保存到 output_path（mp3 格式）
    返回 True 表示成功，False 表示失败
    """
    if not text or not text.strip():
        return False

    voice = VOICES.get(voice_name, VOICES[DEFAULT_VOICE])

    # 清理文本：去除时间码、特殊符号
    import re
    text = re.sub(r'[（(]\s*\d+[-~到]\d+\s*s?\s*[)）]', '', text)
    text = re.sub(r'\d+[-~]\d+s', '', text)
    text = text.replace('|', '，').strip()
    if not text:
        return False

    try:
        asyncio.run(_tts_async(text, voice, output_path))
        return os.path.exists(output_path) and os.path.getsize(output_path) > 0
    except Exception as e:
        print(f"[TTS] 生成失败: {e}")
        return False


def get_available_voices() -> list:
    """返回可用音色列表"""
    return list(VOICES.keys())
