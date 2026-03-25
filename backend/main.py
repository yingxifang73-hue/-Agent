from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
from typing import Optional, List
import os
import uuid
import shutil
import threading
from pathlib import Path
from dotenv import load_dotenv

from agents.analyst import analyze_trends
from agents.director import generate_scripts
from agents.editor import quality_check
from utils.ffmpeg_helper import render_video_from_materials, extract_thumbnails

load_dotenv()

app = FastAPI(title="广告自动生成系统 API", version="1.0.0")


@app.on_event("startup")
async def startup_event():
    """服务启动时后台预生成 BGM，首次使用不卡顿"""
    def _prebuild():
        try:
            from utils.bgm_generator import ensure_all_bgm
            ensure_all_bgm()
        except Exception as e:
            print(f"[BGM] 预生成失败: {e}")
    threading.Thread(target=_prebuild, daemon=True).start()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOADS_DIR = Path(__file__).parent.parent / "uploads"
OUTPUT_DIR = UPLOADS_DIR / "output"
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

PREVIEW_DIR = UPLOADS_DIR / "preview"
PREVIEW_DIR.mkdir(parents=True, exist_ok=True)

app.mount("/outputs", StaticFiles(directory=str(OUTPUT_DIR)), name="outputs")
app.mount("/preview", StaticFiles(directory=str(PREVIEW_DIR)), name="preview")


class AnalyzeRequest(BaseModel):
    keyword: str
    audience: str
    category: str


class ScriptRequest(BaseModel):
    keyword: str
    audience: str
    category: str
    brand_tone: str = "高级感、质感优先、场景化叙事"
    trend_analysis: Optional[dict] = None


class QualityCheckRequest(BaseModel):
    script: dict
    keyword: str


class RenderRequest(BaseModel):
    script: dict
    job_id: Optional[str] = None


# job_status: render_id -> {"status": "rendering"|"done"|"error", "video_url": ..., "thumbs": ..., "cover": ..., "error": ...}
job_status = {}


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/api/analyze")
def analyze(req: AnalyzeRequest):
    try:
        result = analyze_trends(req.keyword, req.audience, req.category)
        return {"success": True, "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"爆款分析失败：{str(e)}")


@app.post("/api/generate-scripts")
def generate(req: ScriptRequest):
    try:
        result = generate_scripts(
            req.keyword,
            req.audience,
            req.category,
            req.brand_tone,
            req.trend_analysis or {}
        )
        return {"success": True, "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"脚本生成失败：{str(e)}")


@app.post("/api/quality-check")
def check(req: QualityCheckRequest):
    try:
        result = quality_check(req.script, req.keyword)
        return {"success": True, "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"质检失败：{str(e)}")


@app.post("/api/upload-materials")
async def upload_materials(files: List[UploadFile] = File(...)):
    job_id = str(uuid.uuid4())[:8]
    job_dir = UPLOADS_DIR / "temp" / job_id
    job_dir.mkdir(parents=True, exist_ok=True)

    saved_paths = []
    for file in files:
        file_path = job_dir / file.filename
        with open(file_path, "wb") as f:
            content = await file.read()
            f.write(content)
        saved_paths.append(str(file_path))

    return {"success": True, "job_id": job_id, "files": [f.filename for f in files]}


@app.get("/api/tts/voices")
def list_voices():
    """返回可用 TTS 音色列表"""
    from utils.tts_helper import get_available_voices
    return {"success": True, "voices": get_available_voices()}


def _do_render(render_id: str, material_paths: list, script: dict, voice_name: str):
    """后台线程执行渲染，结果写入 job_status"""
    try:
        output_path = render_video_from_materials(material_paths, script, render_id, voice_name=voice_name)
        filename = Path(output_path).name

        thumb_paths = []
        try:
            thumb_paths = extract_thumbnails(output_path, num=3)
        except Exception:
            pass
        thumb_urls = [f"/preview/{Path(p).name}" for p in thumb_paths]
        cover_url = thumb_urls[0] if thumb_urls else ""

        job_status[render_id] = {
            "status": "done",
            "video_url": f"/preview/{filename}",
            "filename": filename,
            "thumbs": thumb_urls,
            "cover": cover_url,
        }
    except Exception as e:
        import traceback
        traceback.print_exc()
        job_status[render_id] = {"status": "error", "error": str(e)}


@app.post("/api/render-video")
async def render_video(
    script_index: int = Form(0),
    job_id: str = Form(...),
    keyword: str = Form(""),
    scripts_json: str = Form(...),
    voice_name: str = Form("")
):
    import json

    scripts_data = json.loads(scripts_json)
    scripts = scripts_data.get("scripts", [])
    if not scripts or script_index >= len(scripts):
        raise HTTPException(status_code=400, detail="脚本数据无效")

    script = scripts[script_index]
    job_dir = UPLOADS_DIR / "temp" / job_id
    material_paths = []
    if job_dir.exists():
        for f in job_dir.iterdir():
            if f.suffix.lower() in [".jpg", ".jpeg", ".png", ".mp4", ".mov", ".webp"]:
                material_paths.append(str(f))

    render_id = f"{job_id}_{script_index}"
    job_status[render_id] = {"status": "rendering"}

    # 在后台线程异步执行，立即返回 render_id
    t = threading.Thread(target=_do_render, args=(render_id, material_paths, script, voice_name), daemon=True)
    t.start()

    return {"success": True, "render_id": render_id}


@app.get("/api/render-status/{render_id}")
def render_status(render_id: str):
    """前端轮询此接口查询渲染进度"""
    info = job_status.get(render_id)
    if info is None:
        raise HTTPException(status_code=404, detail="任务不存在")
    if isinstance(info, str):
        return {"status": info}
    return info


@app.post("/api/jobs/save")
def save_job(filename: str):
    """将预览视频及其缩略图移入成片库（output 目录）"""
    src = PREVIEW_DIR / filename
    if not src.exists():
        raise HTTPException(status_code=404, detail="预览视频不存在")
    dst = OUTPUT_DIR / filename
    try:
        shutil.move(str(src), str(dst))
        # 同步移动缩略图
        base = Path(filename).stem
        moved_thumbs = []
        for i in range(3):
            t_src = PREVIEW_DIR / f"{base}_t{i}.jpg"
            if t_src.exists():
                t_dst = OUTPUT_DIR / f"{base}_t{i}.jpg"
                shutil.move(str(t_src), str(t_dst))
                moved_thumbs.append(f"/outputs/{base}_t{i}.jpg")
        # 移动当前封面（若已设置）
        cover_src = PREVIEW_DIR / f"{base}_cover.jpg"
        if cover_src.exists():
            shutil.move(str(cover_src), str(OUTPUT_DIR / f"{base}_cover.jpg"))
        cover_url = f"/outputs/{base}_cover.jpg" if (OUTPUT_DIR / f"{base}_cover.jpg").exists() \
                    else (moved_thumbs[0] if moved_thumbs else "")
        return {
            "success": True, "filename": filename,
            "url": f"/outputs/{filename}",
            "thumbs": moved_thumbs,
            "cover": cover_url,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"保存失败：{str(e)}")


@app.delete("/api/jobs/preview")
def delete_preview(filename: str):
    """删除预览目录中的临时视频及缩略图"""
    base = Path(filename).stem
    for name in [filename] + [f"{base}_t{i}.jpg" for i in range(3)] + [f"{base}_cover.jpg"]:
        p = PREVIEW_DIR / name
        if p.exists():
            try:
                p.unlink()
            except Exception:
                pass
    return {"success": True}


@app.post("/api/jobs/set-cover")
def set_cover(filename: str, thumb_index: int):
    """将指定缩略图设为视频封面"""
    base = Path(filename).stem
    thumb_path = OUTPUT_DIR / f"{base}_t{thumb_index}.jpg"
    if not thumb_path.exists():
        raise HTTPException(status_code=404, detail="缩略图不存在")
    cover_path = OUTPUT_DIR / f"{base}_cover.jpg"
    try:
        shutil.copy2(str(thumb_path), str(cover_path))
        return {"success": True, "cover": f"/outputs/{base}_cover.jpg"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"设置封面失败：{str(e)}")


@app.patch("/api/jobs/rename")
def rename_job(old_filename: str, new_filename: str):
    old_path = OUTPUT_DIR / old_filename
    if not old_path.exists():
        raise HTTPException(status_code=404, detail="文件不存在")
    safe_name = new_filename.strip()
    if not safe_name:
        raise HTTPException(status_code=400, detail="文件名不能为空")
    if not safe_name.endswith(".mp4"):
        safe_name += ".mp4"
    new_path = OUTPUT_DIR / safe_name
    if new_path.exists() and new_path != old_path:
        raise HTTPException(status_code=409, detail="文件名已存在")
    try:
        old_path.rename(new_path)
        return {"success": True, "filename": safe_name, "url": f"/outputs/{safe_name}"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"重命名失败：{str(e)}")


@app.delete("/api/jobs")
def delete_job(filename: str):
    file_path = OUTPUT_DIR / filename
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="文件不存在")
    try:
        file_path.unlink()
        # 同步删除缩略图和封面
        base = Path(filename).stem
        for name in [f"{base}_t{i}.jpg" for i in range(3)] + [f"{base}_cover.jpg"]:
            p = OUTPUT_DIR / name
            if p.exists():
                try:
                    p.unlink()
                except Exception:
                    pass
        return {"success": True}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"删除失败：{str(e)}")


@app.get("/api/jobs")
def list_jobs():
    output_files = []
    for f in OUTPUT_DIR.iterdir():
        if f.suffix == ".mp4":
            base = f.stem
            # 收集缩略图 URL
            thumbs = []
            for i in range(3):
                t = OUTPUT_DIR / f"{base}_t{i}.jpg"
                if t.exists():
                    thumbs.append(f"/outputs/{base}_t{i}.jpg")
            # 封面优先用 _cover.jpg，否则用第一张缩略图
            cover_file = OUTPUT_DIR / f"{base}_cover.jpg"
            cover = f"/outputs/{base}_cover.jpg" if cover_file.exists() \
                    else (thumbs[0] if thumbs else "")
            output_files.append({
                "filename": f.name,
                "url": f"/outputs/{f.name}",
                "size_mb": round(f.stat().st_size / 1024 / 1024, 2),
                "created": f.stat().st_mtime,
                "thumbs": thumbs,
                "cover": cover,
            })
    output_files.sort(key=lambda x: x["created"], reverse=True)
    return {"success": True, "data": output_files}


# ── 前端静态文件（生产环境部署，必须在所有 API 路由之后注册）──────────────────
_frontend_build = Path(__file__).parent.parent / "frontend" / "build"
if _frontend_build.exists():
    app.mount(
        "/static",
        StaticFiles(directory=str(_frontend_build / "static")),
        name="react-static",
    )

    @app.get("/")
    def serve_index():
        return FileResponse(str(_frontend_build / "index.html"))

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        candidate = _frontend_build / full_path
        if candidate.exists() and candidate.is_file():
            return FileResponse(str(candidate))
        return FileResponse(str(_frontend_build / "index.html"))
else:
    @app.get("/")
    def root():
        return {"message": "广告自动生成系统运行中", "version": "1.0.0"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
