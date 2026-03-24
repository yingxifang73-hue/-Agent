import subprocess
import os
import re
import json
import shutil
import platform
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

if platform.system() == "Windows":
    FFMPEG_PATH = r"D:\ffmpeg\bin\ffmpeg.exe"
    FFPROBE_PATH = r"D:\ffmpeg\bin\ffprobe.exe"
    FONT_BOLD = "C:/Windows/Fonts/msyhbd.ttc"
    FONT_REGULAR = "C:/Windows/Fonts/msyh.ttc"
else:
    FFMPEG_PATH = "ffmpeg"
    FFPROBE_PATH = "ffprobe"
    FONT_BOLD = "/usr/share/fonts/truetype/wqy/wqy-microhei.ttc"
    FONT_REGULAR = "/usr/share/fonts/truetype/wqy/wqy-microhei.ttc"

OUTPUT_DIR = Path(__file__).parent.parent.parent / "uploads" / "output"
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

PREVIEW_DIR = Path(__file__).parent.parent.parent / "uploads" / "preview"
PREVIEW_DIR.mkdir(parents=True, exist_ok=True)

TEMP_DIR = Path(__file__).parent.parent.parent / "uploads" / "temp"
TEMP_DIR.mkdir(parents=True, exist_ok=True)

W, H = 1080, 1920

# 转场效果列表（交替使用，避免单调）
XFADE_TRANSITIONS = [
    "fade",
    "slideleft",
    "slideright",
    "wipeleft",
    "wiperight",
    "dissolve",
    "circleopen",
]

# Ken Burns 运动方向（交替使用）
KB_MODES = [
    "zoom_in_center",    # 中心放大
    "zoom_out_center",   # 中心缩小
    "pan_left",          # 向左平移
    "pan_right",         # 向右平移
    "zoom_in_topleft",   # 左上角放大
    "zoom_in_botright",  # 右下角放大
]


def parse_shot_duration(time_str: str) -> float:
    """解析 '0-3s'、'3-10s' 格式，返回秒数"""
    try:
        nums = re.findall(r"[\d.]+", time_str)
        if len(nums) >= 2:
            return max(float(nums[1]) - float(nums[0]), 1.0)
        elif len(nums) == 1:
            return max(float(nums[0]), 1.0)
    except Exception:
        pass
    return 5.0


def clean_text(text: str) -> str:
    """去除时间码标记"""
    text = re.sub(r'[（(]\s*\d+[-~到]\d+\s*s?\s*[)）]', '', text)
    text = re.sub(r'[（(]\s*\d+\s*s\s*[)）]', '', text)
    text = re.sub(r'\d+[-~]\d+s[)）]?', '', text)
    text = re.sub(r'\s{2,}', ' ', text)
    return text.strip()


def make_caption_image(caption: str) -> tuple:
    """
    生成字幕图片：半透明黑色渐变底条 + 白色加粗文字。
    返回 (图片路径, 图片高度)，供调用方动态计算字幕 y 坐标。
    """
    caption = clean_text(caption)
    if not caption:
        return "", 0

    try:
        font = ImageFont.truetype(FONT_BOLD, 48)
    except Exception:
        try:
            font = ImageFont.truetype(FONT_REGULAR, 48)
        except Exception:
            font = ImageFont.load_default()

    # 自动换行（每行最多 16 个字）
    chars = list(caption)
    lines, cur = [], ""
    for ch in chars:
        cur += ch
        if len(cur) >= 16:
            lines.append(cur)
            cur = ""
    if cur:
        lines.append(cur)
    lines = lines[:2]

    line_h = 64
    pad_top = 22
    pad_bottom = 28
    img_h = len(lines) * line_h + pad_top + pad_bottom

    # 半透明黑色渐变背景（用 rectangle 行扫描，比 putpixel 快 1000x）
    img = Image.new("RGBA", (W, img_h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    for row in range(img_h):
        alpha = int(120 + 75 * (row / img_h))
        draw.rectangle([(0, row), (W - 1, row)], fill=(0, 0, 0, alpha))

    y = pad_top
    for line in lines:
        bbox = draw.textbbox((0, 0), line, font=font)
        text_w = bbox[2] - bbox[0]
        x = (W - text_w) // 2
        # 描边（增强可读性）
        for dx, dy in [(-2, -2), (2, -2), (-2, 2), (2, 2)]:
            draw.text((x + dx, y + dy), line, font=font, fill=(0, 0, 0, 200))
        # 主体白字
        draw.text((x, y), line, font=font, fill=(255, 255, 255, 255))
        y += line_h

    path = str(TEMP_DIR / f"cap_{os.urandom(4).hex()}.png")
    img.save(path)
    return path, img_h


def get_video_duration(video_path: str) -> float:
    """获取视频时长"""
    try:
        result = subprocess.run(
            [FFPROBE_PATH, "-v", "quiet", "-print_format", "json", "-show_streams", video_path],
            capture_output=True, text=True
        )
        data = json.loads(result.stdout)
        return float(data["streams"][0]["duration"])
    except Exception:
        return 5.0


def _build_ken_burns_filter(mode: str, total_frames: int, fps: int) -> str:
    """根据模式生成 Ken Burns zoompan 滤镜字符串"""
    d = total_frames
    # 先放大到 1320x2347（约 122%）再裁剪，确保任何比例的图片都不会出现黑边
    prescale = "scale=1320:2347:force_original_aspect_ratio=increase,crop=1080:1920"
    if mode == "zoom_in_center":
        return (
            f"{prescale},"
            f"zoompan=z='min(zoom+0.0005,1.08)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'"
            f":d={d}:s=1080x1920:fps={fps}"
        )
    elif mode == "zoom_out_center":
        return (
            f"{prescale},"
            f"zoompan=z='if(eq(on,1),1.08,max(zoom-0.0005,1.05))':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'"
            f":d={d}:s=1080x1920:fps={fps}"
        )
    elif mode == "pan_left":
        return (
            f"{prescale},"
            f"zoompan=z='1.06':x='min(iw/2-(iw/zoom/2)+on*0.5,iw-(iw/zoom))':y='ih/2-(ih/zoom/2)'"
            f":d={d}:s=1080x1920:fps={fps}"
        )
    elif mode == "pan_right":
        return (
            f"{prescale},"
            f"zoompan=z='1.06':x='max(iw/2-(iw/zoom/2)-on*0.5,0)':y='ih/2-(ih/zoom/2)'"
            f":d={d}:s=1080x1920:fps={fps}"
        )
    elif mode == "zoom_in_topleft":
        return (
            f"{prescale},"
            f"zoompan=z='min(zoom+0.0005,1.08)':x='0':y='0'"
            f":d={d}:s=1080x1920:fps={fps}"
        )
    else:  # zoom_in_botright
        return (
            f"{prescale},"
            f"zoompan=z='min(zoom+0.0005,1.08)':x='iw-(iw/zoom)':y='ih-(ih/zoom)'"
            f":d={d}:s=1080x1920:fps={fps}"
        )


def make_clip_with_caption(mat_path: str, caption: str, duration: float,
                           clip_out: str, shot_index: int = 0):
    """
    将素材图/视频转为带字幕的片段：
    - 图片：Ken Burns 多方向效果（按镜头序号交替）
    - 视频：缩放裁剪
    - 无素材：渐变占位画面
    - 底部叠加字幕（白底黑字）
    """
    ext = Path(mat_path).suffix.lower() if mat_path else ""
    raw_clip = str(TEMP_DIR / f"raw_{os.urandom(4).hex()}.mp4")

    if mat_path and ext in [".jpg", ".jpeg", ".png", ".webp"]:
        fps = 30
        total_frames = max(int(duration * fps), 1)
        kb_mode = KB_MODES[shot_index % len(KB_MODES)]
        zoom_filter = _build_ken_burns_filter(kb_mode, total_frames, fps)
        cmd = [
            FFMPEG_PATH, "-y",
            "-loop", "1", "-i", mat_path,
            "-vf", zoom_filter,
            "-c:v", "libx264", "-t", str(duration),
            "-pix_fmt", "yuv420p", "-r", str(fps),
            raw_clip
        ]
        subprocess.run(cmd, check=True, capture_output=True)

    elif mat_path and ext in [".mp4", ".mov", ".avi"]:
        cmd = [
            FFMPEG_PATH, "-y", "-i", mat_path,
            "-vf", "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920",
            "-c:v", "libx264", "-t", str(duration),
            "-pix_fmt", "yuv420p", "-r", "30",
            raw_clip
        ]
        subprocess.run(cmd, check=True, capture_output=True)

    else:
        _make_placeholder_raw(caption, duration, raw_clip)

    # 叠加字幕（淡入 0.5s + 距底部固定 80px 间距）
    cap_result = make_caption_image(caption) if caption else ("", 0)
    cap_img, cap_h = cap_result if isinstance(cap_result, tuple) else (cap_result, 0)
    if cap_img and cap_h > 0:
        BOTTOM_MARGIN = 80
        sub_y = H - cap_h - BOTTOM_MARGIN
        fade_in_dur = 0.5
        cmd2 = [
            FFMPEG_PATH, "-y",
            "-i", raw_clip,
            "-loop", "1", "-i", cap_img,      # loop=1 让单帧 PNG 持续整段时长
            "-filter_complex",
            f"[1:v]format=rgba,fade=t=in:st=0:d={fade_in_dur}:alpha=1[sub];"
            f"[0:v][sub]overlay=0:{sub_y}:format=auto:shortest=1[v]",
            "-map", "[v]",
            "-c:v", "libx264", "-pix_fmt", "yuv420p", "-r", "30",
            clip_out
        ]
        subprocess.run(cmd2, check=True, capture_output=True)
        os.remove(cap_img)
        os.remove(raw_clip)
    else:
        shutil.move(raw_clip, clip_out)


def _make_placeholder_raw(text: str, duration: float, out_path: str):
    """生成占位视频（无素材时）"""
    try:
        font = ImageFont.truetype(FONT_REGULAR, 52)
    except Exception:
        font = ImageFont.load_default()

    img = Image.new("RGB", (W, H), (18, 14, 28))
    draw = ImageDraw.Draw(img)
    for i in range(H):
        r = int(18 + 12 * (i / H))
        g = int(14 + 6 * (i / H))
        b = int(28 + 20 * (i / H))
        draw.line([(0, i), (W, i)], fill=(r, g, b))

    desc = clean_text(text)
    chars = list(desc)
    lines, cur = [], ""
    for ch in chars:
        cur += ch
        if len(cur) >= 14:
            lines.append(cur); cur = ""
    if cur:
        lines.append(cur)

    total_h = len(lines) * 66
    y = (H - total_h) // 2
    for line in lines:
        bbox = draw.textbbox((0, 0), line, font=font)
        x = (W - (bbox[2] - bbox[0])) // 2
        draw.text((x, y), line, font=font, fill=(200, 180, 255))
        y += 66

    img_path = str(TEMP_DIR / f"ph_{os.urandom(4).hex()}.jpg")
    img.save(img_path, quality=92)

    cmd = [
        FFMPEG_PATH, "-y",
        "-loop", "1", "-i", img_path,
        "-c:v", "libx264", "-t", str(duration),
        "-pix_fmt", "yuv420p", "-r", "30",
        out_path
    ]
    subprocess.run(cmd, check=True, capture_output=True)
    os.remove(img_path)


def extract_thumbnails(video_path: str, num: int = 3) -> list:
    """从视频中提取 num 张缩略图（270×480），返回文件路径列表"""
    dur = get_video_duration(video_path)
    timestamps = [1.0, max(dur / 2, 1.0), max(dur - 3.0, 1.0)]
    base = Path(video_path).stem
    out_dir = Path(video_path).parent
    thumb_paths = []
    for i, ts in enumerate(timestamps[:num]):
        out_path_t = str(out_dir / f"{base}_t{i}.jpg")
        cmd = [
            FFMPEG_PATH, "-y",
            "-ss", f"{ts:.2f}",
            "-i", video_path,
            "-vframes", "1",
            "-vf", "scale=270:480",
            "-q:v", "3",
            out_path_t
        ]
        try:
            subprocess.run(cmd, check=True, capture_output=True)
            thumb_paths.append(out_path_t)
        except Exception:
            pass
    return thumb_paths


def add_fadein(clip_path: str, out_path: str, fade_dur: float = 0.6):
    """片头从黑色淡入"""
    cmd = [
        FFMPEG_PATH, "-y", "-i", clip_path,
        "-vf", f"fade=t=in:st=0:d={fade_dur}",
        "-c:v", "libx264", "-pix_fmt", "yuv420p",
        out_path
    ]
    subprocess.run(cmd, check=True, capture_output=True)


def add_fadeout(clip_path: str, out_path: str, fade_dur: float = 0.6):
    """片尾淡出到黑色"""
    dur = get_video_duration(clip_path)
    start = max(dur - fade_dur, 0)
    cmd = [
        FFMPEG_PATH, "-y", "-i", clip_path,
        "-vf", f"fade=t=out:st={start:.3f}:d={fade_dur}",
        "-c:v", "libx264", "-pix_fmt", "yuv420p",
        out_path
    ]
    subprocess.run(cmd, check=True, capture_output=True)


def concat_with_xfade(clip_paths: list, output_path: str):
    """用多种 xfade 转场交替拼接所有片段，首段淡入、尾段淡出"""
    fade_dur = 0.4

    # 片头淡入
    fadein_clip = str(TEMP_DIR / f"fi_{os.urandom(4).hex()}.mp4")
    add_fadein(clip_paths[0], fadein_clip, fade_dur)
    working_clips = [fadein_clip] + list(clip_paths[1:])

    if len(working_clips) == 1:
        # 片尾淡出
        add_fadeout(fadein_clip, output_path, fade_dur)
        os.remove(fadein_clip)
        return

    # 逐段 xfade 拼接（转场效果交替）
    current = working_clips[0]
    intermediates = [fadein_clip]

    for i in range(1, len(working_clips)):
        next_clip = working_clips[i]
        faded = str(TEMP_DIR / f"xf_{os.urandom(4).hex()}.mp4")
        intermediates.append(faded)

        transition = XFADE_TRANSITIONS[i % len(XFADE_TRANSITIONS)]
        dur = get_video_duration(current)
        offset = max(dur - fade_dur, 0.1)

        cmd = [
            FFMPEG_PATH, "-y",
            "-i", current, "-i", next_clip,
            "-filter_complex",
            f"[0:v][1:v]xfade=transition={transition}:duration={fade_dur}:offset={offset}[v]",
            "-map", "[v]",
            "-c:v", "libx264", "-pix_fmt", "yuv420p", "-r", "30",
            faded
        ]
        subprocess.run(cmd, check=True, capture_output=True)

        if current in intermediates and current != fadein_clip:
            try:
                os.remove(current)
            except Exception:
                pass
        current = faded

    # 片尾淡出
    add_fadeout(current, output_path, fade_dur)

    # 清理中间文件
    for f in intermediates:
        try:
            if os.path.exists(f):
                os.remove(f)
        except Exception:
            pass
    try:
        if os.path.exists(current) and current != output_path:
            os.remove(current)
    except Exception:
        pass


def generate_bgm(style: str, duration: float, output_path: str):
    """
    用 FFmpeg lavfi 生成氛围背景音乐。
    style 来自脚本的 bgm_style 字段，影响音色风格。
    """
    dur = int(duration) + 2

    # 根据风格选择基础频率和效果
    if any(k in style for k in ["活力", "欢快", "动感", "轻快", "节奏"]):
        # 活力风：明亮和弦 + 轻微回声
        freq1, freq2, freq3 = 330, 415, 495   # E4 / G#4 / B4（大三和弦）
        vol = 0.06
        echo = "aecho=0.8:0.7:120:0.3"
    elif any(k in style for k in ["科技", "电子", "未来", "酷"]):
        # 科技风：低沉 + 泛音
        freq1, freq2, freq3 = 110, 220, 440
        vol = 0.05
        echo = "aecho=0.85:0.8:200:0.4"
    elif any(k in style for k in ["高端", "奢华", "典雅", "大气"]):
        # 高端风：低频 + 长混响
        freq1, freq2, freq3 = 220, 277, 330   # A3 / C#4 / E4
        vol = 0.04
        echo = "aecho=0.95:0.9:350:0.5"
    else:
        # 默认：温柔氛围
        freq1, freq2, freq3 = 261, 329, 392   # C4 / E4 / G4（C大和弦）
        vol = 0.05
        echo = "aecho=0.9:0.85:280:0.45"

    expr = (
        f"0.4*sin(2*PI*{freq1}*t)*exp(-0.3*t)"
        f"+0.3*sin(2*PI*{freq2}*t)*exp(-0.25*t)"
        f"+0.2*sin(2*PI*{freq3}*t)*exp(-0.2*t)"
    )
    # 每 4 秒重复一次和弦，用 mod 实现循环
    expr_loop = (
        f"0.4*sin(2*PI*{freq1}*(t-floor(t/4)*4))*exp(-0.3*(t-floor(t/4)*4))"
        f"+0.3*sin(2*PI*{freq2}*(t-floor(t/4)*4))*exp(-0.25*(t-floor(t/4)*4))"
        f"+0.2*sin(2*PI*{freq3}*(t-floor(t/4)*4))*exp(-0.2*(t-floor(t/4)*4))"
    )

    cmd = [
        FFMPEG_PATH, "-y",
        "-f", "lavfi",
        "-i", f"aevalsrc='{expr_loop}':s=44100:d={dur}",
        "-af", f"volume={vol},{echo},afade=t=in:d=1,afade=t=out:st={max(dur-2,0)}:d=2",
        "-ar", "44100", "-ac", "2",
        output_path
    ]
    subprocess.run(cmd, check=True, capture_output=True)


def mix_bgm_into_video(video_path: str, bgm_path: str, output_path: str):
    """
    将 BGM 混入无声视频，生成带背景音的最终视频。
    BGM 音量为 15%，自动循环/裁剪至视频时长。
    """
    cmd = [
        FFMPEG_PATH, "-y",
        "-i", video_path,
        "-i", bgm_path,
        "-filter_complex",
        "[1:a]volume=0.15,aloop=loop=-1:size=44100*100[bgm];[bgm]atrim=0:9999[bgm_trimmed]",
        "-map", "0:v",
        "-map", "[bgm_trimmed]",
        "-c:v", "copy",
        "-c:a", "aac", "-b:a", "128k",
        "-shortest",
        output_path
    ]
    subprocess.run(cmd, check=True, capture_output=True)


def mix_tts_bgm_into_video(video_path: str, tts_path: str, bgm_path: str, output_path: str):
    """
    将 TTS 口播 + BGM 混入视频。
    TTS 音量 100%，BGM 音量 12%（作为背景）。
    """
    cmd = [
        FFMPEG_PATH, "-y",
        "-i", video_path,
        "-i", tts_path,
        "-i", bgm_path,
        "-filter_complex",
        "[1:a]volume=1.0[voice];"
        "[2:a]volume=0.12,aloop=loop=-1:size=44100*100[bgm_loop];"
        "[bgm_loop]atrim=0:9999[bgm];"
        "[voice][bgm]amix=inputs=2:duration=first:dropout_transition=2[audio]",
        "-map", "0:v",
        "-map", "[audio]",
        "-c:v", "copy",
        "-c:a", "aac", "-b:a", "128k",
        "-shortest",
        output_path
    ]
    subprocess.run(cmd, check=True, capture_output=True)


def render_video_from_materials(material_paths: list, script: dict, job_id: str,
                                 voice_name: str = "") -> str:
    shot_list = script.get("shot_list", [])
    duration = script.get("duration", 30)

    if not shot_list:
        caption = clean_text(script.get("subtitle_text", "主画面"))
        shot_list = [{"time": f"0-{duration}s", "description": caption, "caption": caption}]

    # 解析每个镜头时长，按比例对齐总时长
    shot_durations = [max(parse_shot_duration(s.get("time", "")), 1.0) for s in shot_list]
    total = sum(shot_durations)
    if total > 0:
        shot_durations = [d * duration / total for d in shot_durations]

    clip_paths = []
    temp_clips = []

    # 构建素材序列：先遍历一遍确保每张图都用到，再循环补足
    # 同时保证相邻镜头不使用同一张图
    def build_material_sequence(paths: list, n: int) -> list:
        if not paths:
            return [None] * n
        if len(paths) == 1:
            return paths * n
        import random
        seq = []
        pool = list(paths)
        random.shuffle(pool)
        last = None
        for _ in range(n):
            if not pool:
                pool = [p for p in paths if p != last]
                random.shuffle(pool)
            # 确保不与上一个相同
            candidates = [p for p in pool if p != last]
            if not candidates:
                candidates = pool
            chosen = candidates[0]
            pool.remove(chosen)
            seq.append(chosen)
            last = chosen
        return seq

    mat_sequence = build_material_sequence(material_paths, len(shot_list))

    for i, (shot, dur) in enumerate(zip(shot_list, shot_durations)):
        clip_out = str(TEMP_DIR / f"clip_{job_id}_{i}.mp4")
        temp_clips.append(clip_out)

        caption = clean_text(shot.get("caption") or shot.get("description", ""))
        mat_path = mat_sequence[i]

        make_clip_with_caption(mat_path, caption, dur, clip_out, shot_index=i)
        clip_paths.append(clip_out)

    # 先渲染合成（无声视频）到临时文件
    raw_output = str(TEMP_DIR / f"ad_{job_id}_raw.mp4")
    concat_with_xfade(clip_paths, raw_output)

    for f in temp_clips:
        try:
            if os.path.exists(f):
                os.remove(f)
        except Exception:
            pass

    bgm_style = script.get("bgm_style", "")

    # 只用各镜头的 caption 字段拼接，避免读到"镜头描述"等非台词内容
    captions = [clean_text(s.get("caption") or "") for s in shot_list]
    tts_text = "。".join(c for c in captions if c)
    # 兜底：若 caption 全为空则用 subtitle_text
    if not tts_text:
        tts_text = clean_text(script.get("subtitle_text", ""))

    preview_path = str(PREVIEW_DIR / f"ad_{job_id}.mp4")
    bgm_path = str(TEMP_DIR / f"bgm_{job_id}.aac")
    tts_path = str(TEMP_DIR / f"tts_{job_id}.mp3")

    # 生成 BGM
    bgm_ok = False
    try:
        generate_bgm(bgm_style, float(duration) + 2, bgm_path)
        bgm_ok = os.path.exists(bgm_path) and os.path.getsize(bgm_path) > 0
    except Exception as e:
        print(f"[BGM] 生成失败: {e}")

    # 生成 TTS 口播（需要 edge-tts 且 voice_name 非空）
    tts_ok = False
    if voice_name and tts_text:
        try:
            from utils.tts_helper import generate_tts
            tts_ok = generate_tts(tts_text, voice_name, tts_path)
        except Exception as e:
            print(f"[TTS] 生成失败: {e}")

    # 根据可用音轨选择合成策略
    try:
        if tts_ok and bgm_ok:
            mix_tts_bgm_into_video(raw_output, tts_path, bgm_path, preview_path)
        elif bgm_ok:
            mix_bgm_into_video(raw_output, bgm_path, preview_path)
        else:
            import shutil as _shutil
            _shutil.copy2(raw_output, preview_path)
    except Exception as e:
        print(f"[Mix] 音频合成失败，使用无声视频: {e}")
        import shutil as _shutil
        _shutil.copy2(raw_output, preview_path)
    finally:
        for f in [raw_output, bgm_path, tts_path]:
            try:
                if os.path.exists(f):
                    os.remove(f)
            except Exception:
                pass

    return preview_path
