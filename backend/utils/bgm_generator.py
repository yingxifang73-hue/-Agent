"""
BGM 音乐生成器
使用 Python wave 模块合成带节奏的背景音乐，无需外部音频文件。
生成4种风格（活力/轻松/科技/高端），服务启动时检查并自动生成。
"""
import wave
import struct
import math
import os
import subprocess
from pathlib import Path

SAMPLE_RATE = 44100
BGM_DIR = Path(__file__).parent.parent / "assets" / "bgm"
BGM_DIR.mkdir(parents=True, exist_ok=True)

# ---------- 音频基础工具 ----------

def freq(note: str) -> float:
    """音符名称转频率, 如 'A4'->440, 'C4'->261.63"""
    NOTES = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11,
             'C#': 1, 'D#': 3, 'F#': 6, 'G#': 8, 'A#': 10}
    name = note[:-1]
    octave = int(note[-1])
    return 440.0 * (2 ** ((NOTES[name] + (octave - 4) * 12 - 9) / 12))


def adsr(t: float, dur: float, a=0.02, d=0.05, s=0.65, r=0.12) -> float:
    """ADSR 包络"""
    if t < a:
        return t / a
    if t < a + d:
        return 1.0 - (1.0 - s) * (t - a) / d
    if t < dur - r:
        return s
    if t < dur:
        return s * (1.0 - (t - (dur - r)) / r)
    return 0.0


def synth_note(f: float, t_abs: float, t_note: float, dur: float,
               wave_type: str = 'sine', vol: float = 1.0) -> float:
    """合成单个音符采样值"""
    if wave_type == 'sine':
        w = math.sin(2 * math.pi * f * t_abs)
        # 加一点泛音增加丰富感
        w += 0.2 * math.sin(2 * math.pi * f * 2 * t_abs)
        w += 0.08 * math.sin(2 * math.pi * f * 3 * t_abs)
    elif wave_type == 'square':
        w = 1.0 if math.sin(2 * math.pi * f * t_abs) > 0 else -1.0
    elif wave_type == 'triangle':
        phase = (f * t_abs) % 1.0
        w = 4 * phase - 1 if phase < 0.5 else 3 - 4 * phase
    else:
        w = math.sin(2 * math.pi * f * t_abs)
    return w * adsr(t_note, dur) * vol / 1.3


# ---------- 音轨渲染 ----------

def render_track(events: list, total_samples: int, wave_type: str = 'sine',
                 vol: float = 1.0) -> list:
    """
    events: [(start_sec, duration_sec, freq_hz), ...]
    返回 float 采样列表
    """
    buf = [0.0] * total_samples
    for (start_s, dur_s, f) in events:
        s0 = int(start_s * SAMPLE_RATE)
        s1 = min(int((start_s + dur_s) * SAMPLE_RATE), total_samples)
        for i in range(s0, s1):
            t_abs = i / SAMPLE_RATE
            t_note = (i - s0) / SAMPLE_RATE
            buf[i] += synth_note(f, t_abs, t_note, dur_s, wave_type, vol)
    return buf


def mix_and_save(tracks: list, out_wav: str, master_vol: float = 0.9):
    """混音并保存为 WAV"""
    total = len(tracks[0])
    mixed = [sum(t[i] for t in tracks) for i in range(total)]
    # 限幅
    peak = max(abs(s) for s in mixed) or 1.0
    if peak > 0.98:
        mixed = [s / peak * 0.98 for s in mixed]
    mixed = [s * master_vol for s in mixed]

    with wave.open(out_wav, 'w') as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        for s in mixed:
            val = int(max(-32767, min(32767, s * 32767)))
            wf.writeframes(struct.pack('<hh', val, val))


def wav_to_mp3(wav_path: str, mp3_path: str):
    """用 FFmpeg 转为 MP3"""
    import platform
    ffmpeg = r"D:\ffmpeg\bin\ffmpeg.exe" if platform.system() == "Windows" else "ffmpeg"
    subprocess.run(
        [ffmpeg, "-y", "-i", wav_path, "-b:a", "128k", mp3_path],
        check=True, capture_output=True
    )
    os.remove(wav_path)


# ---------- 各风格音乐生成 ----------

def _expand_pattern(notes: list, bpm: float, bars: int, base_octave_shift: int = 0) -> list:
    """
    notes: [(semitone_offset, dur_beats), ...]  None=rest
    返回 events list
    """
    beat_s = 60.0 / bpm
    events = []
    t = 0.0
    notes_cycle = notes * bars
    for (semi, dur_b) in notes_cycle:
        dur_s = dur_b * beat_s
        if semi is not None:
            f_val = 440.0 * (2 ** ((semi + base_octave_shift * 12 - 9) / 12))
            events.append((t, dur_s * 0.88, f_val))
        t += dur_s
    return events


def gen_upbeat(duration: float) -> str:
    """活力欢快 —— 130 BPM, C大调五声音阶, 带活力bass"""
    total = int(duration * SAMPLE_RATE)
    bpm = 130
    # C大调五声音阶偏移 (以A4=9为基准): C4=3,E4=7,G4=10,A4=12,C5=15
    # Melody: 欢快跳跃
    mel_pat = [
        (3, 0.5), (7, 0.5), (10, 0.5), (12, 0.5),
        (15, 1.0), (12, 0.5), (10, 0.5),
        (7, 0.5), (10, 0.5), (3, 1.0), (3, 0.5), (None, 0.5),
    ]
    bars = max(1, int(duration / (len(mel_pat) * 0.5 * 60 / bpm)) + 2)
    melody = _expand_pattern(mel_pat, bpm, bars)

    # Bass: 八分音符根音 (低一个8度)
    bass_pat = [(3, 0.5), (3, 0.5), (10, 0.5), (3, 0.5)] * 2
    bass = _expand_pattern(bass_pat, bpm, bars * 3, base_octave_shift=-1)

    # Chord pad: 和弦整拍
    chord_pat = [(3, 2.0), (7, 2.0), (10, 2.0), (7, 2.0)]
    pad = _expand_pattern(chord_pat, bpm, bars * 3)

    tracks = [
        render_track(melody, total, 'sine', 0.55),
        render_track(bass, total, 'triangle', 0.45),
        render_track(pad, total, 'sine', 0.25),
    ]
    out_wav = str(BGM_DIR / "upbeat.wav")
    mix_and_save(tracks, out_wav)
    return out_wav


def gen_chill(duration: float) -> str:
    """轻松温柔 —— 85 BPM, F大调, 慢节奏"""
    total = int(duration * SAMPLE_RATE)
    bpm = 85
    # F大调: F4=8,A4=12,C5=15,D5=17,F5=20
    mel_pat = [
        (8, 1.0), (None, 0.5), (12, 1.0), (None, 0.5),
        (15, 2.0), (12, 1.0), (None, 1.0),
        (17, 1.5), (15, 0.5), (12, 2.0),
        (8, 2.0), (None, 2.0),
    ]
    bars = max(1, int(duration / (len(mel_pat) * 0.8 * 60 / bpm)) + 2)
    melody = _expand_pattern(mel_pat, bpm, bars)

    bass_pat = [(8, 2.0), (None, 2.0), (3, 2.0), (None, 2.0)]
    bass = _expand_pattern(bass_pat, bpm, bars * 2, base_octave_shift=-1)

    pad_pat = [(8, 4.0), (3, 4.0), (5, 4.0), (8, 4.0)]
    pad = _expand_pattern(pad_pat, bpm, bars * 2)

    tracks = [
        render_track(melody, total, 'sine', 0.5),
        render_track(bass, total, 'sine', 0.35),
        render_track(pad, total, 'sine', 0.2),
    ]
    out_wav = str(BGM_DIR / "chill.wav")
    mix_and_save(tracks, out_wav)
    return out_wav


def gen_tech(duration: float) -> str:
    """科技电子 —— 120 BPM, A小调, 方波脉冲"""
    total = int(duration * SAMPLE_RATE)
    bpm = 120
    # A小调: A4=12,C5=15,D5=17,E5=19,G5=22
    mel_pat = [
        (12, 0.5), (15, 0.5), (17, 0.5), (19, 0.5),
        (22, 1.0), (19, 0.5), (17, 0.5),
        (15, 0.5), (17, 0.5), (12, 1.0), (None, 1.0),
    ]
    bars = max(1, int(duration / (len(mel_pat) * 0.5 * 60 / bpm)) + 2)
    melody = _expand_pattern(mel_pat, bpm, bars)

    # 驱动 bass —— 八分音符律动
    bass_pat = [(12, 0.25), (None, 0.25)] * 8
    bass = _expand_pattern(bass_pat, bpm, bars * 4, base_octave_shift=-1)

    pad_pat = [(12, 1.0), (15, 1.0), (19, 1.0), (15, 1.0)]
    pad = _expand_pattern(pad_pat, bpm, bars * 4)

    tracks = [
        render_track(melody, total, 'square', 0.35),
        render_track(bass, total, 'square', 0.4),
        render_track(pad, total, 'triangle', 0.2),
    ]
    out_wav = str(BGM_DIR / "tech.wav")
    mix_and_save(tracks, out_wav)
    return out_wav


def gen_luxury(duration: float) -> str:
    """高端大气 —— 72 BPM, D小调, 空旷混响感"""
    total = int(duration * SAMPLE_RATE)
    bpm = 72
    # D小调: D4=5,F4=8,A4=12,C5=15,D5=17
    mel_pat = [
        (17, 2.0), (None, 1.0), (15, 1.5), (None, 0.5),
        (12, 2.0), (None, 1.0), (8, 1.0), (None, 1.0),
        (5, 3.0), (None, 1.0),
    ]
    bars = max(1, int(duration / (len(mel_pat) * 1.0 * 60 / bpm)) + 2)
    melody = _expand_pattern(mel_pat, bpm, bars)

    bass_pat = [(5, 4.0), (None, 4.0), (0, 4.0), (None, 4.0)]
    bass = _expand_pattern(bass_pat, bpm, bars * 2, base_octave_shift=-1)

    pad_pat = [(5, 8.0), (0, 8.0), (3, 8.0), (5, 8.0)]
    pad = _expand_pattern(pad_pat, bpm, bars * 2)

    tracks = [
        render_track(melody, total, 'sine', 0.5),
        render_track(bass, total, 'sine', 0.35),
        render_track(pad, total, 'sine', 0.18),
    ]
    out_wav = str(BGM_DIR / "luxury.wav")
    mix_and_save(tracks, out_wav)
    return out_wav


# ---------- 公共入口 ----------

STYLE_MAP = {
    "upbeat": gen_upbeat,
    "chill": gen_chill,
    "tech": gen_tech,
    "luxury": gen_luxury,
}

KEYWORD_TO_STYLE = {
    "活力": "upbeat", "欢快": "upbeat", "动感": "upbeat",
    "轻快": "upbeat", "节奏": "upbeat", "青春": "upbeat",
    "轻松": "chill", "温柔": "chill", "清新": "chill",
    "柔和": "chill", "舒缓": "chill", "治愈": "chill",
    "科技": "tech", "电子": "tech", "未来": "tech",
    "酷": "tech", "潮": "tech",
    "高端": "luxury", "奢华": "luxury", "大气": "luxury",
    "典雅": "luxury", "质感": "luxury", "商务": "luxury",
}

DURATION_FOR_CACHE = 60  # 缓存 60 秒版本，实际使用时 FFmpeg 会裁剪


def get_bgm_path(bgm_style: str) -> str:
    """
    根据 bgm_style 关键词返回对应 MP3 路径。
    文件不存在时自动生成。
    """
    style = "chill"  # 默认
    for kw, s in KEYWORD_TO_STYLE.items():
        if kw in bgm_style:
            style = s
            break

    mp3_path = str(BGM_DIR / f"{style}.mp3")
    if os.path.exists(mp3_path) and os.path.getsize(mp3_path) > 1000:
        return mp3_path

    print(f"[BGM] 生成 {style} 风格音乐...")
    gen_func = STYLE_MAP[style]
    wav_path = gen_func(DURATION_FOR_CACHE)
    try:
        wav_to_mp3(wav_path, mp3_path)
    except Exception as e:
        print(f"[BGM] WAV->MP3 转换失败: {e}，直接使用 WAV")
        return wav_path
    return mp3_path


def ensure_all_bgm():
    """服务启动时预生成所有风格，避免第一次请求时等待"""
    for style, gen_func in STYLE_MAP.items():
        mp3_path = str(BGM_DIR / f"{style}.mp3")
        if not (os.path.exists(mp3_path) and os.path.getsize(mp3_path) > 1000):
            try:
                print(f"[BGM] 预生成 {style}...")
                wav_path = gen_func(DURATION_FOR_CACHE)
                wav_to_mp3(wav_path, mp3_path)
                print(f"[BGM] {style}.mp3 生成完毕")
            except Exception as e:
                print(f"[BGM] {style} 生成失败: {e}")
